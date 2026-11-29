import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_LOCATION,
  DEMO_HOME_ASSESSMENT,
  DEMO_HOUSEHOLD_MEMBERS,
  DEMO_PREFERENCES,
  aqiStatus,
  createEmptyAir,
  formatAssistantText,
  getCpcbUnavailableMessage,
  getPollutantSeverity,
} from '../src/data/appHelpers.js'

test('appHelpers', async (t) => {
  await t.test('aqiStatus classifies all US EPA AQI boundaries accurately in EN and HI', () => {
    assert.equal(aqiStatus(null, 'en').tone, 'muted')
    assert.equal(aqiStatus(Number.NaN, 'hi').tone, 'muted')

    const boundariesEn = [
      [0, 'good'],
      [50, 'good'],
      [51, 'moderate'],
      [100, 'moderate'],
      [101, 'sensitive'],
      [150, 'sensitive'],
      [151, 'unhealthy'],
      [200, 'unhealthy'],
      [201, 'very'],
      [300, 'very'],
      [301, 'hazardous'],
    ]

    for (const [val, expectedTone] of boundariesEn) {
      const en = aqiStatus(val, 'en')
      const hi = aqiStatus(val, 'hi')
      assert.equal(en.tone, expectedTone, `EN tone mismatch at AQI ${val}`)
      assert.equal(hi.tone, expectedTone, `HI tone mismatch at AQI ${val}`)
      assert.ok(en.label && en.advice)
      assert.ok(hi.label && hi.advice)
    }
  })

  await t.test('getPollutantSeverity handles breakpoints, unknown pollutants, and non-finite inputs', () => {
    assert.equal(getPollutantSeverity('pm25', null, 'en').tone, 'muted')
    assert.equal(getPollutantSeverity('pm25', 12, 'en').tone, 'good')
    assert.equal(getPollutantSeverity('pm25', 12.1, 'en').tone, 'moderate')
    assert.equal(getPollutantSeverity('pm25', 35.4, 'en').tone, 'moderate')
    assert.equal(getPollutantSeverity('pm25', 35.5, 'en').label, 'Elevated')
    assert.equal(getPollutantSeverity('pm25', 55.5, 'en').label, 'High')

    assert.equal(getPollutantSeverity('co', 4.4, 'hi').tone, 'good')
    assert.equal(getPollutantSeverity('co', 9.4, 'hi').tone, 'moderate')
    assert.equal(getPollutantSeverity('co', 12.5, 'hi').tone, 'high')
    assert.equal(getPollutantSeverity('unknown', 10, 'en').tone, 'moderate')
  })

  await t.test('createEmptyAir and demo constants preserve expected shapes', () => {
    const empty = createEmptyAir(DEFAULT_LOCATION)
    assert.equal(empty.city, 'New Delhi')
    assert.equal(empty.aqi, null)
    assert.equal(empty.pm25, null)
    assert.deepEqual(empty.units, {})
    assert.equal(DEMO_HOUSEHOLD_MEMBERS.length, 4)
    assert.equal(DEMO_PREFERENCES.budget, 'Low cost')
    assert.equal(DEMO_HOME_ASSESSMENT.completed, true)
  })

  await t.test('getCpcbUnavailableMessage maps error codes in EN and HI', () => {
    assert.match(getCpcbUnavailableMessage({ errorCode: 'NO_NEARBY_STATION' }, 'en'), /50 km/)
    assert.match(getCpcbUnavailableMessage({ errorCode: 'OUTSIDE_INDIA' }, 'hi'), /भारत/)
    assert.match(getCpcbUnavailableMessage({ errorCode: 'TIMEOUT' }, 'en'), /timed out/)
    assert.match(getCpcbUnavailableMessage({ errorCode: 'BACKEND_UNREACHABLE' }, 'en'), /backend/)
    assert.match(getCpcbUnavailableMessage({}, 'en'), /temporarily unavailable/)
  })

  await t.test('formatAssistantText strips markdown headings, bold, and bullet asterisks', () => {
    const input = '## Heading\n**Stay indoors** today.\n* Run HEPA filter\n* Keep windows shut'
    const formatted = formatAssistantText(input)
    assert.equal(formatted, 'Heading\nStay indoors today.\n• Run HEPA filter\n• Keep windows shut')
  })
})
