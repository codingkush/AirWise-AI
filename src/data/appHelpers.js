/**
 * Pure helper functions and constants extracted from App.jsx.
 * No React, no browser APIs, no storage calls — safe to import anywhere.
 */

// ---------------------------------------------------------------------------
// Demo data constants
// ---------------------------------------------------------------------------

export const DEMO_HOUSEHOLD_MEMBERS = [
  {
    id: 'demo-aarav',
    name: 'Aarav (Demo)',
    relationship: 'Self',
    role: 'Office',
    routine: 'Metro + walk · Evening run',
    sensitivity: 'None',
    travelPreference: 'Walking or cycling',
    outdoorActivity: 'Moderate',
    indoorEquipment: 'No purifier',
    healthSensitivities: [],
    shareHealthWithAi: false,
  },
  {
    id: 'demo-meera',
    name: 'Meera (Demo)',
    relationship: 'Parent',
    role: 'Mother',
    routine: 'Home · Gas & frying',
    sensitivity: 'None',
    travelPreference: 'Short errands',
    outdoorActivity: 'Light',
    indoorEquipment: 'Window fan',
  },
  {
    id: 'demo-kabir',
    name: 'Kabir (Demo)',
    relationship: 'Child',
    role: 'Student',
    routine: 'School sports · Cricket',
    sensitivity: 'Child',
    travelPreference: 'School bus / car',
    outdoorActivity: 'High',
    indoorEquipment: 'No purifier',
  },
  {
    id: 'demo-dadi',
    name: 'Dadi (Demo)',
    relationship: 'Senior',
    role: 'Senior',
    routine: 'Morning walk · Rest at home',
    sensitivity: 'Senior',
    travelPreference: 'Essential trips only',
    outdoorActivity: 'Low',
    indoorEquipment: 'HEPA purifier',
  },
]

export const DEMO_PREFERENCES = {
  sensitivity: 'Asthma',
  commute: 'Public transport',
  indoor: 'Window fan',
  cooking: 'Gas',
  budget: 'Low cost',
}

export const DEMO_HOME_ASSESSMENT = {
  completed: true,
  rooms: '2-3 rooms',
  ventilation: 'Single-side windows',
  cookingFuel: 'Gas',
  exhaust: 'No exhaust',
  purifier: 'None',
  indoorSmoke: 'Incense / candles',
  kitchenLayout: 'Shared with living space',
}

// ---------------------------------------------------------------------------
// Default location
// ---------------------------------------------------------------------------

export const DEFAULT_LOCATION = {
  city: 'New Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
}

// ---------------------------------------------------------------------------
// Air data shape factory
// ---------------------------------------------------------------------------

export function createEmptyAir(loc) {
  return {
    city: loc.city,
    country: loc.country,
    latitude: loc.latitude,
    longitude: loc.longitude,
    aqi: null,
    pm25: null,
    pm10: null,
    o3: null,
    no2: null,
    co: null,
    so2: null,
    timestamp: null,
    units: {},
  }
}

// ---------------------------------------------------------------------------
// AQI classification
// US EPA breakpoints: Good 0-50, Moderate 51-100, USG 101-150,
// Unhealthy 151-200, Very Unhealthy 201-300, Hazardous 301+
// ---------------------------------------------------------------------------

const AQI_STATUS_BANDS = [
  {
    max: 50,
    tone: 'good',
    en: { label: 'Good', advice: 'Air quality is satisfactory.' },
    hi: { label: 'अच्छी', advice: 'हवा की गुणवत्ता संतोषजनक है।' },
  },
  {
    max: 100,
    tone: 'moderate',
    en: { label: 'Moderate', advice: 'Sensitive people should take care.' },
    hi: { label: 'सामान्य', advice: 'संवेदनशील लोगों को सावधानी बरतनी चाहिए।' },
  },
  {
    max: 150,
    tone: 'sensitive',
    en: { label: 'Unhealthy for Sensitive', advice: 'Reduce prolonged outdoor exertion.' },
    hi: { label: 'संवेदनशील के लिए अस्वस्थ', advice: 'लंबी बाहरी गतिविधि कम करें।' },
  },
  {
    max: 200,
    tone: 'unhealthy',
    en: { label: 'Unhealthy', advice: 'Limit outdoor time where possible.' },
    hi: { label: 'अस्वस्थ', advice: 'जहां संभव हो बाहर का समय कम करें।' },
  },
  {
    max: 300,
    tone: 'very',
    en: { label: 'Very Unhealthy', advice: 'Avoid outdoor activity.' },
    hi: { label: 'बहुत अस्वस्थ', advice: 'बाहरी गतिविधि से बचें।' },
  },
  {
    max: Infinity,
    tone: 'hazardous',
    en: { label: 'Hazardous', advice: 'Stay indoors and keep air clean.' },
    hi: { label: 'खतरनाक', advice: 'घर के अंदर रहें और हवा साफ रखें।' },
  },
]

export function aqiStatus(value, language) {
  const isHi = language === 'hi'
  if (!Number.isFinite(value)) {
    return isHi
      ? { label: 'डेटा अनुपलब्ध', tone: 'muted', advice: 'वर्तमान वायु गुणवत्ता डेटा लोड नहीं हो सका।' }
      : { label: 'Unavailable', tone: 'muted', advice: 'Current air quality data could not be loaded.' }
  }
  const band = AQI_STATUS_BANDS.find((entry) => value <= entry.max) || AQI_STATUS_BANDS[AQI_STATUS_BANDS.length - 1]
  const copy = isHi ? band.hi : band.en
  return { label: copy.label, tone: band.tone, advice: copy.advice }
}

// ---------------------------------------------------------------------------
// Pollutant severity badges
// Concentration breakpoints (µg/m³ for PM2.5, PM10, O3, NO2, SO2;
// CO compares the mg/m³-converted display value against 4.4 / 9.4 / 12.4)
// ---------------------------------------------------------------------------

const POLLUTANT_BREAKPOINTS = {
  pm25: [12, 35.4, 55.4],
  pm10: [54, 154, 254],
  o3: [100, 160, 200],
  no2: [40, 100, 200],
  co: [4.4, 9.4, 12.4],
  so2: [40, 120, 250],
}

export function getPollutantSeverity(type, value, language) {
  const isHi = language === 'hi'
  if (!Number.isFinite(value)) {
    return { label: isHi ? 'अनुपलब्ध' : 'N/A', tone: 'muted' }
  }
  const labels = {
    good: isHi ? 'कम' : 'Good',
    moderate: isHi ? 'सामान्य' : 'Moderate',
    elevated: isHi ? 'बढ़ा हुआ' : 'Elevated',
    high: isHi ? 'उच्च' : 'High',
  }
  const thresholds = typeof type === 'string' && Object.hasOwn(POLLUTANT_BREAKPOINTS, type)
    ? POLLUTANT_BREAKPOINTS[type]
    : null
  if (!thresholds) {
    return { label: labels.moderate, tone: 'moderate' }
  }
  if (value <= thresholds[0]) return { label: labels.good, tone: 'good' }
  if (value <= thresholds[1]) return { label: labels.moderate, tone: 'moderate' }
  if (value <= thresholds[2]) return { label: labels.elevated, tone: 'high' }
  return { label: labels.high, tone: 'high' }
}

// ---------------------------------------------------------------------------
// CPCB unavailability message
// ---------------------------------------------------------------------------

export function getCpcbUnavailableMessage(cpcb, language) {
  const isHi = language === 'hi'
  const code = cpcb?.errorCode || 'UPSTREAM_ERROR'
  if (code === 'NO_NEARBY_STATION') {
    return isHi
      ? '50 km के भीतर कोई आधिकारिक CPCB निगरानी स्टेशन उपलब्ध नहीं है — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
      : 'No nearby official CPCB monitoring station available within 50 km — showing Open-Meteo CAMS modelled US AQI.'
  }
  if (code === 'OUTSIDE_INDIA') {
    return isHi
      ? 'आधिकारिक CPCB स्टेशन केवल भारत के लिए हैं — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
      : 'Official CPCB stations cover India only — showing Open-Meteo CAMS modelled US AQI.'
  }
  if (code === 'BACKEND_UNREACHABLE') {
    return isHi
      ? 'स्थानीय CPCB बैकएंड सेवा से कनेक्ट नहीं हो सका — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
      : 'Could not connect to the local CPCB backend service — showing Open-Meteo CAMS modelled US AQI.'
  }
  if (code === 'NETWORK_ERROR') {
    return isHi
      ? 'आधिकारिक CPCB डेटा सेवा तक नहीं पहुंचा जा सका — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
      : 'Could not reach the official CPCB data service — showing Open-Meteo CAMS modelled US AQI.'
  }
  if (code === 'TIMEOUT') {
    return isHi
      ? 'आधिकारिक CPCB अनुरोध का समय समाप्त हो गया — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
      : 'Official CPCB request timed out — showing Open-Meteo CAMS modelled US AQI.'
  }
  return isHi
    ? 'आधिकारिक CPCB सेवा अस्थायी रूप से अनुपलब्ध है — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
    : 'Official CPCB service temporarily unavailable — showing Open-Meteo CAMS modelled US AQI.'
}

// ---------------------------------------------------------------------------
// Assistant text formatter
// Strips markdown headings, bold markers, and bullet asterisks for plain display.
// ---------------------------------------------------------------------------

export function formatAssistantText(text) {
  return text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^\*\s+/gm, '• ')
}

// ---------------------------------------------------------------------------
// Structured location notice formatter (re-localizes cleanly on language switch)
// ---------------------------------------------------------------------------

export function formatLocationNotice(notice, language) {
  if (!notice || !notice.code) return ''
  const isHi = language === 'hi'
  switch (notice.code) {
    case 'NO_CURRENT_AQI':
      return isHi
        ? 'प्रदाता ने इस स्थान के लिए वर्तमान US AQI रीडिंग नहीं लौटाई।'
        : 'Provider returned no current US AQI reading for this location.'
    case 'STALE_REFRESH':
      return isHi
        ? 'लाइव रिफ्रेश विफल रहा। पिछली मान्य रीडिंग दिखाई जा रही है (पुरानी हो सकती है)।'
        : 'Live refresh failed. Showing the last valid reading (may be stale).'
    case 'LOAD_FAILED':
      return isHi
        ? `${notice.city || ''} के लिए वायु गुणवत्ता डेटा लोड नहीं हो सका।`.trim()
        : `Could not load air-quality data for ${notice.city || 'this location'}.`
    case 'GEOLOCATION_UNSUPPORTED':
      return isHi
        ? 'इस ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है।'
        : 'Geolocation is not supported in this browser.'
    case 'DETECTING_LOCATION':
      return isHi
        ? 'आपका स्थान पता लगाया जा रहा है... (आप ऊपर शहर भी खोज सकते हैं)'
        : 'Detecting your location... (you can also search a city above)'
    case 'PERMISSION_DENIED':
      return isHi
        ? 'लोकेशन अनुमति अस्वीकार की गई। कृपया शहर खोजें।'
        : 'Location permission denied. Search for a city above instead.'
    case 'LOCATION_UNAVAILABLE':
      return isHi
        ? 'आपका स्थान प्राप्त नहीं हो सका। कृपया शहर खोजें।'
        : 'Could not determine your location. Try searching for a city above.'
    case 'SEARCH_NOT_FOUND':
      return isHi
        ? `"${notice.query || ''}" के लिए कोई स्थान नहीं मिला।`
        : `No location found for "${notice.query || ''}".`
    case 'SEARCH_LOAD_FAILED':
      return isHi
        ? `"${notice.query || ''}" के लिए लाइव हवा डेटा लोड नहीं हो सका।`
        : `Could not load air-quality data for "${notice.query || ''}".`
    default:
      return ''
  }
}
