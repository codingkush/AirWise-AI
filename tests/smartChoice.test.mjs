import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  EXERCISE_ACTIVITIES,
  TRANSPORT_MODES,
  findCleanerForecastWindow,
  getExerciseGuidance,
  getTransportModeComparison,
  updateTransportModeSelection,
} from '../src/data/smartChoice.js'

describe('Smart Choice transport & exercise comparison', () => {
  it('supports all 6 transport modes and scales illustrative travel time with distance for every mode including Bus and Metro', () => {
    assert.deepEqual(
      TRANSPORT_MODES.map((m) => m.id),
      ['car', 'bus', 'metro', 'motorbike', 'cycling', 'walking'],
    )

    const englishComparisons = []
    const hindiComparisons = []
    for (const mode of TRANSPORT_MODES) {
      const d3 = getTransportModeComparison(mode.id, 3, { aqi: 180 }, 'en')
      const d8 = getTransportModeComparison(mode.id, 8, { aqi: 180 }, 'en')
      const d15 = getTransportModeComparison(mode.id, 15, { aqi: 180 }, 'en')
      englishComparisons.push(d8)
      const [minSpeed, maxSpeed] = mode.speedRangeKmh
      for (const [distance, result] of [[3, d3], [8, d8], [15, d15]]) {
        assert.equal(result.id, mode.id)
        assert.equal(result.label, mode.labelEn)
        assert.equal(result.minMinutes, Math.round((distance / maxSpeed) * 60 + mode.accessMin))
        assert.equal(result.maxMinutes, Math.round((distance / minSpeed) * 60 + mode.accessMin))
        assert.equal(result.speedAssumption, `Assumed ~${minSpeed}–${maxSpeed} km/h${mode.accessMin > 0 ? ` · +${mode.accessMin} min access/wait` : ''}`)
        assert.ok(result.exposure && result.traffic && result.breathing && result.prosCons)
      }
      assert.ok(d3.travelTime.includes('min (est.)'))
      assert.ok(d3.minMinutes < d8.minMinutes && d8.minMinutes < d15.minMinutes, `${mode.id} minMinutes must increase with distance`)
      assert.ok(d3.maxMinutes < d8.maxMinutes && d8.maxMinutes < d15.maxMinutes, `${mode.id} maxMinutes must increase with distance`)
      assert.notEqual(d3.travelTime, d8.travelTime)
      assert.notEqual(d8.travelTime, d15.travelTime)

      const localized = getTransportModeComparison(mode.id, 8, { aqi: 180 }, 'hi')
      hindiComparisons.push(localized)
      assert.equal(localized.label, mode.labelHi)
      assert.equal(localized.minMinutes, d8.minMinutes)
      assert.equal(localized.maxMinutes, d8.maxMinutes)
      assert.ok(localized.exposure && localized.traffic && localized.breathing && localized.prosCons)
    }
    for (const field of ['exposure', 'traffic', 'breathing', 'prosCons']) {
      assert.equal(new Set(englishComparisons.map((mode) => mode[field])).size, TRANSPORT_MODES.length)
      assert.equal(new Set(hindiComparisons.map((mode) => mode[field])).size, TRANSPORT_MODES.length)
    }

    const walk3 = getTransportModeComparison('walking', 3, { aqi: 180 }, 'en')
    const walk15 = getTransportModeComparison('walking', 15, { aqi: 180 }, 'en')
    assert.ok(walk3.prosCons.includes('3 km'))
    assert.ok(walk15.prosCons.includes('15 km'))

    const walkingHi = getTransportModeComparison('walking', 8, { aqi: 180 }, 'hi')
    assert.equal(walkingHi.label, 'पैदल')
    assert.ok(walkingHi.traffic.length > 0 && walkingHi.breathing.length > 0)
  })

  it('keeps Mode A and Mode B ordered and unique through repeated selections', () => {
    const select = (selection, column, mode) => updateTransportModeSelection(...selection, column, mode)

    let selection = ['metro', 'bus']
    selection = select(selection, 'a', 'car')
    assert.deepEqual(selection, ['car', 'bus'])
    selection = select(selection, 'b', 'cycling')
    assert.deepEqual(selection, ['car', 'cycling'])

    selection = ['metro', 'bus']
    selection = select(selection, 'a', 'bus')
    assert.deepEqual(selection, ['bus', 'metro'])
    selection = ['metro', 'bus']
    selection = select(selection, 'b', 'metro')
    assert.deepEqual(selection, ['bus', 'metro'])

    selection = ['car', 'walking']
    selection = select(selection, 'a', 'walking')
    assert.deepEqual(selection, ['walking', 'car'])
    selection = select(selection, 'b', 'cycling')
    assert.deepEqual(selection, ['walking', 'cycling'])
    selection = select(selection, 'a', 'bus')
    assert.deepEqual(selection, ['bus', 'cycling'])
    selection = select(selection, 'b', 'walking')
    assert.deepEqual(selection, ['bus', 'walking'])
    selection = select(selection, 'a', 'car')
    selection = select(selection, 'a', 'walking')
    selection = select(selection, 'a', 'car')
    assert.deepEqual(selection, ['car', 'walking'])

    const [modeA, modeB] = selection.map((modeId) => (
      getTransportModeComparison(modeId, 8, { aqi: 60 }, 'en')
    ))
    assert.deepEqual([modeA.id, modeB.id], selection)
    assert.deepEqual([modeA.label, modeB.label], ['Car', 'Walking'])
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
