import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  EXERCISE_ACTIVITIES,
  TRANSPORT_MODES,
  findCleanerForecastWindow,
  getExerciseGuidance,
  getTransportModeComparison,
} from '../src/data/smartChoice.js'

describe('Smart Choice transport & exercise comparison', () => {
  it('supports all 6 transport modes and scales illustrative travel time with distance for every mode including Bus and Metro', () => {
    assert.deepEqual(
      TRANSPORT_MODES.map((m) => m.id),
      ['car', 'bus', 'metro', 'motorbike', 'cycling', 'walking'],
    )

    for (const mode of TRANSPORT_MODES) {
      const d3 = getTransportModeComparison(mode.id, 3, { aqi: 180 }, 'en')
      const d8 = getTransportModeComparison(mode.id, 8, { aqi: 180 }, 'en')
      const d15 = getTransportModeComparison(mode.id, 15, { aqi: 180 }, 'en')
      assert.ok(d3.travelTime.includes('min (est.)'))
      assert.ok(d3.minMinutes < d8.minMinutes && d8.minMinutes < d15.minMinutes, `${mode.id} minMinutes must increase with distance`)
      assert.ok(d3.maxMinutes < d8.maxMinutes && d8.maxMinutes < d15.maxMinutes, `${mode.id} maxMinutes must increase with distance`)
      assert.notEqual(d3.travelTime, d8.travelTime)
      assert.notEqual(d8.travelTime, d15.travelTime)
      assert.ok(d8.speedAssumption.includes('km/h'))
    }

    const walk3 = getTransportModeComparison('walking', 3, { aqi: 180 }, 'en')
    const walk15 = getTransportModeComparison('walking', 15, { aqi: 180 }, 'en')
    assert.ok(walk3.prosCons.includes('3 km'))
    assert.ok(walk15.prosCons.includes('15 km'))

    const walkingHi = getTransportModeComparison('walking', 8, { aqi: 180 }, 'hi')
    assert.equal(walkingHi.label, 'पैदल')
    assert.ok(walkingHi.traffic.length > 0 && walkingHi.breathing.length > 0)
  })

  it('provides all 5 exercise activities and finds the cleanest forecast window without inventing numbers', () => {
    assert.deepEqual(
      EXERCISE_ACTIVITIES.map((a) => a.id),
      ['walking', 'running', 'cycling', 'indoor_workout', 'yoga'],
    )

    const forecast = [
      { time: '6 PM', aqi: 195 },
      { time: '9 PM', aqi: 160 },
      { time: '6 AM', aqi: 112 },
    ]
    const win = findCleanerForecastWindow(forecast, 'en')
    assert.equal(win.available, true)
    assert.equal(win.time, '6 AM')
    assert.equal(win.aqi, 112)

    const missingWin = findCleanerForecastWindow([], 'en')
    assert.equal(missingWin.available, false)

    const runningHigh = getExerciseGuidance({
      activityId: 'running',
      air: { aqi: 185 },
      cpcb: null,
      forecast,
      language: 'en',
    })
    assert.equal(runningHigh.preferIndoor, true)
    assert.ok(runningHigh.indoorAirNote.toLowerCase().includes('indoor air'))
    assert.ok(runningHigh.sourceNote.includes('Open-Meteo CAMS'))
  })
})
