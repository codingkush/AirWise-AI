import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  getLocalDateKey,
  getMemberCompletion,
  normalizeProgressStore,
  toggleMemberAction,
} from '../src/data/dailyProgress.js'

const SAMPLE_ACTIONS = [
  { id: 'act-1', signature: 'sig-1' },
  { id: 'act-2', signature: 'sig-2' },
  { id: 'act-3', signature: 'sig-3' },
]

describe('daily progress local-date reset and history', () => {
  it('formats local calendar YYYY-MM-DD without UTC midnight drift', () => {
    // Construct local date explicitly (2026-11-29 00:15 local)
    const localAfterMidnight = new Date(2026, 10, 29, 0, 15, 0)
    assert.equal(getLocalDateKey(localAfterMidnight), '2026-11-29')
  })

  it('migrates legacy v1 progress safely without fabricating history', () => {
    const legacy = { you: { 'sig-1': true, 'sig-2': false }, mother: [true, true, false] }
    const store = normalizeProgressStore(legacy, '2026-11-28')
    assert.equal(store.currentDate, '2026-11-28')
    assert.deepEqual(store.history, {})
    assert.deepEqual(getMemberCompletion(store, 'you', SAMPLE_ACTIONS, '2026-11-28'), [true, false, false])
    assert.deepEqual(getMemberCompletion(store, 'mother', SAMPLE_ACTIONS, '2026-11-28'), [true, true, false])
  })

  it('resets today checklist to 0% on a new local day while preserving yesterday in history', () => {
    let store = normalizeProgressStore(null, '2026-11-28')
    store = toggleMemberAction(store, 'you', SAMPLE_ACTIONS[0], SAMPLE_ACTIONS, false, '2026-11-28')
    store = toggleMemberAction(store, 'you', SAMPLE_ACTIONS[1], SAMPLE_ACTIONS, false, '2026-11-28')
    assert.deepEqual(getMemberCompletion(store, 'you', SAMPLE_ACTIONS, '2026-11-28'), [true, true, false])

    // Next local calendar day
    const nextDayStore = normalizeProgressStore(store, '2026-11-29')
    assert.equal(nextDayStore.currentDate, '2026-11-29')
    assert.deepEqual(getMemberCompletion(nextDayStore, 'you', SAMPLE_ACTIONS, '2026-11-29'), [false, false, false])
    assert.deepEqual(nextDayStore.history['2026-11-28'], { you: { 'sig-1': true, 'sig-2': true } })

    // Repeated normalization on the same day must not duplicate history or wipe new completions
    const afterNewTap = toggleMemberAction(nextDayStore, 'you', SAMPLE_ACTIONS[2], SAMPLE_ACTIONS, false, '2026-11-29')
    const rechecked = normalizeProgressStore(afterNewTap, '2026-11-29')
    assert.deepEqual(getMemberCompletion(rechecked, 'you', SAMPLE_ACTIONS, '2026-11-29'), [false, false, true])
    assert.deepEqual(rechecked.history['2026-11-28'], { you: { 'sig-1': true, 'sig-2': true } })
  })

  it('handles multi-day gaps without fabricating intermediate days', () => {
    let store = normalizeProgressStore(null, '2026-11-25')
    store = toggleMemberAction(store, 'you', SAMPLE_ACTIONS[0], SAMPLE_ACTIONS, false, '2026-11-25')

    const reopenedFiveDaysLater = normalizeProgressStore(store, '2026-11-30')
    assert.equal(reopenedFiveDaysLater.currentDate, '2026-11-30')
    assert.deepEqual(getMemberCompletion(reopenedFiveDaysLater, 'you', SAMPLE_ACTIONS, '2026-11-30'), [false, false, false])
    assert.deepEqual(Object.keys(reopenedFiveDaysLater.history), ['2026-11-25'])
  })
})
