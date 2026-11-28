export const HEALTH_SENSITIVITY_OPTIONS = [
  { id: 'asthma', en: 'Asthma or other respiratory condition', hi: 'अस्थमा या अन्य श्वसन स्थिति' },
  { id: 'heart', en: 'Heart or cardiovascular condition', hi: 'हृदय या रक्तवाहिका संबंधी स्थिति' },
  { id: 'pregnancy', en: 'Pregnancy', hi: 'गर्भावस्था' },
  { id: 'child_under_5', en: 'Child under 5 years', hi: '5 वर्ष से कम उम्र का बच्चा' },
  { id: 'older_adult_65', en: 'Older adult (65+)', hi: 'वरिष्ठ वयस्क (65+)' },
  { id: 'none', en: 'None of these', hi: 'इनमें से कोई नहीं' },
  { id: 'prefer_not_to_say', en: 'Prefer not to say', hi: 'बताना नहीं चाहते' },
]

export function normalizeHealthSensitivities(rawList) {
  if (!Array.isArray(rawList)) return []
  const validIds = new Set(HEALTH_SENSITIVITY_OPTIONS.map((o) => o.id))
  const unique = [...new Set(rawList.filter((id) => validIds.has(id)))]
  if (unique.includes('prefer_not_to_say')) return ['prefer_not_to_say']
  if (unique.includes('none')) return ['none']
  return unique
}

export const DEFAULT_HOUSEHOLD_MEMBERS = [
  {
    id: 'you',
    name: 'You',
    relationship: 'Self',
    role: 'Office',
    routine: 'Office commute · Outdoor exercise',
    sensitivity: 'None',
    travelPreference: 'Public transport',
    outdoorActivity: 'Moderate',
    indoorEquipment: 'No purifier',
  },
  {
    id: 'mother',
    name: 'Mother',
    relationship: 'Parent',
    role: 'Mother',
    routine: 'Mostly at home · Cooking',
    sensitivity: 'None',
    travelPreference: 'Short errands',
    outdoorActivity: 'Light',
    indoorEquipment: 'No purifier',
  },
  {
    id: 'child',
    name: 'Child',
    relationship: 'Child',
    role: 'Student',
    routine: 'School · Outdoor activities',
    sensitivity: 'Child',
    travelPreference: 'School bus / car',
    outdoorActivity: 'High',
    indoorEquipment: 'No purifier',
  },
  {
    id: 'senior',
    name: 'Elderly parent',
    relationship: 'Senior',
    role: 'Senior',
    routine: 'Essential outings · Rest at home',
    sensitivity: 'Senior',
    travelPreference: 'Essential trips only',
    outdoorActivity: 'Low',
    indoorEquipment: 'No purifier',
  },
]

export function normalizeMember(raw, index = 0) {
  const roleDefaults = {
    Office: DEFAULT_HOUSEHOLD_MEMBERS[0],
    Mother: DEFAULT_HOUSEHOLD_MEMBERS[1],
    Student: DEFAULT_HOUSEHOLD_MEMBERS[2],
    Senior: DEFAULT_HOUSEHOLD_MEMBERS[3],
  }
  const fallback = roleDefaults[raw?.role] || DEFAULT_HOUSEHOLD_MEMBERS[0]
  return {
    id: String(raw?.id || `member-${index}-${Date.now()}`),
    name: String(raw?.name || fallback.name).trim() || fallback.name,
    relationship: String(raw?.relationship || fallback.relationship),
    role: String(raw?.role || fallback.role),
    routine: String(raw?.routine || raw?.detail || fallback.routine),
    sensitivity: String(raw?.sensitivity || fallback.sensitivity),
    travelPreference: String(raw?.travelPreference || fallback.travelPreference),
    outdoorActivity: String(raw?.outdoorActivity || fallback.outdoorActivity),
    indoorEquipment: String(raw?.indoorEquipment || fallback.indoorEquipment),
    healthSensitivities: normalizeHealthSensitivities(raw?.healthSensitivities),
    shareHealthWithAi: Boolean(raw?.shareHealthWithAi),
  }
}

export function loadHouseholdMembers() {
  try {
    const raw = JSON.parse(localStorage.getItem('airwise-household'))
    if (Array.isArray(raw)) {
      const seenIds = new Set()
      return raw
        .map((item, idx) => normalizeMember(item, idx))
        .filter((member) => {
          if (seenIds.has(member.id)) return false
          seenIds.add(member.id)
          return true
        })
    }
  } catch {
    // Fall through to defaults
  }
  return DEFAULT_HOUSEHOLD_MEMBERS
}

function formatForecastTime(isoTime, isHi) {
  if (!isoTime) return isHi ? 'बाद में' : 'later'
  const dt = new Date(isoTime)
  if (Number.isNaN(dt.getTime())) return isHi ? 'बाद में' : 'later'
  if (!isHi) {
    return dt.toLocaleTimeString([], { hour: 'numeric' })
  }
  const hour24 = dt.getHours()
  const hour12 = hour24 % 12 || 12
  const period = hour24 < 5 ? 'रात' : hour24 < 12 ? 'सुबह' : hour24 < 17 ? 'दोपहर' : hour24 < 20 ? 'शाम' : 'रात'
  return `${period} ${hour12} बजे`
}

function getForecastInsight(forecast, language) {
  const isHi = language === 'hi'
  if (!Array.isArray(forecast) || forecast.length < 2) {
    return isHi ? 'प्रति घंटा पूर्वानुमान उपलब्ध नहीं है।' : 'Hourly forecast is not available.'
  }
  const first = forecast[0]?.aqi
  const minPoint = forecast.reduce((best, pt) => (pt.aqi < best.aqi ? pt : best), forecast[0])
  const maxPoint = forecast.reduce((worst, pt) => (pt.aqi > worst.aqi ? pt : worst), forecast[0])
  if (!Number.isFinite(first) || !Number.isFinite(minPoint?.aqi)) {
    return isHi ? 'प्रति घंटा पूर्वानुमान उपलब्ध नहीं है।' : 'Hourly forecast is not available.'
  }
  const minTime = formatForecastTime(minPoint.time, isHi)
  return isHi
    ? `पूर्वानुमान सीमा: ${minPoint.aqi}–${maxPoint.aqi} US AQI (सबसे कम ~${minTime})।`
    : `Forecast range: ${minPoint.aqi}–${maxPoint.aqi} US AQI (lowest near ${minTime}).`
}

const HI_VALUE_MAP = {
  // Household member display names (UI-only; stored names stay untouched)
  You: 'आप',
  Mother: 'माँ',
  Child: 'बच्चा',
  'Elderly parent': 'बुज़ुर्ग अभिभावक',
  'Aarav (Demo)': 'आरव (डेमो)',
  'Meera (Demo)': 'मीरा (डेमो)',
  'Kabir (Demo)': 'कबीर (डेमो)',
  'Dadi (Demo)': 'दादी (डेमो)',
  // Relationships
  Self: 'स्वयं',
  Parent: 'माता-पिता',
  Spouse: 'जीवनसाथी',
  Family: 'परिवार',
  // Outdoor activity
  Low: 'कम',
  Light: 'हल्की',
  Moderate: 'मध्यम',
  High: 'अधिक',
  // Travel preferences
  'Public transport': 'सार्वजनिक वाहन (मेट्रो/बस)',
  'Private vehicle': 'निजी वाहन',
  'School bus / car': 'स्कूल बस / कार',
  'Walking or cycling': 'पैदल या साइकिल',
  'Short errands': 'आसपास के छोटे काम',
  'Essential trips only': 'केवल जरूरी यात्रा',
  'Work from home': 'घर से काम',
  // Indoor equipment
  'No purifier': 'कोई प्यूरीफायर नहीं',
  'Window fan': 'विंडो पंखा',
  'Window / wall fan only': 'केवल खिड़की / दीवार पंखा',
  'HEPA purifier': 'HEPA प्यूरीफायर',
  'Air conditioner': 'एयर कंडीशनर',
  // Sensitivity
  None: 'कोई नहीं',
  Asthma: 'अस्थमा',
  Senior: 'वरिष्ठ',
  Pregnancy: 'गर्भावस्था',
  // Home assessment
  Gas: 'गैस',
  Electric: 'इलेक्ट्रिक / इंडक्शन',
  'Solid fuel / open flame': 'ठोस ईंधन / खुली आंच',
  'Working range hood / exhaust fan': 'चिमनी / एग्जॉस्ट फैन',
  'Outdoor-venting exhaust / chimney': 'बाहर जाने वाला एग्जॉस्ट / चिमनी',
  Limited: 'सीमित',
  // Common routines & individual segments
  'Office commute · Outdoor exercise': 'ऑफिस यात्रा · बाहरी व्यायाम',
  'Mostly at home · Cooking': 'अधिकतर घर पर · रसोई',
  'School · Outdoor activities': 'स्कूल · बाहरी गतिविधियां',
  'Essential outings · Rest at home': 'जरूरी बाहर जाना · घर पर आराम',
  'Metro + walk · Evening run': 'मेट्रो + पैदल · शाम की दौड़',
  'Home · Gas & frying': 'घर · गैस और तलना',
  'School sports · Cricket': 'स्कूल खेल · क्रिकेट',
  'Morning walk · Rest at home': 'सुबह की सैर · घर पर आराम',
  'Mostly at home': 'अधिकतर घर पर',
  'Office commute': 'ऑफिस यात्रा',
  'Outdoor exercise': 'बाहरी व्यायाम',
  Cooking: 'रसोई',
  School: 'स्कूल',
  'Outdoor activities': 'बाहरी गतिविधियां',
  'Essential outings': 'केवल जरूरी बाहर जाना',
  'Rest at home': 'घर पर आराम',
}

export function localizeValue(val, isHi) {
  if (!isHi || !val) return val
  return HI_VALUE_MAP[val] || val
}

export function localizeRoutine(val, isHi) {
  if (!isHi || !val) return val
  const trimmed = String(val).trim()
  if (HI_VALUE_MAP[trimmed]) return HI_VALUE_MAP[trimmed]
  if (trimmed.includes('·')) {
    return trimmed
      .split(/\s*·\s*/)
      .map((part) => HI_VALUE_MAP[part] || part)
      .join(' · ')
  }
  return trimmed
}

function getAqiBand(aqi) {
  if (!Number.isFinite(aqi)) return 'unavailable'
  if (aqi <= 50) return 'good'
  if (aqi <= 100) return 'moderate'
  if (aqi <= 150) return 'usg'
  if (aqi <= 200) return 'unhealthy'
  return 'very_unhealthy'
}

function classifyTravelMode(travel) {
  const t = String(travel || '').toLowerCase()
  if (t.includes('work from home') || t.includes('wfh')) return 'wfh'
  if (t.includes('essential') || t.includes('short errand')) return 'errands'
  if (t.includes('walk') || t.includes('cycl')) return 'active'
  if (t.includes('private')) return 'private'
  if (t.includes('school bus')) return 'school_bus'
  return 'public'
}

function classifyEquipmentMode(indoorEq, homePurifier) {
  const eq = String(indoorEq || '').toLowerCase()
  if (eq.includes('hepa') || (eq.includes('purifier') && !eq.includes('no purifier'))) return 'hepa'
  if (eq.includes('air conditioner') || eq === 'ac') return 'ac'
  if (eq.includes('window fan')) return 'window_fan'
  if (homePurifier && homePurifier !== 'None') return 'home_hepa'
  return 'none'
}

function parseRoutineFlags(routine, travelMode) {
  const r = String(routine || '').toLowerCase()
  const hasSchool = r.includes('school') || r.includes('स्कूल')
  const hasCommute = r.includes('commute') || r.includes('office') || r.includes('ऑफिस')
  const hasEssentialOutings = r.includes('essential') || r.includes('errand') || r.includes('जरूरी')
  const hasOutdoor = r.includes('outdoor') || r.includes('sport') || r.includes('exercise') || r.includes('walk') || r.includes('खेल') || r.includes('व्यायाम')
  const mentionsHome = r.includes('mostly at home') || r.includes('rest at home') || r.includes('work from home') || r.includes('wfh') || r.includes('घर')
  const isMostlyHome = (mentionsHome || travelMode === 'wfh') && !hasSchool && !hasCommute
  const isHomeOrEssential = isMostlyHome || (hasEssentialOutings && !hasSchool && !hasCommute)
  return { hasSchool, hasCommute, hasEssentialOutings, hasOutdoor, isMostlyHome, isHomeOrEssential }
}

function buildConditionSummary(activeConditions, aqiBand, isHi) {
  if (activeConditions.length === 0) return { outdoor: '', travel: '', indoor: '', whyExtra: '' }
  if (aqiBand === 'good') {
    return {
      outdoor: isHi
        ? ' हवा संतोषजनक है, फिर भी धुएँ या मुख्य सड़क के पास जाने से बचें।'
        : ' Air quality is good, though avoiding smoky corridors remains sensible.',
      travel: '',
      indoor: '',
      whyExtra: '',
    }
  }
  const hasAsthma = activeConditions.includes('asthma')
  const hasHeart = activeConditions.includes('heart')
  const hasPreg = activeConditions.includes('pregnancy')
  const hasChild5 = activeConditions.includes('child_under_5')
  const hasSenior65 = activeConditions.includes('older_adult_65')

  const outdoorParts = []
  if (hasAsthma && hasHeart) {
    outdoorParts.push(isHi
      ? 'श्वसन और हृदय संवेदनशीलता के लिए परिश्रम हल्का रखें, धुएँ से बचें और अपनी मौजूदा डॉक्टर-निर्देशित कार्य योजना का पालन करें।'
      : 'For respiratory and cardiovascular sensitivity, keep exertion gentle/indoors, avoid traffic smoke, and follow existing clinician guidance.')
  } else if (hasAsthma) {
    outdoorParts.push(isHi
      ? 'श्वसन संवेदनशीलता के कारण धुएँ/ठंडी हवा में तेज़ सांस लेने से बचें और अपनी मौजूदा अस्थमा कार्य योजना का पालन करें।'
      : 'For respiratory sensitivity, avoid smoke triggers during deep breathing and follow the existing clinician-provided asthma action plan.')
  } else if (hasHeart) {
    outdoorParts.push(isHi
      ? 'हृदय संवेदनशीलता के कारण भारी या लगातार बाहरी परिश्रम से बचें और थकान महसूस होने पर तुरंत रुकें।'
      : 'For cardiovascular sensitivity, avoid strenuous or sustained outdoor exertion and stop immediately if unusually fatigued.')
  }
  if (hasChild5) {
    outdoorParts.push(isHi
      ? 'छोटे बच्चों के लिए घर के अंदर खेल चुनें।'
      : 'Prioritize indoor play for young children.')
  }
  if (hasSenior65) {
    outdoorParts.push(isHi
      ? 'अधिक AQI में लंबे समय तक बाहर न रहें।'
      : 'Limit prolonged outdoor stays.')
  }
  if (hasPreg) {
    outdoorParts.push(isHi
      ? 'ट्रैफिक और घरेलू धुएँ से दूरी बनाए रखें।'
      : 'Minimize traffic exhaust and indoor smoke exposure.')
  }

  let travelNote = ''
  if (hasAsthma) {
    travelNote = isHi
      ? ' धुएँ वाले स्टॉप से दूर रहें ताकि सांस की नली में जलन न हो।'
      : ' Stay clear of idling exhaust to avoid airway irritation.'
  } else if (hasHeart) {
    travelNote = isHi
      ? ' व्यस्त सड़कों पर तेज़ चलने या भारी सामान उठाने से बचें।'
      : ' Avoid brisk exertion or rushing along congested roads.'
  }

  let indoorNote = ''
  if (hasAsthma || hasPreg || hasChild5 || hasSenior65) {
    indoorNote = isHi
      ? ' कमरों को धुआँ-मुक्त और धूल-रहित रखें।'
      : ' Keep indoor air free of smoke and settled dust triggers.'
  }

  let whyExtra = ''
  if (hasAsthma && !hasHeart) {
    whyExtra = isHi
      ? ' अस्थमा/श्वसन संवेदनशीलता में सूक्ष्म कण श्वासनली में जलन बढ़ा सकते हैं।'
      : ' Fine particles can irritate sensitive airways.'
  } else if (hasHeart && !hasAsthma) {
    whyExtra = isHi
      ? ' उच्च PM2.5 और भारी परिश्रम हृदय व रक्तवाहिकाओं पर अतिरिक्त दबाव डाल सकते हैं।'
      : ' Elevated PM2.5 combined with heavy exertion adds cardiovascular strain.'
  } else if (hasAsthma && hasHeart) {
    whyExtra = isHi
      ? ' श्वसन और हृदय संवेदनशीलता में सूक्ष्म कण और भारी परिश्रम दोनों जोखिम बढ़ाते हैं।'
      : ' Fine particles and heavy exertion increase both airway irritation and cardiovascular strain.'
  }

  return {
    outdoor: outdoorParts.length ? ` ${outdoorParts.join(' ')}` : '',
    travel: travelNote,
    indoor: indoorNote,
    whyExtra,
  }
}

function getIndoorEquipmentDetails({ equipMode, indoorEq, roomEn, roomHi, aqiBand, isSensitive, isHi, aqiEvidence, indoorHealthNote }) {
  const localEq = localizeValue(equipMode === 'home_hepa' ? 'HEPA purifier' : indoorEq, isHi)
  const isGood = aqiBand === 'good'
  const isModerate = aqiBand === 'moderate'
  const priority = isGood
    ? 'low'
    : (aqiBand === 'unhealthy' || aqiBand === 'very_unhealthy' ? 'high' : (isModerate && !isSensitive ? 'low' : 'medium'))

  if (isGood) {
    let what = isHi
      ? `वर्तमान AQI अच्छा है—${roomHi} में ताज़ी हवा के लिए प्राकृतिक वेंटिलेशन करें और नियमित रूप से गीला पोंछा लगाएं।${indoorHealthNote}`
      : `Air quality is good—open windows briefly for fresh air in ${roomEn} and keep surfaces clean with routine damp wiping.${indoorHealthNote}`
    if (equipMode === 'hepa' || equipMode === 'home_hepa') {
      what = isHi
        ? `वर्तमान AQI अच्छा है—${roomHi} में ताज़ी हवा के लिए खिड़कियां खोल सकते हैं; ${localEq} को कम/ऑटो मोड पर वैकल्पिक रूप से चलाएं।${indoorHealthNote}`
        : `Air quality is good—you can air out ${roomEn} naturally and run your ${localEq} on low/auto only if needed for dust.${indoorHealthNote}`
    }
    return {
      priority,
      what,
      evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
    }
  }

  if (isModerate) {
    if (equipMode === 'hepa' || equipMode === 'home_hepa') {
      return {
        priority,
        what: isHi
          ? `${roomHi} में सड़क-तरफ की खिड़कियां व्यस्त ट्रैफिक समय में बंद रखें और ${localEq} को मध्यम/ऑटो मोड पर बैठने या सोने की जगह के पास चलाएं।${indoorHealthNote}`
          : `Close traffic-facing windows in ${roomEn} during rush hour and run your ${localEq} on auto/medium near where you spend time.${indoorHealthNote}`,
        evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
      }
    }
    if (equipMode === 'ac') {
      return {
        priority,
        what: isHi
          ? `${roomHi} में एसी को रीसर्कुलेशन मोड पर चलाएं ताकि बाहरी धूल कम आए; ध्यान दें कि सामान्य एसी PM2.5 फ़िल्टर नहीं करता।${indoorHealthNote}`
          : `Use recirculation mode on the air conditioner in ${roomEn} during busy traffic hours; note that an ordinary AC does not filter PM2.5 unless fitted with a suitable filter.${indoorHealthNote}`,
        evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
      }
    }
    if (equipMode === 'window_fan') {
      return {
        priority,
        what: isHi
          ? `पीक ट्रैफिक समय में ${roomHi} का विंडो पंखा न चलाएं क्योंकि यह बाहरी धुआँ अंदर ला सकता है और हवा फ़िल्टर नहीं करता।${indoorHealthNote}`
          : `Avoid running the window fan in ${roomEn} during rush hour, as it draws outdoor traffic exhaust indoors without filtering particles.${indoorHealthNote}`,
        evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
      }
    }
    return {
      priority,
      what: isHi
        ? `${roomHi} की सड़क-तरफ की खिड़कियां ट्रैफिक पीक में बंद रखें और गीले कपड़े से धूल साफ करें।${indoorHealthNote}`
        : `Keep traffic-facing windows closed in ${roomEn} during rush hour and damp-wipe dust.${indoorHealthNote}`,
      evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
    }
  }

  // Elevated / Unhealthy / Very Unhealthy / Unavailable
  if (equipMode === 'hepa' || equipMode === 'home_hepa') {
    return {
      priority,
      what: isHi
        ? `${roomHi} की खिड़कियां पीक समय में बंद रखें और ${localEq} को मध्यम/ऑटो मोड पर बैठने या सोने की जगह के करीब चलाएं—HEPA फ़िल्टर सूक्ष्म कण (PM2.5) कम करने में मदद करता है।${indoorHealthNote}`
        : `Keep ${roomEn} windows closed during outdoor peaks and run your ${localEq} on medium/auto near where you sit or sleep to filter fine particles (PM2.5).${indoorHealthNote}`,
      evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
    }
  }
  if (equipMode === 'ac') {
    return {
      priority,
      what: isHi
        ? `${roomHi} में एसी को बाहरी हवा (फ्रेश-एयर) की बजाय रीसर्कुलेशन/क्लोज़्ड-वेंट मोड पर चलाएं और खिड़कियां बंद रखें; ध्यान दें कि सामान्य एसी PM2.5 कण फ़िल्टर नहीं करता।${indoorHealthNote}`
        : `Set the air conditioner in ${roomEn} to recirculation/closed-vent mode where supported and keep windows shut; note that a standard AC does not filter PM2.5 unless fitted with a suitable filter.${indoorHealthNote}`,
      evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
    }
  }
  if (equipMode === 'window_fan') {
    return {
      priority,
      what: isHi
        ? `उच्च AQI के समय ${roomHi} का विंडो पंखा बंद रखें क्योंकि यह बाहरी प्रदूषित हवा अंदर खींच सकता है और हवा को फ़िल्टर नहीं करता; इसे केवल कम-AQI समय में चलाएं।${indoorHealthNote}`
        : `Keep the window fan off in ${roomEn} during elevated AQI—it can draw polluted outdoor air indoors and does not filter particles; use it only during cleaner forecast windows.${indoorHealthNote}`,
      evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
    }
  }
  return {
    priority,
    what: isHi
      ? `${roomHi} की सड़क-तरफ की खिड़कियां पीक समय में बंद रखें, दरवाज़े के नीचे गैप रोकें और सूखी झाड़ू की जगह गीला पोंछा/कपड़ा उपयोग करें।${indoorHealthNote}`
      : `Keep traffic-facing windows closed in ${roomEn} during peaks, seal door gaps, and damp-wipe or wet-mop instead of dry sweeping.${indoorHealthNote}`,
    evidence: `${isHi ? `उपकरण: ${localEq}` : `Indoor setup: ${localEq}`} · ${aqiEvidence}`,
  }
}

function getTravelDetails({ travel, travelMode, routineFlags, aqiBand, isSensitive, isHi, role, aqiEvidence, forecastNote, travelHealthNote }) {
  const localTravel = localizeValue(travel, isHi)
  const { isHomeOrEssential, hasSchool } = routineFlags
  const isStudentNonSchool = role === 'Student' && isHomeOrEssential && !hasSchool
  const isGood = aqiBand === 'good'
  const isModerate = aqiBand === 'moderate'

  let priority = 'low'
  if (!isGood) {
    if (isModerate) {
      priority = isSensitive && travelMode === 'active' ? 'medium' : 'low'
    } else if (travelMode === 'wfh' || isHomeOrEssential) {
      priority = aqiBand === 'very_unhealthy' || aqiBand === 'unhealthy' ? 'medium' : 'low'
    } else {
      priority = 'high'
    }
  }

  let title = isHi ? 'निकलने से पहले AQI और कम-प्रभाव यात्रा' : 'Check AQI & choose a lower-exposure commute'
  if (role === 'Student' && !isStudentNonSchool) {
    title = isHi ? 'स्कूल आने-जाने का सुरक्षित तरीका' : 'Lower exposure on the school commute'
  } else if (travelMode === 'wfh' || routineFlags.isMostlyHome) {
    title = isHi ? 'घर पर रहते हुए अनावश्यक यात्रा टालें' : 'Minimize peak-hour trips while mostly at home'
  } else if (travelMode === 'errands' || routineFlags.hasEssentialOutings) {
    title = isHi ? 'जरूरी काम कम-AQI समय में निपटाएं' : 'Time essential outings for cleaner hours'
  } else if (travelMode === 'active') {
    title = isHi ? 'पैदल या साइकिल यात्रा का सुरक्षित समय और मार्ग' : 'Shift walking/cycling to quieter streets & cleaner hours'
  }

  let when = role === 'Student' && !isStudentNonSchool
    ? (isHi ? 'स्कूल जाते और लौटते समय' : 'Morning drop-off & afternoon pickup')
    : (isHi ? 'घर से निकलने से 15 मिनट पहले' : '15 minutes before departure')

  if (isGood) {
    return {
      priority: 'low',
      title: isHi ? 'सामान्य यात्रा के लिए सुरक्षित हवा' : 'Normal travel under good air quality',
      what: isHi
        ? `वर्तमान AQI अच्छा है—${localTravel} से यात्रा सामान्य रूप से सुरक्षित है; संभव हो तो व्यस्त चौराहों के पास रुकने से बचें।${travelHealthNote}`
        : `Air quality is good—${localTravel.toLowerCase()} travel is generally suitable; prefer quieter streets away from heavy idling where convenient.${travelHealthNote}`,
      why: isHi
        ? 'अच्छे AQI में बाहरी यात्रा से कण संपर्क कम रहता है।'
        : 'Overall particulate levels are low, though avoiding idling exhaust remains a good habit.',
      when,
      evidence: `${isHi ? `यात्रा: ${localTravel}` : `Travel: ${localTravel}`} · ${aqiEvidence}`,
    }
  }

  let what = ''
  let why = isHi
    ? 'सड़क किनारे वाहनों के ठीक पास प्रदूषण का स्तर क्षेत्रीय औसत से अधिक हो सकता है।'
    : 'Roadside traffic corridors can have higher localized exhaust exposure than area-wide averages.'

  if (travelMode === 'private') {
    what = isHi
      ? `निजी वाहन से यात्रा करते समय ट्रैफिक जाम में खिड़कियां बंद रखें और केबिन एसी को रीसर्कुलेशन मोड पर चलाएं।`
      : `In a private vehicle, keep windows closed and switch cabin airflow to recirculate during traffic congestion.`
    why = isHi
      ? 'ट्रैफिक जाम में फ्रेश-एयर मोड से आगे चल रहे वाहनों का धुआँ सीधे केबिन में आ सकता है।'
      : 'Recirculating cabin air reduces vehicle exhaust drawn in from bumper-to-bumper traffic.'
  } else if (travelMode === 'public') {
    what = isHi
      ? `सार्वजनिक वाहन (मेट्रो/बस) में बंद केबिन चुनें, खड़ी या धुआँ छोड़ती बसों/ऑटो के पास प्रतीक्षा कम करें और व्यस्त चौराहों से दूर खड़े हों।`
      : `For public transport, use enclosed metro/bus seating, step back from idling vehicles at stops, and minimize roadside waiting.`
    why = isHi
      ? 'बस स्टॉप और चौराहों पर खड़ी गाड़ियों के पास PM2.5 का स्तर काफी अधिक होता है।'
      : 'Curbside waiting beside idling buses and traffic junctions raises short-term exhaust exposure.'
  } else if (travelMode === 'school_bus') {
    what = isHi
      ? `स्कूल बस या कार में बंद खिड़की वाली सीट चुनें और पिकअप/ड्रॉप के समय खड़ी गाड़ियों के पास इंतज़ार कम करें।`
      : `In a school bus or carpool, use enclosed seating away from idling pickup zones and heavy traffic junctions.`
    why = isHi
      ? 'सुबह और दोपहर स्कूल के समय सड़क किनारे वाहन धुआँ अधिक होता है।'
      : 'Morning and afternoon school runs often coincide with traffic-corridor emission peaks.'
  } else if (travelMode === 'active') {
    what = isHi
      ? `पैदल या साइकिल यात्रा को मुख्य सड़कों की बजाय शांत गलियों से करें, पूर्वानुमान के सबसे कम AQI समय को चुनें और उच्च AQI में अच्छी फिटिंग वाला मास्क उपयोग करें।`
      : `For walking or cycling, take quieter side streets away from main roads, shift trips to the lowest-AQI forecast hour, and consider a well-fitting mask when AQI is elevated.`
    why = isHi
      ? 'पैदल चलने या साइकिल चलाने में गहरी सांस लेने से सड़क के धुएँ का संपर्क बढ़ जाता है।'
      : 'Higher breathing rates along busy roads increase inhaled roadside particles.'
    when = isHi ? 'कम-AQI पूर्वानुमान वाले समय में' : 'During the lowest-AQI forecast window'
  } else if (travelMode === 'wfh') {
    what = isHi
      ? `घर से काम/अध्ययन के कारण सुबह-शाम की पीक ट्रैफिक यात्रा टालें; जरूरी बाहर जाना पूर्वानुमान के सबसे साफ समय पर रखें।`
      : `With work from home, skip peak-hour commutes and schedule any necessary errands during cleaner midday forecast windows.`
    why = isHi
      ? 'पीक ट्रैफिक समय में बाहर न निकलने से दैनिक कण संपर्क काफी कम रहता है।'
      : 'Avoiding peak commuter traffic keeps daily particulate exposure substantially lower.'
    when = isHi ? 'केवल जरूरी काम से पहले' : 'Before any necessary daytime errand'
  } else {
    what = isHi
      ? `केवल जरूरी काम एक साथ जोड़कर कम ट्रैफिक वाले समय में निपटाएं और मुख्य सड़कों के बजाय शांत रास्ते चुनें।`
      : `Combine essential trips into a single outing during cleaner forecast hours and avoid lingering beside busy roads.`
    when = isHi ? 'दोपहर के कम-AQI समय में' : 'Midday or lowest-AQI forecast hour'
  }

  if (isHomeOrEssential && travelMode !== 'wfh' && travelMode !== 'errands') {
    what += isHi
      ? ` दिनचर्या घर या केवल जरूरी कामों पर केंद्रित है, इसलिए बाहर जाना संक्षिप्त और कम-AQI समय में रखें।`
      : ` Since your routine is home-based or essential outings only, keep trips brief and timed to cleaner hours.`
  }
  what += travelHealthNote

  return {
    priority,
    title,
    what,
    why,
    when,
    evidence: `${isHi ? `यात्रा: ${localTravel}` : `Travel: ${localTravel}`} · ${aqiEvidence}${travelMode === 'active' || travelMode === 'wfh' || travelMode === 'errands' ? ` · ${forecastNote}` : ''}`,
  }
}

function getOutdoorActivityDetails({ memberName, outdoorActivity, routineFlags, aqiBand, isSensitive, sensitivity, healthNotes, isHi, role, aqiEvidence, forecastNote }) {
  const localAct = localizeValue(outdoorActivity, isHi)
  const localSens = localizeValue(sensitivity, isHi)
  const act = String(outdoorActivity || 'Moderate').toLowerCase()
  const isLow = act === 'low' || act === 'light'
  const isHigh = act === 'high'
  const { isHomeOrEssential, hasSchool, hasOutdoor } = routineFlags
  const isGood = aqiBand === 'good'
  const isModerate = aqiBand === 'moderate'
  const isHighAqi = aqiBand === 'unhealthy' || aqiBand === 'very_unhealthy'

  if (isGood) {
    return {
      priority: 'low',
      title: role === 'Student' && hasSchool && !isHomeOrEssential
        ? (isHi ? 'सामान्य बाहरी खेल और स्कूल पीई' : 'Outdoor sports & playtime look good')
        : (isHi ? 'बाहरी गतिविधि के लिए अच्छी हवा' : 'Outdoor activity is suitable today'),
      what: isHi
        ? `${memberName} के लिए वर्तमान AQI संतोषजनक है—${localAct} बाहरी गतिविधि सामान्य रूप से की जा सकती है।${healthNotes.outdoor}`
        : `Current air quality is good—${outdoorActivity.toLowerCase()} outdoor activity for ${memberName} is generally suitable.${healthNotes.outdoor}`,
      why: isHi
        ? 'अच्छे AQI में सामान्य बाहरी गतिविधि से श्वसन या कण जोखिम कम रहता है।'
        : 'Low ambient particle levels make normal outdoor time safe for most people.',
      when: isHi ? 'सामान्य दैनिक समय के अनुसार' : 'During your regular schedule',
      evidence: `${isHi ? `गतिविधि: ${localAct}` : `Outdoor activity: ${localAct}`} · ${aqiEvidence} · ${forecastNote}`,
    }
  }

  if (isLow) {
    const priority = isHighAqi && isSensitive ? 'high' : (isHighAqi ? 'medium' : (isModerate && !isSensitive ? 'low' : 'medium'))
    const title = isHi
      ? 'हल्की बाहरी गतिविधि को सुरक्षित समय पर रखें'
      : 'Keep light outdoor time brief & well-timed'
    const what = isHi
      ? `${memberName} की बाहरी गतिविधि ${localAct} है—जब AQI ${isModerate ? 'मध्यम' : 'अधिक'} हो तो बाहर के काम छोटे व शांत रखें, भारी ट्रैफिक समय से बचें और मुख्य समय घर के अंदर बिताएं।${healthNotes.outdoor}`
      : `With ${outdoorActivity.toLowerCase()} outdoor activity, keep brief outings calm and short during ${isModerate ? 'moderate' : 'elevated'} AQI, avoid busy roads, and prioritize cleaner forecast windows.${healthNotes.outdoor}`
    const why = isHi
      ? `कम बाहरी गतिविधि में तेज़ व्यायाम पहले से कम है, इसलिए अनावश्यक पीक-समय के संपर्क से बचना मुख्य लक्ष्य है।${healthNotes.whyExtra}`
      : `Because vigorous outdoor exertion is already minimal, the main focus is avoiding peak roadside pollution during short outings.${healthNotes.whyExtra}`
    const when = isHi ? 'जरूरी बाहर जाने से पहले जांचें' : 'Before brief outings or errands'
    return {
      priority,
      title,
      what,
      why,
      when,
      evidence: `${isHi ? `गतिविधि: ${localAct}` : `Outdoor activity: ${localAct}`} · ${aqiEvidence} · ${forecastNote}`,
    }
  }

  // Moderate or High outdoor activity under Moderate / USG / Unhealthy / Very Unhealthy / Unavailable AQI
  let priority = 'medium'
  if (isHighAqi) {
    priority = 'high'
  } else if (aqiBand === 'usg' || aqiBand === 'unavailable') {
    priority = isHigh || isSensitive ? 'high' : 'medium'
  } else if (isModerate) {
    priority = isSensitive ? 'medium' : 'low'
  }

  let title = isHi ? 'बाहरी गतिविधि का समय और तीव्रता संतुलित करें' : 'Pace outdoor activity & check timing'
  if (role === 'Student' && hasSchool && !isHomeOrEssential) {
    title = isHi ? 'खेल और बाहरी गतिविधि की सावधानी' : 'Adjust outdoor sports & playtime'
  } else if (isHomeOrEssential && !hasOutdoor) {
    title = isHi ? 'बाहर जाने की गतिविधि हल्की और संक्षिप्त रखें' : 'Keep outdoor activity brief & well-timed'
  } else if (hasOutdoor) {
    title = isHi ? 'बाहरी व्यायाम का स्थान और समय समायोजित करें' : 'Adjust outdoor exercise intensity & timing'
  }

  let what = ''
  if (isHighAqi) {
    what = isHigh
      ? (isHi
          ? `${memberName} की उच्च बाहरी गतिविधि को देखते हुए तेज़ दौड़-भाग या खेल अभी घर/हॉल के अंदर करें; यह सामान्य स्वास्थ्य सावधानी है, चिकित्सीय सलाह नहीं।${healthNotes.outdoor}`
          : `With high outdoor activity and elevated AQI, move vigorous running, sports, or PE indoors for ${memberName} (general precaution, not medical diagnosis).${healthNotes.outdoor}`)
      : (isHi
          ? `AQI अधिक होने पर मध्यम बाहरी गतिविधि को घर के अंदर या कम-तीव्रता वाली गतिविधि में बदलें।${healthNotes.outdoor}`
          : `Shift moderate outdoor activity indoors or keep exertion light while AQI is elevated.${healthNotes.outdoor}`)
  } else if (isModerate) {
    what = isHigh || isSensitive
      ? (isHi
          ? `मध्यम AQI में लंबे और भारी बाहरी खेल कम रखें, नियमित ब्रेक लें और मुख्य सड़कों से दूर साफ समय चुनें।${healthNotes.outdoor}`
          : `Under moderate AQI, ease prolonged vigorous outdoor sessions, take breaks, and prefer cleaner hours away from busy roads.${healthNotes.outdoor}`)
      : (isHi
          ? `मध्यम AQI में बाहरी गतिविधि सामान्य रूप से कर सकते हैं, बस भारी ट्रैफिक वाली सड़कों से दूर रहें।${healthNotes.outdoor}`
          : `Under moderate AQI, outdoor activity is generally okay—just avoid exercising beside heavy traffic.${healthNotes.outdoor}`)
  } else {
    // USG (101-150) or Unavailable
    what = isHigh
      ? (isHi
          ? `उच्च बाहरी गतिविधि को थोड़ा हल्का करें, लंबे खेल में घर के अंदर ब्रेक लें और पूर्वानुमान के सबसे कम AQI घंटे चुनें (संवेदनशीलता: ${localSens})।${healthNotes.outdoor}`
          : `Scale back intense outdoor sessions, take indoor breaks, and schedule active time during the lowest-AQI forecast hour.${healthNotes.outdoor}`)
      : (isHi
          ? `मध्यम बाहरी गतिविधि को पूर्वानुमान के सबसे कम AQI समय पर रखें और भारी सांस वाले व्यायाम सीमित रखें।${healthNotes.outdoor}`
          : `Keep moderate outdoor activity to the lowest-AQI forecast hour and avoid prolonged heavy exertion.${healthNotes.outdoor}`)
  }

  const why = isHi
    ? `खेल या गतिविधि के दौरान तेज़ और गहरी सांस लेने से प्रदूषित हवा अधिक मात्रा में फेफड़ों तक जाती है।${healthNotes.whyExtra}`
    : `Faster, deeper breathing during moderate-to-high activity increases the amount of polluted air inhaled.${healthNotes.whyExtra}`

  const when = role === 'Student' && hasSchool && !isHomeOrEssential
    ? (isHi ? 'स्कूल पीई और शाम के खेल से पहले जांचें' : 'Before school PE and afternoon play')
    : (hasOutdoor
        ? (isHi ? 'सुबह या शाम के वर्कआउट से पहले' : 'Before morning or evening workouts')
        : (isHi ? 'बाहर निकलने से पहले जांचें' : 'Before stepping outside'))

  return {
    priority,
    title,
    what,
    why,
    when,
    evidence: `${isHi ? `गतिविधि: ${localAct}` : `Outdoor activity: ${localAct}`} · ${aqiEvidence} · ${forecastNote}`,
  }
}

export function buildPersonalizedActionPlan({
  member,
  homeAssessment,
  preferences,
  air,
  forecast,
  dataStatus,
  language,
}) {
  const isHi = language === 'hi'
  const hasLiveAqi = Number.isFinite(air?.aqi) && dataStatus !== 'unavailable'
  const aqi = hasLiveAqi ? air.aqi : null
  const pm25 = Number.isFinite(air?.pm25) ? air.pm25 : null
  const aqiBand = getAqiBand(aqi)
  const isGoodAqi = aqiBand === 'good'
  const isHighAqi = aqiBand === 'unhealthy' || aqiBand === 'very_unhealthy'
  const isElevatedAqi = aqiBand === 'usg' || isHighAqi || aqiBand === 'unavailable'
  const isStale = dataStatus === 'stale'

  const effectiveMember = member || {
    id: 'general',
    name: isHi ? 'परिवार' : 'Household',
    role: 'Family',
    routine: isHi ? 'दैनिक योजना' : 'Daily planning',
    sensitivity: preferences?.sensitivity || 'None',
    travelPreference: preferences?.commute || 'Public transport',
    outdoorActivity: 'Moderate',
    indoorEquipment: preferences?.indoor || 'No purifier',
  }

  const rawSensitivity = effectiveMember.sensitivity || preferences?.sensitivity || 'None'
  const healthList = normalizeHealthSensitivities(effectiveMember.healthSensitivities)
  const hasExplicitOptOut = healthList.includes('none') || healthList.includes('prefer_not_to_say')
  let activeConditions = healthList.filter((id) => id !== 'none' && id !== 'prefer_not_to_say')
  if (activeConditions.length === 0 && !hasExplicitOptOut) {
    if (rawSensitivity === 'Asthma') activeConditions = ['asthma']
    else if (rawSensitivity === 'Pregnancy') activeConditions = ['pregnancy']
  }

  const roleAgeSensitive = effectiveMember.role === 'Student' || effectiveMember.role === 'Senior'
  const isSensitive = activeConditions.length > 0 || (!hasExplicitOptOut && (rawSensitivity !== 'None' || roleAgeSensitive)) || (hasExplicitOptOut && roleAgeSensitive)
  const sensitivity = hasExplicitOptOut ? 'None' : rawSensitivity
  const travel = effectiveMember.travelPreference || preferences?.commute || 'Public transport'
  const travelMode = classifyTravelMode(travel)
  const outdoorActivity = effectiveMember.outdoorActivity || 'Moderate'
  const routine = effectiveMember.routine || ''
  const routineFlags = parseRoutineFlags(routine, travelMode)
  const indoorEq = effectiveMember.indoorEquipment || preferences?.indoor || 'No purifier'
  const equipMode = classifyEquipmentMode(indoorEq, homeAssessment?.purifier)
  const isOutdoorExhaust = homeAssessment?.exhaust === 'Outdoor-venting exhaust / chimney'
    || homeAssessment?.exhaust === 'Working range hood / exhaust fan'
  const isCombustion = homeAssessment?.cookingFuel === 'Gas' || homeAssessment?.cookingFuel === 'Solid fuel / open flame'
  const forecastNote = getForecastInsight(forecast, language)

  const aqiEvidence = aqi !== null
    ? (isHi
        ? `US AQI ${aqi}${pm25 !== null ? ` · PM2.5 ${pm25} µg/m³` : ''}${isStale ? ' (पुराना डेटा)' : ' (मॉडल)'}`
        : `US AQI ${aqi}${pm25 !== null ? ` · PM2.5 ${pm25} µg/m³` : ''}${isStale ? ' (stale reading)' : ' (modelled)'}`)
    : (isHi ? 'वर्तमान AQI डेटा अनुपलब्ध — सामान्य सुरक्षा सलाह' : 'Current AQI unavailable — safe general guidance')

  const healthNotes = buildConditionSummary(activeConditions, aqiBand, isHi)
  const healthSig = activeConditions.slice().sort().join(',') || (hasExplicitOptOut ? 'optout' : sensitivity)
  const routineSig = routineFlags.isHomeOrEssential ? (routineFlags.isMostlyHome ? 'home' : 'essential') : (routineFlags.hasSchool ? 'school' : 'commute')
  const role = effectiveMember.role

  if (role === 'Mother') {
    const indoorDetails = getIndoorEquipmentDetails({
      equipMode,
      indoorEq,
      roomEn: 'living spaces',
      roomHi: 'लिविंग रूम',
      aqiBand,
      isSensitive,
      isHi,
      aqiEvidence,
      indoorHealthNote: healthNotes.indoor,
    })
    const travelDetails = getTravelDetails({
      travel,
      travelMode,
      routineFlags,
      aqiBand,
      isSensitive,
      isHi,
      role,
      aqiEvidence,
      forecastNote,
      travelHealthNote: healthNotes.travel,
    })
    const isLowAct = outdoorActivity.toLowerCase() === 'low' || outdoorActivity.toLowerCase() === 'light'
    const motherOutingPriority = isGoodAqi
      ? 'low'
      : (isHighAqi || (!isLowAct && isElevatedAqi) || (isSensitive && isElevatedAqi) ? 'high' : 'medium')
    const localFuel = localizeValue(homeAssessment?.cookingFuel || 'Gas', isHi)
    const localExhaust = localizeValue(homeAssessment?.exhaust || 'Limited', isHi)
    const localSmoke = localizeValue(homeAssessment?.indoorSmoke || 'None', isHi)
    const localAct = localizeValue(outdoorActivity, isHi)
    return [
      {
        id: 'mother-cooking-ventilation',
        signature: `mother-cooking-ventilation|${homeAssessment?.cookingFuel}|${homeAssessment?.exhaust}|${homeAssessment?.kitchenLayout}`,
        priority: isCombustion && !isOutdoorExhaust ? 'high' : 'medium',
        title: isHi ? 'रसोई में सुरक्षित वेंटिलेशन और कम धुआँ' : 'Keep kitchen ventilation safe while cooking',
        what: isHi
          ? (isOutdoorExhaust
              ? `खाना बनाते समय बाहर जाने वाला एग्जॉस्ट चलाएं, बर्तन ढकें और ${homeAssessment?.kitchenLayout === 'Separate kitchen with door' ? 'रसोई का दरवाज़ा बंद रखें।' : 'भाप/प्रेशर कुकिंग चुनें।'}`
              : `${localFuel} पर खाना बनाते समय बर्तन ढकें, कम धुआँ वाले तरीके अपनाएं और रसोई को कभी सील न करें।`)
          : (isOutdoorExhaust
              ? `Run your outdoor-venting exhaust while cooking on ${homeAssessment?.cookingFuel || 'your stove'}, use pan lids, and ${homeAssessment?.kitchenLayout === 'Separate kitchen with door' ? 'keep the kitchen door closed.' : 'prefer steaming/pressure cooking.'}`
              : `With ${homeAssessment?.cookingFuel || 'gas'} and ${homeAssessment?.exhaust || 'limited exhaust'}, use pan lids, low-smoke cooking, and keep safe kitchen airflow—never seal the kitchen during combustion.`),
        why: isHi
          ? 'खाना पकाने का धुआँ और अधूरा दहन घर के अंदर PM2.5 व कार्बन मोनोऑक्साइड (CO) बढ़ा सकते हैं।'
          : 'Cooking smoke and incomplete combustion raise indoor particles and carbon monoxide (CO) risk; HEPA filters do not remove CO.',
        when: isHi ? 'हर बार खाना पकाते समय' : 'During every cooking session',
        evidence: isHi
          ? `रसोई: ${localFuel} · एग्जॉस्ट: ${localExhaust} · ${aqiEvidence}`
          : `Kitchen: ${homeAssessment?.cookingFuel || 'Gas'} · Exhaust: ${homeAssessment?.exhaust || 'Limited'} · ${aqiEvidence}`,
      },
      {
        id: 'mother-indoor-smoke',
        signature: `mother-indoor-smoke|${equipMode}|${homeAssessment?.indoorSmoke}|${aqiBand}|${healthSig}`,
        priority: homeAssessment?.indoorSmoke && homeAssessment.indoorSmoke !== 'None' ? 'high' : indoorDetails.priority,
        title: isHi ? 'घर के अंदर हवा और धुआँ सुरक्षित रखें' : 'Protect indoor air & reduce smoke/dust',
        what: isHi
          ? `धूपबत्ती, मोमबत्ती या कचरा जलाना बंद रखें। ${indoorDetails.what}`
          : `Avoid burning incense or candles indoors. ${indoorDetails.what}`,
        why: isHi
          ? `बंद कमरे में धूपबत्ती, धूल और गलत वेंटिलेशन से कण प्रदूषण तेजी से बढ़ता है।${healthNotes.whyExtra}`
          : `Indoor smoke, settled dust, and unguarded outdoor air intake raise fine particles inside living areas.${healthNotes.whyExtra}`,
        when: isHi ? 'दिन भर, खासकर सफाई के समय' : 'Throughout the day and during cleaning',
        evidence: isHi
          ? `घरेलू धुआँ: ${localSmoke} · ${indoorDetails.evidence}`
          : `Indoor smoke: ${homeAssessment?.indoorSmoke || 'None'} · ${indoorDetails.evidence}`,
      },
      {
        id: 'mother-outings-windows',
        signature: `mother-outings-windows|${travelMode}|${outdoorActivity}|${routineSig}|${aqiBand}|${healthSig}`,
        priority: motherOutingPriority,
        title: isHi ? 'खिड़कियां, यात्रा और बाहरी काम का समय तय करें' : 'Time errands, travel & window opening',
        what: isHi
          ? `${isElevatedAqi ? 'जब कोई दहन न हो रहा हो तब पीक में खिड़कियां बंद रखें।' : 'ताज़ी हवा के लिए कम-AQI समय में थोड़ी देर क्रॉस-वेंटिलेशन करें।'} ${travelDetails.what}${healthNotes.outdoor}`
          : `${isElevatedAqi ? 'Keep living-room windows closed during outdoor peaks (when not cooking).' : 'Air out living spaces briefly when outdoor air is cleaner.'} ${travelDetails.what}${healthNotes.outdoor}`,
        why: isHi
          ? `बाहरी धुंध को लिविंग रूम में आने से रोकता है और यात्रा व बाहरी गतिविधि के अनुसार संपर्क कम करता है।${healthNotes.whyExtra}`
          : `Reduces outdoor particle intrusion while tailoring errands and travel exposure to your routine.${healthNotes.whyExtra}`,
        when: travelDetails.when,
        evidence: `${travelDetails.evidence} · ${isHi ? `गतिविधि: ${localAct}` : `Activity: ${outdoorActivity}`} · ${forecastNote}`,
      },
    ]
  }

  if (role === 'Student') {
    const outdoorDetails = getOutdoorActivityDetails({
      memberName: effectiveMember.name,
      outdoorActivity,
      routineFlags,
      aqiBand,
      isSensitive,
      sensitivity,
      healthNotes,
      isHi,
      role,
      aqiEvidence,
      forecastNote,
    })
    const travelDetails = getTravelDetails({
      travel,
      travelMode,
      routineFlags,
      aqiBand,
      isSensitive,
      isHi,
      role,
      aqiEvidence,
      forecastNote,
      travelHealthNote: healthNotes.travel,
    })
    const indoorDetails = getIndoorEquipmentDetails({
      equipMode,
      indoorEq,
      roomEn: 'the study and sleeping room',
      roomHi: 'पढ़ाई और सोने के कमरे',
      aqiBand,
      isSensitive,
      isHi,
      aqiEvidence,
      indoorHealthNote: healthNotes.indoor,
    })
    return [
      {
        id: 'child-outdoor-play',
        signature: `child-outdoor-play|${outdoorActivity}|${routineSig}|${aqiBand}|${healthSig}`,
        ...outdoorDetails,
      },
      {
        id: 'child-school-commute',
        signature: `child-school-commute|${travelMode}|${routineSig}|${aqiBand}|${healthSig}`,
        ...travelDetails,
      },
      {
        id: 'child-study-room',
        signature: `child-study-room|${equipMode}|${aqiBand}|${healthSig}`,
        priority: indoorDetails.priority,
        title: isHi ? 'पढ़ाई और सोने का साफ स्थान' : 'Keep the study & sleeping room cleaner',
        what: indoorDetails.what,
        why: isHi
          ? `घर के अंदर शांत कमरे में समय बिताने से रोज़ाना का कुल कण संपर्क कम रहता है।${healthNotes.whyExtra}`
          : `Helps keep indoor study and rest spaces lower in settled dust and outdoor particles.${healthNotes.whyExtra}`,
        when: isHi ? 'शाम की पढ़ाई और रात के समय' : 'During evening study and sleep',
        evidence: indoorDetails.evidence,
      },
    ]
  }

  if (role === 'Senior') {
    const travelDetails = getTravelDetails({
      travel,
      travelMode,
      routineFlags,
      aqiBand,
      isSensitive,
      isHi,
      role,
      aqiEvidence,
      forecastNote,
      travelHealthNote: healthNotes.travel,
    })
    const indoorDetails = getIndoorEquipmentDetails({
      equipMode,
      indoorEq,
      roomEn: 'the resting room',
      roomHi: 'आराम वाले कमरे',
      aqiBand,
      isSensitive,
      isHi,
      aqiEvidence,
      indoorHealthNote: healthNotes.indoor,
    })
    const isLowAct = outdoorActivity.toLowerCase() === 'low' || outdoorActivity.toLowerCase() === 'light'
    const seniorPriority = isGoodAqi
      ? 'low'
      : (isHighAqi || (isSensitive && isElevatedAqi) || (!isLowAct && isElevatedAqi) ? 'high' : 'medium')
    const localAct = localizeValue(outdoorActivity, isHi)
    const localSens = localizeValue(sensitivity, isHi)
    return [
      {
        id: 'senior-essential-outings',
        signature: `senior-essential-outings|${outdoorActivity}|${travelMode}|${routineSig}|${aqiBand}|${healthSig}`,
        priority: seniorPriority,
        title: isGoodAqi
          ? (isHi ? 'हल्की बाहरी सैर के लिए अनुकूल हवा' : 'Light walks & outings look suitable')
          : (isHi ? 'जरूरी बाहर जाना और थकान पर ध्यान' : 'Limit non-essential outings & pace exertion'),
        what: isHi
          ? (isElevatedAqi
              ? `${effectiveMember.name} के लिए ${isLowAct ? 'बाहर जाना संक्षिप्त रखें और भारी ट्रैफिक से बचें' : 'कठिन बाहरी सैर या व्यायाम टालें'}। ${travelDetails.what}${healthNotes.outdoor} यह सामान्य सावधानी है, चिकित्सीय सलाह नहीं।`
              : `सैर हल्की रखें और शांत रास्ते चुनें। ${travelDetails.what}${healthNotes.outdoor}`)
          : (isElevatedAqi
              ? `For ${effectiveMember.name}, ${isLowAct ? 'keep essential outings brief and calm' : 'avoid strenuous outdoor walks or exertion'}. ${travelDetails.what}${healthNotes.outdoor} General precaution only—consult a doctor for symptoms.`
              : `Keep walks light and choose quieter routes away from busy traffic. ${travelDetails.what}${healthNotes.outdoor}`),
        why: isHi
          ? `हवा खराब होने पर अधिक उम्र और संवेदनशील व्यक्तियों में सांस व हृदय पर अतिरिक्त दबाव पड़ सकता है।${healthNotes.whyExtra}`
          : `Older adults and sensitive individuals can experience greater irritation or fatigue during elevated AQI.${healthNotes.whyExtra}`,
        when: isHi ? 'बाहर निकलने से पहले और लक्षण दिखने पर तुरंत' : 'Before outings; stop immediately if breathless',
        evidence: `${travelDetails.evidence} · ${isHi ? `गतिविधि: ${localAct} · संवेदनशीलता: ${localSens}` : `Activity: ${outdoorActivity} · Sensitivity: ${sensitivity}`}`,
      },
      {
        id: 'senior-clean-rest-room',
        signature: `senior-clean-rest-room|${equipMode}|${aqiBand}|${healthSig}`,
        priority: indoorDetails.priority,
        title: isHi ? 'बेडरूम की हवा सुरक्षित रखें' : 'Protect the indoor resting room',
        what: isHi
          ? `${indoorDetails.what} कमरे में धूपबत्ती या मोमबत्ती न जलाएं।`
          : `${indoorDetails.what} Avoid burning incense or candles in the room.`,
        why: isHi
          ? `बुजुर्ग घर के अंदर अधिक समय बिताते हैं, इसलिए साफ आराम का कमरा सबसे महत्वपूर्ण है।${healthNotes.whyExtra}`
          : `Older adults spend most hours indoors, making a low-smoke resting space essential.${healthNotes.whyExtra}`,
        when: isHi ? 'पूरे दिन और रात में' : 'All day and overnight',
        evidence: indoorDetails.evidence,
      },
      {
        id: 'senior-forecast-window',
        signature: `senior-forecast-window|${aqiBand}`,
        priority: isGoodAqi ? 'low' : 'medium',
        title: isHi ? 'पूर्वानुमान देखकर सुरक्षित समय चुनें' : 'Check forecast before opening windows or stepping out',
        what: isHi
          ? 'केवल तभी थोड़ी देर वेंटिलेशन करें जब पूर्वानुमान और वर्तमान AQI कम दिखें।'
          : 'Use the hourly forecast to pick the lowest-AQI period for brief airing or essential trips.',
        why: isHi
          ? 'सुबह और रात के तापमान में बदलाव से प्रदूषण अक्सर पीक पर होता है।'
          : 'Avoids stepping out or airing rooms during predictable morning/evening stagnation peaks.',
        when: isHi ? 'हर सुबह और दोपहर' : 'Morning and midday check',
        evidence: forecastNote,
      },
    ]
  }

  // Default / Office ("You") / Custom general adult
  const travelDetails = getTravelDetails({
    travel,
    travelMode,
    routineFlags,
    aqiBand,
    isSensitive,
    isHi,
    role,
    aqiEvidence,
    forecastNote,
    travelHealthNote: healthNotes.travel,
  })
  const outdoorDetails = getOutdoorActivityDetails({
    memberName: effectiveMember.name,
    outdoorActivity,
    routineFlags,
    aqiBand,
    isSensitive,
    sensitivity,
    healthNotes,
    isHi,
    role,
    aqiEvidence,
    forecastNote,
  })
  const indoorDetails = getIndoorEquipmentDetails({
    equipMode,
    indoorEq,
    roomEn: 'your main living/work room',
    roomHi: 'मुख्य कमरे/कार्यस्थान',
    aqiBand,
    isSensitive,
    isHi,
    aqiEvidence,
    indoorHealthNote: healthNotes.indoor,
  })

  return [
    {
      id: 'office-commute-check',
      signature: `office-commute-check|${travelMode}|${routineSig}|${aqiBand}|${healthSig}`,
      ...travelDetails,
    },
    {
      id: 'office-exercise-timing',
      signature: `office-exercise-timing|${outdoorActivity}|${routineSig}|${aqiBand}|${healthSig}`,
      ...outdoorDetails,
    },
    {
      id: 'office-home-return',
      signature: `office-home-return|${equipMode}|${routineSig}|${aqiBand}|${healthSig}`,
      priority: indoorDetails.priority,
      title: routineFlags.isMostlyHome
        ? (isHi ? 'घर के कार्यस्थान की हवा साफ रखें' : 'Keep your indoor living & workspace cleaner')
        : (isHi ? 'घर लौटने पर अंदर की हवा साफ रखें' : 'Keep indoor air clean when returning home'),
      what: isHi
        ? `बाहर के जूते प्रवेश पर रखें और खाना बनाते समय रसोई वेंटिलेशन चलाएं। ${indoorDetails.what}`
        : `Leave outdoor shoes at entry and use safe kitchen ventilation when cooking. ${indoorDetails.what}`,
      why: isHi
        ? `बाहर से आने वाली धूल और अनियंत्रित वेंटिलेशन घर के अंदर की हवा खराब करते हैं।${healthNotes.whyExtra}`
        : `Prevents tracked-in dust and outdoor smog spikes from accumulating indoors.${healthNotes.whyExtra}`,
      when: routineFlags.isMostlyHome
        ? (isHi ? 'पूरे दिन, खासकर पीक घंटों में' : 'Throughout the day, especially during peaks')
        : (isHi ? 'शाम को घर लौटने पर' : 'Upon returning home in the evening'),
      evidence: indoorDetails.evidence,
    },
  ]
}
