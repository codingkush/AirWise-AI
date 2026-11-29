import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchBackendHealth,
  fetchCpcbReading,
  fetchOpenMeteoAir,
  geocodeCity,
} from '../src/data/airApi.js'

test('airApi', async (t) => {
  await t.test('fetchCpcbReading builds expected URL, forwards signal, and returns parsed payload on success', async () => {
    const controller = new AbortController()
    let seenUrl = ''
    let seenSignal = null
    const mockFetch = async (url, init) => {
      seenUrl = url
      seenSignal = init?.signal
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ available: true, station: { name: 'ITO' }, pollutants: { pm25: 120 } }),
      }
    }

    const res = await fetchCpcbReading({
      latitude: 28.6139,
      longitude: 77.209,
      city: 'New Delhi',
      country: 'India',
      signal: controller.signal,
      fetchImpl: mockFetch,
    })

    assert.equal(seenUrl, '/api/cpcb?lat=28.6139&lon=77.209&city=New+Delhi&country=India')
    assert.equal(seenSignal, controller.signal)
    assert.equal(res.available, true)
    assert.equal(res.station.name, 'ITO')
  })

  await t.test('fetchCpcbReading maps HTTP 502/503/504, network error, AbortError, and invalid payloads', async () => {
    for (const status of [502, 503, 504]) {
      const proxyDown = await fetchCpcbReading({
        latitude: 28.6,
        longitude: 77.2,
        fetchImpl: async () => ({ ok: false, status, text: async () => '' }),
      })
      assert.equal(proxyDown.available, false)
      assert.equal(proxyDown.errorCode, 'BACKEND_UNREACHABLE')
    }

    const upstreamErr = await fetchCpcbReading({
      latitude: 28.6,
      longitude: 77.2,
      fetchImpl: async () => ({
        ok: false,
        status: 503,
        text: async () => JSON.stringify({ errorCode: 'NETWORK_ERROR', reason: 'Upstream unreachable' }),
      }),
    })
    assert.equal(upstreamErr.errorCode, 'NETWORK_ERROR')

    const malformedJson = await fetchCpcbReading({
      latitude: 28.6,
      longitude: 77.2,
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{bad json' }),
    })
    assert.equal(malformedJson.errorCode, 'INVALID_RESPONSE')

    const missingAvailable = await fetchCpcbReading({
      latitude: 28.6,
      longitude: 77.2,
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ station: {} }) }),
    })
    assert.equal(missingAvailable.errorCode, 'INVALID_RESPONSE')

    const netFail = await fetchCpcbReading({
      latitude: 28.6,
      longitude: 77.2,
      fetchImpl: async () => { throw new TypeError('Failed to fetch') },
    })
    assert.equal(netFail.errorCode, 'BACKEND_UNREACHABLE')

    const aborted = await fetchCpcbReading({
      latitude: 28.6,
      longitude: 77.2,
      fetchImpl: async () => {
        const err = new Error('Aborted')
        err.name = 'AbortError'
        throw err
      },
    })
    assert.equal(aborted.errorCode, 'TIMEOUT')
  })

  await t.test('fetchOpenMeteoAir builds exact URL, converts CO /1000, pairs and slices forecast, and handles errors', async () => {
    const controller = new AbortController()
    let seenUrl = ''
    let seenSignal = null
    const mockFetch = async (url, init) => {
      seenUrl = url
      seenSignal = init?.signal
      return {
        ok: true,
        status: 200,
        json: async () => ({
          current: {
            us_aqi: 184.6,
            pm2_5: 92.4,
            pm10: 140.2,
            ozone: 42.1,
            nitrogen_dioxide: 31.8,
            carbon_monoxide: 1450,
            sulphur_dioxide: 12.3,
            time: '2026-11-30T10:00',
          },
          current_units: { pm2_5: 'µg/m³' },
          hourly: {
            time: [
              '2026-11-30T09:00',
              '2026-11-30T10:00',
              '2026-11-30T11:00',
              '2026-11-30T12:00',
              '2026-11-30T13:00',
              '2026-11-30T14:00',
              '2026-11-30T15:00',
              '2026-11-30T16:00',
              '2026-11-30T17:00',
            ],
            us_aqi: [170, 185, 190, 195, 200, 205, 210, 215, 220],
          },
        }),
      }
    }

    const { nextAir, nextForecast, nextAqi } = await fetchOpenMeteoAir(
      { city: 'New Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
      { signal: controller.signal, fetchImpl: mockFetch },
    )

    assert.match(seenUrl, /^https:\/\/air-quality-api\.open-meteo\.com\/v1\/air-quality\?/)
    assert.match(seenUrl, /forecast_hours=12/)
    assert.match(seenUrl, /timezone=auto/)
    assert.equal(seenSignal, controller.signal)
    assert.equal(nextAqi, 185)
    assert.equal(nextAir.co, 1.4)
    assert.equal(nextAir.pm25, 92)
    assert.equal(nextForecast.length, 7)
    assert.equal(nextForecast[0].time, '2026-11-30T10:00')
    assert.equal(nextForecast[6].time, '2026-11-30T16:00')

    await assert.rejects(
      () => fetchOpenMeteoAir({ latitude: 28.6, longitude: 77.2 }, { fetchImpl: async () => ({ ok: false, status: 500 }) }),
      /HTTP 500/,
    )
    await assert.rejects(
      () => fetchOpenMeteoAir({ latitude: 28.6, longitude: 77.2 }, { fetchImpl: async () => ({ ok: true, json: async () => ({}) }) }),
      /missing current readings/,
    )
  })

  await t.test('fetchBackendHealth and geocodeCity handle success, not-found, failure, and abort signal', async () => {
    const controller = new AbortController()
    let healthSignal = null
    const ok = await fetchBackendHealth({
      signal: controller.signal,
      fetchImpl: async (url, init) => {
        assert.equal(url, '/api/health')
        healthSignal = init?.signal
        return { ok: true, json: async () => ({ status: 'ok' }) }
      },
    })
    assert.equal(ok, true)
    assert.equal(healthSignal, controller.signal)

    await assert.rejects(
      () => fetchBackendHealth({ fetchImpl: async () => ({ ok: false, status: 503 }) }),
      /HTTP 503/,
    )
    await assert.rejects(
      () => fetchBackendHealth({ fetchImpl: async () => ({ ok: true, json: async () => ({ status: 'down' }) }) }),
      /Backend not ready/,
    )

    let geoUrl = ''
    const found = await geocodeCity('Mumbai', {
      signal: controller.signal,
      fetchImpl: async (url) => {
        geoUrl = url
        return {
          ok: true,
          json: async () => ({
            results: [{ name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.07, longitude: 72.87 }],
          }),
        }
      },
    })
    assert.equal(geoUrl, 'https://geocoding-api.open-meteo.com/v1/search?name=Mumbai&count=1&language=en&format=json')
    assert.deepEqual(found, { city: 'Mumbai', country: 'Maharashtra, India', latitude: 19.07, longitude: 72.87 })

    const notFound = await geocodeCity('Nowhere', {
      fetchImpl: async () => ({ ok: true, json: async () => ({ results: [] }) }),
    })
    assert.equal(notFound, null)

    await assert.rejects(
      () => geocodeCity('Mumbai', { fetchImpl: async () => ({ ok: false, status: 502 }) }),
      /Geocoding service unavailable/,
    )
  })
})
