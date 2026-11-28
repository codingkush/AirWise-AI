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
    assert.ok(limitedA.headers['retry-after'])

    // Client B has an independent bucket and still gets 200
    assert.equal((await hitCpcb('198.51.100.25')).status, 200)

    // Spoofed leftmost X-Forwarded-For hop cannot bypass trust proxy: 1 (rightmost proxy hop is used)
    assert.equal((await hitCpcb('10.0.0.1, 203.0.113.10')).status, 429)
  })
})
