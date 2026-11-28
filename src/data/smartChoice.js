export const TRANSPORT_MODES = [
  { id: 'car', labelEn: 'Car', labelHi: 'कार', speedRangeKmh: [18, 28], accessMin: 4 },
  { id: 'bus', labelEn: 'Bus', labelHi: 'बस', speedRangeKmh: [14, 22], accessMin: 8 },
  { id: 'metro', labelEn: 'Metro', labelHi: 'मेट्रो', speedRangeKmh: [28, 36], accessMin: 10 },
  { id: 'motorbike', labelEn: 'Motorbike', labelHi: 'मोटरसाइकिल', speedRangeKmh: [22, 32], accessMin: 2 },
  { id: 'cycling', labelEn: 'Cycling', labelHi: 'साइकिल', speedRangeKmh: [12, 16], accessMin: 2 },
  { id: 'walking', labelEn: 'Walking', labelHi: 'पैदल', speedRangeKmh: [4.2, 5.2], accessMin: 0 },
]

export const EXERCISE_ACTIVITIES = [
  { id: 'walking', labelEn: 'Walking', labelHi: 'टहलना', category: 'outdoor_flexible' },
  { id: 'running', labelEn: 'Running / jogging', labelHi: 'दौड़ना / जॉगिंग', category: 'high_intensity' },
  { id: 'cycling', labelEn: 'Cycling', labelHi: 'साइकिल चलाना', category: 'high_intensity' },
  { id: 'indoor_workout', labelEn: 'Indoor workouts', labelHi: 'इनडोर वर्कआउट', category: 'indoor' },
  { id: 'yoga', labelEn: 'Yoga / stretching', labelHi: 'योग / स्ट्रेचिंग', category: 'low_intensity' },
]

function estimateTravelDuration(distanceKm, [minSpeed, maxSpeed], accessMin, isHi) {
  const safeDist = Math.max(0.5, Math.min(100, Number(distanceKm) || 8))
  const minMinutes = Math.round((safeDist / maxSpeed) * 60 + accessMin)
  const maxMinutes = Math.round((safeDist / minSpeed) * 60 + accessMin)
  return {
    safeDist,
    minMinutes,
    maxMinutes,
    label: isHi ? `~${minMinutes}–${maxMinutes} मिनट (अनुमानित)` : `~${minMinutes}–${maxMinutes} min (est.)`,
  }
}

export function getTransportModeComparison(modeId, distanceKm, air, language = 'en') {
  const isHi = language === 'hi'
  const aqi = Number.isFinite(air?.aqi) ? air.aqi : null
  const mode = TRANSPORT_MODES.find((m) => m.id === modeId) || TRANSPORT_MODES[2]
  const duration = estimateTravelDuration(distanceKm, mode.speedRangeKmh, mode.accessMin, isHi)
  const travelTime = duration.label
  const safeDist = duration.safeDist
  const [minSpeed, maxSpeed] = mode.speedRangeKmh
  const speedAssumption = isHi
    ? `मान्य गति ~${minSpeed}–${maxSpeed} km/h${mode.accessMin > 0 ? ` · +${mode.accessMin} मिनट प्रतीक्षा/पहुंच` : ''}`
    : `Assumed ~${minSpeed}–${maxSpeed} km/h${mode.accessMin > 0 ? ` · +${mode.accessMin} min access/wait` : ''}`
  const highAqi = aqi !== null && aqi > 100

  const profiles = {
    car: {
      exposureEn: highAqi
        ? 'Ventilation and time in congestion shape cabin air.'
        : 'Cabin air varies with ventilation and traffic.',
      exposureHi: highAqi
        ? 'वेंटिलेशन और जाम में बिताया समय केबिन की हवा को प्रभावित करते हैं।'
        : 'केबिन की हवा वेंटिलेशन और ट्रैफिक के अनुसार बदलती है।',
      trafficEn: 'Congestion may slow the trip; cabin ventilation varies.',
      trafficHi: 'जाम यात्रा धीमी कर सकता है; केबिन वेंटिलेशन अलग-अलग होता है।',
      breathingEn: 'Resting; no physical exertion.',
      breathingHi: 'विश्राम की अवस्था; शारीरिक श्रम नहीं।',
      prosConsEn: 'Private, weather-protected travel; fuel costs and emissions are trade-offs.',
      prosConsHi: 'निजी और मौसम से सुरक्षित यात्रा; ईंधन खर्च और उत्सर्जन इसके पहलू हैं।',
    },
    bus: {
      exposureEn: highAqi
        ? 'Outdoor AQI, ventilation, route, and stops shape exposure.'
        : 'Exposure varies with ventilation, route, and journey time.',
      exposureHi: highAqi
        ? 'बाहरी AQI, वेंटिलेशन, मार्ग और स्टॉप संपर्क को प्रभावित करते हैं।'
        : 'संपर्क वेंटिलेशन, मार्ग और यात्रा समय के अनुसार बदलता है।',
      trafficEn: 'Traffic affects travel time and roadside waits.',
      trafficHi: 'ट्रैफिक यात्रा समय और सड़क किनारे प्रतीक्षा को प्रभावित करता है।',
      breathingEn: 'Mostly seated; short walks to stops.',
      breathingHi: 'अधिकतर बैठे रहते हैं; स्टॉप तक थोड़ी पैदल चाल।',
      prosConsEn: 'Shared travel can lower per-person costs and emissions; timing follows the route.',
      prosConsHi: 'साझा यात्रा से प्रति व्यक्ति खर्च और उत्सर्जन कम हो सकते हैं; समय मार्ग पर निर्भर करता है।',
    },
    metro: {
      exposureEn: highAqi
        ? 'Station conditions and access walks matter alongside the rail journey.'
        : 'Rail travel avoids road traffic; station and access conditions vary.',
      exposureHi: highAqi
        ? 'रेल यात्रा के साथ स्टेशन की स्थिति और पैदल पहुंच भी मायने रखती है।'
        : 'रेल यात्रा सड़क ट्रैफिक से बचाती है; स्टेशन और पहुंच की स्थितियाँ अलग होती हैं।',
      trafficEn: 'No road congestion on the rail segment; station access takes time.',
      trafficHi: 'रेल मार्ग पर सड़क जाम नहीं; स्टेशन तक पहुंचने में समय लगता है।',
      breathingEn: 'Mostly seated; short station walks.',
      breathingHi: 'अधिकतर बैठे रहते हैं; स्टेशन पर थोड़ी पैदल चाल।',
      prosConsEn: 'Rail-based travel; stations and service schedules shape the trip.',
      prosConsHi: 'रेल आधारित यात्रा; स्टेशन और सेवा समय-सारणी यात्रा को तय करते हैं।',
    },
    motorbike: {
      exposureEn: highAqi
        ? 'Route and journey time shape roadside exposure.'
        : 'Open-air travel; traffic and route shape exposure.',
      exposureHi: highAqi
        ? 'मार्ग और यात्रा समय सड़क किनारे के संपर्क को प्रभावित करते हैं।'
        : 'खुली हवा में यात्रा; ट्रैफिक और मार्ग संपर्क को प्रभावित करते हैं।',
      trafficEn: 'Road choice and traffic affect proximity to other vehicles.',
      trafficHi: 'रास्ते का चुनाव और ट्रैफिक अन्य वाहनों से दूरी को प्रभावित करते हैं।',
      breathingEn: 'Light effort; open-air ride.',
      breathingHi: 'हल्का श्रम; खुली हवा में यात्रा।',
      prosConsEn: 'Flexible door-to-door travel with easy parking; an open-air ride.',
      prosConsHi: 'आसान पार्किंग के साथ लचीली, सीधे गंतव्य तक यात्रा; खुली हवा में सफर।',
    },
    cycling: {
      exposureEn: highAqi
        ? 'Route, traffic, and effort matter at higher AQI.'
        : 'Route and trip time shape exposure; effort raises breathing rate.',
      exposureHi: highAqi
        ? 'अधिक AQI पर मार्ग, ट्रैफिक और श्रम मायने रखते हैं।'
        : 'मार्ग और यात्रा समय संपर्क तय करते हैं; श्रम से सांस की गति बढ़ती है।',
      trafficEn: 'Quieter routes mean less time beside busy traffic.',
      trafficHi: 'शांत रास्तों पर व्यस्त ट्रैफिक के पास कम समय बितता है।',
      breathingEn: 'Effort increases air inhaled per minute.',
      breathingHi: 'श्रम से प्रति मिनट सांस में ली जाने वाली हवा बढ़ती है।',
      prosConsEn: safeDist <= 8
        ? 'No tailpipe emissions; route choice shapes the ride.'
        : 'No tailpipe emissions; longer rides take more time and effort.',
      prosConsHi: safeDist <= 8
        ? 'वाहन से उत्सर्जन नहीं; रास्ते का चुनाव यात्रा को प्रभावित करता है।'
        : 'वाहन से उत्सर्जन नहीं; लंबी यात्रा में समय और श्रम अधिक लगता है।',
    },
    walking: {
      exposureEn: highAqi
        ? 'Route and time near traffic matter at higher AQI.'
        : 'Route and time near traffic shape exposure.',
      exposureHi: highAqi
        ? 'अधिक AQI पर मार्ग और ट्रैफिक के पास बिताया समय मायने रखता है।'
        : 'मार्ग और ट्रैफिक के पास बिताया समय संपर्क को प्रभावित करता है।',
      trafficEn: 'Main roads are busier; inner lanes may be quieter.',
      trafficHi: 'मुख्य सड़कों पर ट्रैफिक अधिक; अंदरूनी गलियाँ शांत हो सकती हैं।',
      breathingEn: 'Light-to-moderate effort; pace shapes journey time.',
      breathingHi: 'हल्के से मध्यम श्रम; चाल से यात्रा का समय तय होता है।',
      prosConsEn: safeDist <= 4
        ? `No fare or tailpipe emissions; practical for ${safeDist} km trips.`
        : `No fare or tailpipe emissions; ${safeDist} km takes more time.`,
      prosConsHi: safeDist <= 4
        ? `किराया या वाहन उत्सर्जन नहीं; ${safeDist} km की यात्रा के लिए व्यावहारिक।`
        : `किराया या वाहन उत्सर्जन नहीं; ${safeDist} km में अधिक समय लगता है।`,
    },
  }

  const p = profiles[mode.id]
  return {
    id: mode.id,
    label: isHi ? mode.labelHi : mode.labelEn,
    travelTime,
    minMinutes: duration.minMinutes,
    maxMinutes: duration.maxMinutes,
    speedAssumption,
    exposure: isHi ? p.exposureHi : p.exposureEn,
    traffic: isHi ? p.trafficHi : p.trafficEn,
    breathing: isHi ? p.breathingHi : p.breathingEn,
    prosCons: isHi ? p.prosConsHi : p.prosConsEn,
  }
}

export function updateTransportModeSelection(modeA, modeB, column, selectedMode) {
  if (column === 'a') {
    return selectedMode === modeB
      ? [selectedMode, modeA]
      : [selectedMode, modeB]
  }
  if (column === 'b') {
    return selectedMode === modeA
      ? [modeB, selectedMode]
      : [modeA, selectedMode]
  }
  throw new RangeError(`Unknown transport comparison column: ${column}`)
}

export function findCleanerForecastWindow(forecast, language = 'en') {
  const isHi = language === 'hi'
  const points = Array.isArray(forecast)
    ? forecast.filter((pt) => Number.isFinite(pt?.aqi) && pt?.time)
    : []
  if (points.length === 0) {
    return {
      available: false,
      label: isHi ? 'उपलब्ध प्रति-घंटा पूर्वानुमान डेटा नहीं' : 'Hourly forecast window unavailable',
    }
  }
  const best = points.reduce((minPt, curr) => (curr.aqi < minPt.aqi ? curr : minPt), points[0])
  return {
    available: true,
    time: best.time,
    aqi: best.aqi,
    label: isHi
      ? `अपेक्षित सबसे कम मॉडल AQI विंडो: ${best.time} (~AQI ${best.aqi})`
      : `Relatively cleaner modelled window: ${best.time} (~AQI ${best.aqi})`,
  }
}

export function getExerciseGuidance({ activityId, air, cpcb, forecast, language = 'en' }) {
  const isHi = language === 'hi'
  const aqi = Number.isFinite(air?.aqi) ? air.aqi : null
  const cleanerWindow = findCleanerForecastWindow(forecast, language)
  const activity = EXERCISE_ACTIVITIES.find((a) => a.id === activityId) || EXERCISE_ACTIVITIES[0]

  const isIndoorActivity = activity.category === 'indoor' || activity.category === 'low_intensity'
  const highOutdoorAqi = aqi === null || aqi > 100
  const veryHighAqi = aqi !== null && aqi > 150

  let intensityTip
  if (activity.id === 'running' || activity.id === 'cycling') {
    intensityTip = highOutdoorAqi
      ? (isHi
          ? 'उच्च तीव्रता और लंबी अवधि से सांस की दर कई गुना बढ़ती है—प्रदूषण अधिक होने पर गति या समय कम रखें या घर के अंदर व्यायाम चुनें।'
          : 'Vigorous pace and longer duration multiply breathing rate—consider shortening duration, lowering intensity, or moving indoors when AQI is elevated.')
      : (isHi
          ? 'मॉडल AQI अपेक्षाकृत कम है; मुख्य सड़कों से दूर पार्कों या शांत मार्गों में सामान्य तीव्रता रखें।'
          : 'Modelled AQI is relatively lower; keep vigorous sessions on parks or low-traffic routes away from busy roads.')
  } else if (activity.id === 'walking') {
    intensityTip = highOutdoorAqi
      ? (isHi
          ? 'टहलने में सांस की दर दौड़ने से कम रहती है, लेकिन खराब AQI पर अवधि छोटी रखें और ट्रैफिक से दूर रहें।'
          : 'Walking keeps breathing rate lower than running, though shorter duration away from busy roads helps on elevated-AQI days.')
      : (isHi
          ? 'हल्की-से-मध्यम तीव्रता के लिए उपयुक्त; हरियाली वाले या शांत रास्ते चुनें।'
          : 'Well suited for light-to-moderate activity; choose quieter, greener routes away from traffic.')
  } else if (activity.id === 'yoga') {
    intensityTip = isHi
      ? 'योग और स्ट्रेचिंग में सांस की दर नियंत्रित रहती है—प्रदूषण अधिक होने पर इसे साफ इनडोर कमरे में करना सबसे आरामदायक होता है।'
      : 'Yoga and stretching keep breathing rate controlled—practicing in a clean indoor room avoids outdoor traffic dust on high-AQI days.'
  } else {
    intensityTip = isHi
      ? 'इनडोर वर्कआउट से बाहरी सड़क-प्रदूषण से सीधा बचाव मिलता है; तीव्रता अपने कमरे की हवा की गुणवत्ता के अनुसार रखें।'
      : 'Indoor workouts avoid direct outdoor traffic exhaust; pace intensity based on how fresh and smoke-free your indoor room feels.'
  }

  const indoorAirNote = isHi
    ? 'घर के अंदर की हवा भी मायने रखती है: व्यायाम से पहले अगरबत्ती, धूम्रपान या बिना वेंटिलेशन के धुएं वाले खाना पकाने से बचें, और बाहर हवा साफ होने पर क्रॉस-वेंटिलेशन करें।'
    : 'Indoor air quality also matters: avoid indoor smoke, incense, or unvented cooking fumes before exercising indoors, and ventilate when outdoor air is cleaner.'

  const sourceNote = cpcb?.available
    ? (isHi
        ? `संदर्भ: मॉडल Open-Meteo CAMS (AQI ${aqi ?? '--'}) और नज़दीकी मापा गया CPCB स्टेशन (${cpcb.station?.name}) अलग-अलग दिखाए गए हैं।`
        : `Context: Modelled Open-Meteo CAMS (AQI ${aqi ?? '--'}) and measured CPCB station (${cpcb.station?.name}) are shown separately.`)
    : (isHi
        ? `संदर्भ: मॉडल Open-Meteo CAMS (AQI ${aqi ?? '--'}) पर आधारित अनुमानित मार्गदर्शन; लाइव CPCB माप उपलब्ध नहीं।`
        : `Context: Estimated guidance from modelled Open-Meteo CAMS (AQI ${aqi ?? '--'}); live CPCB station measurement unavailable.`)

  return {
    activityLabel: isHi ? activity.labelHi : activity.labelEn,
    preferIndoor: veryHighAqi || (highOutdoorAqi && !isIndoorActivity),
    outdoorAdvice: highOutdoorAqi
      ? (isHi ? 'व्यस्त सड़कों से बचें और अवधि/तीव्रता कम रखें' : 'Avoid busy roads and keep duration/intensity modest')
      : (isHi ? 'पार्क या शांत मार्ग पर बाहरी गतिविधि अनुकूल' : 'Lower-traffic outdoor parks/routes are favourable'),
    indoorAdvice: isHi
      ? 'सीधे ट्रैफिक धुएं से बचाव; कमरे की हवा साफ रखें'
      : 'No roadside exhaust; keep indoor room smoke-free',
    intensityTip,
    cleanerWindow,
    indoorAirNote,
    sourceNote,
  }
}
