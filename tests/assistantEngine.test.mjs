import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_MESSAGE_LENGTH,
  normalizeUserQuery,
  getLocalAnswer,
  parseStructuredReply,
  classifyHttpError,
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

  it('never forwards preferences.sensitivity when householdMember is null, but preserves explicit member health sharing', async () => {
    const prompts = []
    const captureFetch = async (_url, init) => {
      const body = JSON.parse(init.body)
      prompts.push(body.messages[0].content)
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          choices: [{ message: { content: '{"answer":"Ok.","recommendations":["Stay safe"],"data_status":"modelled"}' } }],
        }),
      }
    }

    await processAssistantRequest(
      {
        message: 'Is it safe outside?',
        language: 'English',
        aqi: 180,
        location: `${'X'.repeat(200)}`,
        action: `${'A'.repeat(250)}`,
        forecast: Array.from({ length: 30 }, (_, i) => i + 100).concat(['bad', Number.NaN]),
        householdMember: null,
        preferences: { sensitivity: 'Asthma', budget: 'Low cost', commute: 'Metro', indoor: 'None', cooking: 'Gas' },
      },
      { apiKey: 'test-key', model: 'm1', referer: 'http://localhost:5173' },
      captureFetch,
    )

    assert.equal(prompts.length, 1)
    assert.equal(prompts[0].includes('Asthma'), false, 'preferences.sensitivity must not leak when householdMember is null')
    assert.equal(prompts[0].includes('X'.repeat(121)), false, 'location must be capped at 120 chars')
    assert.equal(prompts[0].includes('A'.repeat(201)), false, 'action must be capped at 200 chars')

    await processAssistantRequest(
      {
        message: 'Is it safe outside?',
        language: 'English',
        aqi: 180,
        householdMember: {
          id: 'm1',
          name: 'Aarav',
          sensitivity: 'Asthma',
          healthSensitivities: ['asthma'],
          secretInjectedField: 'SHOULD_NOT_APPEAR',
        },
        preferences: { sensitivity: 'Pregnancy', budget: 'Low cost' },
      },
      { apiKey: 'test-key', model: 'm1', referer: 'http://localhost:5173' },
      captureFetch,
    )

    assert.equal(prompts.length, 2)
    assert.equal(prompts[1].includes('Asthma'), true, 'explicitly shared member sensitivity must be preserved')
    assert.equal(prompts[1].includes('Pregnancy'), false, 'preferences.sensitivity must not be forwarded')
    assert.equal(prompts[1].includes('SHOULD_NOT_APPEAR'), false, 'unwhitelisted householdMember keys must be stripped')

    await processAssistantRequest(
      {
        message: 'Is it safe outside?',
        language: 'English',
        aqi: 180,
        householdMember: {
          id: 'm2',
          name: 'Meera',
          sensitivity: 'Not shared',
          healthSensitivities: ['asthma'],
        },
        preferences: { sensitivity: 'Asthma', budget: 'Low cost' },
      },
      { apiKey: 'test-key', model: 'm1', referer: 'http://localhost:5173' },
      captureFetch,
    )

    assert.equal(prompts.length, 3)
    assert.equal(prompts[2].toLowerCase().includes('asthma'), false, 'disabled consent must exclude member and preference sensitivities')
    assert.equal(prompts[2].includes('"sensitivity":"Not shared"'), true)

    const invalidConsentCases = [
      { label: 'missing sensitivity', sensitivity: undefined },
      { label: 'null sensitivity', sensitivity: null },
      { label: 'empty sensitivity', sensitivity: '' },
      { label: 'whitespace-only sensitivity', sensitivity: '   \t  ' },
      { label: 'non-string number sensitivity', sensitivity: 123 },
      { label: 'malformed object sensitivity', sensitivity: { bad: true } },
    ]

    for (const testCase of invalidConsentCases) {
      const member = {
        id: 'm3',
        name: 'Kabir',
        healthSensitivities: ['asthma'],
        extraField: 'STRIP_ME',
      }
      if (testCase.sensitivity !== undefined) {
        member.sensitivity = testCase.sensitivity
      }

      await processAssistantRequest(
        {
          message: 'Is it safe outside?',
          language: 'English',
          aqi: 180,
          householdMember: member,
          preferences: { sensitivity: 'Asthma', budget: 'Low cost' },
        },
        { apiKey: 'test-key', model: 'm1', referer: 'http://localhost:5173' },
        captureFetch,
      )

      const prompt = prompts[prompts.length - 1]
      assert.equal(prompt.toLowerCase().includes('asthma'), false, `${testCase.label}: health info must not appear in prompt`)
      assert.equal(prompt.includes('healthSensitivities'), false, `${testCase.label}: healthSensitivities must be omitted`)
      assert.equal(prompt.includes('"sensitivity":"Not shared"'), true, `${testCase.label}: sensitivity must fail closed to Not shared`)
      assert.equal(prompt.includes('STRIP_ME'), false, `${testCase.label}: extra properties must be stripped`)
    }
  })

  it('returns null for malformed model output in parseStructuredReply and classifies HTTP errors', () => {
    assert.equal(parseStructuredReply('not json', 'modelled'), null)
    assert.equal(parseStructuredReply('', 'modelled'), null)
    assert.equal(classifyHttpError(401).code, 'INVALID_API_KEY')
    assert.equal(classifyHttpError(402).code, 'INSUFFICIENT_CREDITS')
    assert.equal(classifyHttpError(429).code, 'RATE_LIMITED')
  })
})
