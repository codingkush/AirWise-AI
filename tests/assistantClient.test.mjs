import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReplyMessage, requestAssistantReply } from '../src/data/assistantClient.js'

test('assistantClient', async (t) => {
  await t.test('buildReplyMessage normalizes defaults and optional healthShared flag', () => {
    const basic = buildReplyMessage({ text: 'Stay indoors' })
    assert.equal(basic.role, 'assistant')
    assert.equal(basic.text, 'Stay indoors')
    assert.deepEqual(basic.recommendations, [])
    assert.equal(basic.source, 'openrouter')
    assert.equal('healthShared' in basic, false)

    const withHealth = buildReplyMessage({ text: 'Use HEPA', healthShared: true })
    assert.equal(withHealth.healthShared, true)
  })

  await t.test('requestAssistantReply handles 200 OK openrouter response', async () => {
    const mockFetch = async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        answer: 'AQI is elevated.',
        recommendations: ['Limit outdoor runs'],
        data_status: 'modelled',
        source: 'openrouter',
        model: 'google/gemini-2.5-flash',
      }),
    })

    const reply = await requestAssistantReply({
      payload: { message: 'Is it safe?' },
      language: 'en',
      homeAssessment: null,
      isHealthSharingActive: true,
      fetchImpl: mockFetch,
    })

    assert.equal(reply.source, 'openrouter')
    assert.equal(reply.text, 'AQI is elevated.')
    assert.deepEqual(reply.recommendations, ['Limit outdoor runs'])
    assert.equal(reply.healthShared, true)
  })

  await t.test('requestAssistantReply preserves server fallback on non-OK response with fallback text', async () => {
    const mockFetch = async () => ({
      ok: false,
      status: 503,
      text: async () => JSON.stringify({
        error: 'OpenRouter API key is not configured.',
        text: 'Local safety guidance.',
        recommendations: ['Check windows'],
        data_status: 'modelled',
        source: 'fallback',
        model: 'AirWise local safety engine',
        fallbackReason: 'Missing key',
      }),
    })

    const reply = await requestAssistantReply({
      payload: { message: 'Help' },
      language: 'en',
      homeAssessment: null,
      fetchImpl: mockFetch,
    })

    assert.equal(reply.source, 'fallback')
    assert.equal(reply.text, 'Local safety guidance.')
    assert.equal(reply.fallbackReason, 'Missing key')
  })

  await t.test('requestAssistantReply falls back safely on network failure and AbortError in EN and HI', async () => {
    const offlineFetch = async () => {
      throw new TypeError('Failed to fetch')
    }
    const offlineHi = await requestAssistantReply({
      payload: { message: 'मदद' },
      language: 'hi',
      homeAssessment: { cookingFuel: 'Gas', exhaust: 'No exhaust' },
      fetchImpl: offlineFetch,
    })
    assert.equal(offlineHi.source, 'error')
    assert.match(offlineHi.text, /AI बैकएंड सेवा अभी उपलब्ध नहीं है/)
    assert.match(offlineHi.text, /कार्बन मोनोऑक्साइड|CO/)

    const abortFetch = async () => {
      const err = new Error('Aborted')
      err.name = 'AbortError'
      throw err
    }
    const abortedEn = await requestAssistantReply({
      payload: { message: 'Help' },
      language: 'en',
      homeAssessment: null,
      fetchImpl: abortFetch,
    })
    assert.equal(abortedEn.source, 'error')
    assert.match(abortedEn.text, /timed out/)
  })
})
