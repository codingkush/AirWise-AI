import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough, Readable } from 'node:stream'
import { createApp } from '../server.mjs'

function dispatchExpress(app, { method = 'GET', url = '/', headers = {}, rawBody = null }) {
  return new Promise((resolve) => {
    const req = new Readable({ read() {} })
    req.method = method
    req.url = url
    req.originalUrl = url
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
    )
    req.socket = Object.assign(new PassThrough(), { remoteAddress: '127.0.0.1' })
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
    if (rawBody !== null) {
      req.push(Buffer.from(rawBody, 'utf8'))
      req.push(null)
    }
  })
}

describe('server rate-limit proxy handling', () => {
  it('isolates rate-limit buckets by client IP behind 1 trusted reverse-proxy hop', async () => {
    const app = createApp({ assistantMax: 2, cpcbMax: 2 })
    assert.equal(app.get('trust proxy'), 1)

    const hitCpcb = (forwardedFor) =>
      dispatchExpress(app, {
        url: '/api/cpcb?lat=51.5&lon=-0.12',
        headers: forwardedFor ? { 'x-forwarded-for': forwardedFor } : {},
      })

    // Client A hits limit after 2 requests (3rd returns 429)
    assert.equal((await hitCpcb('203.0.113.10')).status, 200)
    assert.equal((await hitCpcb('203.0.113.10')).status, 200)
    const limitedA = await hitCpcb('203.0.113.10')
    assert.equal(limitedA.status, 429)
    assert.equal(JSON.parse(limitedA.body).errorCode, 'RATE_LIMITED')
    const retryAfter = Number(limitedA.headers['retry-after'])
    assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1 && retryAfter <= 60, `unexpected Retry-After: ${limitedA.headers['retry-after']}`)

    // Client B has an independent bucket and still gets 200
    assert.equal((await hitCpcb('198.51.100.25')).status, 200)

    // Spoofed leftmost X-Forwarded-For hop cannot bypass trust proxy: 1 (rightmost proxy hop is used)
    assert.equal((await hitCpcb('10.0.0.1, 203.0.113.10')).status, 429)
  })

  it('sets HTTP security headers and validates invalid coords, 404, malformed JSON, and 413 payloads', async () => {
    const app = createApp({ assistantMax: 10, cpcbMax: 10 })
    assert.equal(app.get('x-powered-by'), false)

    const invalidCoords = await dispatchExpress(app, { url: '/api/cpcb?lat=999&lon=0' })
    assert.equal(invalidCoords.status, 400)
    assert.equal(JSON.parse(invalidCoords.body).errorCode, 'INVALID_COORDS')
    assert.equal(invalidCoords.headers['x-content-type-options'], 'nosniff')
    assert.equal(invalidCoords.headers['x-frame-options'], 'DENY')
    assert.equal(invalidCoords.headers['referrer-policy'], 'strict-origin-when-cross-origin')
    assert.match(invalidCoords.headers['permissions-policy'], /geolocation=\(self\)/)

    const notFound = await dispatchExpress(app, { url: '/api/nope' })
    assert.equal(notFound.status, 404)

    const badJson = await dispatchExpress(app, {
      method: 'POST',
      url: '/api/assistant',
      headers: { 'content-type': 'application/json', 'content-length': '11' },
      rawBody: '{not-json!!',
    })
    assert.equal(badJson.status, 400)
    assert.match(JSON.parse(badJson.body).error, /Invalid JSON/)

    const huge = JSON.stringify({ message: 'x'.repeat(35_000) })
    const tooLarge = await dispatchExpress(app, {
      method: 'POST',
      url: '/api/assistant',
      headers: { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(huge)) },
      rawBody: huge,
    })
    assert.equal(tooLarge.status, 413)

    const city64 = 'A'.repeat(64)
    const resCity64 = await dispatchExpress(app, { url: `/api/cpcb?lat=51.5&lon=-0.12&city=${city64}` })
    assert.equal(resCity64.status, 200)
    assert.equal(JSON.parse(resCity64.body).errorCode, 'OUTSIDE_INDIA')

    const city120 = 'B'.repeat(120)
    const resCity120 = await dispatchExpress(app, { url: `/api/cpcb?lat=51.5&lon=-0.12&city=${city120}` })
    assert.equal(resCity120.status, 200)
    assert.equal(JSON.parse(resCity120.body).errorCode, 'OUTSIDE_INDIA')
  })
})
