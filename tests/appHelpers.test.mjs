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
  formatLocationNotice,
  getCpcbUnavailableMessage,
  getPollutantSeverity,
} from '../src/data/appHelpers.js'

test('appHelpers', async (t) => {
  await t.test('aqiStatus classifies all US EPA AQI boundaries accurately in EN and HI', () => {
    for (const invalid of [null, undefined, Number.NaN, Infinity, -Infinity]) {
      assert.deepEqual(aqiStatus(invalid, 'en'), {
        label: 'Unavailable',
        tone: 'muted',
        advice: 'Current air quality data could not be loaded.',
      })
      assert.deepEqual(aqiStatus(invalid, 'hi'), {
        label: 'डेटा अनुपलब्ध',
        tone: 'muted',
        advice: 'वर्तमान वायु गुणवत्ता डेटा लोड नहीं हो सका।',
      })
    }

    const boundaries = [
      [-1, 'good', 'Good', 'Air quality is satisfactory.', 'अच्छी', 'हवा की गुणवत्ता संतोषजनक है।'],
      [0, 'good', 'Good', 'Air quality is satisfactory.', 'अच्छी', 'हवा की गुणवत्ता संतोषजनक है।'],
      [49.9, 'good', 'Good', 'Air quality is satisfactory.', 'अच्छी', 'हवा की गुणवत्ता संतोषजनक है।'],
      [50, 'good', 'Good', 'Air quality is satisfactory.', 'अच्छी', 'हवा की गुणवत्ता संतोषजनक है।'],
      [50.1, 'moderate', 'Moderate', 'Sensitive people should take care.', 'सामान्य', 'संवेदनशील लोगों को सावधानी बरतनी चाहिए।'],
      [99.9, 'moderate', 'Moderate', 'Sensitive people should take care.', 'सामान्य', 'संवेदनशील लोगों को सावधानी बरतनी चाहिए।'],
      [100, 'moderate', 'Moderate', 'Sensitive people should take care.', 'सामान्य', 'संवेदनशील लोगों को सावधानी बरतनी चाहिए।'],
      [100.1, 'sensitive', 'Unhealthy for Sensitive', 'Reduce prolonged outdoor exertion.', 'संवेदनशील के लिए अस्वस्थ', 'लंबी बाहरी गतिविधि कम करें।'],
      [149.9, 'sensitive', 'Unhealthy for Sensitive', 'Reduce prolonged outdoor exertion.', 'संवेदनशील के लिए अस्वस्थ', 'लंबी बाहरी गतिविधि कम करें।'],
      [150, 'sensitive', 'Unhealthy for Sensitive', 'Reduce prolonged outdoor exertion.', 'संवेदनशील के लिए अस्वस्थ', 'लंबी बाहरी गतिविधि कम करें।'],
      [150.1, 'unhealthy', 'Unhealthy', 'Limit outdoor time where possible.', 'अस्वस्थ', 'जहां संभव हो बाहर का समय कम करें।'],
      [199.9, 'unhealthy', 'Unhealthy', 'Limit outdoor time where possible.', 'अस्वस्थ', 'जहां संभव हो बाहर का समय कम करें।'],
      [200, 'unhealthy', 'Unhealthy', 'Limit outdoor time where possible.', 'अस्वस्थ', 'जहां संभव हो बाहर का समय कम करें।'],
      [200.1, 'very', 'Very Unhealthy', 'Avoid outdoor activity.', 'बहुत अस्वस्थ', 'बाहरी गतिविधि से बचें।'],
      [299.9, 'very', 'Very Unhealthy', 'Avoid outdoor activity.', 'बहुत अस्वस्थ', 'बाहरी गतिविधि से बचें।'],
      [300, 'very', 'Very Unhealthy', 'Avoid outdoor activity.', 'बहुत अस्वस्थ', 'बाहरी गतिविधि से बचें।'],
      [300.1, 'hazardous', 'Hazardous', 'Stay indoors and keep air clean.', 'खतरनाक', 'घर के अंदर रहें और हवा साफ रखें।'],
      [301, 'hazardous', 'Hazardous', 'Stay indoors and keep air clean.', 'खतरनाक', 'घर के अंदर रहें और हवा साफ रखें।'],
    ]

    for (const [val, expectedTone, enLabel, enAdvice, hiLabel, hiAdvice] of boundaries) {
      assert.deepEqual(aqiStatus(val, 'en'), { label: enLabel, tone: expectedTone, advice: enAdvice }, `EN mismatch at AQI ${val}`)
      assert.deepEqual(aqiStatus(val, 'hi'), { label: hiLabel, tone: expectedTone, advice: hiAdvice }, `HI mismatch at AQI ${val}`)
    }
  })

  await t.test('getPollutantSeverity handles breakpoints, unknown/prototype keys, and non-finite inputs', () => {
    for (const invalid of [null, undefined, Number.NaN, Infinity, -Infinity]) {
      assert.deepEqual(getPollutantSeverity('pm25', invalid, 'en'), { label: 'N/A', tone: 'muted' })
      assert.deepEqual(getPollutantSeverity('co', invalid, 'hi'), { label: 'अनुपलब्ध', tone: 'muted' })
    }

    const pollutantMatrix = [
      ['pm25', 12, 35.4, 55.4],
      ['pm10', 54, 154, 254],
      ['o3', 100, 160, 200],
      ['no2', 40, 100, 200],
      ['co', 4.4, 9.4, 12.4],
      ['so2', 40, 120, 250],
    ]

    for (const [type, b1, b2, b3] of pollutantMatrix) {
      assert.deepEqual(getPollutantSeverity(type, -1, 'en'), { label: 'Good', tone: 'good' }, `${type} negative`)
      assert.deepEqual(getPollutantSeverity(type, 0, 'en'), { label: 'Good', tone: 'good' }, `${type} zero`)
      assert.deepEqual(getPollutantSeverity(type, b1 - 0.1, 'en'), { label: 'Good', tone: 'good' }, `${type} below b1`)
      assert.deepEqual(getPollutantSeverity(type, b1, 'en'), { label: 'Good', tone: 'good' }, `${type} at b1`)
      assert.deepEqual(getPollutantSeverity(type, b1 + 0.1, 'en'), { label: 'Moderate', tone: 'moderate' }, `${type} above b1`)
      assert.deepEqual(getPollutantSeverity(type, b2 - 0.1, 'en'), { label: 'Moderate', tone: 'moderate' }, `${type} below b2`)
      assert.deepEqual(getPollutantSeverity(type, b2, 'en'), { label: 'Moderate', tone: 'moderate' }, `${type} at b2`)
      assert.deepEqual(getPollutantSeverity(type, b2 + 0.1, 'en'), { label: 'Elevated', tone: 'high' }, `${type} above b2`)
      assert.deepEqual(getPollutantSeverity(type, b3 - 0.1, 'en'), { label: 'Elevated', tone: 'high' }, `${type} below b3`)
      assert.deepEqual(getPollutantSeverity(type, b3, 'en'), { label: 'Elevated', tone: 'high' }, `${type} at b3`)
      assert.deepEqual(getPollutantSeverity(type, b3 + 0.1, 'en'), { label: 'High', tone: 'high' }, `${type} above b3`)
      assert.deepEqual(getPollutantSeverity(type, b3 + 0.1, 'hi'), { label: 'उच्च', tone: 'high' }, `${type} above b3 HI`)
    }

    for (const unknownType of ['unknown', 'toString', 'constructor', '__proto__', 123, null, {}]) {
      assert.deepEqual(getPollutantSeverity(unknownType, 10, 'en'), { label: 'Moderate', tone: 'moderate' }, `EN fallback for ${String(unknownType)}`)
      assert.deepEqual(getPollutantSeverity(unknownType, 10, 'hi'), { label: 'सामान्य', tone: 'moderate' }, `HI fallback for ${String(unknownType)}`)
    }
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
    assert.match(getCpcbUnavailableMessage({ errorCode: 'BACKEND_UNREACHABLE' }, 'en'), /local CPCB backend/)
    assert.match(getCpcbUnavailableMessage({ errorCode: 'BACKEND_UNREACHABLE' }, 'hi'), /स्थानीय CPCB बैकएंड/)
    assert.match(getCpcbUnavailableMessage({ errorCode: 'NETWORK_ERROR' }, 'en'), /official CPCB data service/)
    assert.match(getCpcbUnavailableMessage({ errorCode: 'NETWORK_ERROR' }, 'hi'), /आधिकारिक CPCB डेटा सेवा/)
    assert.match(getCpcbUnavailableMessage({}, 'en'), /temporarily unavailable/)
  })

  await t.test('formatAssistantText strips markdown headings, bold, and bullet asterisks', () => {
    const input = '## Heading\n**Stay indoors** today.\n* Run HEPA filter\n* Keep windows shut'
    const formatted = formatAssistantText(input)
    assert.equal(formatted, 'Heading\nStay indoors today.\n• Run HEPA filter\n• Keep windows shut')
  })

  await t.test('formatLocationNotice re-localizes structured codes cleanly in EN and HI', () => {
    assert.equal(formatLocationNotice(null, 'en'), '')
    assert.match(formatLocationNotice({ code: 'STALE_REFRESH' }, 'en'), /Live refresh failed/)
    assert.match(formatLocationNotice({ code: 'STALE_REFRESH' }, 'hi'), /लाइव रिफ्रेश विफल/)
    assert.match(formatLocationNotice({ code: 'LOAD_FAILED', city: 'Pune' }, 'en'), /Pune/)
    assert.match(formatLocationNotice({ code: 'SEARCH_NOT_FOUND', query: 'Xyz' }, 'hi'), /Xyz/)
  })
})
