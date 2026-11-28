import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_HOUSEHOLD_MEMBERS,
  normalizeHealthSensitivities,
  localizeValue,
  localizeRoutine,
  buildPersonalizedActionPlan,
} from '../src/data/actionEngine.js'
import { buildForecastChartModel } from '../src/data/forecastHelpers.js'

describe('actionEngine & forecastHelpers', () => {
  it('normalizes health sensitivities with exclusive options', () => {
    assert.deepEqual(normalizeHealthSensitivities(['asthma', 'none']), ['none'])
    assert.deepEqual(normalizeHealthSensitivities(['asthma', 'prefer_not_to_say']), ['prefer_not_to_say'])
    assert.deepEqual(normalizeHealthSensitivities(['asthma', 'asthma', 'invalid']), ['asthma'])
  })

  it('localizes known household values and preserves custom user text', () => {
    assert.equal(localizeValue('Mother', true), 'माँ')
    assert.equal(localizeRoutine('Office commute · Outdoor exercise', true), 'ऑफिस यात्रा · बाहरी व्यायाम')
    assert.equal(localizeRoutine('Office commute · Morning yoga', true), 'ऑफिस यात्रा · Morning yoga')
    assert.equal(localizeValue('Custom Member', true), 'Custom Member')
  })

  it('builds 3 personalized actions for high and good AQI in EN and HI', () => {
    const highEn = buildPersonalizedActionPlan({
      member: DEFAULT_HOUSEHOLD_MEMBERS[1],
      homeAssessment: { cookingFuel: 'Gas', exhaust: 'Window fan' },
      preferences: {},
      air: { aqi: 235, pm25: 185 },
      forecast: [
        { time: '2026-11-28T10:00:00Z', aqi: 235 },
        { time: '2026-11-28T13:00:00Z', aqi: 210 },
      ],
      dataStatus: 'live',
      language: 'en',
    })
    assert.equal(highEn.length, 3)
    assert.equal(highEn[0].priority, 'high')
    assert.ok(highEn[0].title && highEn[0].what && highEn[0].why && highEn[0].when)

    const goodHi = buildPersonalizedActionPlan({
      member: DEFAULT_HOUSEHOLD_MEMBERS[0],
      homeAssessment: {},
      preferences: {},
      air: { aqi: 35, pm25: 9 },
      forecast: [],
      dataStatus: 'live',
      language: 'hi',
    })
    assert.equal(goodHi.length, 3)
    assert.match(goodHi[0].title, /[\u0900-\u097F]/)
  })

  it('builds valid and missing/partial forecast chart models without NaN coords', () => {
    const getAqiStatus = (aqi) => ({ label: aqi <= 50 ? 'Good' : 'Unhealthy' })
    const valid = buildForecastChartModel({
      forecast: [
        { time: '2026-11-28T10:00:00Z', aqi: 180 },
        { time: '2026-11-28T11:00:00Z', aqi: 210 },
        { time: '2026-11-28T12:00:00Z', aqi: 195 },
      ],
      currentAqi: 180,
      language: 'en',
      getAqiStatus,
    })
    assert.equal(valid.coords.length, 3)
    assert.ok(valid.segments.length >= 1)
    assert.equal(valid.coords.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y)), true)

    const empty = buildForecastChartModel({
      forecast: [],
      currentAqi: null,
      language: 'hi',
      getAqiStatus,
    })
    assert.equal(empty.coords.length, 0)
    assert.equal(empty.segments.length, 0)
    assert.match(empty.accessibleSummary, /[\u0900-\u097F]/)
  })
})
