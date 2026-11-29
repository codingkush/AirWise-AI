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

export function aqiStatus(value, language) {
  if (!Number.isFinite(value)) {
    return language === 'hi'
      ? { label: 'डेटा अनुपलब्ध', tone: 'muted', advice: 'वर्तमान वायु गुणवत्ता डेटा लोड नहीं हो सका।' }
      : { label: 'Unavailable', tone: 'muted', advice: 'Current air quality data could not be loaded.' }
  }
  if (language === 'hi') {
    if (value <= 50) return { label: 'अच्छी', tone: 'good', advice: 'हवा की गुणवत्ता संतोषजनक है।' }
    if (value <= 100) return { label: 'सामान्य', tone: 'moderate', advice: 'संवेदनशील लोगों को सावधानी बरतनी चाहिए।' }
    if (value <= 150) return { label: 'संवेदनशील के लिए अस्वस्थ', tone: 'sensitive', advice: 'लंबी बाहरी गतिविधि कम करें।' }
    if (value <= 200) return { label: 'अस्वस्थ', tone: 'unhealthy', advice: 'जहां संभव हो बाहर का समय कम करें।' }
    if (value <= 300) return { label: 'बहुत अस्वस्थ', tone: 'very', advice: 'बाहरी गतिविधि से बचें।' }
    return { label: 'खतरनाक', tone: 'hazardous', advice: 'घर के अंदर रहें और हवा साफ रखें।' }
  }
  if (value <= 50) return { label: 'Good', tone: 'good', advice: 'Air quality is satisfactory.' }
  if (value <= 100) return { label: 'Moderate', tone: 'moderate', advice: 'Sensitive people should take care.' }
  if (value <= 150) return { label: 'Unhealthy for Sensitive', tone: 'sensitive', advice: 'Reduce prolonged outdoor exertion.' }
  if (value <= 200) return { label: 'Unhealthy', tone: 'unhealthy', advice: 'Limit outdoor time where possible.' }
  if (value <= 300) return { label: 'Very Unhealthy', tone: 'very', advice: 'Avoid outdoor activity.' }
  return { label: 'Hazardous', tone: 'hazardous', advice: 'Stay indoors and keep air clean.' }
}

// ---------------------------------------------------------------------------
// Pollutant severity badges
// US EPA / WHO-aligned concentration breakpoints (µg/m³)
// ---------------------------------------------------------------------------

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
  if (type === 'pm25') {
    if (value <= 12) return { label: labels.good, tone: 'good' }
    if (value <= 35.4) return { label: labels.moderate, tone: 'moderate' }
    if (value <= 55.4) return { label: labels.elevated, tone: 'high' }
    return { label: labels.high, tone: 'high' }
  }
  if (type === 'pm10') {
    if (value <= 54) return { label: labels.good, tone: 'good' }
    if (value <= 154) return { label: labels.moderate, tone: 'moderate' }
    if (value <= 254) return { label: labels.elevated, tone: 'high' }
    return { label: labels.high, tone: 'high' }
  }
  if (type === 'o3') {
    if (value <= 100) return { label: labels.good, tone: 'good' }
    if (value <= 160) return { label: labels.moderate, tone: 'moderate' }
    if (value <= 200) return { label: labels.elevated, tone: 'high' }
    return { label: labels.high, tone: 'high' }
  }
  if (type === 'no2') {
    if (value <= 40) return { label: labels.good, tone: 'good' }
    if (value <= 100) return { label: labels.moderate, tone: 'moderate' }
    if (value <= 200) return { label: labels.elevated, tone: 'high' }
    return { label: labels.high, tone: 'high' }
  }
  if (type === 'co') {
    if (value <= 4.4) return { label: labels.good, tone: 'good' }
    if (value <= 9.4) return { label: labels.moderate, tone: 'moderate' }
    if (value <= 12.4) return { label: labels.elevated, tone: 'high' }
    return { label: labels.high, tone: 'high' }
  }
  if (type === 'so2') {
    if (value <= 40) return { label: labels.good, tone: 'good' }
    if (value <= 120) return { label: labels.moderate, tone: 'moderate' }
    if (value <= 250) return { label: labels.elevated, tone: 'high' }
    return { label: labels.high, tone: 'high' }
  }
  return { label: labels.moderate, tone: 'moderate' }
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
  if (code === 'BACKEND_UNREACHABLE' || code === 'NETWORK_ERROR') {
    return isHi
      ? 'स्थानीय CPCB बैकएंड सेवा से कनेक्ट नहीं हो सका — Open-Meteo CAMS मॉडल US AQI दिखाया जा रहा है।'
      : 'Could not connect to the local CPCB backend service — showing Open-Meteo CAMS modelled US AQI.'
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
