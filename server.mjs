import { createHash, timingSafeEqual } from 'node:crypto'
import dnsPromises from 'node:dns/promises'
import { existsSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import tls from 'node:tls'
import { fileURLToPath, pathToFileURL } from 'node:url'
import dotenv from 'dotenv'
import express from 'express'
import { processAssistantRequest } from './assistantEngine.mjs'
import { fetchCpcbStation } from './cpcbEngine.mjs'

dotenv.config({ path: '.env' })
dotenv.config({ path: '.env.local', override: true })

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(__dirname, 'dist')
const distIndexPath = path.join(distDir, 'index.html')

const RATE_LIMIT_WINDOW_MS = 60_000
const ASSISTANT_MAX_PER_WINDOW = 20
const CPCB_MAX_PER_WINDOW = 60
const DIAGNOSTIC_MAX_PER_WINDOW = 10
const DIAGNOSTIC_DNS_TIMEOUT_MS = 4000
const DIAGNOSTIC_SOCKET_TIMEOUT_MS = 5000
const DIAGNOSTIC_TIMEOUT_MS = 8000
const CPCB_DIAGNOSTIC_HOST = 'api.data.gov.in'
const CPCB_DIAGNOSTIC_PORT = 443
const CPCB_DIAGNOSTIC_HOST_URL = 'https://api.data.gov.in/'
const CPCB_DIAGNOSTIC_RESOURCE_URL = 'https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?format=json&limit=1'
const DIAGNOSTIC_EXAMPLE_URL = 'https://example.com/'
const DIAGNOSTIC_GOOGLE_URL = 'https://www.google.com/'
const MAX_RATE_LIMIT_KEYS = 1000

/**
 * Bounded in-memory fixed-window rate limiter.
 * Suitable for a single backend instance; use a shared store or reverse-proxy
 * rate limiter for multi-instance production deployments.
 */
export function createRateLimiter({ windowMs, max }) {
  const hits = new Map()
  return (request, response, next) => {
    const now = Date.now()
    if (hits.size >= MAX_RATE_LIMIT_KEYS) {
      for (const [key, entry] of hits) {
        if (entry.resetAt <= now) hits.delete(key)
      }
      if (hits.size >= MAX_RATE_LIMIT_KEYS) {
        const oldestKey = hits.keys().next().value
        if (oldestKey !== undefined) hits.delete(oldestKey)
      }
    }
    const clientKey = request.ip || request.socket?.remoteAddress || 'unknown'
    const current = hits.get(clientKey)
    if (!current || current.resetAt <= now) {
      hits.set(clientKey, { count: 1, resetAt: now + windowMs })
      return next()
    }
    current.count += 1
    if (current.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000))
      response.set('Retry-After', String(retryAfterSeconds))
      return response.status(429).json({
        error: 'Too many requests. Please wait before trying again.',
        errorCode: 'RATE_LIMITED',
        retryAfterSeconds,
      })
    }
    return next()
  }
}

function getOpenRouterConfig() {
  return {
    apiKey: (process.env.OPENROUTER_API_KEY || '').trim(),
    model: (process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash').trim() || 'google/gemini-2.5-flash',
    fallbackModel: (process.env.OPENROUTER_FALLBACK_MODEL || '').trim(),
    referer: (process.env.OPENROUTER_REFERER || 'http://localhost:5173').trim(),
  }
}

function isValidDiagnosticToken(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) {
    return false
  }
  const providedDigest = createHash('sha256').update(provided, 'utf8').digest()
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest()
  return timingSafeEqual(providedDigest, expectedDigest)
}

function sanitizeDiagnosticError(error) {
  const name = error?.name ? String(error.name) : null
  const code = error?.code ? String(error.code) : null
  const causeCode = error?.cause?.code ? String(error.cause.code) : null
  const syscall = error?.syscall ? String(error.syscall) : null
  const errno = error?.errno ?? null
  const causeSyscall = error?.cause?.syscall ? String(error.cause.syscall) : null
  const causeErrno = error?.cause?.errno ?? null
  const effectiveCode = causeCode || code

  let category = 'unknown'
  if (
    name === 'AbortError'
    || name === 'TimeoutError'
    || (effectiveCode && ['ETIMEDOUT', 'ESOCKETTIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'].includes(effectiveCode))
  ) {
    category = 'timeout'
  } else if (effectiveCode && ['ENOTFOUND', 'EAI_AGAIN', 'EAI_FAIL', 'ENODATA', 'ESERVFAIL'].includes(effectiveCode)) {
    category = 'dns'
  } else if (effectiveCode && (effectiveCode.startsWith('ERR_TLS_') || effectiveCode.startsWith('ERR_SSL_') || ['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'HOSTNAME_MISMATCH'].includes(effectiveCode))) {
    category = 'tls'
  } else if (effectiveCode === 'ECONNREFUSED') {
    category = 'connection_refused'
  } else if (effectiveCode && ['ENETUNREACH', 'EHOSTUNREACH', 'EHOSTDOWN', 'ENETDOWN'].includes(effectiveCode)) {
    category = 'network_unreachable'
  } else if (effectiveCode && ['ECONNRESET', 'ECONNABORTED', 'EPIPE', 'UND_ERR_SOCKET'].includes(effectiveCode)) {
    category = 'connection_reset'
  } else if (name === 'TypeError' || effectiveCode) {
    category = 'network'
  }

  return {
    category,
    name,
    code,
    causeCode,
    syscall,
    errno,
    causeSyscall,
    causeErrno,
  }
}

async function runDiagnosticDnsCheck(resolverFn, timeoutMs = DIAGNOSTIC_DNS_TIMEOUT_MS) {
  const startedAt = Date.now()
  let timeout
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timeout = setTimeout(() => {
        const err = new Error('DNS lookup timed out')
        err.name = 'TimeoutError'
        err.code = 'ETIMEDOUT'
        err.syscall = 'dns'
        reject(err)
      }, timeoutMs)
    })
    const addresses = await Promise.race([resolverFn(CPCB_DIAGNOSTIC_HOST), timeoutPromise])
    return {
      success: true,
      addresses: Array.isArray(addresses) ? addresses.slice(0, 10) : [],
      durationMs: Date.now() - startedAt,
    }
  } catch (error) {
    return {
      success: false,
      durationMs: Date.now() - startedAt,
      error: sanitizeDiagnosticError(error),
    }
  } finally {
    clearTimeout(timeout)
  }
}

function summarizeDiagnosticHttpStatus(status) {
  if (status === 400) return 'HTTP 400: Authorization required'
  if (status === 401) return 'HTTP 401: Authorization rejected'
  if (status === 403) return 'HTTP 403: Access forbidden'
  if (status === 404) return 'HTTP 404: Resource not found'
  if (status >= 200 && status < 300) return `HTTP ${status}: Successful HTTP response`
  return `HTTP ${status}: HTTP response received`
}

async function runDiagnosticHttpCheck(url, fetchImpl, { includeSummary = false } = {}) {
  const startedAt = Date.now()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), DIAGNOSTIC_TIMEOUT_MS)
  try {
    const res = await fetchImpl(url, { method: 'GET', signal: controller.signal })
    if (typeof res.body?.cancel === 'function') {
      res.body.cancel().catch(() => {})
    }
    const result = {
      success: true,
      status: res.status,
      durationMs: Date.now() - startedAt,
    }
    if (includeSummary) {
      result.summary = summarizeDiagnosticHttpStatus(res.status)
    }
    return result
  } catch (error) {
    return {
      success: false,
      status: null,
      durationMs: Date.now() - startedAt,
      error: sanitizeDiagnosticError(error),
    }
  } finally {
    clearTimeout(timeout)
  }
}

async function runDiagnosticTcpCheck(targetIp, netImpl, timeoutMs = DIAGNOSTIC_SOCKET_TIMEOUT_MS) {
  if (!targetIp) {
    return {
      success: false,
      targetIp: null,
      port: CPCB_DIAGNOSTIC_PORT,
      skipped: true,
      reason: 'No IPv4 address resolved',
      durationMs: 0,
    }
  }
  const startedAt = Date.now()
  return new Promise((resolve) => {
    let settled = false
    let socket
    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (socket && !socket.destroyed) socket.destroy()
      resolve(result)
    }
    const timer = setTimeout(() => {
      const err = new Error('TCP connection timed out')
      err.name = 'TimeoutError'
      err.code = 'ETIMEDOUT'
      err.syscall = 'connect'
      finish({
        success: false,
        targetIp,
        port: CPCB_DIAGNOSTIC_PORT,
        durationMs: Date.now() - startedAt,
        error: sanitizeDiagnosticError(err),
      })
    }, timeoutMs)

    try {
      socket = netImpl.connect({ host: targetIp, port: CPCB_DIAGNOSTIC_PORT })
      socket.once('connect', () => {
        finish({
          success: true,
          targetIp,
          port: CPCB_DIAGNOSTIC_PORT,
          durationMs: Date.now() - startedAt,
        })
      })
      socket.once('error', (error) => {
        finish({
          success: false,
          targetIp,
          port: CPCB_DIAGNOSTIC_PORT,
          durationMs: Date.now() - startedAt,
          error: sanitizeDiagnosticError(error),
        })
      })
    } catch (error) {
      finish({
        success: false,
        targetIp,
        port: CPCB_DIAGNOSTIC_PORT,
        durationMs: Date.now() - startedAt,
        error: sanitizeDiagnosticError(error),
      })
    }
  })
}

async function runDiagnosticTlsCheck(targetIp, tlsImpl, timeoutMs = DIAGNOSTIC_SOCKET_TIMEOUT_MS) {
  if (!targetIp) {
    return {
      success: false,
      targetIp: null,
      servername: CPCB_DIAGNOSTIC_HOST,
      skipped: true,
      reason: 'TCP connection did not succeed',
      durationMs: 0,
    }
  }
  const startedAt = Date.now()
  return new Promise((resolve) => {
    let settled = false
    let socket
    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (socket && !socket.destroyed) socket.destroy()
      resolve(result)
    }
    const timer = setTimeout(() => {
      const err = new Error('TLS handshake timed out')
      err.name = 'TimeoutError'
      err.code = 'ETIMEDOUT'
      err.syscall = 'tls'
      finish({
        success: false,
        targetIp,
        servername: CPCB_DIAGNOSTIC_HOST,
        durationMs: Date.now() - startedAt,
        error: sanitizeDiagnosticError(err),
      })
    }, timeoutMs)

    try {
      socket = tlsImpl.connect({
        host: targetIp,
        port: CPCB_DIAGNOSTIC_PORT,
        servername: CPCB_DIAGNOSTIC_HOST,
      })
      socket.once('secureConnect', () => {
        finish({
          success: true,
          targetIp,
          servername: CPCB_DIAGNOSTIC_HOST,
          authorized: Boolean(socket.authorized),
          authorizationError: socket.authorizationError ? String(socket.authorizationError) : null,
          protocol: typeof socket.getProtocol === 'function' ? socket.getProtocol() : null,
          durationMs: Date.now() - startedAt,
        })
      })
      socket.once('error', (error) => {
        finish({
          success: false,
          targetIp,
          servername: CPCB_DIAGNOSTIC_HOST,
          durationMs: Date.now() - startedAt,
          error: sanitizeDiagnosticError(error),
        })
      })
    } catch (error) {
      finish({
        success: false,
        targetIp,
        servername: CPCB_DIAGNOSTIC_HOST,
        durationMs: Date.now() - startedAt,
        error: sanitizeDiagnosticError(error),
      })
    }
  })
}

export function createApp({
  assistantMax = ASSISTANT_MAX_PER_WINDOW,
  cpcbMax = CPCB_MAX_PER_WINDOW,
  diagnosticMax = DIAGNOSTIC_MAX_PER_WINDOW,
  diagnosticDnsTimeoutMs = DIAGNOSTIC_DNS_TIMEOUT_MS,
  diagnosticSocketTimeoutMs = DIAGNOSTIC_SOCKET_TIMEOUT_MS,
  diagnosticToken,
  diagnosticDns = dnsPromises,
  diagnosticFetch = fetch,
  diagnosticNet = net,
  diagnosticTls = tls,
} = {}) {
  const app = express()
  // Trust 1 reverse-proxy hop (e.g. Render's edge proxy) so req.ip reflects the
  // client IP without trusting arbitrary multi-hop X-Forwarded-For chains.
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '30kb' }))

  const assistantLimiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, max: assistantMax })
  const cpcbLimiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, max: cpcbMax })
  const diagnosticLimiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, max: diagnosticMax })

  app.get('/api/health', (_request, response) => {
    const { apiKey, model, fallbackModel } = getOpenRouterConfig()
    response.json({
      status: 'ok',
      provider: 'openrouter',
      configured: Boolean(apiKey),
      model,
      fallbackModel: fallbackModel || null,
      cpcbConfigured: Boolean((process.env.DATA_GOV_IN_API_KEY || '').trim()),
    })
  })

  app.get('/api/cpcb', cpcbLimiter, async (request, response) => {
    const rawLat = request.query?.lat
    const rawLon = request.query?.lon
    const hasRawCoords = rawLat !== undefined && rawLon !== undefined
      && String(rawLat).trim() !== '' && String(rawLon).trim() !== ''
    const lat = Number(rawLat)
    const lon = Number(rawLon)
    const city = String(request.query?.city || '').trim()
    const country = String(request.query?.country || '').trim()

    if (!hasRawCoords || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return response.status(400).json({ available: false, errorCode: 'INVALID_COORDS', reason: 'Valid lat (-90 to 90) and lon (-180 to 180) are required.' })
    }

    const cpcbKey = (process.env.DATA_GOV_IN_API_KEY || '').trim()
    const result = await fetchCpcbStation({ lat, lon, city, country }, cpcbKey, fetch)
    if (result.errorCode && result.errorCode !== 'OUTSIDE_INDIA' && result.errorCode !== 'NO_NEARBY_STATION') {
      console.error(`[AirWise API] CPCB lookup fallback (${result.errorCode}): ${result.reason}`)
    }
    return response.json(result)
  })

  app.get('/api/diagnostics/cpcb-network', diagnosticLimiter, async (request, response) => {
    const expectedToken = (diagnosticToken !== undefined ? String(diagnosticToken) : (process.env.AIRWISE_DIAGNOSTIC_TOKEN || '')).trim()
    if (!expectedToken) {
      return response.status(404).json({ error: 'API endpoint not found.' })
    }
    const providedToken = String(request.get('x-airwise-diagnostic-token') || '').trim()
    if (!isValidDiagnosticToken(providedToken, expectedToken)) {
      return response.status(401).json({ error: 'Unauthorized.' })
    }

    const [ipv4, ipv6, hostCheck, resourceCheck, exampleCheck, googleCheck] = await Promise.all([
      runDiagnosticDnsCheck((host) => diagnosticDns.resolve4(host), diagnosticDnsTimeoutMs),
      runDiagnosticDnsCheck((host) => diagnosticDns.resolve6(host), diagnosticDnsTimeoutMs),
      runDiagnosticHttpCheck(CPCB_DIAGNOSTIC_HOST_URL, diagnosticFetch),
      runDiagnosticHttpCheck(CPCB_DIAGNOSTIC_RESOURCE_URL, diagnosticFetch, { includeSummary: true }),
      runDiagnosticHttpCheck(DIAGNOSTIC_EXAMPLE_URL, diagnosticFetch),
      runDiagnosticHttpCheck(DIAGNOSTIC_GOOGLE_URL, diagnosticFetch),
    ])

    const targetIp = ipv4.success && ipv4.addresses.length > 0 ? ipv4.addresses[0] : null
    const tcpCheck = await runDiagnosticTcpCheck(targetIp, diagnosticNet, diagnosticSocketTimeoutMs)
    const tlsCheck = tcpCheck.success
      ? await runDiagnosticTlsCheck(targetIp, diagnosticTls, diagnosticSocketTimeoutMs)
      : {
          success: false,
          targetIp,
          servername: CPCB_DIAGNOSTIC_HOST,
          skipped: true,
          reason: 'TCP connection did not succeed',
          durationMs: 0,
        }

    return response.json({
      dns: { ipv4, ipv6 },
      tcpCheck,
      tlsCheck,
      hostCheck,
      resourceCheck,
      exampleCheck,
      googleCheck,
      timestamp: new Date().toISOString(),
    })
  })

  app.post('/api/assistant', assistantLimiter, async (request, response) => {
    const config = getOpenRouterConfig()
    const { status, payload } = await processAssistantRequest(request.body, config, fetch)
    if (payload?.errorCode) {
      console.error(`[AirWise API] Assistant fallback triggered: ${payload.errorCode} (${payload.fallbackReason || ''})`)
    }
    return response.status(status).json(payload)
  })

  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'API endpoint not found.' })
  })

  if (existsSync(distIndexPath)) {
    app.use(express.static(distDir))
    app.get(/^(?!\/api(?:\/|$)).*/, (_request, response) => {
      response.sendFile(distIndexPath)
    })
  }

  app.use((err, _request, response, _next) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      return response.status(413).json({ error: 'Request payload too large.' })
    }
    if (err instanceof SyntaxError && err?.status === 400 && 'body' in err) {
      return response.status(400).json({ error: 'Invalid JSON payload.' })
    }
    console.error('[AirWise API] Unexpected error:', err?.message || 'Unknown error')
    return response.status(500).json({ error: 'Internal server error.' })
  })

  return app
}

const isDirectExecution = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url

if (isDirectExecution) {
  const app = createApp()
  const port = Number(process.env.PORT) || 3001
  const host = '0.0.0.0'

  app.listen(port, host, () => {
    const { model, fallbackModel, apiKey } = getOpenRouterConfig()
    console.log(`AirWise API listening on http://${host}:${port} (provider=openrouter, primary=${model}, fallback=${fallbackModel || 'none'}, configured=${Boolean(apiKey)})`)
  })
}
