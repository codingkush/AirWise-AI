const STORAGE_KEY = 'airwise-conversations'

export function getGreetingMessage(language) {
  return {
    role: 'assistant',
    text: language === 'hi'
      ? 'नमस्ते! मैं आपके परिवार को प्रदूषण से सुरक्षित रहने में मदद कर सकता हूँ।'
      : 'Hi! I can help your family stay safe and reduce exposure.',
  }
}

export function deriveConversationTitle(messages, language) {
  const firstUser = (messages || []).find((m) => m?.role === 'user' && typeof m.text === 'string' && m.text.trim())
  if (!firstUser) return language === 'hi' ? 'नई बातचीत' : 'New conversation'
  const clean = firstUser.text.trim().replace(/\s+/g, ' ')
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean
}

export function sortConversationsNewest(list) {
  return [...list].sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
}

export function inferLanguageFromMessages(messages, fallback = 'en') {
  const sample = (messages || []).map((m) => m?.text || '').join(' ')
  if (/[\u0900-\u097F]/.test(sample)) return 'hi'
  return fallback === 'hi' ? 'hi' : 'en'
}

export function loadConversations() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!Array.isArray(raw)) return []
    const valid = raw
      .filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages))
      .map((c) => {
        const cleanMsgs = c.messages.filter((m) => m && !m.thinking && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
        return {
          id: c.id,
          title: typeof c.title === 'string' && c.title.trim() ? c.title.trim() : 'Conversation',
          language: c.language === 'hi' || c.language === 'en' ? c.language : inferLanguageFromMessages(cleanMsgs),
          createdAt: c.createdAt || new Date().toISOString(),
          updatedAt: c.updatedAt || c.createdAt || new Date().toISOString(),
          messages: cleanMsgs,
        }
      })
      .filter((c) => c.messages.some((m) => m.role === 'user'))
    return sortConversationsNewest(valid)
  } catch {
    return []
  }
}

export function saveConversations(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors
  }
}

export function formatConversationTime(isoString, language) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(language === 'hi' ? 'hi-IN' : undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
