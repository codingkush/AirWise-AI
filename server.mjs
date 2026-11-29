import { existsSync } from 'node:fs'
import path from 'node:path'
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

export function createApp({ assistantMax = ASSISTANT_MAX_PER_WINDOW, cpcbMax = CPCB_MAX_PER_WINDOW } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use((_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('X-Frame-Options', 'DENY')
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
    next()
  })
  // Trust 1 reverse-proxy hop (e.g. Fly.io's edge proxy) so req.ip reflects the
  // client IP without trusting arbitrary multi-hop X-Forwarded-For chains.
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '30kb' }))

  const assistantLimiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, max: assistantMax })
  const cpcbLimiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, max: cpcbMax })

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
    const city = String(request.query?.city || '').trim().slice(0, 64)
    const country = String(request.query?.country || '').trim().slice(0, 64)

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
