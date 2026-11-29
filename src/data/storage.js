/**
 * Safe browser localStorage wrappers so restricted storage or quota errors
 * never throw unhandled exceptions during state initialization or persistence.
 */

export function safeStorageGet(key, fallback = null) {
  try {
    if (typeof localStorage === 'undefined') return fallback
    const val = localStorage.getItem(key)
    return val === null ? fallback : val
  } catch {
    return fallback
  }
}

export function safeStorageSet(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.setItem(key, String(value))
    return true
  } catch {
    return false
  }
}

export function safeStorageRemove(key) {
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function safeStorageGetJson(key, fallback = null) {
  const raw = safeStorageGet(key, null)
  if (!raw) return fallback
  try {
    const parsed = JSON.parse(raw)
    return parsed === null || parsed === undefined ? fallback : parsed
  } catch {
    return fallback
  }
}

export function safeStorageSetJson(key, value) {
  try {
    return safeStorageSet(key, JSON.stringify(value))
  } catch {
    return false
  }
}
