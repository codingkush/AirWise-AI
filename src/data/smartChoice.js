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
    ? `औसत गति मान्यता: ~${minSpeed}–${maxSpeed} km/h${mode.accessMin > 0 ? ` + ~${mode.accessMin} मिनट प्रतीक्षा/पहुंच` : ''}`
    : `Illustrative speed: ~${minSpeed}–${maxSpeed} km/h${mode.accessMin > 0 ? ` + ~${mode.accessMin} min access/wait` : ''}`
  const highAqi = aqi !== null && aqi > 100

  const profiles = {
    car: {
      exposureEn: highAqi
        ? 'Moderate-to-high if cabin draws outside traffic air; lower with recirculated AC'
        : 'Lower roadside particle contact with closed windows',
      exposureHi: highAqi
        ? 'बाहरी ट्रैफिक हवा अंदर आने पर मध्यम-से-अधिक; रीसर्कुलेशन AC से कम संभव'
        : 'बंद खिड़कियों के साथ सड़क की धूल से कुछ बचाव',
      trafficEn: 'Surrounded by exhaust in congestion; cabin recirculation helps limit fresh tailpipe intake.',
      trafficHi: 'भीड़भाड़ में वाहन धुएं के बीच रहते हैं; रीसर्कुलेशन मोड ताज़ा धुआं कम कर सकता है।',
      breathingEn: 'Resting breathing rate; no physical exertion.',
      breathingHi: 'सामान्य विश्राम सांस दर; शारीरिक श्रम नहीं।',
      prosConsEn: 'Weather-protected and flexible, but adds traffic emissions and fuel cost.',
      prosConsHi: 'मौसम से बचाव और सुविधाजनक, लेकिन ट्रैफिक उत्सर्जन और ईंधन खर्च बढ़ता है।',
    },
    bus: {
      exposureEn: highAqi
        ? 'Moderate; varies widely between AC closed-window buses and open-window buses'
        : 'Moderate; depends on window ventilation and stop wait times',
      exposureHi: highAqi
        ? 'मध्यम; AC बंद-खिड़की और खुली-खिड़की बसों में काफी अंतर होता है'
        : 'मध्यम; खिड़की वेंटिलेशन और स्टॉप प्रतीक्षा पर निर्भर',
      trafficEn: 'Roadside stops expose riders to idling traffic; AC buses buffer better than open buses.',
      trafficHi: 'बस स्टॉप पर ट्रैफिक धुएं का संपर्क रहता है; AC बसें खुली बसों से बेहतर बचाव देती हैं।',
      breathingEn: 'Low breathing rate while seated; brief walking to/from stops.',
      breathingHi: 'बैठने पर कम सांस दर; स्टॉप तक पैदल चलने में हल्की गतिविधि।',
      prosConsEn: 'Lower per-person emissions and low cost, but slower in traffic.',
      prosConsHi: 'कम प्रति-व्यक्ति उत्सर्जन और किफायती, लेकिन ट्रैफिक में समय अधिक लगता है।',
    },
    metro: {
      exposureEn: highAqi
        ? 'Generally lower roadside traffic exposure than open road travel'
        : 'Lower direct tailpipe exposure on separated tracks',
      exposureHi: highAqi
        ? 'खुली सड़क यात्रा की तुलना में सड़क-धुएं का संपर्क कम रहता है'
        : 'अलग ट्रैक होने से सीधा वाहन धुआं कम रहता है',
      trafficEn: 'Separated from road congestion; brief exposure occurs during station walks and platforms.',
      trafficHi: 'सड़क जाम से अलग; स्टेशन तक पैदल चलने और प्लेटफॉर्म पर हल्का संपर्क रहता है।',
      breathingEn: 'Mostly resting breathing rate, plus light walking at stations.',
      breathingHi: 'मुख्यतः सामान्य सांस दर, स्टेशन पर हल्का पैदल चलना शामिल।',
      prosConsEn: 'Predictable travel time and lower per-trip emissions, limited to station corridors.',
      prosConsHi: 'अनुमानित समय और कम उत्सर्जन, लेकिन केवल मेट्रो रूट तक सीमित।',
    },
    motorbike: {
      exposureEn: highAqi
        ? 'High roadside exposure potential in heavy traffic'
        : 'Direct ambient air contact along road corridors',
      exposureHi: highAqi
        ? 'भारी ट्रैफिक में सड़क-प्रदूषण का अधिक संपर्क संभव'
        : 'सड़क के साथ बाहरी हवा का सीधा संपर्क',
      trafficEn: 'Close proximity to tailpipes at signals and slow-moving lanes.',
      trafficHi: 'सिग्नल और धीमे ट्रैफिक में वाहन के धुएं के बहुत करीब संपर्क।',
      breathingEn: 'Low-to-light breathing rate; wind and speed still push ambient particles past face.',
      breathingHi: 'कम-से-हल्की सांस दर, लेकिन खुली हवा में कण सीधे चेहरे तक पहुंचते हैं।',
      prosConsEn: 'Fast door-to-door and easy parking, but minimal physical barrier from dust and exhaust.',
      prosConsHi: 'तेज़ और पार्किंग आसान, लेकिन धूल और धुएं से बचाव बहुत कम।',
    },
    cycling: {
      exposureEn: highAqi
        ? 'Higher total inhaled volume on high-AQI or busy roads due to faster breathing'
        : 'Low personal emissions; roadside exposure depends heavily on route choice',
      exposureHi: highAqi
        ? 'तेज़ सांस के कारण उच्च AQI या व्यस्त सड़कों पर अधिक हवा भीतर जा सकती है'
        : 'शून्य वाहन उत्सर्जन; सड़क का संपर्क चुने गए मार्ग पर निर्भर',
      trafficEn: 'Avoid main arterial roads; side streets or greenways substantially reduce tailpipe proximity.',
      trafficHi: 'मुख्य व्यस्त सड़कों से बचें; शांत गलियों या पार्क मार्ग से धुआं काफी घटता है।',
      breathingEn: 'Elevated breathing rate increases air volume inhaled per minute.',
      breathingHi: 'बढ़ी हुई सांस दर से प्रति मिनट अधिक हवा भीतर जाती है।',
      prosConsEn: safeDist <= 8
        ? 'Zero tailpipe emissions and healthy activity for short-to-medium trips; choose quieter lanes on poor-AQI days.'
        : 'Zero tailpipe emissions and healthy activity, but physically demanding over 8+ km distances on poor-AQI days.',
      prosConsHi: safeDist <= 8
        ? 'छोटी-से-मध्यम दूरी के लिए शून्य उत्सर्जन और स्वास्थ्य लाभ; खराब AQI दिनों में शांत रास्ते चुनें।'
        : 'शून्य उत्सर्जन और स्वास्थ्य लाभ, लेकिन खराब AQI दिनों में 8+ km दूरी कठिन हो सकती है।',
    },
    walking: {
      exposureEn: highAqi
        ? 'Longer duration beside busy roads increases cumulative exposure on high-AQI days'
        : 'Low-impact travel; cleanest when routed away from heavy traffic',
      exposureHi: highAqi
        ? 'व्यस्त सड़कों के पास अधिक समय लगने से खराब AQI दिनों में कुल संपर्क बढ़ सकता है'
        : 'कम-तीव्रता यात्रा; शांत रास्तों पर सबसे बेहतर',
      trafficEn: 'Sidewalks beside main roads face brake/exhaust dust; inner lanes reduce exposure.',
      trafficHi: 'मुख्य सड़क के फुटपाथ पर धूल/धुआं अधिक; अंदरूनी रास्ते बेहतर रहते हैं।',
      breathingEn: 'Light-to-moderate breathing rate; longer trip duration at ~4.2–5.2 km/h.',
      breathingHi: 'हल्की-से-मध्यम सांस दर; ~4.2–5.2 km/h पर समय अधिक लगता है।',
      prosConsEn: safeDist <= 4
        ? `Zero emissions and zero cost; feasible for a ${safeDist} km walk along low-traffic lanes.`
        : `Zero emissions and zero cost, but a ${safeDist} km walk takes long in heat or elevated pollution.`,
      prosConsHi: safeDist <= 4
        ? `शून्य उत्सर्जन और शून्य खर्च; शांत रास्तों पर ${safeDist} km पैदल चलना व्यावहारिक है।`
        : `शून्य उत्सर्जन और शून्य खर्च, लेकिन गर्मी या अधिक प्रदूषण में ${safeDist} km पैदल चलना कठिन है।`,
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
