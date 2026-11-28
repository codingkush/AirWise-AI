const MAX_HISTORY_DAYS = 60
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Formats a Date into a local calendar YYYY-MM-DD key without UTC shifting.
 */
export function getLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function sanitizeMemberActionMap(memberMap) {
  if (Array.isArray(memberMap)) {
    return memberMap.some(Boolean) ? { ...memberMap.reduce((acc, val, idx) => ({ ...acc, [String(idx)]: Boolean(val) }), {}) } : {}
  }
  if (!memberMap || typeof memberMap !== 'object') return {}
  const clean = {}
  for (const [k, v] of Object.entries(memberMap)) {
    if (v) clean[k] = true
  }
  return clean
}

function hasAnyCompletedAction(todayMap) {
  if (!todayMap || typeof todayMap !== 'object') return false
  return Object.values(todayMap).some(
    (memberEntry) => memberEntry && typeof memberEntry === 'object' && Object.values(memberEntry).some(Boolean),
  )
}

function pruneHistory(history) {
  if (!history || typeof history !== 'object') return {}
  const validKeys = Object.keys(history)
    .filter((k) => DATE_KEY_RE.test(k))
    .sort()
    .slice(-MAX_HISTORY_DAYS)
  const next = {}
  for (const key of validKeys) {
    next[key] = history[key]
  }
  return next
}

/**
 * Normalizes legacy v1 or v2 progress storage and rolls over completed
 * actions to dated history when the local calendar date changes.
 */
export function normalizeProgressStore(raw, todayKey = getLocalDateKey()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { version: 2, currentDate: todayKey, today: {}, history: {} }
  }

  // Legacy v1 shape: { [memberId]: { [sig]: boolean } | boolean[] }
  if (raw.version !== 2 && !('today' in raw) && !('currentDate' in raw)) {
    const migratedToday = {}
    for (const [memberId, entry] of Object.entries(raw)) {
      if (Array.isArray(entry)) {
        migratedToday[memberId] = entry
      } else if (entry && typeof entry === 'object') {
        const clean = sanitizeMemberActionMap(entry)
        if (Object.keys(clean).length > 0) migratedToday[memberId] = clean
      }
    }
    return {
      version: 2,
      currentDate: todayKey,
      today: migratedToday,
      history: {},
    }
  }

  const storedDate = DATE_KEY_RE.test(String(raw.currentDate || '')) ? String(raw.currentDate) : todayKey
  const storedToday = raw.today && typeof raw.today === 'object' && !Array.isArray(raw.today) ? raw.today : {}
  const storedHistory = raw.history && typeof raw.history === 'object' && !Array.isArray(raw.history) ? { ...raw.history } : {}

  if (storedDate === todayKey) {
    return {
      version: 2,
      currentDate: todayKey,
      today: storedToday,
      history: pruneHistory(storedHistory),
    }
  }

  // New local calendar day: archive previous day's completed actions without overwriting existing history
  if (hasAnyCompletedAction(storedToday) && !storedHistory[storedDate]) {
    const archived = {}
    for (const [memberId, entry] of Object.entries(storedToday)) {
      const clean = sanitizeMemberActionMap(entry)
      if (Object.keys(clean).length > 0) archived[memberId] = clean
    }
    if (Object.keys(archived).length > 0) {
      storedHistory[storedDate] = archived
    }
  }

  return {
    version: 2,
    currentDate: todayKey,
    today: {},
    history: pruneHistory(storedHistory),
  }
}

export function getMemberCompletion(store, memberKey, actionCenter, todayKey = getLocalDateKey()) {
  const normalized = normalizeProgressStore(store, todayKey)
  const stored = normalized.today[memberKey]
  if (Array.isArray(stored)) {
    return actionCenter.map((_, idx) => Boolean(stored[idx]))
  }
  if (stored && typeof stored === 'object') {
    return actionCenter.map((action) => Boolean(stored[action.signature || action.id]))
  }
  return actionCenter.map(() => false)
}

export function toggleMemberAction(store, memberKey, action, actionCenter, isCurrentlyDone, todayKey = getLocalDateKey()) {
  const normalized = normalizeProgressStore(store, todayKey)
  const existing = normalized.today[memberKey]
  const nextMap = existing && typeof existing === 'object' && !Array.isArray(existing)
    ? { ...existing }
    : Object.fromEntries(
        actionCenter.map((act, idx) => [
          act.signature || act.id,
          Array.isArray(existing) ? Boolean(existing[idx]) : false,
        ]),
      )
  const sig = action.signature || action.id
  nextMap[sig] = !isCurrentlyDone
  return {
    ...normalized,
    today: {
      ...normalized.today,
      [memberKey]: nextMap,
    },
  }
}
