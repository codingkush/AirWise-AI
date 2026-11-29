export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
export const MODEL_TIMEOUT_MS = 7500
export const SECONDARY_TIMEOUT_MS = 6500
export const RETRY_TIMEOUT_MS = 4500
export const MAX_MESSAGE_LENGTH = 1500

const PROTECTED_TERMS = [
  'not', 'no', 'never', "don't", "doesn't", "didn't", "won't", "can't", "shouldn't",
  'without', 'except', 'only', 'always', 'avoid',
  'नहीं', 'मत', 'बिना', 'सिवाय', 'केवल', 'बचें', 'nahi', 'nahin', 'mat', 'bina', 'sirf',
]

export function normalizeUserQuery(rawMessage) {
  const original = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  if (!original) return ''

  let next = original

  // 1. Strip leading conversational greetings (EN / HI / Hinglish) when followed by content
  next = next.replace(/^(?:hey|hi|hello|dear(?:\s+ai|\s+assistant)?|नमस्ते|हैलो|हेलो|अरे|भाई|यार|bhai|yaar)[,!.\s]+(?=\S)/i, '')

  // 2. Strip polite English wrappers while preserving question structure
  const enWrappers = [
    /^(?:can|could|would|will)\s+you\s+(?:please\s+|kindly\s+|pls\s+|plz\s+)?(?:tell\s+me\s+(?:whether\s+|if\s+|that\s+)?|explain\s+(?:to\s+me\s+)?|let\s+me\s+know\s+(?:whether\s+|if\s+)?|help\s+me\s+(?:understand\s+)?)(.+)$/i,
    /^(?:please|pls|plz|kindly)\s+(?:tell\s+me\s+(?:whether\s+|if\s+)?|explain\s+(?:to\s+me\s+)?|let\s+me\s+know\s+(?:whether\s+|if\s+)?)(.+)$/i,
    /^(?:please|pls|plz|kindly)[,\s]+(?=\S)(.+)$/i,
    /^i\s+(?:just\s+)?(?:wanted|want|would\s+like|need)\s+to\s+(?:know|ask|understand)\s+(?:whether\s+|if\s+)?(.+)$/i,
  ]
  for (const re of enWrappers) {
    const match = next.match(re)
    if (match && match[1] && match[1].trim().length >= 3) {
      next = match[1].trim()
      break
    }
  }

  // 3. Strip polite Hindi & Hinglish wrappers
  const hiWrappers = [
    /^(?:कृपया|ज़रा|जरा|प्लीज|प्लीज़)\s+(?:बताएं|बताइए|बताओ|बता\s+सकते\s+हैं(?:\s+कि)?|समझाएं)\s*(?:कि\s+)?(.+)$/,
    /^(?:कृपया|ज़रा|जरा|प्लीज|प्लीज़)[,\s]+(?=\S)(.+)$/,
    /^(?:please|pls|plz|kindly|zara)\s+(?:batao|bataiye|bata\s+do|samjhao)\s*(?:ki\s+)?(.+)$/i,
  ]
  for (const re of hiWrappers) {
    const match = next.match(re)
    if (match && match[1] && match[1].trim().length >= 3) {
      next = match[1].trim()
      break
    }
  }

  // 4. Strip trailing polite filler before terminal punctuation
  next = next.replace(/[,\s]+(?:please|pls|plz|thanks|thank\s+you|dhanyawad|shukriya|कृपया|प्लीज|प्लीज़|धन्यवाद|शुक्रिया)(?=[?.!।]*$)/i, '').trim()

  // 5. Tidy common indirect-question artifacts into direct questions
  next = next
    .replace(/^it\s+is\s+(safe|okay|fine|good|bad|harmful)/i, 'Is it $1')
    .replace(/^how\s+i\s+can\s+/i, 'How can I ')
    .replace(/^what\s+([A-Za-z0-9.₂₃]+)\s+means([?.!]*)$/i, 'What does $1 mean?')

  // Ensure terminal question mark if original ended with ? and stripped form lost nothing else
  if (original.endsWith('?') && !/[?.!।]$/.test(next)) {
    next += '?'
  }

  // Capitalize first ASCII letter if needed
  if (/^[a-z]/.test(next)) {
    next = next[0].toUpperCase() + next.slice(1)
  }

  // Safety invariant: never drop any protected negation/qualifier or collapse to < 3 chars
  const origLower = original.toLowerCase()
  const nextLower = next.toLowerCase()
  for (const term of PROTECTED_TERMS) {
    const inOrig = new RegExp(`(?:^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|\\s|[?.!,।])`, 'i').test(origLower)
    const inNext = new RegExp(`(?:^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|\\s|[?.!,।])`, 'i').test(nextLower)
    if (inOrig && !inNext) return original
  }

  if (next.length < 3 || next.length > original.length) return original
  return next
}

export function getLocalAnswer(message, { aqi, profile, language, householdMember, homeAssessment, dataStatus }) {
  const lower = message.toLowerCase()
  const isHi = language === 'Hindi'
  const hasAqi = Number.isFinite(aqi) && dataStatus !== 'unavailable'
  const memberName = householdMember?.name || profile
  const aqiPhraseEn = hasAqi
    ? `At modelled US AQI ${aqi}${dataStatus === 'stale' ? ' (stale reading)' : ''}`
    : 'With current AQI data unavailable'
  const aqiPhraseHi = hasAqi
    ? `मॉडल US AQI ${aqi}${dataStatus === 'stale' ? ' (पुराना डेटा)' : ''} पर`
    : 'वर्तमान AQI डेटा अनुपलब्ध होने पर'

  let answer = ''
  let recommendations = []

  if (lower.includes('cook') || lower.includes('kitchen') || lower.includes('smoke') || lower.includes('खाना') || lower.includes('रसोई')) {
    const fuel = homeAssessment?.cookingFuel || 'Gas'
    const exhaust = homeAssessment?.exhaust || 'limited exhaust'
    answer = isHi
      ? `${aqiPhraseHi}, ${fuel} पर खाना बनाते समय रसोई को कभी सील न करें। अधूरे दहन से कार्बन मोनोऑक्साइड (CO) बन सकता है जिसे HEPA फ़िल्टर नहीं हटाते।`
      : `${aqiPhraseEn}, never seal the kitchen while cooking with ${fuel} (${exhaust}). Incomplete combustion can produce carbon monoxide (CO), which HEPA filters do not remove.`
    recommendations = isHi
      ? ['बर्तन ढककर पकाएं और भाप/प्रेशर कुकिंग चुनें।', 'उपलब्ध हो तो बाहर हवा फेंकने वाला एग्जॉस्ट चलाएं।', 'धूपबत्ती या मोमबत्ती जैसे अतिरिक्त धुएँ बंद करें।']
      : ['Use pan lids and prefer steaming or pressure cooking.', 'Run an outdoor-venting exhaust fan if available.', 'Eliminate extra indoor smoke like incense or candles.']
  } else if (lower.includes('window') || lower.includes('ventilat') || lower.includes('खिड़की')) {
    answer = isHi
      ? `${aqiPhraseHi}, जब घर में कोई दहन न हो रहा हो तब लिविंग रूम की खिड़कियां पीक समय में बंद रखें, और बाहरी हवा बेहतर होने पर ही थोड़ी देर खोलें।`
      : `${aqiPhraseEn}, keep living-area windows closed during outdoor pollution peaks when no indoor combustion is occurring, and air out briefly when outdoor readings dip.`
    recommendations = isHi
      ? ['चलती गैस या आग वाले कमरे का सारा वेंटिलेशन कभी बंद न करें।', 'बाहरी हवा साफ दिखने पर 10–15 मिनट क्रॉस-वेंटिलेशन करें।']
      : ['Never shut off all ventilation in a room with active fuel combustion.', 'Air out briefly when hourly forecast readings are lower.']
  } else if (lower.includes('metro') || lower.includes('motorbike') || lower.includes('commute') || lower.includes('travel') || lower.includes('मेट्रो') || lower.includes('यात्रा')) {
    const travel = householdMember?.travelPreference || 'commute'
    answer = isHi
      ? `${aqiPhraseHi}, ${memberName} (${travel}) के लिए खुले दोपहिया वाहन की बजाय बंद मेट्रो या रीसर्कुलेशन मोड वाला वाहन सड़क के धुएँ से बेहतर बचाव देता है।`
      : `${aqiPhraseEn}, for ${memberName} (${travel}), enclosed metro or recirculated cabin transit reduces direct roadside exhaust contact compared to an open motorbike.`
    recommendations = isHi
      ? ['निकलने से पहले वर्तमान AQI और पूर्वानुमान देखें।', 'व्यस्त चौराहों पर प्रतीक्षा कम करें।']
      : ['Check current AQI and forecast before departure.', 'Avoid waiting beside idling traffic at busy junctions.']
  } else if (householdMember?.role === 'Student' || lower.includes('child') || lower.includes('kid') || lower.includes('play') || lower.includes('school') || lower.includes('बच्च')) {
    answer = isHi
      ? `${aqiPhraseHi}, ${memberName} के लिए तेज़ दौड़-भाग या बाहरी खेल घर/हॉल के अंदर रखना सुरक्षित सावधानी है। यह सामान्य सलाह है, चिकित्सीय निदान नहीं।`
      : `${aqiPhraseEn}, moving vigorous outdoor play indoors for ${memberName} is a sensible precaution when air quality is poor. This is general guidance, not medical advice.`
    recommendations = isHi
      ? ['स्कूल आने-जाने के लिए बंद वाहन चुनें।', 'पढ़ाई वाले कमरे की खिड़की पीक समय में बंद रखें।']
      : ['Prefer enclosed transport for school trips.', 'Keep study-room windows closed during traffic peaks.']
  } else if (householdMember?.role === 'Senior' || lower.includes('elder') || lower.includes('senior') || lower.includes('parent') || lower.includes('symptom') || lower.includes('बुजुर्ग')) {
    answer = isHi
      ? `${aqiPhraseHi}, ${memberName} के लिए गैर-जरूरी बाहरी सैर टालें, आराम वाले कमरे की हवा साफ रखें और सांस फूलने या सीने में दर्द पर तुरंत डॉक्टर से सलाह लें।`
      : `${aqiPhraseEn}, for ${memberName}, postpone non-essential outdoor exertion, keep the resting room low-smoke, and seek medical care for breathlessness or chest discomfort.`
    recommendations = isHi
      ? ['जरूरी काम छोटे रखें और बंद वाहन का उपयोग करें।', 'आराम के कमरे में धूपबत्ती या सूखी झाड़ू से बचें।']
      : ['Keep essential errands brief in enclosed transport.', 'Avoid incense or dry sweeping in the resting room.']
  } else {
    answer = isHi
      ? `${aqiPhraseHi}, ${memberName} के लिए बाहरी पीक समय में बाहर का समय कम रखें, खिड़कियां बंद रखें और घर के अंदर धुआँ न होने दें।`
      : `${aqiPhraseEn}, for ${memberName}, limit prolonged outdoor exertion during elevated readings, keep living-area windows closed when no combustion is active, and avoid indoor smoke.`
    recommendations = isHi
      ? ['व्यस्त सड़कों से दूर रास्ता चुनें।', 'उपलब्ध हो तो बंद कमरे में HEPA प्यूरीफायर चलाएं।']
      : ['Choose routes away from congested traffic.', 'Run a HEPA purifier in a closed room if available.']
  }

  const data_status = hasAqi ? (dataStatus === 'stale' ? 'stale' : 'modelled') : 'unavailable'
  const text = `${answer}\n${recommendations.map((r) => `• ${r}`).join('\n')}`
  return { answer, recommendations, data_status, source: 'fallback', tier: 'local', model: 'AirWise local safety engine', text }
}

export function parseStructuredReply(rawText, fallbackStatus) {
  const cleaned = String(rawText || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
  if (!cleaned) return null
  try {
    const parsed = JSON.parse(cleaned)
    if (parsed && typeof parsed.answer === 'string' && parsed.answer.trim()) {
      const recommendations = Array.isArray(parsed.recommendations)
        ? parsed.recommendations.map((r) => String(r).trim()).filter(Boolean).slice(0, 4)
        : []
      const data_status = String(parsed.data_status || fallbackStatus)
      const text = recommendations.length
        ? `${parsed.answer.trim()}\n${recommendations.map((r) => `• ${r}`).join('\n')}`
        : parsed.answer.trim()
      return { answer: parsed.answer.trim(), recommendations, data_status, text }
    }
  } catch {
    return null
  }
  return null
}

export function classifyHttpError(status) {
  if (status === 401) return { code: 'INVALID_API_KEY', reason: 'Invalid OpenRouter API key', permanent: true }
  if (status === 402) return { code: 'INSUFFICIENT_CREDITS', reason: 'OpenRouter credit or billing limit reached', permanent: true }
  if (status === 429) return { code: 'RATE_LIMITED', reason: 'OpenRouter rate limit reached', permanent: false }
  if (status === 404) return { code: 'MODEL_UNAVAILABLE', reason: 'Configured OpenRouter model unavailable', permanent: false }
  if (status >= 500) return { code: 'PROVIDER_ERROR', reason: `OpenRouter provider error (HTTP ${status})`, permanent: false }
  return { code: 'UPSTREAM_ERROR', reason: `OpenRouter returned HTTP ${status}`, permanent: false }
}

async function callSingleModel({ fetchImpl, apiKey, model, referer, messages, useJsonFormat, timeoutMs }) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const body = {
      model,
      messages,
      temperature: 0.35,
      max_tokens: 900,
    }
    if (useJsonFormat) {
      body.response_format = { type: 'json_object' }
    }
    const response = await fetchImpl(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': referer,
        'X-Title': 'AirWise AI',
      },
      signal: controller.signal,
      body: JSON.stringify(body),
    })
    const rawBody = await response.text()
    let parsedBody = null
    try {
      parsedBody = rawBody ? JSON.parse(rawBody) : null
    } catch {
      parsedBody = null
    }
    return { response, parsedBody }
  } finally {
    clearTimeout(timeout)
  }
}

async function tryModel({ fetchImpl, apiKey, model, referer, messages, expectedDataStatus, timeoutMs, allowMalformedRetry = true }) {
  try {
    let { response, parsedBody } = await callSingleModel({
      fetchImpl,
      apiKey,
      model,
      referer,
      messages,
      useJsonFormat: true,
      timeoutMs,
    })

    if (response.status === 400 || response.status === 422) {
      ;({ response, parsedBody } = await callSingleModel({
        fetchImpl,
        apiKey,
        model,
        referer,
        messages,
        useJsonFormat: false,
        timeoutMs,
      }))
    }

    if (!response.ok) {
      const classified = classifyHttpError(response.status)
      return { ok: false, ...classified }
    }

    const rawText = parsedBody?.choices?.[0]?.message?.content
    let structured = parseStructuredReply(rawText, expectedDataStatus)

    if (!structured && allowMalformedRetry) {
      const retryRes = await callSingleModel({
        fetchImpl,
        apiKey,
        model,
        referer,
        messages,
        useJsonFormat: true,
        timeoutMs: Math.min(timeoutMs, RETRY_TIMEOUT_MS),
      })
      if (!retryRes.response.ok) {
        const classified = classifyHttpError(retryRes.response.status)
        return { ok: false, ...classified }
      }
      structured = parseStructuredReply(retryRes.parsedBody?.choices?.[0]?.message?.content, expectedDataStatus)
      if (!structured) {
        return { ok: false, code: 'MALFORMED_RESPONSE', reason: `Model ${model} returned malformed JSON`, permanent: false }
      }
      return { ok: true, structured, model: retryRes.parsedBody?.model || model, usage: retryRes.parsedBody?.usage || null }
    }

    if (!structured) {
      return { ok: false, code: 'MALFORMED_RESPONSE', reason: `Model ${model} returned malformed JSON`, permanent: false }
    }

    return { ok: true, structured, model: parsedBody?.model || model, usage: parsedBody?.usage || null }
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    return {
      ok: false,
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      reason: isTimeout ? `Model ${model} timed out` : `Network error calling ${model}`,
      permanent: false,
    }
  }
}

export async function processAssistantRequest(body, config, fetchImpl = fetch) {
  if (body?.message !== undefined && body?.message !== null && typeof body.message !== 'string') {
    return { status: 400, payload: { error: 'Message must be a text string.', errorCode: 'INVALID_MESSAGE_TYPE' } }
  }
  const rawMessage = String(body?.message || '').trim()
  if (!rawMessage) {
    return { status: 400, payload: { error: 'Please enter a question.' } }
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      status: 400,
      payload: {
        error: `Message is too long (maximum ${MAX_MESSAGE_LENGTH} characters).`,
        errorCode: 'MESSAGE_TOO_LONG',
        maxLength: MAX_MESSAGE_LENGTH,
      },
    }
  }
  const message = normalizeUserQuery(rawMessage)

  const rawAqi = body?.aqi
  const aqi = rawAqi !== null && rawAqi !== undefined && Number.isFinite(Number(rawAqi))
    ? Number(rawAqi)
    : null
  const profile = String(body?.profile || 'Family').trim().slice(0, 60) || 'Family'
  const location = String(body?.location || 'the selected location').trim().slice(0, 120) || 'the selected location'
  const action = String(body?.action || '').trim().slice(0, 200)
  const preferences = body?.preferences && typeof body.preferences === 'object' ? body.preferences : {}
  const language = String(body?.language || 'en') === 'hi' ? 'Hindi' : 'English'
  const rawMember = body?.householdMember && typeof body.householdMember === 'object' ? body.householdMember : null
  const normalizedSensitivity = typeof rawMember?.sensitivity === 'string'
    ? rawMember.sensitivity.trim()
    : ''
  const hasExplicitMemberConsent = Boolean(
    normalizedSensitivity && normalizedSensitivity.toLowerCase() !== 'not shared',
  )
  const householdMember = rawMember
    ? {
        ...(rawMember.id ? { id: String(rawMember.id).slice(0, 64) } : {}),
        ...(rawMember.name ? { name: String(rawMember.name).slice(0, 80) } : {}),
        ...(rawMember.relationship ? { relationship: String(rawMember.relationship).slice(0, 40) } : {}),
        ...(rawMember.role ? { role: String(rawMember.role).slice(0, 40) } : {}),
        ...(rawMember.routine ? { routine: String(rawMember.routine).slice(0, 120) } : {}),
        ...(rawMember.travelPreference ? { travelPreference: String(rawMember.travelPreference).slice(0, 60) } : {}),
        ...(rawMember.outdoorActivity ? { outdoorActivity: String(rawMember.outdoorActivity).slice(0, 40) } : {}),
        ...(rawMember.indoorEquipment ? { indoorEquipment: String(rawMember.indoorEquipment).slice(0, 60) } : {}),
        ...(hasExplicitMemberConsent
          ? { sensitivity: normalizedSensitivity.slice(0, 60) }
          : { sensitivity: 'Not shared' }),
        ...(hasExplicitMemberConsent && Array.isArray(rawMember.healthSensitivities)
          ? {
              healthSensitivities: rawMember.healthSensitivities
                .filter((item) => typeof item === 'string')
                .map((item) => item.trim().slice(0, 40))
                .filter(Boolean)
                .slice(0, 10),
            }
          : {}),
      }
    : null
  const rawHome = body?.homeAssessment && typeof body.homeAssessment === 'object' ? body.homeAssessment : null
  const homeAssessment = rawHome
    ? {
        cookingFuel: String(rawHome.cookingFuel || '').slice(0, 60),
        exhaust: String(rawHome.exhaust || '').slice(0, 60),
        purifier: String(rawHome.purifier || '').slice(0, 60),
        indoorSmoke: String(rawHome.indoorSmoke || '').slice(0, 60),
        kitchenLayout: String(rawHome.kitchenLayout || '').slice(0, 60),
      }
    : null
  const dataStatus = String(body?.dataStatus || (aqi !== null ? 'live' : 'unavailable')).slice(0, 24)
  const forecast = Array.isArray(body?.forecast)
    ? body.forecast
      .slice(0, 24)
      .map((val) => Number(val))
      .filter((val) => Number.isFinite(val))
      .map((val) => Math.round(val))
    : []
  const airData = body?.air && typeof body.air === 'object' ? body.air : {}
  const cpcbData = body?.cpcb && typeof body.cpcb === 'object' ? body.cpcb : null
  const decisionChoice = String(body?.decisionChoice || 'none').trim().slice(0, 40) || 'none'
  const history = Array.isArray(body?.history)
    ? body.history
      .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.text === 'string' && item.text.trim())
      .slice(-6)
      .map((item) => ({
        role: item.role === 'assistant' ? 'assistant' : 'user',
        content: item.text.trim().slice(0, 1000),
      }))
    : []

  const fallbackPayload = getLocalAnswer(message, {
    aqi,
    profile,
    language,
    householdMember,
    homeAssessment,
    dataStatus,
  })

  if (!config.apiKey) {
    return {
      status: 503,
      payload: {
        error: 'OpenRouter API key is not configured.',
        errorCode: 'MISSING_API_KEY',
        fallbackReason: 'OpenRouter API key is not configured',
        ...fallbackPayload,
      },
    }
  }

  const expectedDataStatus = aqi !== null && dataStatus !== 'unavailable'
    ? (dataStatus === 'stale' ? 'stale' : 'modelled')
    : 'unavailable'

  const pollutantPairs = [
    ['PM2.5', airData.pm25],
    ['PM10', airData.pm10],
    ['O3', airData.o3],
    ['NO2', airData.no2],
    ['CO', airData.co !== null && airData.co !== undefined ? `${airData.co} mg/m3` : null],
    ['SO2', airData.so2],
  ]
    .filter(([, val]) => val !== null && val !== undefined && val !== '')
    .map(([k, v]) => `${k}=${v}`)
  const pollutantCtx = pollutantPairs.length ? pollutantPairs.join('; ') : 'pollutants=unavailable'

  const cpcbStationName = String(cpcbData?.station?.name || '').trim().slice(0, 120)
  const cpcbContext = cpcbData?.available
    ? `cpcb_station="${cpcbStationName}" (${cpcbData.station?.distanceKm}km, time=${cpcbData.station?.lastUpdateRaw}, stale=${Boolean(cpcbData.station?.isStale)}, pollutants=${JSON.stringify(cpcbData.pollutants)}, indian_naqi=${cpcbData.indianAqi?.valid ? cpcbData.indianAqi.aqi : 'not_calculated_no_16h_history'})`
    : 'cpcb_station=unavailable'

  const memberCtx = householdMember
    ? `member=${JSON.stringify(householdMember)}`
    : `profile=${profile}`
  const compactPrefs = {
    ...(preferences?.budget ? { budget: String(preferences.budget).slice(0, 40) } : {}),
    ...(!householdMember && preferences?.commute ? { commute: String(preferences.commute).slice(0, 60) } : {}),
    ...(!householdMember && preferences?.indoor ? { indoor: String(preferences.indoor).slice(0, 60) } : {}),
    ...(!homeAssessment && preferences?.cooking ? { cooking: String(preferences.cooking).slice(0, 60) } : {}),
  }
  const homeCtx = homeAssessment
    ? `home=${JSON.stringify({
        cookingFuel: homeAssessment.cookingFuel,
        exhaust: homeAssessment.exhaust,
        purifier: homeAssessment.purifier,
        indoorSmoke: homeAssessment.indoorSmoke,
        kitchenLayout: homeAssessment.kitchenLayout,
      })}`
    : ''

  const systemPrompt = [
    `You are AirWise AI, an urban air-quality assistant. Reply in ${language} (understand English, Hindi, Hinglish).`,
    `Context: location=${location}; status=${expectedDataStatus}; us_aqi_cams=${aqi !== null ? aqi : 'unavailable'}; ${pollutantCtx}; ts=${airData.timestamp ?? 'na'}; forecast=${forecast.length ? forecast.join(',') : 'na'}; ${cpcbContext}; ${memberCtx}; ${homeCtx ? `${homeCtx}; ` : ''}action=${action || 'general'}; compare=${decisionChoice}; prefs=${JSON.stringify(compactPrefs)}.`,
    `Rules: (1) Never invent AQI/pollutants/forecasts; state if unavailable/stale. (2) Distinguish measured CPCB observations from Open-Meteo CAMS modelled estimates; never claim measured indoor/route exposure. (3) Never advise sealing a room during gas/solid-fuel/open-flame cooking; note CO risk and that HEPA does not remove CO. (4) Keep health advice cautious and non-diagnostic. Return JSON ONLY: {"answer":string,"recommendations":string[],"data_status":"${expectedDataStatus}"}.`,
  ].join(' ')

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: message },
  ]

  const timeoutMs = config.timeoutMs || MODEL_TIMEOUT_MS
  const primaryResult = await tryModel({
    fetchImpl,
    apiKey: config.apiKey,
    model: config.model,
    referer: config.referer,
    messages,
    expectedDataStatus,
    timeoutMs,
    allowMalformedRetry: true,
  })

  if (primaryResult.ok) {
    return {
      status: 200,
      payload: {
        ...primaryResult.structured,
        model: primaryResult.model,
        source: 'openrouter',
        tier: 'primary',
        tokenMetrics: {
          originalChars: rawMessage.length,
          normalizedChars: message.length,
          promptTokens: primaryResult.usage?.prompt_tokens ?? null,
          completionTokens: primaryResult.usage?.completion_tokens ?? null,
          totalTokens: primaryResult.usage?.total_tokens ?? null,
        },
      },
    }
  }

  // Do not retry permanent auth/billing errors on secondary model
  if (primaryResult.permanent || !config.fallbackModel || config.fallbackModel === config.model) {
    return {
      status: 200,
      payload: {
        ...fallbackPayload,
        errorCode: primaryResult.code,
        fallbackReason: primaryResult.reason,
      },
    }
  }

  const secondaryResult = await tryModel({
    fetchImpl,
    apiKey: config.apiKey,
    model: config.fallbackModel,
    referer: config.referer,
    messages,
    expectedDataStatus,
    timeoutMs: config.timeoutMs || SECONDARY_TIMEOUT_MS,
    allowMalformedRetry: false,
  })

  if (secondaryResult.ok) {
    return {
      status: 200,
      payload: {
        ...secondaryResult.structured,
        model: secondaryResult.model,
        source: 'openrouter',
        tier: 'secondary',
        primaryFailure: primaryResult.code,
        tokenMetrics: {
          originalChars: rawMessage.length,
          normalizedChars: message.length,
          promptTokens: secondaryResult.usage?.prompt_tokens ?? null,
          completionTokens: secondaryResult.usage?.completion_tokens ?? null,
          totalTokens: secondaryResult.usage?.total_tokens ?? null,
        },
      },
    }
  }

  return {
    status: 200,
    payload: {
      ...fallbackPayload,
      errorCode: secondaryResult.code,
      fallbackReason: `${primaryResult.reason}; fallback ${secondaryResult.reason}`,
    },
  }
}
