import { buildClientNetworkFallbackAdvice } from './assistantFallback.js'

/**
 * Normalizes an assistant reply message object across all response paths
 * (OpenRouter primary/secondary, server local fallback, and client network fallback).
 */
export function buildReplyMessage({
  text = '',
  recommendations = [],
  dataStatusLabel = '',
  source = 'openrouter',
  model = '',
  fallbackReason = '',
  healthShared = false,
} = {}) {
  return {
    role: 'assistant',
    text,
    recommendations: Array.isArray(recommendations) ? recommendations : [],
    dataStatusLabel,
    source,
    model,
    fallbackReason,
    ...(healthShared ? { healthShared: true } : {}),
  }
}

/**
 * Calls `/api/assistant` with an injectable fetch implementation and normalizes
 * success, server-fallback, and client-offline/timeout responses without throwing.
 */
export async function requestAssistantReply({
  payload,
  signal,
  language,
  homeAssessment,
  isHealthSharingActive = false,
  fetchImpl = fetch,
}) {
  try {
    const response = await fetchImpl('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify(payload),
    })

    const rawBody = await response.text()
    let result = null
    try {
      result = rawBody ? JSON.parse(rawBody) : null
    } catch {
      result = null
    }

    if (!response.ok) {
      if (result?.text || result?.answer) {
        return buildReplyMessage({
          text: result.text || result.answer,
          recommendations: result.recommendations || [],
          dataStatusLabel: result.data_status || '',
          source: result.source || 'fallback',
          model: result.model || 'AirWise local safety engine',
          fallbackReason: result.fallbackReason || result.error || '',
          healthShared: isHealthSharingActive,
        })
      }
      throw new Error(result?.error || `Assistant service error (HTTP ${response.status}).`)
    }

    if (!result?.text && !result?.answer) {
      throw new Error('Assistant returned an empty or invalid response.')
    }

    return buildReplyMessage({
      text: result.answer || result.text,
      recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
      dataStatusLabel: result.data_status || '',
      source: result.source || 'openrouter',
      model: result.model || '',
      fallbackReason: result.fallbackReason || '',
      healthShared: isHealthSharingActive,
    })
  } catch (error) {
    const rawErr = error?.message || ''
    const isNetworkDown = rawErr === 'Failed to fetch' || error?.name === 'TypeError'
    const errMsg = error?.name === 'AbortError'
      ? (language === 'hi' ? 'सहायक अनुरोध का समय समाप्त हो गया।' : 'Assistant request timed out.')
      : isNetworkDown
        ? (language === 'hi' ? 'AI बैकएंड सेवा अभी उपलब्ध नहीं है।' : 'AI backend service is currently unavailable.')
        : (rawErr || (language === 'hi' ? 'सहायक अनुरोध विफल रहा।' : 'Assistant request failed.'))
    const fallbackAdvice = buildClientNetworkFallbackAdvice({ language, homeAssessment })
    return buildReplyMessage({
      text: `${errMsg} ${fallbackAdvice}`,
      source: 'error',
      model: 'Client safety fallback',
    })
  }
}
