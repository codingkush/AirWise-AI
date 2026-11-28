import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_MESSAGE_LENGTH,
  normalizeUserQuery,
  getLocalAnswer,
  processAssistantRequest,
} from '../assistantEngine.mjs'

describe('assistantEngine', () => {
  it('normalizes polite wrappers while preserving negations', () => {
    assert.equal(normalizeUserQuery('Hi, could you please tell me if PM2.5 is high?'), 'PM2.5 is high?')
    const withNegation = normalizeUserQuery('Please do not open windows today')
    assert.match(withNegation.toLowerCase(), /\bnot\b/)
  })

  it('generates honest local answers in English and Hindi when AI is unavailable', () => {
    const en = getLocalAnswer('How can I cook safely?', {
      aqi: 220,
      profile: 'Mother',
      language: 'English',
      householdMember: { name: 'Mother' },
      homeAssessment: { cookingFuel: 'Gas', exhaust: 'Window fan' },
      dataStatus: 'live',
    })
    assert.match(en.answer, /220/)
    assert.ok(en.recommendations.length > 0)

    const hi = getLocalAnswer('आज हवा कैसी है?', {
      aqi: null,
      profile: 'Office',
      language: 'Hindi',
      householdMember: { name: 'You' },
      homeAssessment: {},
      dataStatus: 'unavailable',
    })
    assert.match(hi.answer, /अनुपलब्ध/)
  })

  it('rejects missing or oversized messages with HTTP 400', async () => {
    const empty = await processAssistantRequest({ message: '   ' }, { apiKey: '' }, fetch)
    assert.equal(empty.status, 400)
    assert.ok(empty.payload.error)

    const tooLong = await processAssistantRequest(
      { message: 'x'.repeat(MAX_MESSAGE_LENGTH + 1) },
      { apiKey: '' },
      fetch,
    )
    assert.equal(tooLong.status, 400)
    assert.equal(tooLong.payload.errorCode, 'MESSAGE_TOO_LONG')
  })

  it('falls back from primary to secondary model, then to local safety fallback', async () => {
    const calls = []
    const mockFetchFallback = async (_url, init) => {
      const body = JSON.parse(init.body)
      calls.push(body.model)
      if (body.model === 'primary-m') {
        return { ok: false, status: 503, text: async () => JSON.stringify({ error: { message: 'unavailable' } }) }
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          choices: [{ message: { content: '{"answer":"Use N95 mask outdoors.","recommendations":["Limit traffic exposure"],"data_status":"modelled"}' } }],
        }),
      }
    }

    const secondaryRes = await processAssistantRequest(
      { message: 'Should I commute?', language: 'English', aqi: 210 },
      { apiKey: 'secret-key', model: 'primary-m', fallbackModel: 'fallback-m', referer: 'http://localhost:5173' },
      mockFetchFallback,
    )
    assert.equal(secondaryRes.status, 200)
    assert.equal(secondaryRes.payload.source, 'openrouter')
    assert.equal(secondaryRes.payload.model, 'fallback-m')
    assert.deepEqual(calls, ['primary-m', 'fallback-m'])

    const localRes = await processAssistantRequest(
      { message: 'Should I commute?', language: 'English', aqi: 210 },
      { apiKey: 'secret-key', model: 'primary-m', fallbackModel: 'fallback-m', referer: 'http://localhost:5173' },
      async () => { throw new Error('network down') },
    )
    assert.equal(localRes.status, 200)
    assert.equal(localRes.payload.source, 'fallback')
    assert.equal(JSON.stringify(localRes).includes('secret-key'), false)
  })
})
