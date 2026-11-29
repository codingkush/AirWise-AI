const COMBUSTION_FUELS = new Set(['gas', 'lpg', 'wood', 'coal', 'biomass', 'kerosene', 'charcoal', 'firewood'])
const ACTIVE_SMOKE_SOURCES = new Set(['incense', 'smoking', 'mosquito coils', 'candles', 'cooking smoke'])

export function hasActiveCombustionRisk(homeAssessment = null) {
  if (!homeAssessment || typeof homeAssessment !== 'object') return false
  const fuel = String(homeAssessment.cookingFuel || '').trim().toLowerCase()
  const smoke = String(homeAssessment.indoorSmoke || '').trim().toLowerCase()
  const hasFuelCombustion = Boolean(fuel && fuel !== 'none' && fuel !== 'electric' && fuel !== 'induction')
    && (COMBUSTION_FUELS.has(fuel) || /gas|lpg|wood|coal|biomass|kerosene|stove|chulha/i.test(fuel))
  const hasSmoke = Boolean(smoke && smoke !== 'none')
    && (ACTIVE_SMOKE_SOURCES.has(smoke) || /incense|smok|coil|candle|burn/i.test(smoke))
  return hasFuelCombustion || hasSmoke
}

/**
 * Client-side safety fallback when the AI backend is unreachable or times out.
 * Mirrors server-side CO/ventilation rules: never advise sealing all windows
 * when indoor fuel combustion or smoke sources may be active.
 */
export function buildClientNetworkFallbackAdvice({ language = 'en', homeAssessment = null } = {}) {
  const combustionRisk = hasActiveCombustionRisk(homeAssessment)
  if (language === 'hi') {
    return combustionRisk
      ? 'अभी के लिए भारी ट्रैफिक वाले रास्तों और बाहरी ज़ोरदार गतिविधि से बचें। आपके घर में गैस/ईंधन या धुएं का स्रोत दर्ज है—कार्बन मोनोऑक्साइड (CO) से बचाव के लिए खाना बनाते या ईंधन जलाते समय कमरे को पूरी तरह बंद न करें और एग्ज़ॉस्ट या क्रॉस-वेंटिलेशन चालू रखें।'
      : 'अभी के लिए भारी ट्रैफिक वाले रास्तों और बाहरी ज़ोरदार गतिविधि से बचें। यदि घर के अंदर गैस, स्टोव या किसी ईंधन का उपयोग हो रहा हो, तो कमरे को पूरी तरह सील न करें और एग्ज़ॉस्ट या वेंटिलेशन बनाए रखें।'
  }
  return combustionRisk
    ? 'For now, avoid heavy traffic routes and strenuous outdoor activity. Because your home setup includes fuel combustion or indoor smoke sources, do not seal rooms completely while cooking or burning fuel—keep exhaust or cross-ventilation running to prevent carbon monoxide buildup.'
    : 'For now, avoid heavy traffic routes and strenuous outdoor activity. If cooking with gas/fuel or burning anything indoors, do not seal rooms tightly—keep exhaust or ventilation running.'
}
