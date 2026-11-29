import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildClientNetworkFallbackAdvice,
  hasActiveCombustionRisk,
} from '../src/data/assistantFallback.js'
import {
  safeStorageGet,
  safeStorageSet,
  safeStorageRemove,
  safeStorageGetJson,
  safeStorageSetJson,
} from '../src/data/storage.js'

describe('assistantFallback & storage safety', () => {
  it('avoids blanket window-sealing advice and warns on CO/ventilation during combustion in EN and HI', () => {
    const gasHome = { cookingFuel: 'LPG / Gas', indoorSmoke: 'None' }
    assert.equal(hasActiveCombustionRisk(gasHome), true)
    assert.equal(hasActiveCombustionRisk({ cookingFuel: 'Induction / Electric', indoorSmoke: 'None' }), false)

    const enGas = buildClientNetworkFallbackAdvice({ language: 'en', homeAssessment: gasHome })
    assert.match(enGas, /do not seal rooms/i)
    assert.match(enGas, /carbon monoxide/i)

    const hiGas = buildClientNetworkFallbackAdvice({ language: 'hi', homeAssessment: gasHome })
    assert.match(hiGas, /कार्बन मोनोऑक्साइड/)
    assert.match(hiGas, /पूरी तरह बंद न करें/)

    const enDefault = buildClientNetworkFallbackAdvice({ language: 'en', homeAssessment: null })
    assert.doesNotMatch(enDefault, /^For now, keep windows closed/i)
    assert.match(enDefault, /do not seal rooms tightly/i)
  })

  it('handles missing, throwing, and corrupt localStorage safely without throwing', () => {
    const original = globalThis.localStorage
    try {
      const store = new Map()
      globalThis.localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(k, String(v)) },
        removeItem: (k) => { store.delete(k) },
      }

      assert.equal(safeStorageGet('missing', 'fallback'), 'fallback')
      assert.equal(safeStorageSet('k1', 'v1'), true)
      assert.equal(safeStorageGet('k1'), 'v1')
      assert.equal(safeStorageSetJson('j1', { ok: true }), true)
      assert.deepEqual(safeStorageGetJson('j1', {}), { ok: true })
      store.set('badJson', '{broken')
      assert.deepEqual(safeStorageGetJson('badJson', { safe: 1 }), { safe: 1 })
      assert.equal(safeStorageRemove('k1'), true)
      assert.equal(safeStorageGet('k1', null), null)

      globalThis.localStorage = {
        getItem: () => { throw new Error('SecurityError') },
        setItem: () => { throw new Error('QuotaExceededError') },
        removeItem: () => { throw new Error('SecurityError') },
      }
      assert.equal(safeStorageGet('k1', 'default'), 'default')
      assert.deepEqual(safeStorageGetJson('j1', { empty: true }), { empty: true })
      assert.equal(safeStorageSet('k1', 'v1'), false)
      assert.equal(safeStorageSetJson('j1', { ok: true }), false)
      assert.equal(safeStorageRemove('k1'), false)
    } finally {
      globalThis.localStorage = original
    }
  })
})
