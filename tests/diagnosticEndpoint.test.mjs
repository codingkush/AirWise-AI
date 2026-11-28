import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createApp } from '../server.mjs'

function dispatchExpress(app, { method = 'GET', url = '/', headers = {} }) {
  return new Promise((resolve) => {
    const req = new EventEmitter()
    req.method = method
    req.url = url
    req.originalUrl = url
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
    )
    req.socket = { remoteAddress: '127.0.0.1' }
    req.connection = req.socket

    const resHeaders = {}
    let body = ''
    const res = new EventEmitter()
    res.statusCode = 200
    res.locals = {}
    res.setHeader = (k, v) => { resHeaders[k.toLowerCase()] = v }
    res.getHeader = (k) => resHeaders[k.toLowerCase()]
    res.removeHeader = (k) => { delete resHeaders[k.toLowerCase()] }
    res.set = (k, v) => { res.setHeader(k, v); return res }
    res.status = (code) => { res.statusCode = code; return res }
    res.write = (chunk) => { body += String(chunk || ''); return true }
    res.end = (chunk) => {
      if (chunk) body += String(chunk)
      resolve({ status: res.statusCode, headers: resHeaders, body })
    }
    res.json = (data) => {
      res.setHeader('content-type', 'application/json')
      return res.end(JSON.stringify(data))
    }

    app(req, res)
  })
}

describe('diagnostic CPCB network endpoint', () => {
  it('returns 404 when AIRWISE_DIAGNOSTIC_TOKEN is not configured', async () => {
    const app = createApp({ diagnosticToken: '' })
    const res = await dispatchExpress(app, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': 'any-token' },
    })
    assert.equal(res.status, 404)
    assert.equal(JSON.parse(res.body).error, 'API endpoint not found.')
  })

  it('returns 401 when token header is missing or invalid (including unequal lengths)', async () => {
    const app = createApp({ diagnosticToken: 'super-secret-diag-token-123' })

    const missing = await dispatchExpress(app, { url: '/api/diagnostics/cpcb-network' })
    assert.equal(missing.status, 401)
    assert.equal(JSON.parse(missing.body).error, 'Unauthorized.')

    const shortInvalid = await dispatchExpress(app, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': 'short' },
    })
    assert.equal(shortInvalid.status, 401)

    const sameLenInvalid = await dispatchExpress(app, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': 'super-secret-diag-token-999' },
    })
    assert.equal(sameLenInvalid.status, 401)
  })

  it('runs DNS and HTTPS checks with HTTP 400 treated as successful connectivity and exposes no secrets', async () => {
    const token = 'diag-token-verify-001'
    const fakeDns = {
      resolve4: async () => ['164.100.166.100'],
      resolve6: async () => {
        const err = new Error('queryAaaa ENODATA api.data.gov.in')
        err.code = 'ENODATA'
        err.syscall = 'queryAaaa'
        throw err
      },
    }
    const fakeFetch = async (url) => {
      assert.ok(!url.includes('api-key='), 'Diagnostic probe must not send api-key')
      if (url === 'https://api.data.gov.in/') {
        return { status: 404, text: async () => 'Not Found' }
      }
      if (url === 'https://example.com/' || url === 'https://www.google.com/') {
        return { status: 200, text: async () => 'SECRET_BODY_DO_NOT_EXPOSE' }
      }
      return {
        status: 400,
        text: async () => JSON.stringify({ status: 'error', message: 'Api key is missing' }),
      }
    }

    const app = createApp({
      diagnosticToken: token,
      diagnosticDns: fakeDns,
      diagnosticFetch: fakeFetch,
    })

    const res = await dispatchExpress(app, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': token },
    })

    assert.equal(res.status, 200)
    assert.ok(!res.body.includes(token), 'Configured diagnostic token must never appear in response')
    assert.ok(!res.body.includes('stack'), 'Stack traces must never appear in response')

    const payload = JSON.parse(res.body)
    assert.equal(payload.dns.ipv4.success, true)
    assert.deepEqual(payload.dns.ipv4.addresses, ['164.100.166.100'])
    assert.equal(payload.dns.ipv6.success, false)
    assert.equal(payload.dns.ipv6.error.category, 'dns')
    assert.equal(payload.dns.ipv6.error.code, 'ENODATA')

    assert.equal(payload.hostCheck.success, true)
    assert.equal(payload.hostCheck.status, 404)
    assert.equal(typeof payload.hostCheck.durationMs, 'number')

    assert.equal(payload.resourceCheck.success, true)
    assert.equal(payload.resourceCheck.status, 400)
    assert.equal(payload.resourceCheck.summary, 'HTTP 400: Authorization required')
    assert.ok(!res.body.includes('Api key is missing'), 'Arbitrary upstream JSON text must never be echoed')

    assert.equal(payload.exampleCheck.success, true)
    assert.equal(payload.exampleCheck.status, 200)
    assert.equal(typeof payload.exampleCheck.durationMs, 'number')
    assert.equal(payload.googleCheck.success, true)
    assert.equal(payload.googleCheck.status, 200)
    assert.equal(typeof payload.googleCheck.durationMs, 'number')
    assert.ok(!res.body.includes('SECRET_BODY_DO_NOT_EXPOSE'), 'Probe response bodies must never be returned')
    assert.ok(Date.parse(payload.timestamp))
  })

  it('bounds DNS resolution independently so a timeout on one family does not block the other', async () => {
    const token = 'diag-token-dns-timeout-003'
    const neverResolves = () => new Promise(() => {})
    const fakeFetch = async () => ({ status: 200 })

    // Case 1: IPv4 times out, IPv6 completes
    const appV4Timeout = createApp({
      diagnosticToken: token,
      diagnosticDnsTimeoutMs: 25,
      diagnosticDns: {
        resolve4: neverResolves,
        resolve6: async () => ['2001:db8::10'],
      },
      diagnosticFetch: fakeFetch,
    })

    const res1 = await dispatchExpress(appV4Timeout, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': token },
    })
    assert.equal(res1.status, 200)
    const payload1 = JSON.parse(res1.body)
    assert.equal(payload1.dns.ipv4.success, false)
    assert.equal(payload1.dns.ipv4.error.category, 'timeout')
    assert.equal(payload1.dns.ipv4.error.code, 'ETIMEDOUT')
    assert.equal(payload1.dns.ipv6.success, true)
    assert.deepEqual(payload1.dns.ipv6.addresses, ['2001:db8::10'])
    assert.equal(payload1.resourceCheck.summary, 'HTTP 200: Successful HTTP response')

    // Case 2: IPv6 times out, IPv4 completes
    const appV6Timeout = createApp({
      diagnosticToken: token,
      diagnosticDnsTimeoutMs: 25,
      diagnosticDns: {
        resolve4: async () => ['164.100.166.100'],
        resolve6: neverResolves,
      },
      diagnosticFetch: fakeFetch,
    })

    const res2 = await dispatchExpress(appV6Timeout, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': token },
    })
    assert.equal(res2.status, 200)
    const payload2 = JSON.parse(res2.body)
    assert.equal(payload2.dns.ipv4.success, true)
    assert.deepEqual(payload2.dns.ipv4.addresses, ['164.100.166.100'])
    assert.equal(payload2.dns.ipv6.success, false)
    assert.equal(payload2.dns.ipv6.error.category, 'timeout')
    assert.equal(payload2.dns.ipv6.error.code, 'ETIMEDOUT')
  })

  it('reports DNS, connection, and timeout failures safely without crashing', async () => {
    const token = 'diag-token-errors-002'
    const fakeDns = {
      resolve4: async () => {
        const err = new Error('getaddrinfo ENOTFOUND api.data.gov.in')
        err.code = 'ENOTFOUND'
        err.syscall = 'getaddrinfo'
        err.errno = -3008
        throw err
      },
      resolve6: async () => ['2001:db8::1'],
    }
    const fakeFetch = async (url) => {
      if (url === 'https://api.data.gov.in/') {
        const cause = new Error('connect EHOSTUNREACH 164.100.166.100:443')
        cause.code = 'EHOSTUNREACH'
        cause.syscall = 'connect'
        cause.errno = -113
        const err = new TypeError('fetch failed')
        err.cause = cause
        throw err
      }
      const abortErr = new Error('The operation was aborted')
      abortErr.name = 'AbortError'
      throw abortErr
    }

    const app = createApp({
      diagnosticToken: token,
      diagnosticDns: fakeDns,
      diagnosticFetch: fakeFetch,
    })

    const res = await dispatchExpress(app, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': token },
    })

    assert.equal(res.status, 200)
    const payload = JSON.parse(res.body)
    assert.equal(payload.dns.ipv4.success, false)
    assert.equal(payload.dns.ipv4.error.category, 'dns')
    assert.equal(payload.dns.ipv4.error.code, 'ENOTFOUND')

    assert.equal(payload.hostCheck.success, false)
    assert.equal(payload.hostCheck.status, null)
    assert.equal(payload.hostCheck.error.category, 'network_unreachable')
    assert.equal(payload.hostCheck.error.name, 'TypeError')
    assert.equal(payload.hostCheck.error.causeCode, 'EHOSTUNREACH')
    assert.equal(payload.hostCheck.error.causeSyscall, 'connect')
    assert.equal(payload.hostCheck.error.causeErrno, -113)

    assert.equal(payload.resourceCheck.success, false)
    assert.equal(payload.resourceCheck.status, null)
    assert.equal(payload.resourceCheck.error.category, 'timeout')
    assert.equal(payload.resourceCheck.error.name, 'AbortError')
  })

  it('reports independent example.com and google.com connectivity, connection refusal, and timeout errors', async () => {
    const token = 'diag-token-external-probes-004'
    const fakeDns = {
      resolve4: async () => ['164.100.61.198'],
      resolve6: async () => {
        const err = new Error('queryAaaa ENODATA api.data.gov.in')
        err.code = 'ENODATA'
        throw err
      },
    }
    const fakeFetch = async (url) => {
      if (url === 'https://example.com/') {
        const cause = new Error('connect ECONNREFUSED 93.184.216.34:443')
        cause.code = 'ECONNREFUSED'
        cause.syscall = 'connect'
        cause.errno = -111
        const err = new TypeError('fetch failed')
        err.cause = cause
        throw err
      }
      if (url === 'https://www.google.com/') {
        const abortErr = new Error('The operation was aborted')
        abortErr.name = 'AbortError'
        throw abortErr
      }
      return { status: 200 }
    }

    const app = createApp({
      diagnosticToken: token,
      diagnosticDns: fakeDns,
      diagnosticFetch: fakeFetch,
    })

    const res = await dispatchExpress(app, {
      url: '/api/diagnostics/cpcb-network',
      headers: { 'x-airwise-diagnostic-token': token },
    })

    assert.equal(res.status, 200)
    const payload = JSON.parse(res.body)
    assert.equal(payload.hostCheck.success, true)
    assert.equal(payload.resourceCheck.success, true)

    assert.equal(payload.exampleCheck.success, false)
    assert.equal(payload.exampleCheck.status, null)
    assert.equal(payload.exampleCheck.error.category, 'connection_refused')
    assert.equal(payload.exampleCheck.error.causeCode, 'ECONNREFUSED')
    assert.equal(payload.exampleCheck.error.causeSyscall, 'connect')
    assert.equal(payload.exampleCheck.error.causeErrno, -111)

    assert.equal(payload.googleCheck.success, false)
    assert.equal(payload.googleCheck.status, null)
    assert.equal(payload.googleCheck.error.category, 'timeout')
    assert.equal(payload.googleCheck.error.name, 'AbortError')
  })
})
