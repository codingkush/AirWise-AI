import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  isWithinIndiaBounds,
  parseCpcbTimestamp,
  validatePollutantReading,
  calculateIndianNationalAqi,
  selectNearestCpcbStation,
  classifyCpcbError,
  classifyCpcbHttpStatus,
  fetchCpcbStation,
  clearCpcbCache,
  MAX_CACHE_ENTRIES,
  getCpcbCacheSize,
} from '../cpcbEngine.mjs'

describe('cpcbEngine', () => {
  it('validates India geographic bounds accurately', () => {
    assert.equal(isWithinIndiaBounds(28.61, 77.21), true) // Delhi
    assert.equal(isWithinIndiaBounds(19.07, 72.87), true) // Mumbai
    assert.equal(isWithinIndiaBounds(51.5, -0.12), false) // London
    assert.equal(isWithinIndiaBounds(NaN, 77.2), false)
  })

  it('parses CPCB IST timestamps and detects stale readings (> 6h)', () => {
    const nowMs = Date.parse('2026-11-28T12:00:00+05:30')
    const fresh = parseCpcbTimestamp('28-11-2026 10:00:00', nowMs)
    assert.equal(fresh.isStale, false)
    assert.ok(fresh.iso)

    const stale = parseCpcbTimestamp('28-11-2026 04:00:00', nowMs)
    assert.equal(stale.isStale, true)

    const invalid = parseCpcbTimestamp('not-a-date', nowMs)
    assert.equal(invalid.iso, null)
    assert.equal(invalid.isStale, true)
  })

  it('validates pollutant reading bounds and CO decimal precision', () => {
    const pm25 = validatePollutantReading('PM2.5', '152.6', '120', '180')
    assert.deepEqual(pm25, { key: 'pm25', avg: 153, min: 120, max: 180 })

    const co = validatePollutantReading('CO', '1.84', '1.0', '2.5')
    assert.deepEqual(co, { key: 'co', avg: 1.8, min: 1, max: 2.5 })

    assert.equal(validatePollutantReading('PM2.5', '-5', '0', '10'), null)
    assert.equal(validatePollutantReading('PM2.5', '9999', '0', '10'), null)
    assert.equal(validatePollutantReading('UNKNOWN', '10', '0', '20'), null)
  })

  it('enforces NAQI scientific prerequisites (16-24h capture, >=3 pollutants, particulate)', () => {
    const unverified = calculateIndianNationalAqi(
      { pm25: { avg: 120 }, no2: { avg: 50 }, so2: { avg: 20 } },
      { hasVerifiedAveragingPeriod: false },
    )
    assert.equal(unverified.valid, false)
    assert.equal(unverified.aqi, null)

    const tooFew = calculateIndianNationalAqi(
      { pm25: { avg: 120 }, no2: { avg: 50 } },
      { hasVerifiedAveragingPeriod: true },
    )
    assert.equal(tooFew.valid, false)

    const noParticulate = calculateIndianNationalAqi(
      { no2: { avg: 50 }, so2: { avg: 20 }, co: { avg: 1.5 } },
      { hasVerifiedAveragingPeriod: true },
    )
    assert.equal(noParticulate.valid, false)

    const valid = calculateIndianNationalAqi(
      { pm25: { avg: 120 }, no2: { avg: 50 }, so2: { avg: 20 } },
      { hasVerifiedAveragingPeriod: true },
    )
    assert.equal(valid.valid, true)
    assert.equal(valid.aqi, 300)
    assert.equal(valid.prominentPollutant, 'PM25')
  })

  it('selects nearest eligible station within 50 km and ignores distant stations', () => {
    const nowMs = Date.parse('2026-11-28T11:00:00+05:30')
    const records = [
      {
        station: 'Far Station',
        city: 'Jaipur',
        state: 'Rajasthan',
        latitude: 26.91,
        longitude: 75.78,
        last_update: '28-11-2026 10:00:00',
        pollutant_id: 'PM2.5',
        avg_value: '180',
      },
      {
        station: 'Near Station',
        city: 'Delhi',
        state: 'Delhi',
        latitude: 28.62,
        longitude: 77.22,
        last_update: '28-11-2026 10:00:00',
        pollutant_id: 'PM2.5',
        avg_value: '210',
      },
    ]
    const selected = selectNearestCpcbStation(records, 28.61, 77.21, nowMs)
    assert.equal(selected.available, true)
    assert.equal(selected.station.name, 'Near Station')
    assert.equal(selected.indianAqi.valid, false)
  })

  it('classifies upstream network/TLS/DNS/timeout/HTTP errors safely', () => {
    assert.equal(classifyCpcbError(Object.assign(new Error('abort'), { name: 'AbortError' })).category, 'timeout')
    assert.equal(
      classifyCpcbError(Object.assign(new TypeError('fetch failed'), { cause: { code: 'UND_ERR_CONNECT_TIMEOUT' } })).category,
      'timeout',
    )
    assert.equal(
      classifyCpcbError(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } })).category,
      'dns',
    )
    assert.equal(
      classifyCpcbError(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } })).category,
      'connection_reset',
    )
    assert.equal(classifyCpcbHttpStatus(401), 'authentication')
    assert.equal(classifyCpcbHttpStatus(429), 'rate_limit')
    assert.equal(classifyCpcbHttpStatus(503), 'upstream_http')
  })

  it('handles missing key, outside India, HTTP errors, and caching in fetchCpcbStation', async () => {
    clearCpcbCache()
    const noKey = await fetchCpcbStation({ lat: 28.61, lon: 77.21, city: 'Delhi', country: 'India' }, '')
    assert.equal(noKey.errorCode, 'MISSING_API_KEY')

    const outside = await fetchCpcbStation({ lat: 51.5, lon: -0.12, city: 'London', country: 'UK' }, 'test-key')
    assert.equal(outside.errorCode, 'OUTSIDE_INDIA')

    clearCpcbCache()
    const authErr = await fetchCpcbStation(
      { lat: 28.61, lon: 77.21, city: 'Delhi', country: 'India' },
      'bad-key',
      async () => ({ ok: false, status: 401 }),
    )
    assert.equal(authErr.errorCode, 'INVALID_API_KEY')
  })

  it('bounds responseCache size to MAX_CACHE_ENTRIES via eviction', async () => {
    clearCpcbCache()
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({ records: [] }),
    })
    for (let i = 0; i < MAX_CACHE_ENTRIES + 10; i += 1) {
      const lat = 20 + (i % 10) * 0.1
      const lon = 75 + Math.floor(i / 10) * 0.1
      await fetchCpcbStation({ lat, lon, city: `City${i}`, country: 'India' }, 'test-key', mockFetch)
    }
    assert.ok(getCpcbCacheSize() <= MAX_CACHE_ENTRIES)
    clearCpcbCache()
  })
})
