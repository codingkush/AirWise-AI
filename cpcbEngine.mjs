export const CPCB_RESOURCE_URL = 'https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69'
export const CPCB_TIMEOUT_MS = 10000
export const CPCB_CACHE_TTL_MS = 10 * 60 * 1000
export const MAX_STATION_DISTANCE_KM = 50
export const STALE_HOURS_THRESHOLD = 6
export const MAX_CACHE_ENTRIES = 200

const responseCache = new Map()
const inFlightRequests = new Map()

export function getCpcbCacheSize() {
  return responseCache.size
}

function setCacheEntry(key, value) {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    // Evict expired entries first; if still full, evict oldest insertion
    const now = Date.now()
    for (const [k, v] of responseCache) {
      if (now - v.ts >= CPCB_CACHE_TTL_MS) responseCache.delete(k)
    }
    if (responseCache.size >= MAX_CACHE_ENTRIES) {
      responseCache.delete(responseCache.keys().next().value)
    }
  }
  responseCache.set(key, value)
}

export function clearCpcbCache() {
  responseCache.clear()
  inFlightRequests.clear()
}

function normalizeCpcbCity(city) {
  const clean = String(city || '').trim()
  if (!clean) return ''
  if (clean.toLowerCase() === 'new delhi') return 'Delhi'
  return clean
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function isWithinIndiaBounds(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= 6.5 && lat <= 37.5 && lon >= 68.0 && lon <= 97.5
}

// Parses CPCB "DD-MM-YYYY HH:mm:ss" (IST +05:30) into { iso, ms, isStale }
export function parseCpcbTimestamp(rawStr, nowMs = Date.now()) {
  const match = String(rawStr || '').trim().match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/)
  if (!match) return { iso: null, ms: null, isStale: true }
  const [, dd, mm, yyyy, hh, min, ss] = match
  const isoIst = `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`
  const ms = Date.parse(isoIst)
  if (!Number.isFinite(ms)) return { iso: null, ms: null, isStale: true }
  const ageHours = (nowMs - ms) / (1000 * 60 * 60)
  return { iso: new Date(ms).toISOString(), ms, isStale: ageHours > STALE_HOURS_THRESHOLD }
}

const POLLUTANT_LIMITS = {
  'PM2.5': { key: 'pm25', max: 2000 },
  PM10: { key: 'pm10', max: 3000 },
  NO2: { key: 'no2', max: 2000 },
  SO2: { key: 'so2', max: 2000 },
  OZONE: { key: 'o3', max: 2000 },
  CO: { key: 'co', max: 100 },
  NH3: { key: 'nh3', max: 3000 },
}

export function validatePollutantReading(pollutantId, rawAvg, rawMin, rawMax) {
  const spec = POLLUTANT_LIMITS[String(pollutantId || '').trim().toUpperCase()]
  if (!spec) return null
  const avg = Number(rawAvg)
  if (!Number.isFinite(avg) || avg < 0 || avg > spec.max) return null
  const min = Number(rawMin)
  const max = Number(rawMax)
  return {
    key: spec.key,
    avg: spec.key === 'co' ? Number(avg.toFixed(1)) : Math.round(avg),
    min: Number.isFinite(min) && min >= 0 && min <= spec.max ? (spec.key === 'co' ? Number(min.toFixed(1)) : Math.round(min)) : null,
    max: Number.isFinite(max) && max >= 0 && max <= spec.max ? (spec.key === 'co' ? Number(max.toFixed(1)) : Math.round(max)) : null,
  }
}

// Official CPCB Indian National AQI (NAQI) breakpoints
const NAQI_BREAKPOINTS = {
  pm10: [
    [0, 50, 0, 50],
    [51, 100, 51, 100],
    [101, 250, 101, 200],
    [251, 350, 201, 300],
    [351, 430, 301, 400],
    [431, 1000, 401, 500],
  ],
  pm25: [
    [0, 30, 0, 50],
    [31, 60, 51, 100],
    [61, 90, 101, 200],
    [91, 120, 201, 300],
    [121, 250, 301, 400],
    [251, 500, 401, 500],
  ],
  no2: [
    [0, 40, 0, 50],
    [41, 80, 51, 100],
    [81, 180, 101, 200],
    [181, 280, 201, 300],
    [281, 400, 301, 400],
    [401, 1000, 401, 500],
  ],
  o3: [
    [0, 50, 0, 50],
    [51, 100, 51, 100],
    [101, 168, 101, 200],
    [169, 208, 201, 300],
    [209, 748, 301, 400],
    [749, 1500, 401, 500],
  ],
  co: [
    [0, 1.0, 0, 50],
    [1.1, 2.0, 51, 100],
    [2.1, 10.0, 101, 200],
    [10.1, 17.0, 201, 300],
    [17.1, 34.0, 301, 400],
    [34.1, 100.0, 401, 500],
  ],
  so2: [
    [0, 40, 0, 50],
    [41, 80, 51, 100],
    [81, 380, 101, 200],
    [381, 800, 201, 300],
    [801, 1600, 301, 400],
    [1601, 3000, 401, 500],
  ],
  nh3: [
    [0, 200, 0, 50],
    [201, 400, 51, 100],
    [401, 800, 101, 200],
    [801, 1200, 201, 300],
    [1201, 1800, 301, 400],
    [1801, 3000, 401, 500],
  ],
}

export function getNaqiCategory(aqi) {
  if (aqi <= 50) return { label: 'Good', labelHi: 'अच्छी', tone: 'good' }
  if (aqi <= 100) return { label: 'Satisfactory', labelHi: 'संतोषजनक', tone: 'moderate' }
  if (aqi <= 200) return { label: 'Moderately Polluted', labelHi: 'मध्यम प्रदूषित', tone: 'sensitive' }
  if (aqi <= 300) return { label: 'Poor', labelHi: 'खराब', tone: 'unhealthy' }
  if (aqi <= 400) return { label: 'Very Poor', labelHi: 'बहुत खराब', tone: 'very' }
  return { label: 'Severe', labelHi: 'गंभीर', tone: 'hazardous' }
}

/**
 * Computes official CPCB Indian National AQI only when all scientific prerequisites are met:
 * 1. Verified 24h/8h averaging period with >= 16h data capture (`hasVerifiedAveragingPeriod === true`)
 * 2. At least 3 valid pollutant sub-indices
 * 3. At least one particulate pollutant (PM2.5 or PM10)
 */
export function calculateIndianNationalAqi(pollutants, { hasVerifiedAveragingPeriod = false } = {}) {
  if (!hasVerifiedAveragingPeriod) {
    return {
      valid: false,
      aqi: null,
      category: null,
      prominentPollutant: null,
      reason: 'Official 16–24h averaging history is not provided by the data.gov.in snapshot.',
    }
  }

  const subIndices = []
  for (const [key, entry] of Object.entries(pollutants || {})) {
    const table = NAQI_BREAKPOINTS[key]
    const val = Number(entry?.avg)
    if (!table || !Number.isFinite(val) || val < 0) continue
    const bracket = table.find(([bLo, bHi]) => val >= bLo && val <= bHi) || table.at(-1)
    const [bLo, bHi, iLo, iHi] = bracket
    const sub = bHi === bLo ? iHi : Math.round(((iHi - iLo) / (bHi - bLo)) * (val - bLo) + iLo)
    subIndices.push({ key, sub: Math.min(500, Math.max(0, sub)) })
  }

  const hasParticulate = subIndices.some((s) => s.key === 'pm25' || s.key === 'pm10')
  if (subIndices.length < 3) {
    return {
      valid: false,
      aqi: null,
      category: null,
      prominentPollutant: null,
      reason: `Requires at least 3 valid pollutants (found ${subIndices.length}).`,
    }
  }
  if (!hasParticulate) {
    return {
      valid: false,
      aqi: null,
      category: null,
      prominentPollutant: null,
      reason: 'Requires at least one of PM2.5 or PM10.',
    }
  }

  const worst = subIndices.reduce((best, curr) => (curr.sub > best.sub ? curr : best), subIndices[0])
  return {
    valid: true,
    aqi: worst.sub,
    category: getNaqiCategory(worst.sub),
    prominentPollutant: worst.key.toUpperCase(),
    reason: null,
  }
}

export function selectNearestCpcbStation(records, lat, lon, nowMs = Date.now()) {
  if (!Array.isArray(records) || records.length === 0) return null

  const stations = new Map()
  for (const rec of records) {
    const stationName = String(rec?.station || '').trim()
    const sLat = Number(rec?.latitude)
    const sLon = Number(rec?.longitude)
    if (!stationName || !Number.isFinite(sLat) || !Number.isFinite(sLon)) continue

    if (!stations.has(stationName)) {
      const distanceKm = Number(haversineKm(lat, lon, sLat, sLon).toFixed(1))
      const ts = parseCpcbTimestamp(rec.last_update, nowMs)
      stations.set(stationName, {
        name: stationName,
        city: String(rec.city || '').trim(),
        state: String(rec.state || '').trim(),
        latitude: sLat,
        longitude: sLon,
        distanceKm,
        lastUpdateRaw: String(rec.last_update || '').trim(),
        lastUpdateIso: ts.iso,
        isStale: ts.isStale,
        pollutants: {},
      })
    }

    const st = stations.get(stationName)
    const parsed = validatePollutantReading(rec.pollutant_id, rec.avg_value, rec.min_value, rec.max_value)
    if (parsed) {
      st.pollutants[parsed.key] = {
        avg: parsed.avg,
        min: parsed.min,
        max: parsed.max,
      }
    }
  }

  const eligible = [...stations.values()]
    .filter((st) => st.distanceKm <= MAX_STATION_DISTANCE_KM && Object.keys(st.pollutants).length > 0)
    .sort((a, b) => a.distanceKm - b.distanceKm)

  if (eligible.length === 0) return null

  const nearest = eligible[0]
  // data.gov.in 3b01bcb8 provides a single snapshot avg_value without 16h capture history
  const indianAqi = calculateIndianNationalAqi(nearest.pollutants, { hasVerifiedAveragingPeriod: false })

  return {
    available: true,
    source: 'cpcb',
    station: {
      name: nearest.name,
      city: nearest.city,
      state: nearest.state,
      distanceKm: nearest.distanceKm,
      lastUpdateRaw: nearest.lastUpdateRaw,
      lastUpdateIso: nearest.lastUpdateIso,
      isStale: nearest.isStale,
    },
    pollutants: nearest.pollutants,
    indianAqi,
  }
}

const DNS_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN', 'EAI_FAIL', 'ENODATA', 'ESERVFAIL'])
const TIMEOUT_CODES = new Set(['ETIMEDOUT', 'ESOCKETTIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'])
const RESET_CODES = new Set(['ECONNRESET', 'ECONNABORTED', 'EPIPE', 'UND_ERR_SOCKET'])
const REFUSED_CODES = new Set(['ECONNREFUSED'])
const UNREACHABLE_CODES = new Set(['ENETUNREACH', 'EHOSTUNREACH', 'EHOSTDOWN', 'ENETDOWN'])
const TLS_CODES = new Set([
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'CERT_HAS_EXPIRED',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'HOSTNAME_MISMATCH',
])

export function classifyCpcbError(error) {
  const errorName = error?.name ? String(error.name) : null
  const causeName = error?.cause?.name ? String(error.cause.name) : null
  const code = error?.cause?.code ? String(error.cause.code) : (error?.code ? String(error.code) : null)
  const syscall = error?.cause?.syscall ? String(error.cause.syscall) : (error?.syscall ? String(error.syscall) : null)
  const errno = error?.cause?.errno ?? error?.errno ?? null

  let category = 'unknown'
  if (errorName === 'AbortError' || errorName === 'TimeoutError' || (code && TIMEOUT_CODES.has(code))) {
    category = 'timeout'
  } else if (code && DNS_CODES.has(code)) {
    category = 'dns'
  } else if (code && (TLS_CODES.has(code) || code.startsWith('ERR_TLS_') || code.startsWith('ERR_SSL_'))) {
    category = 'tls'
  } else if (code && RESET_CODES.has(code)) {
    category = 'connection_reset'
  } else if (code && REFUSED_CODES.has(code)) {
    category = 'connection_refused'
  } else if (code && UNREACHABLE_CODES.has(code)) {
    category = 'network_unreachable'
  } else if (errorName === 'SyntaxError') {
    category = 'invalid_json'
  } else if (errorName === 'TypeError' || code) {
    category = 'network'
  }

  return { category, errorName, code, causeName, syscall, errno }
}

export function classifyCpcbHttpStatus(status) {
  if (status === 401 || status === 403) return 'authentication'
  if (status === 429) return 'rate_limit'
  return 'upstream_http'
}

export async function fetchCpcbStation({ lat, lon, city, country }, apiKey, fetchImpl = fetch, nowMs = Date.now()) {
  if (!apiKey) {
    return { available: false, reason: 'CPCB API key is not configured.', errorCode: 'MISSING_API_KEY' }
  }
  const inIndia = String(country || '').toLowerCase().includes('india') || isWithinIndiaBounds(lat, lon)
  if (!inIndia) {
    return { available: false, reason: 'Location is outside India CPCB coverage.', errorCode: 'OUTSIDE_INDIA' }
  }

  const cleanCity = normalizeCpcbCity(city)
  const cacheKey = `${cleanCity.toLowerCase()}|${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`
  const cached = responseCache.get(cacheKey)
  if (cached && nowMs - cached.ts < CPCB_CACHE_TTL_MS) {
    return cached.data
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)
  }

  const queryRecords = async (extraParams) => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), CPCB_TIMEOUT_MS)
    try {
      const params = new URLSearchParams({ 'api-key': apiKey, format: 'json', ...extraParams })
      const res = await fetchImpl(`${CPCB_RESOURCE_URL}?${params}`, { signal: controller.signal })
      if (!res.ok) {
        return { ok: false, status: res.status, records: [] }
      }
      const data = await res.json()
      return { ok: true, status: res.status, records: Array.isArray(data?.records) ? data.records : [] }
    } finally {
      clearTimeout(timeout)
    }
  }

  const workPromise = (async () => {
    try {
      let result = cleanCity
        ? await queryRecords({ 'filters[city]': cleanCity, limit: '200' })
        : { ok: true, status: 200, records: [] }

      if (!result.ok) {
        const httpCategory = classifyCpcbHttpStatus(result.status)
        console.error(`[AirWise CPCB] Upstream HTTP error (category=${httpCategory}, status=${result.status})`)
        const code = result.status === 401 || result.status === 403 ? 'INVALID_API_KEY' : 'UPSTREAM_ERROR'
        return { available: false, reason: `CPCB API returned HTTP ${result.status}.`, errorCode: code }
      }

      if (result.records.length === 0) {
        const fallbackCity = cleanCity.toLowerCase().includes('delhi') ? 'Delhi' : ''
        if (fallbackCity && fallbackCity !== cleanCity) {
          result = await queryRecords({ 'filters[city]': fallbackCity, limit: '300' })
        } else if (!cleanCity) {
          result = await queryRecords({ limit: '500' })
        }
        if (!result.ok) {
          const httpCategory = classifyCpcbHttpStatus(result.status)
          console.error(`[AirWise CPCB] Upstream HTTP error (category=${httpCategory}, status=${result.status})`)
          return { available: false, reason: `CPCB API returned HTTP ${result.status}.`, errorCode: 'UPSTREAM_ERROR' }
        }
      }

      const selected = selectNearestCpcbStation(result.records, lat, lon, nowMs)
      if (!selected) {
        const noStation = { available: false, reason: `No eligible CPCB station within ${MAX_STATION_DISTANCE_KM} km.`, errorCode: 'NO_NEARBY_STATION' }
        setCacheEntry(cacheKey, { ts: nowMs, data: noStation })
        return noStation
      }

      setCacheEntry(cacheKey, { ts: nowMs, data: selected })
      return selected
    } catch (error) {
      const diag = classifyCpcbError(error)
      console.error(
        `[AirWise CPCB] Upstream failure (category=${diag.category}, name=${diag.errorName || 'none'}, code=${diag.code || 'none'}, causeName=${diag.causeName || 'none'}, syscall=${diag.syscall || 'none'}, errno=${diag.errno ?? 'none'}, timeoutMs=${CPCB_TIMEOUT_MS})`
      )
      const isTimeout = error?.name === 'AbortError'
      return {
        available: false,
        reason: isTimeout ? 'CPCB API request timed out.' : 'Could not reach CPCB API.',
        errorCode: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      }
    } finally {
      inFlightRequests.delete(cacheKey)
    }
  })()

  inFlightRequests.set(cacheKey, workPromise)
  return workPromise
}
