const MAX_STORED_READ_IDS = 50

export function markNotificationAsRead(readIds, notificationId) {
  const cleanId = String(notificationId || '').trim()
  const existing = Array.isArray(readIds) ? readIds.filter((id) => typeof id === 'string' && id) : []
  if (!cleanId || existing.includes(cleanId)) return existing
  return [...existing, cleanId].slice(-MAX_STORED_READ_IDS)
}

export function markAllNotificationsAsRead(readIds, notifications) {
  const existing = Array.isArray(readIds) ? readIds.filter((id) => typeof id === 'string' && id) : []
  const nextSet = new Set(existing)
  for (const item of Array.isArray(notifications) ? notifications : []) {
    if (item?.id) nextSet.add(String(item.id))
  }
  return [...nextSet].slice(-MAX_STORED_READ_IDS)
}

export function buildAirwiseNotifications({
  air,
  status,
  cpcb,
  cpcbLoading = false,
  completedActionCount = 0,
  totalActionsCount = 3,
  language = 'en',
  readIds = [],
}) {
  const readSet = new Set(Array.isArray(readIds) ? readIds : [])
  const items = []
  const city = String(air?.city || '').trim() || (language === 'hi' ? 'चयनित शहर' : 'Selected city')
  const cityKey = city.toLowerCase()
  const isHi = language === 'hi'

  // 1. Current Air Quality Notice
  if (Number.isFinite(air?.aqi)) {
    const tone = status?.tone || 'moderate'
    const id = `aqi:${cityKey}:${tone}`
    items.push({
      id,
      type: air.aqi > 100 ? 'alert' : 'info',
      title: isHi ? 'वर्तमान स्थिति सारांश' : 'Current air-quality notice',
      body: isHi
        ? `${city}: मॉडल US AQI ${air.aqi} (${status?.label || ''})। ${status?.advice || ''}`
        : `${city}: Modelled US AQI ${air.aqi} (${status?.label || ''}). ${status?.advice || ''}`,
      read: readSet.has(id),
    })
  } else {
    const id = `aqi:${cityKey}:unavailable`
    items.push({
      id,
      type: 'info',
      title: isHi ? 'वर्तमान स्थिति सारांश' : 'Current air-quality notice',
      body: isHi ? 'वर्तमान AQI डेटा अनुपलब्ध है।' : 'Current AQI data is unavailable.',
      read: readSet.has(id),
    })
  }

  // 2. Official CPCB Ground Station Notice (when unavailable or stale, never during loading)
  if (!cpcbLoading && cpcb && !cpcb.available && cpcb.errorCode && cpcb.errorCode !== 'OUTSIDE_INDIA') {
    const id = `cpcb:${cityKey}:${cpcb.errorCode}`
    items.push({
      id,
      type: 'info',
      title: isHi ? 'CPCB स्टेशन स्थिति' : 'Official CPCB station status',
      body: isHi
        ? `${city} के लिए लाइव CPCB स्टेशन डेटा अभी उपलब्ध नहीं है; मॉडल Open-Meteo CAMS डेटा सक्रिय है।`
        : `Live official CPCB station data for ${city} is currently unavailable; modelled Open-Meteo CAMS data remains active.`,
      read: readSet.has(id),
    })
  } else if (!cpcbLoading && cpcb?.available && cpcb?.station?.isStale) {
    const stationKey = String(cpcb.station.name || 'station').toLowerCase()
    const id = `cpcb:${cityKey}:stale:${stationKey}`
    items.push({
      id,
      type: 'info',
      title: isHi ? 'CPCB स्टेशन अपडेट विलंबित' : 'CPCB station reading delayed',
      body: isHi
        ? `${cpcb.station.name} से अंतिम CPCB रीडिंग 6 घंटे से अधिक पुरानी है।`
        : `Latest CPCB reading from ${cpcb.station.name} is more than 6 hours old.`,
      read: readSet.has(id),
    })
  }

  // 3. Daily Action Plan Reminder when air is elevated and steps remain incomplete
  if (Number.isFinite(air?.aqi) && air.aqi > 100 && completedActionCount < totalActionsCount) {
    const tone = status?.tone || 'sensitive'
    const id = `action:${cityKey}:${tone}`
    items.push({
      id,
      type: 'info',
      title: isHi ? 'आज का एक्शन प्लान' : 'Today’s Action Plan',
      body: isHi
        ? `AQI ${air.aqi} पर है — ${completedActionCount}/${totalActionsCount} सुरक्षा कदम पूरे हुए हैं।`
        : `AQI is ${air.aqi} — ${completedActionCount}/${totalActionsCount} protective steps completed today.`,
      read: readSet.has(id),
    })
  }

  return items
}
