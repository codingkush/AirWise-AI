/**
 * Network transport and payload normalization helpers for CPCB, Open-Meteo,
 * backend health, and geocoding endpoints. Pure async functions with injectable
 * `fetchImpl` and `AbortSignal` support — no React state, timers, or refs.
 */

export async function fetchCpcbReading({
  latitude,
  longitude,
  city,
  country,
  signal,
  fetchImpl = fetch,
}) {
  try {
    const params = new URLSearchParams({
      lat: String(latitude),
      lon: String(longitude),
      city: String(city || ''),
      country: String(country || ''),
    })
    const res = await fetchImpl(`/api/cpcb?${params}`, { signal })
    const rawText = await res.text()
    let parsed = null
    try {
      parsed = rawText ? JSON.parse(rawText) : null
    } catch {
      parsed = null
    }

    if (!res.ok) {
      const isProxyDown = (res.status === 502 || res.status === 503 || res.status === 504) && !parsed?.errorCode
      return {
        available: false,
        errorCode: isProxyDown ? 'BACKEND_UNREACHABLE' : (parsed?.errorCode || 'UPSTREAM_ERROR'),
        reason: parsed?.reason || `CPCB proxy returned HTTP ${res.status}`,
      }
    }

    if (!parsed || typeof parsed.available !== 'boolean') {
      return {
        available: false,
        errorCode: 'INVALID_RESPONSE',
        reason: 'Invalid CPCB response payload.',
      }
    }

    return parsed
  } catch (error) {
    const isTimeout = error?.name === 'AbortError'
    return {
      available: false,
      errorCode: isTimeout ? 'TIMEOUT' : 'BACKEND_UNREACHABLE',
      reason: isTimeout ? 'CPCB request timed out.' : 'Local CPCB backend service unreachable.',
    }
  }
}

export async function fetchOpenMeteoAir(targetLocation, { signal, fetchImpl = fetch } = {}) {
  const params = new URLSearchParams({
    latitude: String(targetLocation.latitude),
    longitude: String(targetLocation.longitude),
    current: 'us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide,sulphur_dioxide',
    hourly: 'us_aqi',
    forecast_hours: '12',
    timezone: 'auto',
  })
  const response = await fetchImpl(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`, {
    signal,
  })
  if (!response.ok) {
    throw new Error(`Air-quality API returned HTTP ${response.status}`)
  }
  const data = await response.json()
  if (!data?.current || typeof data.current !== 'object') {
    throw new Error('Air-quality payload is missing current readings')
  }

  const toRounded = (val) => (Number.isFinite(val) ? Math.round(val) : null)
  const nextAqi = toRounded(data.current.us_aqi)
  const nextAir = {
    city: targetLocation.city,
    country: targetLocation.country,
    latitude: targetLocation.latitude,
    longitude: targetLocation.longitude,
    aqi: nextAqi,
    pm25: toRounded(data.current.pm2_5),
    pm10: toRounded(data.current.pm10),
    o3: toRounded(data.current.ozone),
    no2: toRounded(data.current.nitrogen_dioxide),
    co: Number.isFinite(data.current.carbon_monoxide)
      ? Number((data.current.carbon_monoxide / 1000).toFixed(1))
      : null,
    so2: toRounded(data.current.sulphur_dioxide),
    timestamp: data.current.time || null,
    units: data.current_units || {},
  }

  const hourlyTimes = Array.isArray(data.hourly?.time) ? data.hourly.time : []
  const hourlyAqi = Array.isArray(data.hourly?.us_aqi) ? data.hourly.us_aqi : []
  const currentHourPrefix = data.current?.time ? String(data.current.time).slice(0, 13) : null
  const pairedForecast = hourlyAqi
    .map((val, idx) => (Number.isFinite(val) ? { time: hourlyTimes[idx] || null, aqi: Math.round(val) } : null))
    .filter(Boolean)
  const futureForecast = currentHourPrefix
    ? pairedForecast.filter((pt) => !pt.time || String(pt.time).slice(0, 13) >= currentHourPrefix)
    : pairedForecast
  const nextForecast = (futureForecast.length ? futureForecast : pairedForecast).slice(0, 7)

  return { nextAir, nextForecast, nextAqi }
}

export async function fetchBackendHealth({ signal, fetchImpl = fetch } = {}) {
  const response = await fetchImpl('/api/health', { signal })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  const data = await response.json()
  if (data?.status !== 'ok') {
    throw new Error('Backend not ready')
  }
  return true
}

export async function geocodeCity(query, { signal, fetchImpl = fetch } = {}) {
  const locationResponse = await fetchImpl(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`,
    { signal },
  )
  if (!locationResponse.ok) {
    throw new Error('Geocoding service unavailable')
  }
  const locationData = await locationResponse.json()
  const location = locationData.results?.[0]
  if (!location) return null

  return {
    city: location.name,
    country: location.admin1 && location.country && location.admin1 !== location.country
      ? `${location.admin1}, ${location.country}`
      : location.country || location.admin1 || 'Live location',
    latitude: location.latitude,
    longitude: location.longitude,
  }
}
