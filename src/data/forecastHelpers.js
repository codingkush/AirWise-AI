export function formatForecastTimeLabel(isoTime, index, language) {
  const isHi = language === 'hi'
  if (index === 0) return isHi ? 'अभी' : 'Now'
  if (!isoTime) return `+${index}h`
  const date = new Date(isoTime)
  if (Number.isNaN(date.getTime())) return String(isoTime).slice(11, 16) || `+${index}h`
  if (!isHi) return date.toLocaleTimeString([], { hour: 'numeric' })
  const hour24 = date.getHours()
  const hour12 = hour24 % 12 || 12
  const period = hour24 < 5 ? 'रात' : hour24 < 12 ? 'सुबह' : hour24 < 17 ? 'दोपहर' : hour24 < 20 ? 'शाम' : 'रात'
  return `${period} ${hour12}`
}

export function buildForecastChartModel({ forecast, currentAqi, language, getAqiStatus }) {
  const isHi = language === 'hi'
  const rawList = Array.isArray(forecast) ? forecast : []
  const chartWidth = 560
  const chartHeight = 164
  const padLeft = 10
  const padRight = 10
  const padTop = 14
  const padBottom = 14

  const indexed = rawList.map((item, index) => {
    const valid = item && Number.isFinite(item.aqi) && item.aqi >= 0
    return {
      index,
      time: item?.time || null,
      aqi: valid ? Math.round(item.aqi) : null,
      valid,
      label: formatForecastTimeLabel(item?.time, index, language),
    }
  })

  const validPoints = indexed.filter((pt) => pt.valid)
  const values = validPoints.map((pt) => pt.aqi)
  const minForecast = values.length ? Math.min(...values) : 0
  const maxForecast = values.length ? Math.max(...values) : 100
  const span = maxForecast - minForecast
  const domainPad = span === 0 ? 15 : Math.max(8, Math.round(span * 0.25))
  const domainMin = Math.max(0, minForecast - domainPad)
  const domainMax = Math.max(domainMin + 20, maxForecast + domainPad)

  const plotW = chartWidth - padLeft - padRight
  const plotH = chartHeight - padTop - padBottom

  const coords = indexed.map((pt, idx) => {
    const x = indexed.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (idx * plotW) / (indexed.length - 1)
    const y = pt.valid
      ? padTop + ((domainMax - pt.aqi) / (domainMax - domainMin)) * plotH
      : null
    const status = pt.valid && typeof getAqiStatus === 'function' ? getAqiStatus(pt.aqi, language) : null
    return {
      ...pt,
      x,
      y,
      pctX: (x / chartWidth) * 100,
      pctY: y !== null ? (y / chartHeight) * 100 : null,
      status,
    }
  })

  // Build contiguous polyline segments so missing points never get connected across gaps
  const segments = []
  let currentSeg = []
  for (const pt of coords) {
    if (pt.valid && pt.y !== null) {
      currentSeg.push(`${pt.x},${pt.y}`)
    } else if (currentSeg.length > 0) {
      segments.push(currentSeg.join(' '))
      currentSeg = []
    }
  }
  if (currentSeg.length > 0) segments.push(currentSeg.join(' '))

  // 3 clean Y-axis ticks: top, mid, bottom
  const midVal = Math.round((domainMin + domainMax) / 2)
  const rawTicks = [domainMax, midVal, domainMin]
  const yTicks = [...new Set(rawTicks)].map((val) => ({
    value: val,
    y: padTop + ((domainMax - val) / (domainMax - domainMin)) * plotH,
  }))

  const firstValid = validPoints[0] || null
  const lastValid = validPoints.length ? validPoints[validPoints.length - 1] : null
  const hasTrend = Boolean(firstValid && lastValid && validPoints.length >= 2 && firstValid.aqi > 0)
  const rawChange = hasTrend
    ? ((lastValid.aqi - firstValid.aqi) / firstValid.aqi) * 100
    : null
  const changePct = rawChange !== null ? Math.round(rawChange) : null

  const endTimeLabel = lastValid ? lastValid.label : null
  const lastStatus = lastValid && typeof getAqiStatus === 'function' ? getAqiStatus(lastValid.aqi, language) : null
  const currentStatus = Number.isFinite(currentAqi) && typeof getAqiStatus === 'function'
    ? getAqiStatus(Math.round(currentAqi), language)
    : null

  let trendText = isHi ? 'पूर्वानुमान डेटा' : 'Forecast'
  let trendTone = 'neutral'
  if (validPoints.length === 1) {
    trendText = isHi ? 'एकल पूर्वानुमान बिंदु' : 'Single forecast point'
  } else if (changePct !== null) {
    const timeSuffix = endTimeLabel ? (isHi ? `${endTimeLabel} तक` : `by ${endTimeLabel}`) : ''
    if (Math.abs(changePct) < 2) {
      trendText = isHi
        ? `${timeSuffix ? `${timeSuffix} ` : ''}लगभग स्थिर`
        : `Nearly stable${timeSuffix ? ` ${timeSuffix}` : ''}`
      trendTone = 'stable'
    } else if (changePct < 0) {
      trendText = isHi
        ? `${timeSuffix ? `${timeSuffix} ` : ''}↓ ${Math.abs(changePct)}% कम`
        : `↓ ${Math.abs(changePct)}% lower${timeSuffix ? ` ${timeSuffix}` : ''}`
      trendTone = lastValid.aqi > 100 ? 'caution' : 'improving'
    } else {
      trendText = isHi
        ? `${timeSuffix ? `${timeSuffix} ` : ''}↑ ${changePct}% अधिक`
        : `↑ ${changePct}% higher${timeSuffix ? ` ${timeSuffix}` : ''}`
      trendTone = 'worsening'
    }
  }

  let accessibleSummary = ''
  if (validPoints.length === 0) {
    accessibleSummary = isHi
      ? 'प्रति घंटा AQI पूर्वानुमान डेटा उपलब्ध नहीं है।'
      : 'Hourly US AQI forecast data is unavailable.'
  } else {
    const curPart = Number.isFinite(currentAqi)
      ? (isHi
          ? `वर्तमान AQI ${Math.round(currentAqi)} (${currentStatus?.label || ''})। `
          : `Current US AQI ${Math.round(currentAqi)} (${currentStatus?.label || ''}). `)
      : ''
    const rangePart = isHi
      ? `अनुमानित सीमा ${minForecast} से ${maxForecast} US AQI। `
      : `Predicted range ${minForecast} to ${maxForecast} US AQI. `
    const endPart = lastValid
      ? (isHi
          ? `अंतिम पूर्वानुमान (${lastValid.label}): ${lastValid.aqi} US AQI (${lastStatus?.label || ''})।`
          : `End of forecast (${lastValid.label}): ${lastValid.aqi} US AQI (${lastStatus?.label || ''}).`)
      : ''
    accessibleSummary = `${curPart}${rangePart}${endPart}`.trim()
  }

  return {
    chartWidth,
    chartHeight,
    padLeft,
    padRight,
    coords,
    segments,
    yTicks,
    validCount: validPoints.length,
    minForecast,
    maxForecast,
    firstValid,
    lastValid,
    lastStatus,
    currentStatus,
    changePct,
    trendText,
    trendTone,
    accessibleSummary,
  }
}
