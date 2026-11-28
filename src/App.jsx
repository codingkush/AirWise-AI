import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Leaf,
  MapPin,
  MessageCircle,
  Minus,
  MoreHorizontal,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Dumbbell,
  House,
  Wind,
  X,
  Bookmark,
  Check,
  Clock,
  Pencil,
  Trash2,
  UserPlus,
  Info,
  BookOpen,
  Flame,
  AlertTriangle,
  Sun,
  Moon,
  Monitor,
  History,
  Plus,
  MessageSquare,
  Shield,
  FlaskConical,
  PlayCircle,
} from 'lucide-react'
import './App.css'
import CustomSelect from './components/CustomSelect.jsx'
import AtmosphericParticles from './components/AtmosphericParticles.jsx'
import { buildAirwiseNotifications, markAllNotificationsAsRead, markNotificationAsRead } from './data/notifications'
import { computeTourCardPosition, detectPairCardLayout } from './data/tourPositioning'
import { getLocalDateKey, getMemberCompletion, normalizeProgressStore, toggleMemberAction } from './data/dailyProgress'
import { EXERCISE_ACTIVITIES, TRANSPORT_MODES, getExerciseGuidance, getTransportModeComparison, updateTransportModeSelection } from './data/smartChoice'
import {
  getGreetingMessage,
  deriveConversationTitle,
  sortConversationsNewest,
  loadConversations,
  saveConversations,
  formatConversationTime,
} from './data/chatHistory.js'
import {
  DEFAULT_HOME_ASSESSMENT,
  buildHomeSummary,
  getLowBudgetRecommendations,
} from './data/indoorAdvisor.js'
import {
  DEFAULT_HOUSEHOLD_MEMBERS,
  HEALTH_SENSITIVITY_OPTIONS,
  normalizeHealthSensitivities,
  loadHouseholdMembers,
  normalizeMember,
  buildPersonalizedActionPlan,
  localizeValue,
  localizeRoutine,
} from './data/actionEngine.js'
import { buildForecastChartModel } from './data/forecastHelpers.js'

const DEMO_HOUSEHOLD_MEMBERS = [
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

const DEMO_PREFERENCES = {
  sensitivity: 'Asthma',
  commute: 'Public transport',
  indoor: 'Window fan',
  cooking: 'Gas',
  budget: 'Low cost',
}

const DEMO_HOME_ASSESSMENT = {
  completed: true,
  rooms: '2-3 rooms',
  ventilation: 'Single-side windows',
  cookingFuel: 'Gas',
  exhaust: 'No exhaust',
  purifier: 'None',
  indoorSmoke: 'Incense / candles',
  kitchenLayout: 'Shared with living space',
}
import {
  getPollutantExplainer,
  getNumbersGuide,
  getAirQuality101Topics,
} from './data/airQualityEducation.js'

function getCpcbUnavailableMessage(cpcb, language) {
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

function getTimeGreeting(language) {
  const hour = new Date().getHours()
  if (language === 'hi') {
    if (hour < 12) return 'सुप्रभात'
    if (hour < 17) return 'नमस्ते'
    return 'शुभ संध्या'
  }
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const DEFAULT_LOCATION = {
  city: 'New Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
}

function loadSavedLocation() {
  try {
    const saved = JSON.parse(localStorage.getItem('airwise-location'))
    if (saved && Number.isFinite(saved.latitude) && Number.isFinite(saved.longitude) && saved.city) {
      return saved
    }
  } catch {
    // Ignore invalid stored location
  }
  return DEFAULT_LOCATION
}

function saveLocation(loc) {
  try {
    localStorage.setItem('airwise-location', JSON.stringify({
      city: loc.city,
      country: loc.country,
      latitude: loc.latitude,
      longitude: loc.longitude,
    }))
  } catch {
    // Ignore storage quota errors
  }
}

function createEmptyAir(loc) {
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

// US EPA / WHO-aligned concentration breakpoints (µg/m³) for pollutant severity badges
function getPollutantSeverity(type, value, language) {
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

function formatReadingTime(isoTime, fallbackDate) {
  if (isoTime) {
    const parsed = new Date(isoTime)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  }
  if (fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime())) {
    return fallbackDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return null
}

function formatAssistantText(text) {
  return text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^\*\s+/gm, '• ')
}

function aqiStatus(value, language) {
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

function App() {
  const [air, setAir] = useState(() => createEmptyAir(loadSavedLocation()))
  const [cpcb, setCpcb] = useState(null)
  const [cpcbLoading, setCpcbLoading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [dataStatus, setDataStatus] = useState('loading')
  const [backendStatus, setBackendStatus] = useState('checking')
  const [forecast, setForecast] = useState([])
  const [activeForecastIndex, setActiveForecastIndex] = useState(null)
  const [isThinking, setIsThinking] = useState(false)
  const [chatProgress, setChatProgress] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [locationMessage, setLocationMessage] = useState('')
  const [selectedAction, setSelectedAction] = useState(0)
  const [expandedActionIndex, setExpandedActionIndex] = useState(0)
  const [numbersGuideHighlighted, setNumbersGuideHighlighted] = useState(false)
  const numbersHighlightTimerRef = useRef(null)

  useEffect(() => () => {
    if (numbersHighlightTimerRef.current) clearTimeout(numbersHighlightTimerRef.current)
  }, [])

  function handleJumpToNumbersGuide(event) {
    event.preventDefault()
    const target = document.getElementById('air-quality-numbers')
    if (!target) return
    const reducedMotion = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', '#air-quality-numbers')
    }
    setNumbersGuideHighlighted(true)
    if (numbersHighlightTimerRef.current) clearTimeout(numbersHighlightTimerRef.current)
    numbersHighlightTimerRef.current = setTimeout(() => setNumbersGuideHighlighted(false), 1600)
  }
  const [householdProfiles, setHouseholdProfiles] = useState(() => loadHouseholdMembers())
  const [selectedMemberId, setSelectedMemberId] = useState(() => {
    const saved = localStorage.getItem('airwise-selected-member')
    return saved || 'you'
  })
  const [memberModalOpen, setMemberModalOpen] = useState(false)
  const [editingMemberId, setEditingMemberId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [memberForm, setMemberForm] = useState({
    name: '',
    relationship: 'Family',
    role: 'Office',
    routine: '',
    sensitivity: 'None',
    travelPreference: 'Public transport',
    outdoorActivity: 'Moderate',
    indoorEquipment: 'No purifier',
    healthSensitivities: [],
    shareHealthWithAi: false,
  })
  const [decisionChoice, setDecisionChoice] = useState('metro')
  const [transportModeA, setTransportModeA] = useState('metro')
  const [transportModeB, setTransportModeB] = useState('motorbike')
  const [transportDistanceKm, setTransportDistanceKm] = useState(8)
  const [exerciseActivity, setExerciseActivity] = useState('walking')
  const [cityQuery, setCityQuery] = useState('')
  const [profile, setProfile] = useState('Family')
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [homeAssessmentOpen, setHomeAssessmentOpen] = useState(false)
  const [lowBudgetOpen, setLowBudgetOpen] = useState(false)
  const [showSavedOnly, setShowSavedOnly] = useState(false)
  const [activePollutantId, setActivePollutantId] = useState(null)
  const [open101Topic, setOpen101Topic] = useState('what-is-pollution')
  const [alertPopoverOpen, setAlertPopoverOpen] = useState(false)
  const [notificationFilter, setNotificationFilter] = useState('unread')
  const [readNotificationIds, setReadNotificationIds] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('airwise-read-notifications'))
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string' && id) : []
    } catch {
      return []
    }
  })
  const [sourceInfoOpen, setSourceInfoOpen] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [confirmResetTarget, setConfirmResetTarget] = useState(null)
  const [demoMode, setDemoMode] = useState(false)
  const [demoSelectedId, setDemoSelectedId] = useState('demo-aarav')
  const lastFocusedRef = useRef(null)
  const wasAnyModalOpenRef = useRef(false)
  const notificationWrapRef = useRef(null)
  const profileMenuWrapRef = useRef(null)
  const themeMenuWrapRef = useRef(null)
  const [themeMode, setThemeMode] = useState(() => {
    const saved = localStorage.getItem('airwise-theme')
    return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'light'
  })
  const [homeAssessment, setHomeAssessment] = useState(() => {
    try {
      return { ...DEFAULT_HOME_ASSESSMENT, ...JSON.parse(localStorage.getItem('airwise-home-assessment')) }
    } catch {
      return DEFAULT_HOME_ASSESSMENT
    }
  })
  const [lowBudgetDone, setLowBudgetDone] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('airwise-low-budget-done')) || {}
    } catch {
      return {}
    }
  })
  const [lowBudgetSaved, setLowBudgetSaved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('airwise-low-budget-saved')) || {}
    } catch {
      return {}
    }
  })
  const [language, setLanguage] = useState(() => localStorage.getItem('airwise-language') || 'en')
  const [welcomeOpen, setWelcomeOpen] = useState(() => !localStorage.getItem('airwise-welcome-done'))
  const [preferences, setPreferences] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('airwise-preferences')) || {
        sensitivity: 'None',
        commute: 'Public transport',
        indoor: 'No purifier',
        cooking: 'Gas',
        budget: 'Low cost',
      }
    } catch {
      return {
        sensitivity: 'None',
        commute: 'Public transport',
        indoor: 'No purifier',
        cooking: 'Gas',
        budget: 'Low cost',
      }
    }
  })
  const [assistantOpen, setAssistantOpen] = useState(() => {
    try {
      return localStorage.getItem('airwise-assistant-open') === 'true'
    } catch {
      return false
    }
  })
  const [tourOpen, setTourOpen] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const [tourCardLayout, setTourCardLayout] = useState({ left: 12, top: null, placement: 'bottom-fallback' })
  const [tourPairArrangement, setTourPairArrangement] = useState('horizontal')
  const tourCardRef = useRef(null)
  const [indoorInfoOpen, setIndoorInfoOpen] = useState(null)
  const indoorInfoManuallyChosenRef = useRef(false)
  const [isNarrowIndoorLayout, setIsNarrowIndoorLayout] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches
  ))
  const indoorUtilityGridRef = useRef(null)
  const tourSnapshotRef = useRef({ assistantOpen: false, recentDrawerOpen: false, profileMenuOpen: false })
  const [tourDismissed, setTourDismissed] = useState(() => {
    try {
      return Boolean(localStorage.getItem('airwise-tour-done'))
    } catch {
      return false
    }
  })
  const [conversations, setConversations] = useState(() => loadConversations())
  const [activeConversationId, setActiveConversationId] = useState(() => localStorage.getItem('airwise-active-conversation') || null)
  const [recentDrawerOpen, setRecentDrawerOpen] = useState(false)
  const [allHistoryOpen, setAllHistoryOpen] = useState(false)
  const [confirmDeleteConvId, setConfirmDeleteConvId] = useState(null)
  const [messages, setMessages] = useState(() => {
    const savedId = localStorage.getItem('airwise-active-conversation')
    const loaded = loadConversations()
    const match = savedId ? loaded.find((c) => c.id === savedId) : null
    if (match?.messages?.length) return match.messages
    return [getGreetingMessage(localStorage.getItem('airwise-language') || 'en')]
  })
  const [question, setQuestion] = useState('')
  const [memberProgress, setMemberProgress] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('airwise-member-progress'))
      return normalizeProgressStore(parsed, getLocalDateKey())
    } catch {
      return normalizeProgressStore(null, getLocalDateKey())
    }
  })

  useLayoutEffect(() => {
    const grid = indoorUtilityGridRef.current
    if (!grid) return undefined

    let currentLayout = null
    const syncIndoorAccordionToLayout = () => {
      const indoorCard = grid.querySelector('.indoor-coach-card')
      const decisionCard = grid.querySelector('.decision-card')
      if (!indoorCard || !decisionCard) return

      const indoorRect = indoorCard.getBoundingClientRect()
      const decisionRect = decisionCard.getBoundingClientRect()
      const separatedHorizontally = indoorRect.right <= decisionRect.left || decisionRect.right <= indoorRect.left
      const overlapsVertically = indoorRect.bottom > decisionRect.top && decisionRect.bottom > indoorRect.top
      const nextLayout = separatedHorizontally && overlapsVertically ? 'side-by-side' : 'stacked'
      setIsNarrowIndoorLayout(window.matchMedia('(max-width: 720px)').matches)
      if (nextLayout === currentLayout) return

      currentLayout = nextLayout
      if (nextLayout === 'stacked') {
        setIndoorInfoOpen(null)
      } else if (!indoorInfoManuallyChosenRef.current) {
        setIndoorInfoOpen('assess')
      }
    }

    syncIndoorAccordionToLayout()
    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(syncIndoorAccordionToLayout)
    if (resizeObserver) resizeObserver.observe(grid)
    window.addEventListener('resize', syncIndoorAccordionToLayout)

    return () => {
      if (resizeObserver) resizeObserver.disconnect()
      window.removeEventListener('resize', syncIndoorAccordionToLayout)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('airwise-member-progress', JSON.stringify(memberProgress))
  }, [memberProgress])

  useEffect(() => {
    function syncDailyRollover() {
      const todayKey = getLocalDateKey()
      setMemberProgress((prev) => (
        prev?.currentDate === todayKey ? prev : normalizeProgressStore(prev, todayKey)
      ))
    }
    const interval = setInterval(syncDailyRollover, 60_000)
    window.addEventListener('focus', syncDailyRollover)
    document.addEventListener('visibilitychange', syncDailyRollover)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', syncDailyRollover)
      document.removeEventListener('visibilitychange', syncDailyRollover)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('airwise-read-notifications', JSON.stringify(readNotificationIds))
    } catch {
      // Ignore storage errors
    }
  }, [readNotificationIds])

  useEffect(() => {
    localStorage.setItem('airwise-selected-member', selectedMemberId || '')
  }, [selectedMemberId])

  const anyModalOpen = Boolean(
    activePollutantId || setupOpen || homeAssessmentOpen || lowBudgetOpen || memberModalOpen || allHistoryOpen || privacyOpen || welcomeOpen,
  )

  useEffect(() => {
    if (anyModalOpen && !wasAnyModalOpenRef.current) {
      lastFocusedRef.current = document.activeElement
      requestAnimationFrame(() => {
        const dialog = document.querySelector('[role="dialog"][aria-modal="true"]')
        const firstFocusable = dialog?.querySelector('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        if (firstFocusable instanceof HTMLElement) {
          firstFocusable.focus()
        }
      })
    } else if (!anyModalOpen && wasAnyModalOpenRef.current) {
      const target = lastFocusedRef.current
      if (target instanceof HTMLElement && document.contains(target)) {
        target.focus()
      }
      lastFocusedRef.current = null
    }
    wasAnyModalOpenRef.current = anyModalOpen
  }, [anyModalOpen])

  useEffect(() => {
    if (!anyModalOpen) return undefined
    function handleModalFocusTrap(event) {
      if (event.key !== 'Tab') return
      const dialog = document.querySelector('[role="dialog"][aria-modal="true"]')
      if (!dialog) return
      const focusables = [...dialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((el) => el instanceof HTMLElement && (el.offsetParent !== null || el === document.activeElement))
      if (focusables.length === 0) {
        event.preventDefault()
        return
      }
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      if (event.shiftKey) {
        if (!dialog.contains(active) || active === first) {
          event.preventDefault()
          last.focus()
        }
      } else if (!dialog.contains(active) || active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleModalFocusTrap, true)
    return () => window.removeEventListener('keydown', handleModalFocusTrap, true)
  }, [anyModalOpen])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setActivePollutantId(null)
        setSetupOpen(false)
        setHomeAssessmentOpen(false)
        setLowBudgetOpen(false)
        setMemberModalOpen(false)
        setProfileMenuOpen(false)
        setAlertPopoverOpen(false)
        setSourceInfoOpen(false)
        setThemeMenuOpen(false)
        setAllHistoryOpen(false)
        setRecentDrawerOpen(false)
        setPrivacyOpen(false)
        if (tourOpen) {
          closeTour()
        }
        if (welcomeOpen) {
          localStorage.setItem('airwise-welcome-done', 'true')
          setWelcomeOpen(false)
        }
      }
    }
    if (activePollutantId || setupOpen || homeAssessmentOpen || lowBudgetOpen || memberModalOpen || profileMenuOpen || alertPopoverOpen || sourceInfoOpen || themeMenuOpen || allHistoryOpen || recentDrawerOpen || privacyOpen || welcomeOpen || tourOpen) {
      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activePollutantId, setupOpen, homeAssessmentOpen, lowBudgetOpen, memberModalOpen, profileMenuOpen, alertPopoverOpen, sourceInfoOpen, themeMenuOpen, allHistoryOpen, recentDrawerOpen, privacyOpen, welcomeOpen, tourOpen])

  useEffect(() => {
    if (!alertPopoverOpen && !profileMenuOpen && !themeMenuOpen) return
    function handlePointerDownOutside(event) {
      if (alertPopoverOpen && notificationWrapRef.current && !notificationWrapRef.current.contains(event.target)) {
        setAlertPopoverOpen(false)
      }
      if (profileMenuOpen && profileMenuWrapRef.current && !profileMenuWrapRef.current.contains(event.target)) {
        if (!(tourOpen && tourStep === 8 && event.target.closest?.('.tour-card'))) {
          setProfileMenuOpen(false)
        }
      }
      if (themeMenuOpen && themeMenuWrapRef.current && !themeMenuWrapRef.current.contains(event.target)) {
        setThemeMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDownOutside)
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside)
  }, [alertPopoverOpen, profileMenuOpen, themeMenuOpen, tourOpen, tourStep])

  useEffect(() => {
    try {
      localStorage.setItem('airwise-assistant-open', String(assistantOpen))
    } catch {
      // Ignore storage errors
    }
  }, [assistantOpen])

  useEffect(() => {
    if (!tourOpen) return
    const timer = setTimeout(() => {
      if (tourStep === 8) {
        const reducedMotion = typeof window !== 'undefined'
          && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
        return
      }
      if (tourStep === 6 || tourStep === 7) return
      const target = document.querySelector('.tour-highlight')
      if (target && typeof target.scrollIntoView === 'function') {
        const reducedMotion = typeof window !== 'undefined'
          && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
      }
    }, 60)
    return () => clearTimeout(timer)
  }, [tourOpen, tourStep])

  useEffect(() => {
    if (!tourOpen) return
    let rafId = null

    function updateTourPosition() {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const aqiRect = document.querySelector('.aqi-card')?.getBoundingClientRect()
        const trendRect = document.querySelector('.trend-card')?.getBoundingClientRect()
        const arrangement = detectPairCardLayout(aqiRect, trendRect)
        setTourPairArrangement(arrangement)

        let targetEls = []
        if (tourStep === 0) {
          const aqiEl = document.querySelector('.aqi-card')
          const trendEl = document.querySelector('.trend-card')
          targetEls = arrangement === 'vertical'
            ? [aqiEl].filter(Boolean)
            : [aqiEl, trendEl].filter(Boolean)
        } else if (tourStep === 8) {
          targetEls = [
            document.querySelector('.profile-button'),
            document.querySelector('.profile-menu'),
          ].filter(Boolean)
        } else if (tourStep === 6 || tourStep === 7) {
          targetEls = Array.from(document.querySelectorAll('.assistant, .recent-history-panel, .assistant-fab'))
        } else {
          const sub = Array.from(document.querySelectorAll('.tour-highlight-sub'))
          targetEls = sub.length > 0 ? sub : Array.from(document.querySelectorAll('.tour-highlight'))
        }

        const targetRects = targetEls.map((el) => el.getBoundingClientRect())
        const cardRect = tourCardRef.current?.getBoundingClientRect()
        const headerBottom = document.querySelector('.topbar')?.getBoundingClientRect()?.bottom || 76
        const nextPos = computeTourCardPosition({
          targetRects,
          cardSize: cardRect ? { width: cardRect.width, height: cardRect.height } : { width: 340, height: 210 },
          viewport: { width: window.innerWidth, height: window.innerHeight },
          headerBottom,
        })
        setTourCardLayout(nextPos)
      })
    }

    const initialTimer = setTimeout(updateTourPosition, 90)
    window.addEventListener('resize', updateTourPosition)
    window.addEventListener('orientationchange', updateTourPosition)
    window.addEventListener('scroll', updateTourPosition, { passive: true })
    return () => {
      clearTimeout(initialTimer)
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', updateTourPosition)
      window.removeEventListener('orientationchange', updateTourPosition)
      window.removeEventListener('scroll', updateTourPosition)
    }
  }, [tourOpen, tourStep, assistantOpen, recentDrawerOpen, profileMenuOpen, language])

  useEffect(() => {
    saveConversations(conversations)
  }, [conversations])

  useEffect(() => {
    try {
      if (activeConversationId) {
        localStorage.setItem('airwise-active-conversation', activeConversationId)
      } else {
        localStorage.removeItem('airwise-active-conversation')
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeConversationId])

  useEffect(() => {
    localStorage.setItem('airwise-theme', themeMode)
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const resolved = themeMode === 'system'
        ? (mediaQuery.matches ? 'dark' : 'light')
        : themeMode
      document.documentElement.dataset.theme = resolved
      document.documentElement.style.colorScheme = resolved
    }
    applyTheme()
    if (themeMode === 'system') {
      mediaQuery.addEventListener('change', applyTheme)
      return () => mediaQuery.removeEventListener('change', applyTheme)
    }
  }, [themeMode])

  useEffect(() => {
    localStorage.setItem('airwise-preferences', JSON.stringify(preferences))
  }, [preferences])

  useEffect(() => {
    localStorage.setItem('airwise-household', JSON.stringify(householdProfiles))
  }, [householdProfiles])

  useEffect(() => {
    localStorage.setItem('airwise-language', language)
  }, [language])

  function changeAppLanguage(nextLang) {
    setLanguage(nextLang)
    if (!activeConversationId) {
      setMessages((old) => (old.some((m) => m?.role === 'user') ? old : [getGreetingMessage(nextLang)]))
    }
  }

  useEffect(() => {
    localStorage.setItem('airwise-home-assessment', JSON.stringify(homeAssessment))
  }, [homeAssessment])

  useEffect(() => {
    localStorage.setItem('airwise-low-budget-done', JSON.stringify(lowBudgetDone))
  }, [lowBudgetDone])

  useEffect(() => {
    localStorage.setItem('airwise-low-budget-saved', JSON.stringify(lowBudgetSaved))
  }, [lowBudgetSaved])

  function finishWelcome(allowLocation = false) {
    localStorage.setItem('airwise-welcome-done', 'true')
    setWelcomeOpen(false)
    if (allowLocation) detectLocation()
  }

  function goToTourStep(nextStep) {
    setTourStep(nextStep)
    if (nextStep === 6) {
      setAssistantOpen(true)
      setRecentDrawerOpen(false)
      setProfileMenuOpen(tourSnapshotRef.current.profileMenuOpen)
    } else if (nextStep === 7) {
      setAssistantOpen(true)
      setRecentDrawerOpen(true)
      setProfileMenuOpen(tourSnapshotRef.current.profileMenuOpen)
    } else if (nextStep === 8) {
      setAssistantOpen(tourSnapshotRef.current.assistantOpen)
      setRecentDrawerOpen(tourSnapshotRef.current.recentDrawerOpen)
      setProfileMenuOpen(true)
    } else {
      setAssistantOpen(tourSnapshotRef.current.assistantOpen)
      setRecentDrawerOpen(tourSnapshotRef.current.recentDrawerOpen)
      setProfileMenuOpen(tourSnapshotRef.current.profileMenuOpen)
    }
  }

  function startTour() {
    tourSnapshotRef.current = {
      assistantOpen,
      recentDrawerOpen,
      profileMenuOpen: false,
    }
    setProfileMenuOpen(false)
    setTourStep(0)
    setTourOpen(true)
  }

  function closeTour() {
    try {
      localStorage.setItem('airwise-tour-done', 'true')
    } catch {
      // Ignore storage errors
    }
    setAssistantOpen(tourSnapshotRef.current.assistantOpen)
    setRecentDrawerOpen(tourSnapshotRef.current.recentDrawerOpen)
    setProfileMenuOpen(tourSnapshotRef.current.profileMenuOpen)
    setTourDismissed(true)
    setTourOpen(false)
  }

  const cpcbInFlightRef = useRef(new Map())
  const healthCheckInFlightRef = useRef(null)
  const healthRetryTimerRef = useRef(null)
  const airRef = useRef(air)
  const cpcbRef = useRef(cpcb)

  useEffect(() => {
    airRef.current = air
    cpcbRef.current = cpcb
  }, [air, cpcb])

  const fetchCpcbForLocation = useCallback(async (targetLocation) => {
    const reqKey = `${Number(targetLocation.latitude).toFixed(2)},${Number(targetLocation.longitude).toFixed(2)}|${String(targetLocation.city || '').trim().toLowerCase()}`
    if (cpcbInFlightRef.current.has(reqKey)) {
      return cpcbInFlightRef.current.get(reqKey)
    }
    setCpcbLoading(true)
    const runFetch = (async () => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)
      try {
        const params = new URLSearchParams({
          lat: String(targetLocation.latitude),
          lon: String(targetLocation.longitude),
          city: String(targetLocation.city || ''),
          country: String(targetLocation.country || ''),
        })
        const res = await fetch(`/api/cpcb?${params}`, { signal: controller.signal })
        const rawText = await res.text()
        let parsed = null
        try {
          parsed = rawText ? JSON.parse(rawText) : null
        } catch {
          parsed = null
        }

        if (!res.ok) {
          const isProxyDown = (res.status === 502 || res.status === 503 || res.status === 504) && !parsed?.errorCode
          setCpcb({
            available: false,
            errorCode: isProxyDown ? 'BACKEND_UNREACHABLE' : (parsed?.errorCode || 'UPSTREAM_ERROR'),
            reason: parsed?.reason || `CPCB proxy returned HTTP ${res.status}`,
          })
          return
        }

        if (!parsed || typeof parsed.available !== 'boolean') {
          setCpcb({
            available: false,
            errorCode: 'INVALID_RESPONSE',
            reason: 'Invalid CPCB response payload.',
          })
          return
        }

        setCpcb(parsed)
      } catch (error) {
        const isTimeout = error?.name === 'AbortError'
        setCpcb({
          available: false,
          errorCode: isTimeout ? 'TIMEOUT' : 'BACKEND_UNREACHABLE',
          reason: isTimeout ? 'CPCB request timed out.' : 'Local CPCB backend service unreachable.',
        })
      } finally {
        clearTimeout(timeout)
        cpcbInFlightRef.current.delete(reqKey)
        setCpcbLoading(false)
      }
    })()
    cpcbInFlightRef.current.set(reqKey, runFetch)
    return runFetch
  }, [])

  const fetchAirQualityForLocation = useCallback(async (targetLocation, { keepExistingOnError = false } = {}) => {
    setLoading(true)
    if (!keepExistingOnError) {
      setCpcb(null)
    }
    fetchCpcbForLocation(targetLocation)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    try {
      const params = new URLSearchParams({
        latitude: String(targetLocation.latitude),
        longitude: String(targetLocation.longitude),
        current: 'us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide,sulphur_dioxide',
        hourly: 'us_aqi',
        forecast_hours: '12',
        timezone: 'auto',
      })
      const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`, {
        signal: controller.signal,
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

      setAir(nextAir)
      setForecast(nextForecast)
      saveLocation(targetLocation)
      setLastUpdated(new Date())
      setDataStatus(nextAqi !== null ? 'live' : 'unavailable')
      setLocationMessage(nextAqi !== null ? '' : 'Provider returned no current US AQI reading for this location.')
      return true
    } catch {
      if (keepExistingOnError && air.aqi !== null) {
        setDataStatus('stale')
        setLocationMessage('Live refresh failed. Showing the last valid reading (may be stale).')
      } else {
        setAir(createEmptyAir(targetLocation))
        setForecast([])
        setDataStatus('unavailable')
        setLocationMessage(`Could not load air-quality data for ${targetLocation.city}.`)
      }
      return false
    } finally {
      clearTimeout(timeout)
      setLoading(false)
    }
  }, [air.aqi, fetchCpcbForLocation])

  const refreshLiveData = useCallback(async () => {
    await fetchAirQualityForLocation(
      {
        city: air.city,
        country: air.country,
        latitude: air.latitude,
        longitude: air.longitude,
      },
      { keepExistingOnError: true },
    )
  }, [air.city, air.country, air.latitude, air.longitude, fetchAirQualityForLocation])

  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) refreshLiveData()
    }, 15 * 60 * 1000)
    return () => clearInterval(interval)
  }, [refreshLiveData])

  const checkBackendHealth = useCallback(async ({ attempt = 0, autoRetry = true } = {}) => {
    const runAttempt = async (stepAttempt, allowAutoRetry) => {
      if (healthCheckInFlightRef.current) {
        return healthCheckInFlightRef.current
      }
      if (healthRetryTimerRef.current) {
        clearTimeout(healthRetryTimerRef.current)
        healthRetryTimerRef.current = null
      }

      const slowTimer = stepAttempt === 0
        ? setTimeout(() => {
            setBackendStatus((curr) => (curr === 'checking' ? 'waking' : curr))
          }, 800)
        : null

      if (stepAttempt > 0) {
        setBackendStatus('waking')
      }

      const runCheck = (async () => {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 4500)
        try {
          const response = await fetch('/api/health', { signal: controller.signal })
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`)
          }
          const data = await response.json()
          if (data?.status !== 'ok') {
            throw new Error('Backend not ready')
          }
          setBackendStatus('ready')
          const currCpcb = cpcbRef.current
          const currAir = airRef.current
          if (
            stepAttempt > 0
            && currAir
            && Number.isFinite(currAir.latitude)
            && Number.isFinite(currAir.longitude)
            && (!currCpcb || ['BACKEND_UNREACHABLE', 'NETWORK_ERROR', 'TIMEOUT'].includes(currCpcb.errorCode))
          ) {
            fetchCpcbForLocation({
              city: currAir.city,
              country: currAir.country,
              latitude: currAir.latitude,
              longitude: currAir.longitude,
            })
          }
          return true
        } catch {
          const retryDelays = [5000, 10000, 15000]
          if (allowAutoRetry && stepAttempt < retryDelays.length) {
            setBackendStatus('waking')
            healthRetryTimerRef.current = setTimeout(() => {
              runAttempt(stepAttempt + 1, true)
            }, retryDelays[stepAttempt])
          } else {
            setBackendStatus('unavailable')
          }
          return false
        } finally {
          if (slowTimer) clearTimeout(slowTimer)
          clearTimeout(timeout)
          healthCheckInFlightRef.current = null
        }
      })()

      healthCheckInFlightRef.current = runCheck
      return runCheck
    }

    return runAttempt(attempt, autoRetry)
  }, [fetchCpcbForLocation])

  useEffect(() => {
    const initialLocation = loadSavedLocation()
    checkBackendHealth({ attempt: 0, autoRetry: true })
    const timer = setTimeout(() => {
      fetchAirQualityForLocation(initialLocation, { keepExistingOnError: false })
    }, 150)
    return () => {
      clearTimeout(timer)
      if (healthRetryTimerRef.current) {
        clearTimeout(healthRetryTimerRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activeHouseholdList = demoMode ? DEMO_HOUSEHOLD_MEMBERS : householdProfiles
  const activePreferences = demoMode ? DEMO_PREFERENCES : preferences
  const activeHomeAssessment = demoMode ? DEMO_HOME_ASSESSMENT : homeAssessment
  const activeMemberId = demoMode ? demoSelectedId : selectedMemberId

  const selectedMemberProfile = useMemo(
    () => activeHouseholdList.find((member) => member.id === activeMemberId) || activeHouseholdList[0] || null,
    [activeHouseholdList, activeMemberId],
  )
  const activeProfile = demoMode ? (selectedMemberProfile?.role || 'Family') : profile
  const activeMemberKey = selectedMemberProfile?.id || 'general'

  const actionCenter = useMemo(
    () => buildPersonalizedActionPlan({
      member: selectedMemberProfile,
      homeAssessment: activeHomeAssessment,
      preferences: activePreferences,
      air,
      forecast,
      dataStatus,
      language,
    }),
    [selectedMemberProfile, activeHomeAssessment, activePreferences, air, forecast, dataStatus, language],
  )

  const completed = useMemo(
    () => getMemberCompletion(memberProgress, activeMemberKey, actionCenter, getLocalDateKey()),
    [memberProgress, activeMemberKey, actionCenter],
  )
  const progress = useMemo(() => completed.filter(Boolean).length, [completed])
  const completionPercent = Math.round((progress / Math.max(1, actionCenter.length)) * 100)

  function handleResetLocalData(target) {
    if (target === 'conversations') {
      setConversations([])
      setActiveConversationId(null)
      setMessages([getGreetingMessage(language)])
      localStorage.removeItem('airwise-conversations')
      localStorage.removeItem('airwise-active-conversation')
    } else if (target === 'household') {
      setHouseholdProfiles(DEFAULT_HOUSEHOLD_MEMBERS)
      setSelectedMemberId('you')
      setMemberProgress(normalizeProgressStore(null, getLocalDateKey()))
      localStorage.removeItem('airwise-member-progress')
    } else if (target === 'preferences') {
      setPreferences({
        sensitivity: 'None',
        commute: 'Public transport',
        indoor: 'No purifier',
        cooking: 'Gas',
        budget: 'Low cost',
      })
      setHomeAssessment(DEFAULT_HOME_ASSESSMENT)
      setLowBudgetDone({})
      setLowBudgetSaved({})
      setReadNotificationIds([])
      localStorage.removeItem('airwise-read-notifications')
    }
    setConfirmResetTarget(null)
  }

  function openAddMemberModal() {
    setEditingMemberId(null)
    setConfirmDeleteId(null)
    setMemberForm({
      name: '',
      relationship: 'Family',
      role: 'Office',
      routine: '',
      sensitivity: 'None',
      travelPreference: 'Public transport',
      outdoorActivity: 'Moderate',
      indoorEquipment: 'No purifier',
      healthSensitivities: [],
      shareHealthWithAi: false,
    })
    setMemberModalOpen(true)
  }

  function openEditMemberModal(member, event) {
    event?.stopPropagation()
    setEditingMemberId(member.id)
    setConfirmDeleteId(null)
    const normalizedHealth = normalizeHealthSensitivities(member.healthSensitivities)
    const initialHealth = normalizedHealth.length > 0
      ? normalizedHealth
      : (member.sensitivity === 'Asthma'
          ? ['asthma']
          : member.sensitivity === 'Pregnancy'
            ? ['pregnancy']
            : [])
    setMemberForm({
      name: member.name,
      relationship: member.relationship || 'Family',
      role: member.role || 'Office',
      routine: member.routine || '',
      sensitivity: member.sensitivity || 'None',
      travelPreference: member.travelPreference || 'Public transport',
      outdoorActivity: member.outdoorActivity || 'Moderate',
      indoorEquipment: member.indoorEquipment || 'No purifier',
      healthSensitivities: initialHealth,
      shareHealthWithAi: Boolean(member.shareHealthWithAi),
    })
    setMemberModalOpen(true)
  }

  function toggleMemberHealthOption(optionId) {
    setMemberForm((old) => {
      const current = Array.isArray(old.healthSensitivities) ? old.healthSensitivities : []
      if (optionId === 'none' || optionId === 'prefer_not_to_say') {
        const next = current.includes(optionId) ? [] : [optionId]
        return { ...old, healthSensitivities: next, shareHealthWithAi: false }
      }
      const withoutExclusive = current.filter((id) => id !== 'none' && id !== 'prefer_not_to_say')
      const next = withoutExclusive.includes(optionId)
        ? withoutExclusive.filter((id) => id !== optionId)
        : [...withoutExclusive, optionId]
      return {
        ...old,
        healthSensitivities: next,
        shareHealthWithAi: next.length > 0 ? old.shareHealthWithAi : false,
      }
    })
  }

  function saveMemberForm(event) {
    event.preventDefault()
    const cleanName = memberForm.name.trim()
    if (!cleanName) return
    const nextHealth = normalizeHealthSensitivities(memberForm.healthSensitivities)
    const derivedSensitivity = nextHealth.includes('none') || nextHealth.includes('prefer_not_to_say')
      ? 'None'
      : nextHealth.includes('asthma')
        ? 'Asthma'
        : nextHealth.includes('pregnancy')
          ? 'Pregnancy'
          : nextHealth.includes('older_adult_65')
            ? 'Senior'
            : nextHealth.includes('child_under_5')
              ? 'Child'
              : ((memberForm.sensitivity === 'Child' || memberForm.sensitivity === 'Senior') ? memberForm.sensitivity : 'None')
    const payload = { ...memberForm, sensitivity: derivedSensitivity, healthSensitivities: nextHealth, name: cleanName }
    if (editingMemberId) {
      setHouseholdProfiles((old) => old.map((m) => (
        m.id === editingMemberId
          ? normalizeMember({ ...m, ...payload, id: editingMemberId })
          : m
      )))
      setSelectedMemberId(editingMemberId)
    } else {
      const newId = `member-${Date.now()}`
      const created = normalizeMember({ ...payload, id: newId })
      setHouseholdProfiles((old) => [...old, created])
      setSelectedMemberId(newId)
      setProfile(created.role)
    }
    setMemberModalOpen(false)
  }

  function deleteHouseholdMember(id) {
    setHouseholdProfiles((old) => {
      const next = old.filter((m) => m.id !== id)
      if (selectedMemberId === id) {
        setSelectedMemberId(next[0]?.id || '')
      }
      return next
    })
    setConfirmDeleteId(null)
    setMemberModalOpen(false)
  }
  const ui = language === 'hi' ? {
    overview: 'हवा गुणवत्ता विवरण',
    greeting: getTimeGreeting('hi'),
    live: 'अपडेटेड (मॉडल)',
    refresh: 'ताज़ा करें',
    current: 'वर्तमान हवा गुणवत्ता',
    forecast: 'AQI पूर्वानुमान',
    nextHours: 'अगले 12 घंटे',
    planner: 'आज की स्मार्ट योजना',
    recommended: 'आज के लिए सलाह',
    impact: 'आपकी दैनिक प्रगति',
    progress: 'आज की प्रगति',
    lessExposure: 'कम प्रदूषण का समय',
    co2Estimate: 'अनुमानित CO₂ बचत',
  } : {
    overview: 'AIR QUALITY OVERVIEW',
    greeting: getTimeGreeting('en'),
    live: 'Updated (modelled)',
    refresh: 'Refresh',
    current: 'Current air quality',
    forecast: 'AQI forecast',
    nextHours: 'Next 12 hours',
    planner: 'Smart daily planner',
    recommended: 'Recommended for today',
    impact: 'Your daily progress',
    progress: 'Today’s progress',
    lessExposure: 'Less exposure',
    co2Estimate: 'CO₂ avoided estimate',
  }

  const homeSummary = useMemo(
    () => buildHomeSummary(activeHomeAssessment, air.aqi, language),
    [activeHomeAssessment, air.aqi, language],
  )
  const lowBudgetGroups = useMemo(
    () => getLowBudgetRecommendations({ assessment: activeHomeAssessment, preferences: activePreferences, aqi: air.aqi, language }),
    [activeHomeAssessment, activePreferences, air.aqi, language],
  )

  const personas = {
    Student: language === 'hi' ? [
      ['स्कूल जाना', 'सुबह 7:30 बजे से पहले रास्ता देखें · बंद वाहन लें', 'यात्रा'],
      ['खेल और बाहर की कक्षा', 'हवा बेहतर होने तक खेल और पीई घर के अंदर करें', 'स्कूल'],
      ['पढ़ाई का स्थान', 'खिड़की बंद रखें और प्यूरीफायर को अध्ययन स्थान के पास चलाएं', 'घर'],
    ] : [
      ['School commute', 'Check route before 7:30 AM · Use enclosed transport', 'Transit'],
      ['Outdoor class & sports', 'Move PE or sports indoors until the afternoon improves', 'School'],
      ['Study room', 'Keep windows closed and run purifier near study desk', 'Home'],
    ],
    Mother: language === 'hi' ? [
      ['सुबह की यात्रा', 'स्कूल छोड़ने का रास्ता पहले देखें और ट्रैफिक पीक से बचें', 'यात्रा'],
      ['खाना और रसोई', 'पंखा चलाएं, ढक्कन लें और कम धुआँ देने वाले तरीके अपनाएं', 'रसोई'],
      ['घर की हवा', 'PM2.5 ज्यादा होने पर खिड़की बंद रखें; हवा कम होने पर थोड़ी देर खोलें', 'घर'],
    ] : [
      ['Morning commute', 'Plan the school drop-off route and avoid traffic peaks', 'Transit'],
      ['Cooking & kitchen', 'Use exhaust fan, lids, and low-smoke cooking methods', 'Kitchen'],
      ['Family ventilation', 'Close windows while PM2.5 is high; air out briefly later', 'Home'],
    ],
    Office: language === 'hi' ? [
      ['ऑफिस यात्रा', 'मेट्रो या बंद वाहन लें; व्यस्त सड़क पर पैदल चलने से बचें', 'यात्रा'],
      ['ऑफिस में प्रदूषण', 'खिड़की वाली जगह छोड़कर अंदर की शांत जगह पर ब्रेक लें', 'ऑफिस'],
      ['घर वापसी', 'घर जाने से पहले AQI देखें और बाहर के कपड़े हटाएं', 'घर'],
    ] : [
      ['Office commute', 'Use metro or recirculated vehicle air; avoid footpaths near traffic', 'Transit'],
      ['Workday exposure', 'Take breaks away from traffic-facing windows', 'Office'],
      ['Home return', 'Check AQI first; remove outdoor clothing before entering', 'Home'],
    ],
    Senior: language === 'hi' ? [
      ['जरूरी बाहर जाना', 'यात्रा छोटा रखें और अच्छी तरह फिट मास्क पहनें', 'यात्रा'],
      ['घर के अंदर आराम', 'HEPA प्यूरीफायर चलाएं और भारी सफाई से बचें', 'घर'],
      ['स्वास्थ्य पर ध्यान', 'थकान या सांस की परेशानी होने पर गतिविधि रोकें', 'देखभाल'],
    ] : [
      ['Essential outing', 'Keep trips short and wear a well-fitted mask', 'Travel'],
      ['Indoor routine', 'Use HEPA filtration and avoid strenuous indoor cleaning', 'Home'],
      ['Health watch', 'Stop activity for breathlessness or unusual fatigue', 'Care'],
    ],
  }
  const activePlan = personas[profile] || personas.Family || [
    ['Morning commute', 'Leave at 7:30 AM · Prefer enclosed metro', 'Transit'],
    ['Outdoor exercise', 'Move indoors or delay until after 7 PM', 'Indoor'],
    ['Lunch & ventilation', 'Keep windows closed, run purifier on medium', 'Home'],
  ]

  const _actionDetailsByProfile = {
    Family: language === 'hi' ? [
      ['घर को सुरक्षित रखें', 'बच्चे और बुजुर्ग प्रदूषित हवा को लंबे समय तक सांस लेते हैं।', 'सबसे साफ कमरे में खिड़कियां बंद रखें और HEPA प्यूरीफायर चलाएं।', 'परिवार के लिए साफ कमरे की हवा', 'अनुमान: कमरे की हवा बेहतर'],
      ['कम बाहर जाना', 'बाहर के काम और यात्रा प्रदूषण के संपर्क को बढ़ाते हैं।', 'काम के समय बदलें और बंद सार्वजनिक वाहन लें।', 'कम प्रदूषण का संपर्क और कम ट्रैफिक उत्सर्जन', 'लगभग 18–30 मिनट कम बाहर समय'],
      ['घर के अंदर धुआँ कम करें', 'इत्र, मोमबत्ती और कढ़ाई में धुआँ घर की हवा खराब करता है।', 'ढक्कन, धुआँ निकालने वाला पंखा और कम धुआँ वाला खाना अपनाएं।', 'साफ रसोई और स्वस्थ कमरे की हवा', 'अनुमान: कम रसोई प्रदूषण'],
    ] : [
      ['Protect the household', 'Children, older adults, and sensitive family members breathe more pollution per unit of activity.', 'Keep the cleanest room low-pollution with closed windows and HEPA filtration.', 'Cleaner room air for the family', 'Estimated: cleaner indoor air'],
      ['Reduce shared exposure', 'Outdoor chores and trips repeat pollution exposure for the whole household.', 'Schedule errands outside peak smog and use enclosed transport.', 'Shorter group exposure and lower traffic emissions', '~18–30 min less exposure'],
      ['Avoid indoor sources', 'Cooking smoke, incense, and candles can double or worsen indoor particulate levels.', 'Use lids, exhaust ventilation, and low-smoke cooking methods.', 'Cleaner kitchen and healthier room air', '~30–60% lower cooking particles'],
    ],
    Student: language === 'hi' ? [
      ['स्कूल यात्रा की योजना', 'दोस्तों और छात्र से जुड़ी स्कूल यात्रा में प्रदूषण का जोखिम बार-बार मिलता है।', 'स्कूल बस या बंद वाहन लें और धुआँ छोड़ते वाहनों से बचें।', 'कम प्रदूषण संपर्क और कम निजी कार यात्रा', 'लगभग 20–35 मिनट कम बाहर समय'],
      ['खेल और गतिविधि सुरक्षित करें', 'तेज़ साँस से प्रदूषित हवा अंदर जाने की संभावना बढ़ती है।', 'खेल को घर के अंदर करें या हवा बेहतर होने पर रखें।', 'गतिविधि के दौरान कम प्रदूषण साँस लेना', 'अनुमान: कम स्वास्थ्य जोखिम'],
      ['पढ़ाई का साफ स्थान', 'खुली खिड़की के पास पढ़ने से महीन प्रदूषण अंदर आ सकता है।', 'खिड़की बंद रखें, HEPA प्यूरीफायर चलाएं और साफ स्थान रखें।', 'पढ़ाई के समय साफ कमरे की हवा', 'अनुमान: साफ अध्ययन हवा'],
    ] : [
      ['Plan the school commute', 'A student may wait or walk beside traffic twice a day, creating repeated exposure.', 'Use school bus, metro, or enclosed transport and avoid idling pickup zones.', 'Lower PM2.5 exposure and reduced solo-car trips', '~20–35 min less exposure'],
      ['Move sports to a safer setting', 'Fast breathing during sports pulls much more polluted air into developing lungs.', 'Move PE indoors or to the forecast’s cleaner period.', 'Lower respiratory dose during activity', '~40% lower short-term exposure'],
      ['Create a clean study zone', 'Studying near windows or electronics may not protect against fine particles.', 'Close windows, run HEPA filtration, and keep the desk away from traffic-facing walls.', 'Cleaner indoor air during study hours', 'Estimated: cleaner study air'],
    ],
    Mother: language === 'hi' ? [
      ['स्कूल छोड़ने की योजना', 'स्कूल छोड़ने में रुकी हुई गाड़ी और सड़क का धुआँ बच्चा और माता दोनों को प्रभावित करता है।', 'वाहन बंद करने का स्थान बदलें और बंद वाहन लें।', 'परिवार का कम प्रदूषण संपर्क', 'लगभग 15–25 मिनट कम बाहर समय'],
      ['खाना कम धुआँ वाला बनाएं', 'तेल में तलना और खुला धुआँ रसोई की हवा में प्रदूषण बढ़ाता है।', 'ढक्कन, एक्सॉस्ट पंखा और प्रेशर कooker या भाप का इस्तेमाल करें।', 'साफ रसोई और कम धुआँ', 'अनुमान: कम रसोई प्रदूषण'],
      ['घर की हवा नियंत्रित करें', 'खिड़की खोलने पर बाहर की धुंध अंदर आ सकती है।', 'AQI ज्यादा होने पर खिड़की बंद रखें और हवा बेहतर होने पर थोड़ी देर खोलें।', 'घर के लिए साफ कमरे की हवा', 'अनुमान: साफ कमरे की हवा'],
    ] : [
      ['Plan the drop-off route', 'School trips combine vehicle waiting, traffic, and repeated outdoor exposure for parent and child.', 'Choose a no-idling pickup point and enclosed transport before peak traffic.', 'Lower family exposure and fewer idling emissions', '~15–25 min less exposure'],
      ['Make cooking lower-emission', 'Deep-frying, smoke, and indoor burning add PM2.5 directly around children and the meal area.', 'Use an exhaust fan, lids, covered pans, steaming, or pressure cooking.', 'Cleaner kitchen air and fewer combustion particles', '~30–60% lower cooking particles'],
      ['Control household ventilation', 'Open windows can pull smog inside; indoor smoke can remain in closed rooms.', 'Close windows during high AQI and air out briefly only after readings improve.', 'Cleaner room air for the family', 'Estimated: cleaner room air'],
    ],
    Office: language === 'hi' ? [
      ['कम प्रदूषण वाली यात्रा', 'व्यस्त सड़क पर पैदल चलने और प्रतीक्षा से प्रदूषण संपर्क बढ़ता है।', 'मेट्रो या बंद वाहन लें और कम ट्रैफिक वाला रास्ता चुनें।', 'कम यात्रा प्रदूषण और कम वाहन उत्सर्जन', 'लगभग 20–30 मिनट कम बाहर समय'],
      ['ऑफिस में प्रदूषण कम करें', 'सड़क वाली खिड़की और बाहर खाना प्रदूषण के दो हिस्से हो सकते हैं।', 'खिड़की से दूर बैठें और साफ कमरे में ब्रेक लें।', 'काम के समय साफ साँस का माहौल', 'अनुमान: कम ऑफिस प्रदूषण'],
      ['घर लौटते समय साफ रहें', 'बाहर के कपड़े प्रदूषण को अंदर ला सकते हैं।', 'घर के प्रवेश पर बाहर के कपड़े हटाएं और पंखा या प्यूरीफायर चलाएं।', 'घर के अंदर कम प्रदूषण', 'अनुमान: कम प्रवेश प्रदूषण'],
    ] : [
      ['Use a low-exposure commute', 'Walking or waiting near traffic repeatedly raises commuter PM2.5 exposure.', 'Use metro or recirculated vehicle air and choose a route away from congested roads.', 'Lower commute dose and less vehicle emissions', '~20–30 min less exposure'],
      ['Reduce workday exposure', 'Traffic-facing desks and outdoor lunch breaks create a second exposure peak.', 'Move the desk away from windows and take breaks in enclosed, filtered spaces.', 'Cleaner workday breathing environment', '~15–25 min less exposure'],
      ['Keep the return clean', 'Outdoor clothing and shoes can carry fine particles into the home or office.', 'Remove outerwear at entry and rinse/wipe exposed surfaces before changing indoor spaces.', 'Lower transfer of outdoor pollution indoors', '~10–20% lower entry contamination'],
    ],
    Senior: language === 'hi' ? [
      ['जरूरी यात्रा कम रखें', 'हृदय या फेफड़ों की समस्या वाले बुजुर्गों को प्रदूषित हवा से अधिक सावधानी चाहिए।', 'काम मिलाकर करें, बंद वाहन लें और ट्रैफिक वाली कतार से बचें।', 'कम प्रदूषण संपर्क', 'लगभग 15–30 मिनट कम बाहर समय'],
      ['आराम का साफ स्थान', 'बुजुर्ग ज्यादा समय घर में होते हैं और प्रदूषण से जल्दी प्रभावित हो सकते हैं।', 'बेडरूम में HEPA प्यूरीफायर चलाएं और खिड़की बंद रखें।', 'साफ और आरामदायक घर की हवा', 'अनुमान: साफ आरामदायक हवा'],
      ['लक्षण और थकान देखें', 'सांस फूलना या सीने में दर्द गंभीर समस्या हो सकता है।', 'सख्त सफाई और सीढ़ियां न करें; सांस फूलने पर तुरंत सहायता लें।', 'समय पर सावधानी और सुरक्षित गतिविधि', 'लक्षण गंभीर हों तो तुरंत चिकित्सा सहायता'],
    ] : [
      ['Keep essential trips short', 'Heart and lung conditions can make polluted exertion especially risky for older adults.', 'Combine errands, use enclosed transport, and avoid queues beside traffic.', 'Lower exposure burden and transport emissions', '~15–30 min less exposure'],
      ['Protect the indoor resting zone', 'Older adults spend more time at home and may be sensitive to repeated low-level exposure.', 'Use HEPA filtration in the bedroom or resting room and keep windows closed.', 'Cleaner recovery and resting air', 'Estimated: safer resting air'],
      ['Watch symptoms and exertion', 'Worsening fatigue or breathlessness can be an early sign to stop exposure.', 'Avoid heavy cleaning or stairs during high AQI and stop for chest pain or severe breathlessness.', 'Earlier action and safer exertion limits', 'Health risk: seek timely care'],
    ],
  }
  const status = aqiStatus(air.aqi, language)
  const notifications = useMemo(
    () => buildAirwiseNotifications({
      air,
      status,
      cpcb,
      cpcbLoading,
      completedActionCount: progress,
      totalActionsCount: actionCenter.length,
      language,
      readIds: readNotificationIds,
    }),
    [air, status, cpcb, cpcbLoading, progress, actionCenter.length, language, readNotificationIds],
  )
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  )

  function detectLocation() {
    if (!navigator.geolocation) {
      setLocationMessage(language === 'hi'
        ? 'इस ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है।'
        : 'Geolocation is not supported in this browser.')
      return
    }
    setLoading(true)
    setLocationMessage(language === 'hi'
      ? 'आपका स्थान पता लगाया जा रहा है... (आप ऊपर शहर भी खोज सकते हैं)'
      : 'Detecting your location... (you can also search a city above)')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await fetchAirQualityForLocation(
          {
            city: language === 'hi' ? 'आपका स्थान' : 'Your location',
            country: `${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)}`,
            latitude: coords.latitude,
            longitude: coords.longitude,
          },
          { keepExistingOnError: false },
        )
      },
      (error) => {
        setLoading(false)
        if (error?.code === 1) {
          setLocationMessage(language === 'hi'
            ? 'लोकेशन अनुमति अस्वीकार की गई। कृपया शहर खोजें।'
            : 'Location permission denied. Search for a city above instead.')
        } else {
          setLocationMessage(language === 'hi'
            ? 'आपका स्थान प्राप्त नहीं हो सका। कृपया शहर खोजें।'
            : 'Could not determine your location. Try searching for a city above.')
        }
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 8000 },
    )
  }

  async function searchLocation(event) {
    event.preventDefault()
    const query = cityQuery.trim()
    if (!query) return

    setLoading(true)
    setLocationMessage('')
    try {
      const locationResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`,
      )
      if (!locationResponse.ok) throw new Error('Geocoding service unavailable')
      const locationData = await locationResponse.json()
      const location = locationData.results?.[0]
      if (!location) {
        setCityQuery('')
        setLocationMessage(language === 'hi'
          ? `"${query}" के लिए कोई स्थान नहीं मिला।`
          : `No location found for "${query}".`)
        setLoading(false)
        return
      }

      const targetLocation = {
        city: location.name,
        country: location.admin1 && location.country && location.admin1 !== location.country
          ? `${location.admin1}, ${location.country}`
          : location.country || location.admin1 || 'Live location',
        latitude: location.latitude,
        longitude: location.longitude,
      }
      await fetchAirQualityForLocation(targetLocation, { keepExistingOnError: false })
      setCityQuery('')
    } catch {
      setLocationMessage(language === 'hi'
        ? `"${query}" के लिए लाइव हवा डेटा लोड नहीं हो सका।`
        : `Could not load air-quality data for "${query}".`)
      setCityQuery('')
      setLoading(false)
    }
  }

  function persistTurnToConversation(nextMessages) {
    const cleanMessages = nextMessages.filter((m) => m && !m.thinking)
    const now = new Date().toISOString()
    const targetId = activeConversationId || `conv-${Date.now()}`
    if (!activeConversationId) {
      setActiveConversationId(targetId)
    }
    setConversations((old) => {
      const existing = old.find((c) => c.id === targetId)
      const updated = existing
        ? {
            ...existing,
            title: existing.title || deriveConversationTitle(cleanMessages, existing.language || language),
            language: existing.language || language,
            updatedAt: now,
            messages: cleanMessages,
          }
        : {
            id: targetId,
            title: deriveConversationTitle(cleanMessages, language),
            language,
            createdAt: now,
            updatedAt: now,
            messages: cleanMessages,
          }
      return sortConversationsNewest([updated, ...old.filter((c) => c.id !== targetId)])
    })
  }

  function startNewConversation() {
    setActiveConversationId(null)
    setMessages([getGreetingMessage(language)])
    setRecentDrawerOpen(false)
    setAllHistoryOpen(false)
  }

  function openConversation(conv) {
    if (!conv) return
    setActiveConversationId(conv.id)
    setMessages(conv.messages?.length ? conv.messages : [getGreetingMessage(language)])
    setRecentDrawerOpen(false)
    setAllHistoryOpen(false)
    setAssistantOpen(true)
  }

  function deleteConversation(id) {
    setConversations((old) => old.filter((c) => c.id !== id))
    if (activeConversationId === id) {
      setActiveConversationId(null)
      setMessages([getGreetingMessage(language)])
    }
    setConfirmDeleteConvId(null)
  }

  async function submitQuestion(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text) return
    const baseMessages = messages.filter((item) => item && !item.thinking)
    const isHealthSharingActive = Boolean(selectedMemberProfile?.shareHealthWithAi)
    const historySnapshot = baseMessages
      .filter((item) => (
        (item.role === 'user' || item.role === 'assistant')
        && (isHealthSharingActive || !item.healthShared)
      ))
      .slice(-6)
      .map((item) => ({ role: item.role, text: item.text }))
    const userMessage = { role: 'user', text, ...(isHealthSharingActive ? { healthShared: true } : {}) }
    setMessages([...baseMessages, userMessage, { role: 'assistant', text: language === 'hi' ? 'आपकी हवा स्थिति समझी जा रही है...' : 'Analyzing your air-quality situation...', thinking: true }])
    setQuestion('')
    setIsThinking(true)
    setChatProgress(language === 'hi' ? 'मौजूदा AQI देखा जा रहा है...' : 'Checking current AQI...')
    const progressTimer = setTimeout(() => setChatProgress(language === 'hi' ? 'आपकी प्रोफ़ाइल से सलाह मिलाई जा रही है...' : 'Matching advice to your profile...'), 1200)
    const actionTimer = setTimeout(() => setChatProgress(language === 'hi' ? 'सबसे अच्छा कम-प्रभाव वाला काम खोजा जा रहा है...' : 'Finding the lowest-impact action...'), 2800)
    const controller = new AbortController()
    const requestTimeout = setTimeout(() => controller.abort(), 28000)
    try {
      const sanitizedMemberForAi = selectedMemberProfile
        ? {
            id: selectedMemberProfile.id,
            name: selectedMemberProfile.name,
            relationship: selectedMemberProfile.relationship,
            role: selectedMemberProfile.role,
            routine: selectedMemberProfile.routine,
            travelPreference: selectedMemberProfile.travelPreference,
            outdoorActivity: selectedMemberProfile.outdoorActivity,
            indoorEquipment: selectedMemberProfile.indoorEquipment,
            ...(selectedMemberProfile.shareHealthWithAi
              ? {
                  sensitivity: selectedMemberProfile.sensitivity,
                  healthSensitivities: (selectedMemberProfile.healthSensitivities || []).filter(
                    (id) => id !== 'none' && id !== 'prefer_not_to_say',
                  ),
                }
              : { sensitivity: 'Not shared' }),
          }
        : null

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          history: historySnapshot,
          aqi: air.aqi,
          profile: activeProfile,
          location: `${air.city}, ${air.country}`,
          action: actionCenter[selectedAction]?.title || activePlan[selectedAction]?.[0] || 'General planning',
          preferences: activePreferences,
          language,
          householdMember: sanitizedMemberForAi,
          homeAssessment,
          dataStatus,
          decisionChoice,
          forecast: forecast.map((item) => item.aqi),
          cpcb,
          air: {
            aqi: air.aqi,
            pm25: air.pm25,
            pm10: air.pm10,
            o3: air.o3,
            no2: air.no2,
            co: air.co,
            so2: air.so2,
            timestamp: air.timestamp,
          },
        }),
      })
      const rawBody = await response.text()
      let result = null
      try {
        result = rawBody ? JSON.parse(rawBody) : null
      } catch {
        result = null
      }
      if (!response.ok) {
        if (result?.text || result?.answer) {
          const replyMsg = {
            role: 'assistant',
            text: result.text || result.answer,
            recommendations: result.recommendations || [],
            dataStatusLabel: result.data_status || '',
            source: result.source || 'fallback',
            model: result.model || 'AirWise local safety engine',
            fallbackReason: result.fallbackReason || result.error || '',
            ...(isHealthSharingActive ? { healthShared: true } : {}),
          }
          const finalMessages = [...baseMessages, userMessage, replyMsg]
          setMessages(finalMessages)
          persistTurnToConversation(finalMessages)
          return
        }
        throw new Error(result?.error || `Assistant service error (HTTP ${response.status}).`)
      }
      if (!result?.text && !result?.answer) {
        throw new Error('Assistant returned an empty or invalid response.')
      }
      const replyMsg = {
        role: 'assistant',
        text: result.answer || result.text,
        recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
        dataStatusLabel: result.data_status || '',
        source: result.source || 'openrouter',
        model: result.model || '',
        fallbackReason: result.fallbackReason || '',
        ...(isHealthSharingActive ? { healthShared: true } : {}),
      }
      const finalMessages = [...baseMessages, userMessage, replyMsg]
      setMessages(finalMessages)
      persistTurnToConversation(finalMessages)
    } catch (error) {
      const rawErr = error?.message || ''
      const isNetworkDown = rawErr === 'Failed to fetch' || error?.name === 'TypeError'
      const errMsg = error?.name === 'AbortError'
        ? (language === 'hi' ? 'सहायक अनुरोध का समय समाप्त हो गया।' : 'Assistant request timed out.')
        : isNetworkDown
          ? (language === 'hi' ? 'AI बैकएंड सेवा अभी उपलब्ध नहीं है।' : 'AI backend service is currently unavailable.')
          : (rawErr || (language === 'hi' ? 'सहायक अनुरोध विफल रहा।' : 'Assistant request failed.'))
      const fallbackAdvice = language === 'hi'
        ? 'अभी के लिए खिड़कियां बंद रखें, भारी ट्रैफिक वाले रास्तों से बचें और व्यायाम घर के अंदर करें।'
        : 'For now, keep windows closed, avoid heavy traffic routes, and move exercise indoors.'
      const replyMsg = {
        role: 'assistant',
        text: `${errMsg} ${fallbackAdvice}`,
        source: 'error',
        model: 'Client safety fallback',
      }
      const finalMessages = [...baseMessages, userMessage, replyMsg]
      setMessages(finalMessages)
      persistTurnToConversation(finalMessages)
    } finally {
      clearTimeout(progressTimer)
      clearTimeout(actionTimer)
      clearTimeout(requestTimeout)
      setChatProgress('')
      setIsThinking(false)
    }
  }

  const forecastModel = useMemo(
    () => buildForecastChartModel({
      forecast,
      currentAqi: air.aqi,
      language,
      getAqiStatus: aqiStatus,
    }),
    [forecast, air.aqi, language],
  )
  const activeForecastPoint = activeForecastIndex !== null
    ? forecastModel.coords.find((pt) => pt.index === activeForecastIndex && pt.valid) || null
    : null
  const readingTimeLabel = formatReadingTime(air.timestamp, lastUpdated)
  const numbersGuide = useMemo(() => getNumbersGuide(language), [language])
  const aq101Topics = useMemo(
    () => getAirQuality101Topics({ aqi: air.aqi, pm25: air.pm25, language }),
    [air.aqi, air.pm25, language],
  )
  const pollutantCards = useMemo(() => [
    { id: 'pm25', label: language === 'hi' ? 'सूक्ष्म कण (PM2.5)' : 'Fine particles (PM2.5)', value: air.pm25, unit: air.units?.pm2_5 || 'µg/m³', color: 'orange', Icon: CloudSun },
    { id: 'pm10', label: 'PM10', value: air.pm10, unit: air.units?.pm10 || 'µg/m³', color: 'purple', Icon: Wind },
    { id: 'o3', label: language === 'hi' ? 'ओज़ोन (O₃)' : 'Ozone (O₃)', value: air.o3, unit: air.units?.ozone || 'µg/m³', color: 'blue', Icon: Leaf },
    { id: 'no2', label: 'NO₂', value: air.no2, unit: air.units?.nitrogen_dioxide || 'µg/m³', color: 'green', Icon: ShieldCheck },
    { id: 'co', label: language === 'hi' ? 'कार्बन मोनोऑक्साइड (CO)' : 'CO', value: air.co, unit: 'mg/m³', color: 'amber', Icon: Flame },
    { id: 'so2', label: 'SO₂', value: air.so2, unit: air.units?.sulphur_dioxide || 'µg/m³', color: 'teal', Icon: AlertTriangle },
  ], [air, language])
  const activePollutantCard = pollutantCards.find((item) => item.id === activePollutantId) || null
  const activePollutantExplainer = activePollutantCard
    ? getPollutantExplainer(activePollutantCard.id, {
        value: activePollutantCard.value,
        unit: activePollutantCard.unit,
        aqi: air.aqi,
        language,
      })
    : null

  const assessInfoToggle = (
    <button
      key="toggle"
      type="button"
      id="indoor-info-assess-trigger"
      className="coach-what-trigger"
      aria-label={language === 'hi' ? 'इसमें क्या मिलेगा? सटीक घर का आकलन' : 'What will I get? Assess my home'}
      aria-expanded={indoorInfoOpen === 'assess'}
      aria-controls="indoor-info-assess"
      onClick={() => {
        indoorInfoManuallyChosenRef.current = true
        setIndoorInfoOpen((current) => current === 'assess' ? null : 'assess')
      }}
    >
      <span>{language === 'hi' ? 'इसमें क्या मिलेगा?' : 'What will I get?'}</span>
      <ChevronRight size={13} className={indoorInfoOpen === 'assess' ? 'rotated' : ''} aria-hidden="true" />
    </button>
  )
  const assessInfoPanel = (
    <div
      key="panel"
      id="indoor-info-assess"
      className={`coach-what-panel ${indoorInfoOpen === 'assess' ? 'open' : ''}`}
      role="region"
      aria-labelledby="indoor-info-assess-trigger"
      aria-hidden={indoorInfoOpen !== 'assess'}
    >
      <div className="coach-what-panel-inner">
        <div className="coach-what-body">
          <p>
            {language === 'hi'
              ? 'कमरे, वेंटिलेशन, खाना पकाने का ईंधन, एग्जॉस्ट, प्यूरीफायर और धुएं के 6 छोटे सवालों के जवाब देकर अपने घर के लिए सहेजी गई सलाह पाएं।'
              : 'Answer 6 quick questions on rooms, ventilation, cooking fuel, exhaust, purifier, and smoke sources to get tailored indoor steps saved in this browser.'}
          </p>
          <p className="coach-how-to-start">
            <strong>{language === 'hi' ? 'कैसे शुरू करें:' : 'How to start:'}</strong>{' '}
            {language === 'hi'
              ? 'अपना आकलन शुरू करने के लिए नीचे "सटीक घर का आकलन" बटन पर क्लिक करें।'
              : 'Click the "Assess my home" button below to begin your assessment.'}
          </p>
        </div>
      </div>
    </div>
  )
  const assessAction = (
    <button
      key="action"
      type="button"
      className="coach-option-btn"
      onClick={() => setHomeAssessmentOpen(true)}
    >
      <strong>{language === 'hi' ? 'सटीक घर का आकलन' : 'Assess my home'}</strong>
      <small>
        {homeAssessment.completed
          ? (language === 'hi' ? `${homeAssessment.rooms} · आकलन सहेजा गया` : `${homeAssessment.rooms} · Assessment saved`)
          : (language === 'hi' ? 'कमरे, खाना और वेंटिलेशन' : 'Rooms, cooking and ventilation')}
      </small>
    </button>
  )
  const assessOptionElements = isNarrowIndoorLayout
    ? [assessInfoToggle, assessInfoPanel, assessAction]
    : [assessAction, assessInfoToggle, assessInfoPanel]

  const budgetInfoToggle = (
    <button
      key="toggle"
      type="button"
      id="indoor-info-budget-trigger"
      className="coach-what-trigger"
      aria-label={language === 'hi' ? 'इसमें क्या मिलेगा? कम बजट विकल्प' : 'What will I get? Low-budget options'}
      aria-expanded={indoorInfoOpen === 'budget'}
      aria-controls="indoor-info-budget"
      onClick={() => {
        indoorInfoManuallyChosenRef.current = true
        setIndoorInfoOpen((current) => current === 'budget' ? null : 'budget')
      }}
    >
      <span>{language === 'hi' ? 'इसमें क्या मिलेगा?' : 'What will I get?'}</span>
      <ChevronRight size={13} className={indoorInfoOpen === 'budget' ? 'rotated' : ''} aria-hidden="true" />
    </button>
  )
  const budgetInfoPanel = (
    <div
      key="panel"
      id="indoor-info-budget"
      className={`coach-what-panel ${indoorInfoOpen === 'budget' ? 'open' : ''}`}
      role="region"
      aria-labelledby="indoor-info-budget-trigger"
      aria-hidden={indoorInfoOpen !== 'budget'}
    >
      <div className="coach-what-panel-inner">
        <div className="coach-what-body">
          <p>
            {language === 'hi'
              ? 'बिना प्यूरीफायर के मुफ्त व कम-खर्च उपाय देखें, "सभी / बाकी / सहेजे गए" से फ़िल्टर करें, और पूरे किए गए कदम ट्रैक करें।'
              : 'Browse practical zero- and low-cost steps (no purifier needed) with cost/priority badges, filter by All, To do, or Saved, and track actions you complete.'}
          </p>
          <p className="coach-how-to-start">
            <strong>{language === 'hi' ? 'कैसे शुरू करें:' : 'How to start:'}</strong>{' '}
            {language === 'hi'
              ? 'किफायती उपाय देखने के लिए नीचे "कम बजट विकल्प" बटन पर क्लिक करें।'
              : 'Click the "Low-budget options" button below to explore affordable actions.'}
          </p>
        </div>
      </div>
    </div>
  )
  const budgetAction = (
    <button
      key="action"
      type="button"
      className="coach-option-btn"
      onClick={() => setLowBudgetOpen(true)}
    >
      <strong>{language === 'hi' ? 'कम बजट विकल्प' : 'Low-budget options'}</strong>
      <small>
        {language === 'hi'
          ? 'घर की हवा सुधारने के किफायती तरीके'
          : 'Affordable ways without a purifier'}
      </small>
    </button>
  )
  const budgetOptionElements = isNarrowIndoorLayout
    ? [budgetInfoToggle, budgetInfoPanel, budgetAction]
    : [budgetAction, budgetInfoToggle, budgetInfoPanel]

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="AirWise AI home">
          <span className="brand-mark"><Wind size={19} /></span>
          <span>AirWise <strong>AI</strong></span>
        </a>
        <form className="location-search" onSubmit={searchLocation}>
          <MapPin size={16} />
          <input
            value={cityQuery}
            onChange={(event) => setCityQuery(event.target.value)}
            placeholder={`${air.city}, ${air.country}`}
            aria-label={language === 'hi' ? 'शहर खोजें' : 'Search city for air quality'}
          />
        </form>
        <div className="header-actions">
          <button className="icon-button" onClick={detectLocation} title="Use my location"><MapPin size={18} /></button>
          <button
            className="language-button"
            onClick={() => changeAppLanguage(language === 'en' ? 'hi' : 'en')}
            title={language === 'en' ? 'Switch to Hindi' : 'Switch to English'}
          >
            {language === 'en' ? 'English' : 'हिंदी'}
          </button>
          <div className="theme-menu-wrap" ref={themeMenuWrapRef}>
            <button
              type="button"
              className="icon-button theme-button"
              aria-label={language === 'hi' ? 'थीम बदलें' : 'Change theme'}
              title={language === 'hi' ? 'थीम बदलें' : 'Change theme'}
              aria-haspopup="menu"
              aria-expanded={themeMenuOpen}
              onClick={() => {
                setThemeMenuOpen((open) => !open)
                setAlertPopoverOpen(false)
                setProfileMenuOpen(false)
              }}
            >
              {themeMode === 'dark' ? <Moon size={16} /> : themeMode === 'system' ? <Monitor size={16} /> : <Sun size={16} />}
            </button>
            {themeMenuOpen && (
              <div className="theme-menu" role="menu" aria-label={language === 'hi' ? 'थीम विकल्प' : 'Theme options'}>
                {[
                  { id: 'light', label: language === 'hi' ? 'लाइट' : 'Light', Icon: Sun },
                  { id: 'dark', label: language === 'hi' ? 'आई कम्फर्ट डार्क' : 'Eye Comfort Dark', Icon: Moon },
                  { id: 'system', label: language === 'hi' ? 'सिस्टम' : 'System', Icon: Monitor },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={themeMode === id}
                    className={themeMode === id ? 'selected' : ''}
                    onClick={() => {
                      setThemeMode(id)
                      setThemeMenuOpen(false)
                    }}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label={language === 'hi' ? 'गोपनीयता और डेटा नियंत्रण' : 'Privacy and local data controls'}
            title={language === 'hi' ? 'गोपनीयता और डेटा' : 'Privacy & data'}
            onClick={() => { setConfirmResetTarget(null); setPrivacyOpen(true) }}
          >
            <Shield size={16} />
          </button>
          <div className="notification-wrap" ref={notificationWrapRef}>
            <button
              type="button"
              className="icon-button notification"
              title={language === 'hi' ? 'वायु गुणवत्ता अलर्ट' : 'Air quality alerts'}
              aria-label={
                unreadNotificationsCount > 0
                  ? (language === 'hi'
                      ? `वायु गुणवत्ता अलर्ट (${unreadNotificationsCount} अपठित)`
                      : `Air quality alerts (${unreadNotificationsCount} unread)`)
                  : (language === 'hi' ? 'वायु गुणवत्ता अलर्ट' : 'Air quality alerts')
              }
              aria-expanded={alertPopoverOpen}
              aria-controls="header-alert-popover"
              onClick={() => {
                setAlertPopoverOpen((open) => {
                  const next = !open
                  if (next) setNotificationFilter('unread')
                  return next
                })
                setProfileMenuOpen(false)
                setThemeMenuOpen(false)
              }}
            >
              <Bell size={18} />
              {unreadNotificationsCount > 0 && <span className="notification-dot" aria-hidden="true" />}
            </button>
            {alertPopoverOpen && (() => {
              const visibleNotifications = notificationFilter === 'unread'
                ? notifications.filter((item) => !item.read)
                : notifications
              return (
                <div
                  id="header-alert-popover"
                  className="info-popover notifications-popover"
                  role="region"
                  aria-label={language === 'hi' ? 'सूचनाएं' : 'Notifications'}
                >
                  <div className="notifications-header">
                    <strong>
                      {language === 'hi' ? 'सूचनाएं' : 'Notifications'}
                      {unreadNotificationsCount > 0 && ` (${unreadNotificationsCount})`}
                    </strong>
                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        className="notifications-mark-all"
                        onClick={() => setReadNotificationIds((prev) => markAllNotificationsAsRead(prev, notifications))}
                      >
                        {language === 'hi' ? 'सभी को पठित मानें' : 'Mark all as read'}
                      </button>
                    )}
                  </div>
                  <div className="notifications-tabs" role="tablist" aria-label={language === 'hi' ? 'सूचना फ़िल्टर' : 'Notification filter'}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={notificationFilter === 'unread'}
                      className={`notifications-tab ${notificationFilter === 'unread' ? 'active' : ''}`}
                      onClick={() => setNotificationFilter('unread')}
                    >
                      {language === 'hi' ? `अपठित (${unreadNotificationsCount})` : `Unread (${unreadNotificationsCount})`}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={notificationFilter === 'all'}
                      className={`notifications-tab ${notificationFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setNotificationFilter('all')}
                    >
                      {language === 'hi' ? `सभी (${notifications.length})` : `All (${notifications.length})`}
                    </button>
                  </div>
                  {visibleNotifications.length === 0 ? (
                    <div className="notifications-empty" role="status">
                      <strong>{language === 'hi' ? 'आपने सभी सूचनाएं देख ली हैं!' : "You're all caught up!"}</strong>
                      <p>{language === 'hi' ? 'अभी कोई अपठित सूचना नहीं है।' : 'No unread notifications right now.'}</p>
                    </div>
                  ) : (
                    <div className="notifications-list">
                      {visibleNotifications.map((item) => (
                        <div key={item.id} className={`notification-item ${item.read ? 'is-read' : 'is-unread'}`}>
                          <div className="notification-item-head">
                            <span className="notification-item-title">
                              {!item.read && <span className="notification-item-dot" aria-hidden="true" />}
                              {item.title}
                            </span>
                            {!item.read ? (
                              <button
                                type="button"
                                className="notification-read-btn"
                                onClick={() => setReadNotificationIds((prev) => markNotificationAsRead(prev, item.id))}
                              >
                                {language === 'hi' ? 'पठित करें' : 'Read'}
                              </button>
                            ) : (
                              <span className="notification-item-state">
                                {language === 'hi' ? 'पठित' : 'Read'}
                              </span>
                            )}
                          </div>
                          <span className="notification-item-body">{item.body}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
          <div className="profile-menu-wrap" ref={profileMenuWrapRef}>
            <button
              type="button"
              className={`profile-button ${tourOpen && tourStep === 8 ? 'tour-highlight' : ''}`}
              onClick={() => {
                setProfileMenuOpen((open) => !open)
                setAlertPopoverOpen(false)
                setThemeMenuOpen(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  const wrap = e.currentTarget.closest('.profile-menu-wrap')
                  if (!profileMenuOpen) {
                    setProfileMenuOpen(true)
                    setAlertPopoverOpen(false)
                    setThemeMenuOpen(false)
                    requestAnimationFrame(() => {
                      wrap?.querySelector('.profile-menu button[role="menuitem"]')?.focus()
                    })
                  } else {
                    wrap?.querySelector('.profile-menu button[role="menuitem"]')?.focus()
                  }
                } else if (e.key === 'Escape' && profileMenuOpen) {
                  e.preventDefault()
                  setProfileMenuOpen(false)
                }
              }}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              aria-label={language === 'hi' ? 'प्रोफ़ाइल और डेमो मेनू' : 'Profile and demo menu'}
              title={language === 'hi' ? 'प्रोफ़ाइल और डेमो मेनू' : 'Profile and demo menu'}
            >
              <span className="avatar">{activeProfile === 'Family' ? 'F' : activeProfile[0]}</span>
              <span>{language === 'hi' ? ({
                Family: 'परिवार',
                Student: 'छात्र',
                Mother: 'माता',
                Office: 'ऑफिस',
                Senior: 'वरिष्ठ',
              }[activeProfile]) : activeProfile}</span>
              <ChevronDown size={15} />
            </button>
            {profileMenuOpen && (
              <div
                className="profile-menu"
                role="menu"
                aria-label={language === 'hi' ? 'प्रोफ़ाइल और डेमो मेनू' : 'Profile and demo menu'}
                onKeyDown={(e) => {
                  const items = Array.from(e.currentTarget.querySelectorAll('button[role="menuitem"]'))
                  const idx = items.indexOf(document.activeElement)
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    setProfileMenuOpen(false)
                    e.currentTarget.closest('.profile-menu-wrap')?.querySelector('.profile-button')?.focus()
                  } else if (e.key === 'ArrowDown' && items.length) {
                    e.preventDefault()
                    items[(idx + 1) % items.length]?.focus()
                  } else if (e.key === 'ArrowUp' && items.length) {
                    e.preventDefault()
                    items[(idx - 1 + items.length) % items.length]?.focus()
                  }
                }}
              >
                {['Family', 'Student', 'Mother', 'Office', 'Senior'].map((name) => (
                  <button
                    key={name}
                    type="button"
                    role="menuitem"
                    className={`${profile === name ? 'selected' : ''} ${tourOpen && tourStep === 8 ? 'tour-role-highlight' : ''}`.trim()}
                    onClick={() => {
                      setProfile(name)
                      setProfileMenuOpen(false)
                      setSelectedAction(0)
                      setExpandedActionIndex(0)
                    }}
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  role="menuitem"
                  className="setup-menu-button"
                  onClick={() => { setSetupOpen(true); setProfileMenuOpen(false) }}
                >
                  {language === 'hi' ? 'अपना सेटअप चुनें' : 'Personalize setup'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={demoMode ? 'profile-demo-option selected' : 'profile-demo-option'}
                  aria-label={
                    demoMode
                      ? (language === 'hi'
                        ? 'डेमो मोड बंद करें — अपनी सहेजी गई प्रोफाइल पर लौटें'
                        : 'Exit Evaluator Demo — Return to your saved family profiles')
                      : (language === 'hi'
                        ? 'मूल्यांकन डेमो आज़माएं — नमूना पारिवारिक प्रोफाइल के साथ AirWise देखें'
                        : 'Try Evaluator Demo — Explore AirWise with sample family profiles')
                  }
                  onClick={() => { setDemoMode((d) => !d); setProfileMenuOpen(false) }}
                >
                  <PlayCircle size={16} className="profile-demo-icon" aria-hidden="true" />
                  <span className="profile-demo-copy">
                    <span className="profile-demo-title">
                      {demoMode
                        ? (language === 'hi' ? 'डेमो मोड बंद करें' : 'Exit Evaluator Demo')
                        : (language === 'hi' ? 'मूल्यांकन डेमो आज़माएं' : 'Try Evaluator Demo')}
                    </span>
                    <span className="profile-demo-desc">
                      {demoMode
                        ? (language === 'hi'
                          ? 'अपनी सहेजी गई प्रोफाइल पर लौटें'
                          : 'Return to your saved family profiles')
                        : (language === 'hi'
                          ? 'नमूना पारिवारिक प्रोफाइल के साथ AirWise देखें'
                          : 'Explore AirWise with sample family profiles')}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={tourOpen && tourStep === 8 ? 'tour-highlight-sub' : ''}
                  onClick={startTour}
                >
                  {tourDismissed
                    ? (language === 'hi' ? 'मार्गदर्शित टूर फिर से देखें' : 'Replay guided tour')
                    : (language === 'hi' ? 'मार्गदर्शित टूर देखें' : 'Take guided tour')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setConfirmResetTarget(null); setPrivacyOpen(true); setProfileMenuOpen(false) }}
                >
                  {language === 'hi' ? 'गोपनीयता और डेटा' : 'Privacy & data'}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="content">
        <div className="hero-atmosphere-band">
          <AtmosphericParticles />
          <div className="hero-atmosphere-content">
            <div className="page-heading">
          <div>
            <p className="eyebrow">{ui.overview}</p>
            <h1>{ui.greeting}</h1>
          </div>
          <div className="live-controls">
            <div className={`live-status ${dataStatus}`}>
              <span />
              {loading
                ? (language === 'hi' ? 'अपडेट हो रहा है...' : 'Updating...')
                : dataStatus === 'stale'
                  ? `${language === 'hi' ? 'पुराना डेटा' : 'Stale'}${readingTimeLabel ? ` · ${readingTimeLabel}` : ''}`
                  : dataStatus === 'unavailable'
                    ? (language === 'hi' ? 'अनुपलब्ध' : 'Unavailable')
                    : `${ui.live}${readingTimeLabel ? ` · ${readingTimeLabel}` : ''}`}
            </div>
            <button className="refresh-button" onClick={refreshLiveData} disabled={loading} title="Refresh live air-quality data">
              <RefreshCw size={14} className={loading ? 'spinning' : ''} />
              <span>{ui.refresh}</span>
            </button>
          </div>
        </div>
        {locationMessage && <div className="location-alert" role="status">{locationMessage}</div>}
        {(backendStatus === 'waking' || backendStatus === 'unavailable') && (
          <div className={`backend-status-banner ${backendStatus}`} role="status">
            <div className="backend-status-copy">
              <span className="backend-status-dot" aria-hidden="true" />
              <span>
                {backendStatus === 'waking'
                  ? (language === 'hi'
                      ? 'AirWise सेवाओं से जुड़ रहे हैं। इसमें थोड़ा समय लग सकता है।'
                      : 'Connecting to AirWise services. This may take a moment.')
                  : (language === 'hi'
                      ? 'AirWise बैकएंड सेवाएं अभी उपलब्ध नहीं हैं। मॉडल AQI और स्थानीय सलाह उपलब्ध हैं।'
                      : 'AirWise backend services are temporarily unavailable. Modelled AQI and local guidance remain usable.')}
              </span>
            </div>
            {backendStatus === 'unavailable' && (
              <button
                type="button"
                className="backend-retry-btn"
                onClick={() => checkBackendHealth({ attempt: 1, autoRetry: false })}
              >
                {language === 'hi' ? 'पुनः प्रयास करें' : 'Retry connection'}
              </button>
            )}
          </div>
        )}
        {!tourDismissed && !tourOpen && !demoMode && (
          <div className="tour-entry-bar" role="region" aria-label={language === 'hi' ? 'मार्गदर्शित परिचय' : 'Guided tour prompt'}>
            <span>
              {language === 'hi'
                ? 'AirWise AI पर नए हैं? AQI, CPCB डेटा और अपने एक्शन प्लान को समझने के लिए वैकल्पिक मार्गदर्शित टूर देखें।'
                : 'New to AirWise AI? Take an optional guided tour to explore AQI, CPCB data, and your Action Plan.'}
            </span>
            <div className="tour-entry-actions">
              <button type="button" className="tour-start-btn" onClick={startTour}>
                {language === 'hi' ? 'टूर शुरू करें' : 'Take guided tour'}
              </button>
              <button type="button" className="tour-dismiss-btn" onClick={closeTour} aria-label={language === 'hi' ? 'टूर सुझाव छिपाएं' : 'Dismiss tour prompt'}>
                {language === 'hi' ? 'छोड़ें' : 'Dismiss'}
              </button>
            </div>
          </div>
        )}
        {demoMode && (
          <div className="demo-banner" role="status">
            <div className="demo-banner-copy">
              <FlaskConical size={16} />
              <span>
                {language === 'hi'
                  ? 'मूल्यांकन डेमो सक्रिय: नमूना परिवार प्रोफ़ाइल और प्राथमिकताएं लोड हैं (आपका सहेजा डेटा सुरक्षित है; AQI रीडिंग Open-Meteo CAMS मॉडल से हैं)।'
                  : 'Evaluator Demo active: Sample household profiles & preferences are loaded (your saved data is untouched; AQI readings remain live/modelled from Open-Meteo CAMS).'}
              </span>
            </div>
            <button type="button" onClick={() => setDemoMode(false)}>
              {language === 'hi' ? 'डेमो बंद करें' : 'Exit demo'}
            </button>
          </div>
        )}

        <section className="aqi-grid">
          <article className={`card aqi-card ${tourOpen && (tourStep === 0 || (tourStep === 1 && !(cpcb || cpcbLoading))) ? 'tour-highlight' : ''}`}>
            <div className="card-heading">
              <div>
                <p className="card-label">{ui.current}</p>
                <p className="location"><MapPin size={14} /> {air.city}, {air.country}</p>
                <p className="data-source">
                  {language === 'hi'
                    ? `US AQI (मॉडल अनुमान) · Open-Meteo CAMS${readingTimeLabel ? ` · ${readingTimeLabel}` : ''}`
                    : `US AQI (modelled) · Open-Meteo CAMS${readingTimeLabel ? ` · ${readingTimeLabel}` : ''}`}
                </p>
              </div>
              <div className="more-wrap">
                <button
                  type="button"
                  className="more-button"
                  aria-label={language === 'hi' ? 'डेटा स्रोत विवरण' : 'Data source details'}
                  aria-expanded={sourceInfoOpen}
                  onClick={() => setSourceInfoOpen((open) => !open)}
                >
                  <MoreHorizontal size={19} />
                </button>
                {sourceInfoOpen && (
                  <div className="info-popover" role="region" aria-label="Data source details">
                    <strong>{language === 'hi' ? 'डेटा स्रोत और सीमाएं' : 'Data source & limitations'}</strong>
                    <p>
                      {language === 'hi'
                        ? 'Open-Meteo CAMS मॉडल आधारित US AQI अनुमान। यह आधिकारिक भारतीय CPCB स्टेशन माप नहीं है।'
                        : 'Open-Meteo CAMS modelled US AQI estimate. Not an official CPCB ground-station observation.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="aqi-main">
              {loading && air.aqi === null ? (
                <div className="aqi-skeleton-wrap" aria-busy="true" aria-label={language === 'hi' ? 'वायु गुणवत्ता डेटा लोड हो रहा है' : 'Loading air quality data'}>
                  <div className="skeleton-circle" />
                  <div className="aqi-skeleton-lines">
                    <div className="skeleton-line short" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line medium" />
                  </div>
                </div>
              ) : (
                <>
                  <div className={`aqi-score ${status.tone}`}>
                    <span>{air.aqi ?? '--'}</span>
                    <small>US AQI</small>
                  </div>
                  <div className="aqi-description">
                    <span className={`status-pill ${status.tone}`}>
                      {status.label}
                    </span>
                    <p>{status.advice}</p>
                  </div>
                </>
              )}
            </div>
            <div className="scale">
              <span className="scale-good" /><span className="scale-moderate" /><span className="scale-sensitive" />
              <span className="scale-unhealthy" /><span className="scale-very" /><span className="scale-hazardous" />
              {Number.isFinite(air.aqi) && <i style={{ left: `${Math.min(96, Math.max(2, air.aqi / 3))}%` }} />}
            </div>
          </article>

          <article className={`card trend-card ${tourOpen && tourStep === 0 ? 'tour-highlight' : ''}`} aria-labelledby="forecast-card-title">
            <div className="card-heading">
              <div>
                <p className="card-label" id="forecast-card-title">{ui.forecast}</p>
                <p className="location">
                  {language === 'hi'
                    ? 'आगामी घंटों का मॉडल अनुमान · Open-Meteo CAMS'
                    : 'Modelled next hours · Open-Meteo CAMS'}
                </p>
              </div>
              <span className={`trend-badge ${forecastModel.trendTone}`}>
                {forecastModel.trendText}
              </span>
            </div>
            {forecastModel.validCount > 0 ? (
              <>
                <div className="forecast-meta-strip">
                  <div className="forecast-meta-item">
                    <span>{language === 'hi' ? 'वर्तमान AQI' : 'CURRENT AQI'}</span>
                    <strong>
                      {Number.isFinite(air.aqi) ? `${air.aqi} US AQI` : '--'}
                      {forecastModel.currentStatus && Number.isFinite(air.aqi) ? ` · ${forecastModel.currentStatus.label}` : ''}
                    </strong>
                  </div>
                  <div className="forecast-meta-item">
                    <span>
                      {language === 'hi'
                        ? `पूर्वानुमान अंत (${forecastModel.lastValid?.label || ''})`
                        : `END OF FORECAST (${forecastModel.lastValid?.label || ''})`}
                    </span>
                    <strong>
                      {forecastModel.lastValid ? `${forecastModel.lastValid.aqi} US AQI` : '--'}
                      {forecastModel.lastStatus ? ` · ${forecastModel.lastStatus.label}` : ''}
                    </strong>
                  </div>
                </div>
                <div className="chart-wrap" onMouseLeave={() => setActiveForecastIndex(null)}>
                  <div className="chart-plot-row">
                    <div className="chart-y-axis" aria-hidden="true">
                      <span className="chart-y-unit">US AQI</span>
                      <div className="chart-y-ticks">
                        {forecastModel.yTicks.map((tick) => (
                          <span key={tick.value}>{tick.value}</span>
                        ))}
                      </div>
                    </div>
                    <div className="chart-svg-wrap">
                      <svg
                        className="chart"
                        viewBox={`0 0 ${forecastModel.chartWidth} ${forecastModel.chartHeight}`}
                        role="img"
                        aria-label={forecastModel.accessibleSummary}
                      >
                        {forecastModel.yTicks.map((tick) => (
                          <line
                            key={tick.value}
                            x1={forecastModel.padLeft}
                            x2={forecastModel.chartWidth - forecastModel.padRight}
                            y1={tick.y}
                            y2={tick.y}
                            className="grid-line"
                          />
                        ))}
                        {forecastModel.segments.map((segPoints, segIdx) => (
                          <polyline key={segIdx} points={segPoints} className="chart-line" />
                        ))}
                        {forecastModel.coords.map((pt) => {
                          if (!pt.valid || pt.y === null) return null
                          const isActive = activeForecastIndex === pt.index
                          const pointLabel = language === 'hi'
                            ? `${pt.label}: ${pt.aqi} US AQI (${pt.status?.label || ''}), मॉडल पूर्वानुमान`
                            : `${pt.label}: ${pt.aqi} US AQI (${pt.status?.label || ''}), modelled forecast`
                          return (
                            <g key={`${pt.time || 'pt'}-${pt.index}`}>
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isActive ? 5.5 : (pt.index === 0 || pt.index === forecastModel.lastValid?.index ? 4.2 : 3.2)}
                                className={`chart-dot ${isActive ? 'active' : ''}`}
                              />
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={15}
                                className="chart-hit"
                                tabIndex={0}
                                role="button"
                                aria-label={pointLabel}
                                onMouseEnter={() => setActiveForecastIndex(pt.index)}
                                onFocus={() => setActiveForecastIndex(pt.index)}
                                onBlur={() => setActiveForecastIndex((curr) => (curr === pt.index ? null : curr))}
                                onClick={() => setActiveForecastIndex(pt.index)}
                                onKeyDown={(e) => {
                                  const validIndices = forecastModel.coords.filter((c) => c.valid).map((c) => c.index)
                                  const pos = validIndices.indexOf(pt.index)
                                  if (e.key === 'Escape') {
                                    setActiveForecastIndex(null)
                                  } else if (e.key === 'ArrowRight' && pos < validIndices.length - 1) {
                                    e.preventDefault()
                                    const nextIdx = validIndices[pos + 1]
                                    setActiveForecastIndex(nextIdx)
                                    e.currentTarget.closest('svg')?.querySelectorAll('.chart-hit')[pos + 1]?.focus()
                                  } else if (e.key === 'ArrowLeft' && pos > 0) {
                                    e.preventDefault()
                                    const prevIdx = validIndices[pos - 1]
                                    setActiveForecastIndex(prevIdx)
                                    e.currentTarget.closest('svg')?.querySelectorAll('.chart-hit')[pos - 1]?.focus()
                                  }
                                }}
                              />
                            </g>
                          )
                        })}
                      </svg>
                      {activeForecastPoint && (
                        <div
                          className="chart-tooltip"
                          role="status"
                          style={{
                            ...(activeForecastPoint.pctX < 28
                              ? { left: 0, transform: 'none' }
                              : activeForecastPoint.pctX > 72
                                ? { right: 0, left: 'auto', transform: 'none' }
                                : { left: `${activeForecastPoint.pctX}%`, transform: 'translateX(-50%)' }),
                            top: activeForecastPoint.pctY > 55 ? '8%' : 'auto',
                            bottom: activeForecastPoint.pctY > 55 ? 'auto' : '12%',
                          }}
                        >
                          <div className="chart-tooltip-head">
                            <strong>{activeForecastPoint.label}</strong>
                            <span>{activeForecastPoint.aqi} US AQI</span>
                          </div>
                          <div className="chart-tooltip-cat">
                            <span className={`status-pill ${activeForecastPoint.status?.tone || 'muted'}`}>
                              {activeForecastPoint.status?.label || ''}
                            </span>
                          </div>
                          <small>
                            {language === 'hi'
                              ? 'मॉडल पूर्वानुमान · Open-Meteo CAMS'
                              : 'Modelled forecast · Open-Meteo CAMS'}
                          </small>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="chart-labels">
                  {forecastModel.coords.map((pt) => (
                    <span key={`${pt.time || 'lbl'}-${pt.index}`}>{pt.label}</span>
                  ))}
                </div>
                <p className="forecast-summary-line">{forecastModel.accessibleSummary}</p>
              </>
            ) : (
              <div className="chart-empty">
                {loading ? (
                  <div className="forecast-skeleton" aria-busy="true">
                    <div className="skeleton-chart" />
                    <span>{language === 'hi' ? 'पूर्वानुमान लोड हो रहा है...' : 'Loading hourly forecast...'}</span>
                  </div>
                ) : (
                  language === 'hi' ? 'इस स्थान के लिए प्रति घंटा पूर्वानुमान उपलब्ध नहीं है।' : 'Hourly forecast is currently unavailable.'
                )}
              </div>
            )}
          </article>
        </section>
          </div>
        </div>

        {(cpcb || cpcbLoading) && (
          <section className={`card cpcb-card ${cpcb?.available ? 'available' : 'unavailable'} ${tourOpen && tourStep === 1 ? 'tour-highlight' : ''}`} aria-label={language === 'hi' ? 'आधिकारिक CPCB स्टेशन डेटा' : 'Official CPCB station observation'}>
            {cpcbLoading && !cpcb ? (
              <div className="cpcb-loading-wrap" aria-busy="true">
                <p className="cpcb-fallback-line">
                  {language === 'hi' ? 'नज़दीकी आधिकारिक CPCB स्टेशन जांचा जा रहा है...' : 'Checking nearby official CPCB station...'}
                </p>
                <div className="cpcb-skeleton-row" aria-hidden="true">
                  <span className="skeleton-chip" />
                  <span className="skeleton-chip" />
                  <span className="skeleton-chip" />
                </div>
              </div>
            ) : cpcb?.available ? (
              <>
                <div className="cpcb-head">
                  <div>
                    <p className="card-label">
                      {language === 'hi' ? 'आधिकारिक CPCB निगरानी स्टेशन (मापा गया)' : 'Official CPCB Station Observation (Measured)'}
                    </p>
                    <p className="location">
                      <MapPin size={13} /> {cpcb.station.name} · {cpcb.station.distanceKm} km {language === 'hi' ? 'दूर' : 'away'} · {cpcb.station.lastUpdateRaw}
                    </p>
                  </div>
                  <span className={`cpcb-pill ${cpcb.station.isStale ? 'stale' : 'measured'}`}>
                    {cpcb.station.isStale
                      ? (language === 'hi' ? 'पुराना माप' : 'Stale reading')
                      : (language === 'hi' ? 'मापा गया · CPCB' : 'Measured · CPCB')}
                  </span>
                </div>
                <div className="cpcb-pollutants">
                  {[
                    ['pm25', 'PM2.5', 'µg/m³'],
                    ['pm10', 'PM10', 'µg/m³'],
                    ['no2', 'NO₂', 'µg/m³'],
                    ['so2', 'SO₂', 'µg/m³'],
                    ['o3', 'O₃', 'µg/m³'],
                    ['co', 'CO', 'mg/m³'],
                  ].map(([key, label, unit]) => {
                    const entry = cpcb.pollutants?.[key]
                    if (!entry) return null
                    return (
                      <div key={key} className="cpcb-chip">
                        <span>{label}</span>
                        <strong>{entry.avg} <small>{unit}</small></strong>
                        {entry.min !== null && entry.max !== null && (
                          <small className="cpcb-range">{entry.min}–{entry.max}</small>
                        )}
                      </div>
                    )
                  })}
                </div>
                <p className="cpcb-note">
                  {language === 'hi'
                    ? 'वैज्ञानिक सटीकता नोट: data.gov.in स्नैपशॉट 16–24 घंटे का औसत इतिहास नहीं देता, इसलिए अलग भारतीय राष्ट्रीय AQI नहीं बनाया गया है। ऊपर दिखने वाला US AQI Open-Meteo CAMS (मॉडल) है।'
                    : 'Scientific accuracy note: Official Indian National AQI is not calculated because the data.gov.in snapshot does not include 16–24h hourly averaging history. US AQI above remains Open-Meteo CAMS (modelled).'}
                </p>
              </>
            ) : (
              <div className="cpcb-unavailable-row">
                <p className="cpcb-fallback-line">{getCpcbUnavailableMessage(cpcb, language)}</p>
                {['BACKEND_UNREACHABLE', 'NETWORK_ERROR', 'TIMEOUT', 'UPSTREAM_ERROR', 'INVALID_RESPONSE'].includes(cpcb?.errorCode) && (
                  <button
                    type="button"
                    className="cpcb-retry-btn"
                    disabled={cpcbLoading}
                    onClick={() => fetchCpcbForLocation({
                      city: air.city,
                      country: air.country,
                      latitude: air.latitude,
                      longitude: air.longitude,
                    })}
                  >
                    {cpcbLoading
                      ? (language === 'hi' ? 'पुनः प्रयास...' : 'Retrying...')
                      : (language === 'hi' ? 'पुनः प्रयास करें' : 'Retry CPCB')}
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        <section className={`pollutants-grid ${tourOpen && tourStep === 1 ? 'tour-highlight' : ''}`}>
          {pollutantCards.map(({ id, label, value, unit, color, Icon }) => {
            const severity = getPollutantSeverity(id, value, language)
            const infoLabel = language === 'hi' ? `${label} के बारे में जानें` : `Learn about ${label}`
            return (
              <article key={id} className="card pollutant-card">
                <div className={`pollutant-icon ${color}`}><Icon size={18} /></div>
                <div className="pollutant-content">
                  <div className="pollutant-name-row">
                    <p>{label}</p>
                    <button
                      type="button"
                      className="pollutant-info-btn"
                      aria-label={infoLabel}
                      title={infoLabel}
                      onClick={() => setActivePollutantId(id)}
                    >
                      <Info size={13} />
                    </button>
                  </div>
                  <div className="pollutant-value-row">
                    {loading && value === null ? (
                      <span className="skeleton-pill" aria-hidden="true" />
                    ) : (
                      <>
                        <strong>{value ?? '--'}</strong>
                        <small> {unit}</small>
                      </>
                    )}
                  </div>
                </div>
                <span className={`level ${severity.tone}`}>{severity.label}</span>
              </article>
            )
          })}
        </section>

        <div className="pollutants-guide-link-row">
          <a
            href="#air-quality-numbers"
            className="pollutants-guide-link"
            onClick={handleJumpToNumbersGuide}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>{language === 'hi' ? 'इन आंकड़ों का क्या मतलब है?' : 'What do these numbers mean?'}</span>
          </a>
        </div>

        <section className="lower-grid">
          <article className={`card action-center-card ${tourOpen && tourStep === 2 ? 'tour-highlight' : ''}`}>
            <div className="card-heading">
              <div>
                <p className="card-label">{language === 'hi' ? 'आपकी हवा गुणवत्ता कार्य योजना' : 'Your Air Quality Action Plan'}</p>
                <p className="location">
                  {selectedMemberProfile
                    ? (language === 'hi'
                        ? `${localizeValue(selectedMemberProfile.name, true)} के लिए व्यक्तिगत सलाह`
                        : `Personalized plan for ${selectedMemberProfile.name}`)
                    : (language === 'hi' ? 'सामान्य घरेलू सलाह' : 'General household guidance')}
                </p>
              </div>
              <div className="action-header-controls">
                <button type="button" className="add-member-btn" onClick={openAddMemberModal}>
                  <UserPlus size={13} />
                  <span>{language === 'hi' ? 'सदस्य जोड़ें' : 'Add member'}</span>
                </button>
                <span className="spark-badge">
                  <Sparkles size={14} />{' '}
                  {selectedMemberProfile
                    ? localizeValue(selectedMemberProfile.name, language === 'hi')
                    : (language === 'hi' ? 'परिवार' : 'Household')} · AQI {air.aqi ?? '--'}
                </span>
              </div>
            </div>
            {activeHouseholdList.length > 0 ? (
              <div className="household-strip">
                {activeHouseholdList.map((member) => {
                  const displayName = localizeValue(member.name, language === 'hi')
                  const displayRoutine = localizeRoutine(member.routine || member.detail, language === 'hi')
                  return (
                    <div
                      key={member.id}
                      className={`household-card ${selectedMemberProfile?.id === member.id ? 'selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="household-select-btn"
                        onClick={() => {
                          if (demoMode) {
                            setDemoSelectedId(member.id)
                          } else {
                            setSelectedMemberId(member.id)
                            setProfile(member.role)
                          }
                          setSelectedAction(0)
                      setExpandedActionIndex(0)
                        }}
                      >
                        <span>{displayName[0]}</span>
                        <div>
                          <strong>{displayName}</strong>
                          <small>{displayRoutine}</small>
                        </div>
                      </button>
                      {!demoMode && (
                        <button
                          type="button"
                          className="household-edit-btn"
                          aria-label={language === 'hi' ? `${displayName} संपादित करें` : `Edit ${displayName}`}
                          title={language === 'hi' ? `${displayName} संपादित करें` : `Edit ${displayName}`}
                          onClick={(event) => openEditMemberModal(member, event)}
                        >
                          <Pencil size={12} />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="household-empty">
                <span>
                  {language === 'hi'
                    ? 'अभी कोई परिवार सदस्य नहीं है। व्यक्तिगत सलाह के लिए सदस्य जोड़ें।'
                    : 'No household members yet. Add a member for tailored recommendations.'}
                </span>
                <button type="button" onClick={openAddMemberModal}>
                  <UserPlus size={13} />
                  <span>{language === 'hi' ? 'सदस्य जोड़ें' : 'Add member'}</span>
                </button>
              </div>
            )}

            <div className="daily-progress-panel" aria-label={ui.impact}>
              <div className="daily-progress-row">
                <div className="daily-progress-left">
                  <span className="daily-progress-title">{ui.impact}</span>
                  <span className="daily-progress-metric">
                    <strong>{progress}</strong> {language === 'hi' ? 'पूर्ण कार्य' : 'Completed'}
                  </span>
                </div>
                <div className="daily-progress-center">
                  <div
                    className="impact-bar"
                    role="progressbar"
                    aria-valuenow={completionPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={ui.progress}
                  >
                    <div className="impact-bar-fill" style={{ width: `${completionPercent}%` }} />
                  </div>
                  <span className="impact-score">{completionPercent}%</span>
                </div>
                <div className="daily-progress-right">
                  <span className="daily-progress-metric">
                    <strong>{actionCenter.length - progress}</strong> {language === 'hi' ? 'शेष कार्य' : 'Remaining'}
                  </span>
                </div>
              </div>
              <small className="daily-progress-note">
                {language === 'hi'
                  ? 'व्यक्तिगत कार्य पूर्णता ट्रैकिंग (कोई मापा गया उत्सर्जन दावा नहीं)'
                  : 'Personal action completion tracking (no measured emission claim).'}
              </small>
            </div>

            <p className="action-helper-note">
              {language === 'hi'
                ? 'दैनिक प्रगति अपडेट करने के लिए किसी कार्य को पूरा करने के बाद गोले पर टैप करें।'
                : 'Tap the circle when you\'ve completed an action to update your daily progress.'}
            </p>
            <div className="action-center-list">
              {actionCenter.map((action, index) => {
                const isDone = Boolean(completed[index])
                const isExpanded = expandedActionIndex === index
                const panelId = `action-details-${action.id}`
                const triggerId = `action-trigger-${action.id}`
                const priorityLabel = language === 'hi'
                  ? ({ high: 'उच्च प्राथमिकता', medium: 'मध्यम', low: 'सामान्य' }[action.priority] || 'मध्यम')
                  : ({ high: 'High priority', medium: 'Medium', low: 'Low' }[action.priority] || 'Medium')
                const evidenceParts = [...new Set(
                  String(action.evidence || '')
                    .split(/\s+·\s+/)
                    .map((part) => part.trim())
                    .filter(Boolean),
                )]
                return (
                  <article key={action.id} className={`action-center-item priority-${action.priority} ${isDone ? 'done' : ''} ${isExpanded ? 'expanded' : ''}`}>
                    <div className="action-card-header">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        className="action-check"
                        aria-label={isDone
                          ? (language === 'hi' ? `"${action.title}" को अपूर्ण चिह्नित करें` : `Mark "${action.title}" as incomplete`)
                          : (language === 'hi' ? `"${action.title}" को पूर्ण चिह्नित करें` : `Mark "${action.title}" as completed`)}
                        onClick={() => setMemberProgress((old) => (
                          toggleMemberAction(old, activeMemberKey, action, actionCenter, isDone, getLocalDateKey())
                        ))}
                      >
                        {isDone ? <Check size={14} strokeWidth={2.6} /> : index + 1}
                      </button>
                      <h3 className="action-card-title">{action.title}</h3>
                      <div className="action-card-badges">
                        <span className={`priority-badge ${action.priority}`}>{priorityLabel}</span>
                        {isDone && (
                          <span className="action-done-badge">{language === 'hi' ? 'पूर्ण' : 'Completed'}</span>
                        )}
                      </div>
                    </div>

                    <p className="action-card-what">{action.what}</p>

                    <div className="action-card-toggle-row">
                      <button
                        type="button"
                        id={triggerId}
                        className="action-accordion-trigger"
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        onClick={() => setExpandedActionIndex((curr) => (curr === index ? null : index))}
                      >
                        <span>
                          {isExpanded
                            ? (language === 'hi' ? 'विवरण छुपाएं' : 'Hide details')
                            : (language === 'hi' ? 'विवरण देखें' : 'View details')}
                        </span>
                        <ChevronRight size={15} className="action-chevron" aria-hidden="true" />
                      </button>
                    </div>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      aria-hidden={!isExpanded}
                      className="action-accordion-panel"
                    >
                      <div className="action-accordion-inner">
                        <div className="action-why-box">
                          <span className="action-why-label">{language === 'hi' ? 'यह क्यों ज़रूरी है' : 'Why this matters'}</span>
                          <p>{action.why}</p>
                        </div>

                        {evidenceParts.length > 0 && (
                          <div className="action-evidence-box">
                            <span className="action-evidence-label">
                              <Info size={13} aria-hidden="true" />
                              <span>{language === 'hi' ? 'आधार डेटा' : 'Supporting data'}</span>
                            </span>
                            <div className="action-evidence-chips">
                              {evidenceParts.map((part, partIdx) => (
                                <span key={`${action.id}-ev-${partIdx}`} className="action-data-chip">{part}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="action-card-footer">
                          <Clock size={14} aria-hidden="true" />
                          <span className="action-time-label">{language === 'hi' ? 'कब करें' : 'Best timing'}</span>
                          <strong>{action.when}</strong>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </article>
        </section>
      </div>

      <section className="utility-grid" ref={indoorUtilityGridRef}>
        <article className={`card indoor-coach-card ${tourOpen && (tourStep === 3 || tourStep === 4) ? 'tour-highlight' : ''}`}>
          <div className="card-heading">
            <div>
              <p className="card-label">{language === 'hi' ? 'घर की हवा सुधारें' : 'Improve your indoor air'}</p>
              <p className="location">{language === 'hi' ? 'आपके बजट और कमरे के अनुसार' : 'Based on your setup and budget'}</p>
            </div>
            <House size={18} />
          </div>
          <div className="coach-card-body">
            <div className="coach-options">
              <div className={`coach-option-card ${tourOpen && tourStep === 3 ? 'tour-highlight-sub' : ''}`}>
                {assessOptionElements}
              </div>

              <div className={`coach-option-card ${tourOpen && tourStep === 4 ? 'tour-highlight-sub' : ''}`}>
                {budgetOptionElements}
              </div>
            </div>
          </div>
          <div className="indoor-guidance">
            <p><b>{language === 'hi' ? 'अभी:' : 'Now:'}</b> {language === 'hi' ? 'खिड़की बंद रखें और रसोई का धुआँ निकालें।' : 'Keep windows closed and remove kitchen smoke.'}</p>
            <p><b>{language === 'hi' ? 'बचना है:' : 'Avoid:'}</b> {language === 'hi' ? 'धूपबत्ती, सिगरेट और अंदर कचरा जलाना।' : 'Incense, smoking and unnecessary indoor combustion.'}</p>
          </div>
        </article>

        <article className={`card decision-card ${tourOpen && tourStep === 5 ? 'tour-highlight' : ''}`}>
          <div className="card-heading">
            <div>
              <p className="card-label">{language === 'hi' ? 'स्मार्ट विकल्प तुलना' : 'Smart choice comparison'}</p>
              <p className="location">
                {decisionChoice === 'metro'
                  ? (language === 'hi'
                      ? `उदाहरणात्मक अनुमान · ${transportDistanceKm} km यात्रा (लाइव ट्रैफिक या ट्रांज़िट पूर्वानुमान नहीं)`
                      : `Illustrative estimates · ${transportDistanceKm} km journey (not live traffic or transit predictions)`)
                  : (language === 'hi'
                      ? 'वायु-गुणवत्ता आधारित व्यायाम मार्गदर्शन'
                      : 'Air-quality-aware exercise guidance')}
              </p>
            </div>
          </div>
          <div className="decision-tabs">
            <button type="button" className={decisionChoice === 'metro' ? 'selected' : ''} onClick={() => setDecisionChoice('metro')}>
              <TrainFront size={16} /><span>{language === 'hi' ? 'यात्रा साधन तुलना' : 'Transport comparison'}</span>
            </button>
            <button type="button" className={decisionChoice === 'exercise' ? 'selected' : ''} onClick={() => setDecisionChoice('exercise')}>
              <Dumbbell size={16} /><span>{language === 'hi' ? 'बाहर बनाम अंदर व्यायाम' : 'Outdoor vs indoor exercise'}</span>
            </button>
          </div>
          {decisionChoice === 'metro' ? (() => {
            const leftMode = getTransportModeComparison(transportModeA, transportDistanceKm, air, language)
            const rightMode = getTransportModeComparison(transportModeB, transportDistanceKm, air, language)
            const comparisonColumns = [
              { key: 'mode-a', mode: leftMode },
              { key: 'mode-b', mode: rightMode },
            ]
            const modeOptions = TRANSPORT_MODES.map((m) => ({
              value: m.id,
              label: language === 'hi' ? m.labelHi : m.labelEn,
            }))
            const comparisonRows = [
              {
                id: 'traffic',
                label: language === 'hi' ? 'ट्रैफिक संपर्क' : 'Traffic exposure',
                left: leftMode.traffic,
                right: rightMode.traffic,
              },
              {
                id: 'breathing',
                label: language === 'hi' ? 'सांस की तीव्रता' : 'Breathing intensity',
                left: leftMode.breathing,
                right: rightMode.breathing,
              },
              {
                id: 'tradeoff',
                label: language === 'hi' ? 'मुख्य समझौता' : 'Main trade-off',
                left: leftMode.prosCons,
                right: rightMode.prosCons,
              },
            ]
            return (
              <div className="decision-transport-wrap decision-content-enter" key="transport">
                <div className="decision-controls">
                  <div className="decision-select-field">
                    <small>{language === 'hi' ? 'विकल्प A' : 'Mode A'}</small>
                    <CustomSelect
                      value={transportModeA}
                      onChange={(mode) => {
                        const [nextModeA, nextModeB] = updateTransportModeSelection(transportModeA, transportModeB, 'a', mode)
                        setTransportModeA(nextModeA)
                        setTransportModeB(nextModeB)
                      }}
                      options={modeOptions}
                      ariaLabel={language === 'hi' ? 'पहला यात्रा साधन चुनें' : 'Select first transport mode'}
                    />
                  </div>
                  <div className="decision-select-field">
                    <small>{language === 'hi' ? 'विकल्प B' : 'Mode B'}</small>
                    <CustomSelect
                      value={transportModeB}
                      onChange={(mode) => {
                        const [nextModeA, nextModeB] = updateTransportModeSelection(transportModeA, transportModeB, 'b', mode)
                        setTransportModeA(nextModeA)
                        setTransportModeB(nextModeB)
                      }}
                      options={modeOptions}
                      ariaLabel={language === 'hi' ? 'दूसरा यात्रा साधन चुनें' : 'Select second transport mode'}
                    />
                  </div>
                  <div className="decision-distance-field">
                    <small>{language === 'hi' ? 'दूरी (km)' : 'Distance (km)'}</small>
                    <div className="decision-distance-pills">
                      {[3, 8, 15].map((km) => (
                        <button
                          key={km}
                          type="button"
                          className={transportDistanceKm === km ? 'selected' : ''}
                          onClick={() => setTransportDistanceKm(km)}
                        >
                          {km} km
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={transportDistanceKm}
                        aria-label={language === 'hi' ? 'यात्रा दूरी किलोमीटर में' : 'Journey distance in kilometers'}
                        onChange={(e) => {
                          const v = Number(e.target.value)
                          if (Number.isFinite(v)) setTransportDistanceKm(Math.max(1, Math.min(50, Math.round(v))))
                        }}
                      />
                    </div>
                  </div>
                </div>
                <p className="decision-table-scroll-hint">
                  {language === 'hi'
                    ? 'पूरी तुलना देखने के लिए क्षैतिज रूप से स्क्रॉल करें।'
                    : 'Swipe or scroll horizontally to see the full comparison.'}
                </p>
                <div
                  className="decision-table-scroll"
                  role="region"
                  aria-label={language === 'hi' ? 'यात्रा साधनों की तुलना तालिका' : 'Transport comparison table'}
                  tabIndex={0}
                >
                  <table
                    className="decision-comparison-table"
                    aria-label={language === 'hi' ? 'यात्रा साधनों की तुलना' : 'Transport mode comparison'}
                  >
                    <colgroup>
                      <col className="decision-comparison-label-column" />
                      <col />
                      <col />
                    </colgroup>
                    <thead>
                      <tr>
                        <th scope="col">{language === 'hi' ? 'तुलना' : 'Compare'}</th>
                        {comparisonColumns.map(({ key, mode }) => (
                          <th key={key} scope="col">
                            <div className="decision-comparison-mode">
                              <div className="decision-comparison-heading">
                                <span>{mode.label}</span>
                                <strong className="decision-comparison-time">{mode.travelTime}</strong>
                              </div>
                              <small className="decision-speed-note">{mode.speedAssumption}</small>
                              <small className="decision-exposure-summary">
                                <span>{language === 'hi' ? 'संपर्क:' : 'Exposure:'}</span> {mode.exposure}
                              </small>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonRows.map((row) => (
                        <tr key={row.id}>
                          <th scope="row">{row.label}</th>
                          <td>{row.left}</td>
                          <td>{row.right}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="decision-meta-note">
                  {language === 'hi'
                    ? `मॉडल-आधारित परिवेशी Open-Meteo CAMS AQI (${air.aqi ?? '--'}); यह व्यक्तिगत संपर्क का माप नहीं है। कोई परिवहन साधन हर स्थिति में सबसे सुरक्षित नहीं है।`
                    : `Modelled ambient Open-Meteo CAMS AQI (${air.aqi ?? '--'}); this is not a measurement of personal exposure. No transport mode is universally safest.`}
                </p>
              </div>
            )
          })() : (() => {
            const ex = getExerciseGuidance({
              activityId: exerciseActivity,
              air,
              cpcb,
              forecast,
              language,
            })
            return (
              <div className="decision-exercise-wrap decision-content-enter" key="exercise">
                <div className="exercise-activity-pills" role="group" aria-label={language === 'hi' ? 'व्यायाम गतिविधि चुनें' : 'Select exercise activity'}>
                  {EXERCISE_ACTIVITIES.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      className={exerciseActivity === act.id ? 'selected' : ''}
                      onClick={() => setExerciseActivity(act.id)}
                    >
                      {language === 'hi' ? act.labelHi : act.labelEn}
                    </button>
                  ))}
                </div>
                <div className="decision-grid">
                  <div className={!ex.preferIndoor ? 'recommended' : ''}>
                    <div className="decision-head">
                      <strong>{language === 'hi' ? 'बाहर व्यायाम' : 'Outdoor exercise'}</strong>
                      {!ex.preferIndoor && (
                        <span className="recommended-badge">{language === 'hi' ? 'अनुकूल' : 'Favourable'}</span>
                      )}
                    </div>
                    <p>{ex.outdoorAdvice}</p>
                    <small>{ex.cleanerWindow.label}</small>
                  </div>
                  <div className={ex.preferIndoor ? 'recommended' : ''}>
                    <div className="decision-head">
                      <strong>{language === 'hi' ? 'घर के अंदर व्यायाम' : 'Indoor exercise'}</strong>
                      {ex.preferIndoor && (
                        <span className="recommended-badge">{language === 'hi' ? 'बेहतर विकल्प' : 'Prefer indoors'}</span>
                      )}
                    </div>
                    <p>{ex.indoorAdvice}</p>
                    <small>{ex.activityLabel} · AQI {air.aqi ?? '--'}</small>
                  </div>
                </div>
                <div className="exercise-guidance-notes">
                  <p>{ex.intensityTip}</p>
                  <p>{ex.indoorAirNote}</p>
                  <small>{ex.sourceNote}</small>
                </div>
              </div>
            )
          })()}
        </article>
      </section>

      <div className="content educational-content">
        <section
          id="air-quality-numbers"
          className={`card numbers-guide-card ${numbersGuideHighlighted ? 'guide-highlighted' : ''}`}
          aria-labelledby="numbers-guide-title"
        >
          <div className="numbers-guide-head">
            <BookOpen size={16} />
            <h2 id="numbers-guide-title">{numbersGuide.title}</h2>
          </div>
          <div className="numbers-guide-grid">
            {numbersGuide.items.map((item) => (
              <div key={item.term} className="numbers-guide-item">
                <strong>{item.term}</strong>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
          <p className="numbers-example">{numbersGuide.example}</p>
        </section>

        <section className="card aq101-section" aria-labelledby="aq101-title">
          <div className="card-heading">
            <div>
              <p className="card-label" id="aq101-title">
                {language === 'hi' ? 'वायु गुणवत्ता 101 — अपनी हवा को समझें' : 'Air Quality 101 — Understand your air'}
              </p>
              <p className="location">
                {language === 'hi'
                  ? 'वायु प्रदूषण के बारे में नए हैं? जानें कि ये नंबर क्या बताते हैं और रोज़मर्रा के जीवन पर क्या असर पड़ता है।'
                  : 'New to air pollution? Learn what the numbers mean and how they affect everyday life.'}
              </p>
            </div>
            <BookOpen size={18} />
          </div>
          <div className="aq101-list">
            {aq101Topics.map((topic) => {
              const isOpen = open101Topic === topic.id
              return (
                <article key={topic.id} className={`aq101-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    id={`aq101-trigger-${topic.id}`}
                    className="aq101-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`aq101-panel-${topic.id}`}
                    onClick={() => setOpen101Topic((curr) => (curr === topic.id ? null : topic.id))}
                  >
                    <div>
                      <strong>{topic.heading}</strong>
                      <small>{topic.summary}</small>
                    </div>
                    <ChevronDown size={16} className={isOpen ? 'rotated' : ''} />
                  </button>
                  <div
                    id={`aq101-panel-${topic.id}`}
                    className={`aq101-panel ${isOpen ? 'open' : ''}`}
                    role="region"
                    aria-labelledby={`aq101-trigger-${topic.id}`}
                    aria-hidden={!isOpen}
                  >
                    <div className="aq101-panel-inner">
                      <ul className="aq101-points">
                        {topic.points.map((point, idx) => (
                          <li key={idx}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>

      {welcomeOpen && (
        <div className="setup-backdrop welcome-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) finishWelcome(false)
        }}>
          <section className="setup-modal welcome-modal" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
            <div className="setup-heading">
              <div className="welcome-brand"><span className="brand-mark"><Wind size={19} /></span><strong>AirWise AI</strong></div>
              <button type="button" onClick={() => finishWelcome(false)} aria-label={language === 'hi' ? 'स्वागत विंडो बंद करें' : 'Close welcome dialog'}>×</button>
            </div>
            <h2 id="welcome-title">{language === 'hi' ? 'AirWise का उपयोग कैसे करना है?' : 'Welcome — no account required'}</h2>
            <p className="setup-intro">
              {language === 'hi'
                ? 'तुरंत उपयोग शुरू करें। भाषा और स्थान दोनों वैकल्पिक हैं—आप इन्हें कभी भी बदल सकते हैं।'
                : 'Start immediately as a guest. Language and location are optional and can be changed anytime.'}
            </p>

            <div className="welcome-section">
              <small>{language === 'hi' ? 'भाषा चुनें' : 'Choose language'}</small>
              <div className="language-options">
                <button type="button" className={language === 'en' ? 'selected' : ''} onClick={() => changeAppLanguage('en')}>
                  <strong>English</strong><span>Default</span>
                </button>
                <button type="button" className={language === 'hi' ? 'selected' : ''} onClick={() => changeAppLanguage('hi')}>
                  <strong>हिंदी</strong><span>हिन्दी में जवाब</span>
                </button>
              </div>
            </div>

            <div className="welcome-section">
              <small>{language === 'hi' ? 'स्थान चुनें' : 'Choose location'}</small>
              <button type="button" className="welcome-location" onClick={() => finishWelcome(true)}>
                <MapPin size={16} />
                <span>
                  <strong>{language === 'hi' ? 'मेरा वर्तमान स्थान उपयोग करें' : 'Use my location'}</strong>
                  <small>{language === 'hi' ? 'स्थानीय मॉडल वायु-गुणवत्ता डेटा के लिए' : 'For local modelled air-quality data'}</small>
                </span>
              </button>
              <button type="button" className="welcome-manual" onClick={() => finishWelcome(false)}>
                {language === 'hi' ? 'छोड़ें · नई दिल्ली से जारी रखें' : 'Skip · Continue with New Delhi'}
              </button>
              <button
                type="button"
                className="welcome-demo-btn"
                onClick={() => {
                  setDemoMode(true)
                  finishWelcome(false)
                }}
              >
                <FlaskConical size={14} />
                <span>{language === 'hi' ? 'नमूना परिवार के साथ मूल्यांकन डेमो आज़माएं' : 'Try Evaluator Demo with sample household'}</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {setupOpen && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSetupOpen(false)
        }}>
          <section className="setup-modal" role="dialog" aria-modal="true" aria-labelledby="setup-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'AIRWISE को व्यक्तिगत बनाएं' : 'PERSONALIZE AIRWISE'}</p>
                <h2 id="setup-title">{language === 'hi' ? 'अपनी दैनिक साफ-हवा योजना बनाएं' : 'Build your daily clean-air plan'}</h2>
              </div>
              <button onClick={() => setSetupOpen(false)} aria-label="Close personalization">×</button>
            </div>
            <p className="setup-intro">Four quick choices make the advice practical for your real routine.</p>
            <div className="setup-grid">
              {[
                ['sensitivity', 'Health sensitivity', ['None', 'Asthma', 'Child', 'Senior', 'Pregnancy']],
                ['commute', 'Usual travel', ['Public transport', 'Walking or cycling', 'Private vehicle', 'Work from home']],
                ['indoor', 'Indoor air setup', ['No purifier', 'Window fan', 'HEPA purifier', 'Air conditioner']],
                ['cooking', 'Cooking setup', ['Gas', 'Induction', 'Electric', 'Open flame']],
              ].map(([key, title, options]) => (
                <label key={key}>
                  <span>{title}</span>
                  <CustomSelect
                    ariaLabel={title}
                    value={preferences[key]}
                    options={options}
                    onChange={(nextVal) => setPreferences((old) => ({ ...old, [key]: nextVal }))}
                  />
                </label>
              ))}
            </div>
            <label className="budget-choice">
              <span>Budget preference</span>
              <div>
                {['Low cost', 'Mid range', 'Premium'].map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={preferences.budget === option ? 'selected' : ''}
                    onClick={() => setPreferences((old) => ({ ...old, budget: option }))}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </label>
            <button className="setup-save" onClick={() => setSetupOpen(false)}>{language === 'hi' ? 'मेरी व्यक्तिगत योजना बनाएं' : 'Create my personalized plan'}</button>
          </section>
        </div>
      )}

      {homeAssessmentOpen && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setHomeAssessmentOpen(false)
        }}>
          <section className="setup-modal assessment-modal" role="dialog" aria-modal="true" aria-labelledby="home-assessment-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'घर की हवा का आकलन' : 'INDOOR AIR ASSESSMENT'}</p>
                <h2 id="home-assessment-title">{language === 'hi' ? 'अपने घर की हवा की स्थिति जांचें' : 'Assess your home indoor air'}</h2>
              </div>
              <button type="button" onClick={() => setHomeAssessmentOpen(false)} aria-label="Close home assessment">×</button>
            </div>
            <p className="setup-intro">
              {language === 'hi'
                ? 'आपके घर के कमरों, रसोई और वेंटिलेशन के आधार पर व्यावहारिक सुझाव तैयार किए जाते हैं।'
                : 'Answer a few quick questions about your rooms, cooking, and ventilation for tailored indoor guidance.'}
            </p>
            <div className="setup-grid">
              {[
                ['rooms', language === 'hi' ? 'कमरे / आकार' : 'Home size / rooms', [
                  { value: '1 room / studio', label: language === 'hi' ? '1 कमरा / स्टूडियो' : '1 room / studio' },
                  { value: '2-3 rooms', label: language === 'hi' ? '2–3 कमरे' : '2-3 rooms' },
                  { value: '4+ rooms', label: language === 'hi' ? '4+ कमरे' : '4+ rooms' },
                ]],
                ['ventilation', language === 'hi' ? 'वेंटिलेशन' : 'Ventilation', [
                  { value: 'Cross-ventilation', label: language === 'hi' ? 'क्रॉस-वेंटिलेशन' : 'Cross-ventilation' },
                  { value: 'Single-side windows', label: language === 'hi' ? 'एक तरफ खिड़कियां' : 'Single-side windows' },
                  { value: 'Limited / sealed', label: language === 'hi' ? 'सीमित / बंद घर' : 'Limited / sealed' },
                ]],
                ['cookingFuel', language === 'hi' ? 'खाना पकाने का ईंधन' : 'Cooking fuel', [
                  { value: 'Gas', label: language === 'hi' ? 'गैस (LPG/PNG)' : 'Gas' },
                  { value: 'Induction / Electric', label: language === 'hi' ? 'इंडक्शन / इलेक्ट्रिक' : 'Induction / Electric' },
                  { value: 'Solid fuel / open flame', label: language === 'hi' ? 'लकड़ी / कोयला / खुली आग' : 'Solid fuel / open flame' },
                ]],
                ['exhaust', language === 'hi' ? 'रसोई एग्जॉस्ट' : 'Kitchen exhaust', [
                  { value: 'Outdoor-venting exhaust / chimney', label: language === 'hi' ? 'बाहर हवा फेंकने वाला एग्जॉस्ट / चिमनी' : 'Outdoor-venting exhaust / chimney' },
                  { value: 'Recirculating hood (no outdoor vent)', label: language === 'hi' ? 'रीसर्कुलेटिंग हुड (बाहर निकास नहीं)' : 'Recirculating hood (no outdoor vent)' },
                  { value: 'Window / wall fan only', label: language === 'hi' ? 'केवल खिड़की / दीवार का पंखा' : 'Window / wall fan only' },
                  { value: 'No exhaust', label: language === 'hi' ? 'कोई एग्जॉस्ट नहीं' : 'No exhaust' },
                ]],
                ['kitchenLayout', language === 'hi' ? 'रसोई की बनावट (वैकल्पिक)' : 'Kitchen layout (optional)', [
                  { value: 'Separate kitchen with door', label: language === 'hi' ? 'दरवाज़े/पार्टीशन वाली अलग रसोई' : 'Separate kitchen with door' },
                  { value: 'Separate kitchen (no door)', label: language === 'hi' ? 'अलग रसोई (बिना दरवाज़े के)' : 'Separate kitchen (no door)' },
                  { value: 'Shared with living space', label: language === 'hi' ? 'लिविंग स्पेस के साथ खुली रसोई' : 'Shared with living space' },
                ]],
                ['purifier', language === 'hi' ? 'एयर प्यूरीफायर' : 'Air purifier', [
                  { value: 'None', label: language === 'hi' ? 'कोई प्यूरीफायर नहीं' : 'None' },
                  { value: 'Portable HEPA', label: language === 'hi' ? '1 पोर्टेबल HEPA' : 'Portable HEPA' },
                  { value: 'Multiple HEPA', label: language === 'hi' ? 'एक से अधिक HEPA' : 'Multiple HEPA' },
                ]],
                ['indoorSmoke', language === 'hi' ? 'घर के अंदर धुआँ' : 'Indoor smoke sources', [
                  { value: 'None', label: language === 'hi' ? 'कोई नहीं' : 'None' },
                  { value: 'Incense / candles', label: language === 'hi' ? 'धूपबत्ती / मोमबत्ती' : 'Incense / candles' },
                  { value: 'Smoking indoors', label: language === 'hi' ? 'अंदर धूम्रपान' : 'Smoking indoors' },
                ]],
              ].map(([key, title, options]) => (
                <label key={key}>
                  <span>{title}</span>
                  <CustomSelect
                    ariaLabel={title}
                    value={homeAssessment[key]}
                    options={options}
                    onChange={(nextVal) => setHomeAssessment((old) => ({ ...old, [key]: nextVal, completed: true }))}
                  />
                </label>
              ))}
            </div>

            <div className="assessment-summary">
              <strong>{language === 'hi' ? 'आपके घर का आकलन सारांश' : 'Your household assessment summary'}</strong>
              <ul>
                {homeSummary.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="modal-actions-row">
              <button
                type="button"
                className="setup-save"
                onClick={() => {
                  setHomeAssessment((old) => ({ ...old, completed: true }))
                  setHomeAssessmentOpen(false)
                }}
              >
                {language === 'hi' ? 'आकलन सहेजें' : 'Save assessment'}
              </button>
              <button
                type="button"
                className="secondary-modal-btn"
                onClick={() => {
                  setHomeAssessment((old) => ({ ...old, completed: true }))
                  setHomeAssessmentOpen(false)
                  setLowBudgetOpen(true)
                }}
              >
                {language === 'hi' ? 'किफायती सुझाव देखें' : 'View affordable options'}
              </button>
            </div>
          </section>
        </div>
      )}

      {lowBudgetOpen && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setLowBudgetOpen(false)
        }}>
          <section className="setup-modal low-budget-modal" role="dialog" aria-modal="true" aria-labelledby="low-budget-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'व्यावहारिक और किफायती उपाय' : 'PRACTICAL INDOOR IMPROVEMENTS'}</p>
                <h2 id="low-budget-title">{language === 'hi' ? 'घर की हवा सुधारने के किफायती तरीके' : 'Affordable ways to improve your indoor air'}</h2>
              </div>
              <button type="button" onClick={() => setLowBudgetOpen(false)} aria-label="Close affordable indoor air options">×</button>
            </div>
            <p className="setup-intro">
              {language === 'hi'
                ? `प्रोफ़ाइल: ${selectedMemberProfile?.name || profile} · बजट: ${preferences.budget} · बाहरी AQI: ${air.aqi ?? '--'}`
                : `Tailored for ${selectedMemberProfile?.name || profile} · Budget: ${preferences.budget} · Outdoor US AQI: ${air.aqi ?? '--'}`}
            </p>

            {!homeAssessment.completed && (
              <div className="assessment-prompt-banner">
                <span>
                  {language === 'hi'
                    ? 'और सटीक सुझावों के लिए अपना त्वरित घर आकलन पूरा करें।'
                    : 'Complete a quick home assessment for suggestions tailored to your kitchen and rooms.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLowBudgetOpen(false)
                    setHomeAssessmentOpen(true)
                  }}
                >
                  {language === 'hi' ? 'आकलन करें' : 'Assess home'}
                </button>
              </div>
            )}

            <div className="low-budget-toolbar">
              <button
                type="button"
                className={!showSavedOnly ? 'selected' : ''}
                onClick={() => setShowSavedOnly(false)}
              >
                {language === 'hi' ? 'सभी सुझाव' : 'All recommendations'}
              </button>
              <button
                type="button"
                className={showSavedOnly ? 'selected' : ''}
                onClick={() => setShowSavedOnly(true)}
              >
                {language === 'hi'
                  ? `सहेजे गए (${Object.values(lowBudgetSaved).filter(Boolean).length})`
                  : `Saved (${Object.values(lowBudgetSaved).filter(Boolean).length})`}
              </button>
            </div>

            {[
              { key: 'free', heading: language === 'hi' ? 'A. आज से शुरू करें — निःशुल्क' : 'A. Start today — Free', items: lowBudgetGroups.free },
              { key: 'lowCost', heading: language === 'hi' ? 'B. कम खर्च वाले सुधार' : 'B. Low-cost improvements', items: lowBudgetGroups.lowCost },
              { key: 'longerTerm', heading: language === 'hi' ? 'C. दीर्घकालिक सुधार' : 'C. Longer-term improvements', items: lowBudgetGroups.longerTerm },
            ].map((group) => {
              const visibleItems = showSavedOnly ? group.items.filter((item) => lowBudgetSaved[item.id]) : group.items
              if (visibleItems.length === 0) return null
              return (
                <div key={group.key} className="low-budget-section">
                  <h3>{group.heading}</h3>
                  <div className="low-budget-list">
                    {visibleItems.map((item) => {
                      const isDone = Boolean(lowBudgetDone[item.id])
                      const isSaved = Boolean(lowBudgetSaved[item.id])
                      const priorityLabel = language === 'hi'
                        ? ({ high: 'उच्च प्राथमिकता', medium: 'मध्यम', optional: 'वैकल्पिक' }[item.priority])
                        : ({ high: 'High priority', medium: 'Medium', optional: 'Optional' }[item.priority])
                      return (
                        <article key={item.id} className={`low-budget-item ${isDone ? 'done' : ''}`}>
                          <div className="low-budget-item-top">
                            <strong>{item.title}</strong>
                            <div className="low-budget-badges">
                              <span className="cost-badge">{item.cost}</span>
                              <span className={`priority-badge ${item.priority}`}>{priorityLabel}</span>
                            </div>
                          </div>
                          <p><b>{language === 'hi' ? 'क्या करें:' : 'What to do:'}</b> {item.what}</p>
                          <p><b>{language === 'hi' ? 'क्यों मददगार है:' : 'Why it helps:'}</b> {item.why}</p>
                          <small className="precaution-note"><b>{language === 'hi' ? 'सावधानी:' : 'Safety:'}</b> {item.precaution}</small>
                          <div className="low-budget-actions">
                            <button
                              type="button"
                              className={isDone ? 'active-done' : ''}
                              onClick={() => setLowBudgetDone((old) => ({ ...old, [item.id]: !old[item.id] }))}
                            >
                              <Check size={13} />
                              <span>{isDone ? (language === 'hi' ? 'पूर्ण' : 'Completed') : (language === 'hi' ? 'पूर्ण चिह्नित करें' : 'Mark complete')}</span>
                            </button>
                            <button
                              type="button"
                              className={isSaved ? 'active-saved' : ''}
                              onClick={() => setLowBudgetSaved((old) => ({ ...old, [item.id]: !old[item.id] }))}
                            >
                              <Bookmark size={13} />
                              <span>{isSaved ? (language === 'hi' ? 'सहेजा गया' : 'Saved') : (language === 'hi' ? 'सहेजें' : 'Save')}</span>
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {showSavedOnly && Object.values(lowBudgetSaved).filter(Boolean).length === 0 && (
              <p className="empty-saved-note">
                {language === 'hi'
                  ? 'अभी कोई सुझाव सहेजा नहीं गया है। बाद में देखने के लिए किसी भी कार्ड पर "सहेजें" दबाएं।'
                  : 'No recommendations saved yet. Click "Save" on any item to revisit it here.'}
              </p>
            )}
          </section>
        </div>
      )}

      {memberModalOpen && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setMemberModalOpen(false)
        }}>
          <section className="setup-modal" role="dialog" aria-modal="true" aria-labelledby="member-modal-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'परिवार प्रबंधन' : 'HOUSEHOLD MANAGEMENT'}</p>
                <h2 id="member-modal-title">
                  {editingMemberId
                    ? (language === 'hi' ? 'सदस्य प्रोफ़ाइल संपादित करें' : 'Edit household member')
                    : (language === 'hi' ? 'नया परिवार सदस्य जोड़ें' : 'Add household member')}
                </h2>
              </div>
              <button type="button" onClick={() => setMemberModalOpen(false)} aria-label={language === 'hi' ? 'सदस्य संवाद बंद करें' : 'Close member dialog'}>×</button>
            </div>
            <p className="setup-intro">
              {editingMemberId
                ? (language === 'hi'
                    ? 'इस परिवार सदस्य की दिनचर्या, यात्रा और उपकरण प्राथमिकताएं अपडेट करें (केवल इस ब्राउज़र में सहेजी जाती हैं)।'
                    : 'Update this household member’s routine, travel, and indoor setup for tailored daily actions (saved locally in this browser).')
                : (language === 'hi'
                    ? 'किसी व्यक्ति के लिए अलग कार्य योजना कार्ड बनाने हेतु विवरण जोड़ें (डिफ़ॉल्ट सेटअप से अलग, केवल इस ब्राउज़र में सहेजा जाता है)।'
                    : 'Create an individual family member card for tailored daily actions (separate from global Personalize setup defaults).')}
            </p>
            <form onSubmit={saveMemberForm}>
              <div className="setup-grid">
                <label>
                  <span>{language === 'hi' ? 'नाम' : 'Name'}</span>
                  <input
                    className="modal-text-input"
                    required
                    value={memberForm.name}
                    onChange={(event) => setMemberForm((old) => ({ ...old, name: event.target.value }))}
                    placeholder={language === 'hi' ? 'उदा. दादाजी / रोहन' : 'e.g. Grandfather / Rohan'}
                  />
                </label>
                <label>
                  <span>{language === 'hi' ? 'संबंध' : 'Relationship'}</span>
                  <CustomSelect
                    ariaLabel={language === 'hi' ? 'संबंध' : 'Relationship'}
                    value={memberForm.relationship}
                    options={[
                      { value: 'Self', label: language === 'hi' ? 'स्वयं' : 'Self' },
                      { value: 'Parent', label: language === 'hi' ? 'माता-पिता' : 'Parent' },
                      { value: 'Child', label: language === 'hi' ? 'बच्चा' : 'Child' },
                      { value: 'Senior', label: language === 'hi' ? 'वरिष्ठ' : 'Senior' },
                      { value: 'Spouse', label: language === 'hi' ? 'जीवनसाथी' : 'Spouse' },
                      { value: 'Family', label: language === 'hi' ? 'परिवार' : 'Family' },
                    ]}
                    onChange={(nextVal) => setMemberForm((old) => ({ ...old, relationship: nextVal }))}
                  />
                </label>
                <label>
                  <span>{language === 'hi' ? 'मुख्य भूमिका' : 'Primary profile'}</span>
                  <CustomSelect
                    ariaLabel={language === 'hi' ? 'मुख्य भूमिका' : 'Primary profile'}
                    value={memberForm.role}
                    options={[
                      { value: 'Office', label: language === 'hi' ? 'ऑफिस / कामकाजी' : 'Office / Commuter' },
                      { value: 'Mother', label: language === 'hi' ? 'घर / रसोई देखभाल' : 'Home / Cooking' },
                      { value: 'Student', label: language === 'hi' ? 'बच्चा / छात्र' : 'Child / Student' },
                      { value: 'Senior', label: language === 'hi' ? 'वरिष्ठ नागरिक' : 'Senior / Elderly' },
                    ]}
                    onChange={(nextVal) => setMemberForm((old) => ({ ...old, role: nextVal }))}
                  />
                </label>
                <label>
                  <span>{language === 'hi' ? 'दैनिक दिनचर्या' : 'Daily routine'}</span>
                  <input
                    className="modal-text-input"
                    value={memberForm.routine}
                    onChange={(event) => setMemberForm((old) => ({ ...old, routine: event.target.value }))}
                    placeholder={language === 'hi' ? 'उदा. स्कूल · बाहरी खेल' : 'e.g. School · Outdoor sports'}
                  />
                </label>
                <label>
                  <span>{language === 'hi' ? 'यात्रा प्राथमिकता' : 'Travel preference'}</span>
                  <CustomSelect
                    ariaLabel={language === 'hi' ? 'यात्रा प्राथमिकता' : 'Travel preference'}
                    value={memberForm.travelPreference}
                    options={[
                      { value: 'Public transport', label: language === 'hi' ? 'सार्वजनिक वाहन (मेट्रो/बस)' : 'Public transport' },
                      { value: 'Private vehicle', label: language === 'hi' ? 'निजी वाहन' : 'Private vehicle' },
                      { value: 'School bus / car', label: language === 'hi' ? 'स्कूल बस / कार' : 'School bus / car' },
                      { value: 'Walking or cycling', label: language === 'hi' ? 'पैदल या साइकिल' : 'Walking or cycling' },
                      { value: 'Short errands', label: language === 'hi' ? 'आसपास के छोटे काम' : 'Short errands' },
                      { value: 'Essential trips only', label: language === 'hi' ? 'केवल जरूरी यात्रा' : 'Essential trips only' },
                      { value: 'Work from home', label: language === 'hi' ? 'घर से काम' : 'Work from home' },
                    ]}
                    onChange={(nextVal) => setMemberForm((old) => ({ ...old, travelPreference: nextVal }))}
                  />
                </label>
                <label>
                  <span>{language === 'hi' ? 'बाहरी गतिविधि' : 'Outdoor activity'}</span>
                  <CustomSelect
                    ariaLabel={language === 'hi' ? 'बाहरी गतिविधि' : 'Outdoor activity'}
                    value={memberForm.outdoorActivity}
                    options={[
                      { value: 'Low', label: language === 'hi' ? 'कम' : 'Low' },
                      { value: 'Light', label: language === 'hi' ? 'हल्की' : 'Light' },
                      { value: 'Moderate', label: language === 'hi' ? 'मध्यम' : 'Moderate' },
                      { value: 'High', label: language === 'hi' ? 'अधिक' : 'High' },
                    ]}
                    onChange={(nextVal) => setMemberForm((old) => ({ ...old, outdoorActivity: nextVal }))}
                  />
                </label>
                <label>
                  <span>{language === 'hi' ? 'घर का एयर उपकरण' : 'Indoor air equipment'}</span>
                  <CustomSelect
                    ariaLabel={language === 'hi' ? 'घर का एयर उपकरण' : 'Indoor air equipment'}
                    value={memberForm.indoorEquipment}
                    options={[
                      { value: 'No purifier', label: language === 'hi' ? 'कोई प्यूरीफायर नहीं' : 'No purifier' },
                      { value: 'Window fan', label: language === 'hi' ? 'विंडो पंखा' : 'Window fan' },
                      { value: 'HEPA purifier', label: language === 'hi' ? 'HEPA प्यूरीफायर' : 'HEPA purifier' },
                      { value: 'Air conditioner', label: language === 'hi' ? 'एयर कंडीशनर' : 'Air conditioner' },
                    ]}
                    onChange={(nextVal) => setMemberForm((old) => ({ ...old, indoorEquipment: nextVal }))}
                  />
                </label>
              </div>
              <div className="health-sensitivity-section">
                <div className="health-section-head">
                  <strong>{language === 'hi' ? 'स्वास्थ्य और संवेदनशीलता (वैकल्पिक)' : 'Health & Sensitivity (Optional)'}</strong>
                  <p>
                    {language === 'hi'
                      ? 'क्या इस परिवार के सदस्य को कोई ऐसी स्थिति या परिस्थिति है जो उन्हें वायु प्रदूषण के प्रति अधिक संवेदनशील बनाती है?'
                      : 'Does this household member have a condition or circumstance that may make them more sensitive to air pollution?'}
                  </p>
                </div>
                <div className="health-checkbox-grid">
                  {HEALTH_SENSITIVITY_OPTIONS.map((opt) => {
                    const checked = (memberForm.healthSensitivities || []).includes(opt.id)
                    return (
                      <label key={opt.id} className={`health-check-pill ${checked ? 'checked' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMemberHealthOption(opt.id)}
                        />
                        <span>{language === 'hi' ? opt.hi : opt.en}</span>
                      </label>
                    )
                  })}
                </div>
                {(memberForm.healthSensitivities || []).some((id) => id !== 'none' && id !== 'prefer_not_to_say') && (
                  <label className="ai-health-optin">
                    <input
                      type="checkbox"
                      checked={Boolean(memberForm.shareHealthWithAi)}
                      onChange={(event) => setMemberForm((old) => ({ ...old, shareHealthWithAi: event.target.checked }))}
                    />
                    <span>
                      {language === 'hi'
                        ? 'AI सहायक से पूछते समय ये संवेदनशीलता प्राथमिकताएं शामिल करें (वैकल्पिक — अन्यथा केवल ब्राउज़र में स्थानीय रहती हैं)'
                        : 'Include these sensitivity preferences when asking the AI Assistant (optional — otherwise kept locally in this browser only)'}
                    </span>
                  </label>
                )}
                <small className="health-disclaimer">
                  {language === 'hi'
                    ? 'यह जानकारी वैकल्पिक है, केवल आपके ब्राउज़र में सहेजी जाती है और कार्ड पर सार्वजनिक रूप से नहीं दिखती। यह सामान्य सलाह है, चिकित्सीय निदान या दवा बदलने की सलाह नहीं।'
                    : 'Optional and stored locally in this browser only (never shown publicly on dashboard cards). General air-quality guidance only — not medical advice or a substitute for a doctor.'}
                </small>
              </div>
              <div className="modal-actions-row">
                <button type="submit" className="setup-save">
                  {editingMemberId
                    ? (language === 'hi' ? 'बदलाव सहेजें' : 'Save changes')
                    : (language === 'hi' ? 'सदस्य जोड़ें' : 'Add member')}
                </button>
                {editingMemberId && (
                  confirmDeleteId === editingMemberId ? (
                    <button
                      type="button"
                      className="danger-confirm-btn"
                      onClick={() => deleteHouseholdMember(editingMemberId)}
                    >
                      {language === 'hi' ? 'हटाना पक्का करें' : 'Confirm delete'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="danger-modal-btn"
                      onClick={() => setConfirmDeleteId(editingMemberId)}
                    >
                      <Trash2 size={14} />
                      <span>{language === 'hi' ? 'सदस्य हटाएं' : 'Delete member'}</span>
                    </button>
                  )
                )}
              </div>
            </form>
          </section>
        </div>
      )}

      {activePollutantExplainer && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActivePollutantId(null)
        }}>
          <section className="setup-modal pollutant-modal" role="dialog" aria-modal="true" aria-labelledby="pollutant-modal-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'प्रदूषक मार्गदर्शिका' : 'POLLUTANT EXPLAINER'}</p>
                <h2 id="pollutant-modal-title">{activePollutantExplainer.name}</h2>
              </div>
              <button type="button" onClick={() => setActivePollutantId(null)} aria-label={language === 'hi' ? 'बंद करें' : 'Close pollutant explainer'}>×</button>
            </div>
            <div className="pollutant-modal-reading">
              <strong>{activePollutantCard.value ?? '--'} {activePollutantCard.unit}</strong>
              <span>{language === 'hi' ? 'मॉडल बाहरी रीडिंग · Open-Meteo CAMS' : 'Modelled outdoor reading · Open-Meteo CAMS'}</span>
            </div>
            <div className="pollutant-modal-sections">
              <div>
                <strong>{language === 'hi' ? '1. यह क्या है?' : '1. What is it?'}</strong>
                <p>{activePollutantExplainer.whatIsIt}</p>
              </div>
              <div>
                <strong>{language === 'hi' ? '2. मुख्य स्रोत' : '2. Common sources'}</strong>
                <p>{activePollutantExplainer.sources}</p>
              </div>
              <div>
                <strong>{language === 'hi' ? '3. यह क्यों महत्वपूर्ण है?' : '3. Why should I care?'}</strong>
                <p>{activePollutantExplainer.whyCare}</p>
              </div>
              <div>
                <strong>{language === 'hi' ? '4. आप क्या कर सकते हैं?' : '4. What can I do?'}</strong>
                <p>{activePollutantExplainer.whatToDo}</p>
              </div>
              <div>
                <strong>{language === 'hi' ? '5. इस रीडिंग को समझना' : '5. Understanding this reading'}</strong>
                <p>{activePollutantExplainer.readingGuide}</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {privacyOpen && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPrivacyOpen(false)
        }}>
          <section className="setup-modal privacy-modal" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'पारदर्शिता और नियंत्रण' : 'PRIVACY & DATA CONTROLS'}</p>
                <h2 id="privacy-title">{language === 'hi' ? 'आपका डेटा कैसे उपयोग होता है' : 'How AirWise handles your data'}</h2>
              </div>
              <button type="button" onClick={() => setPrivacyOpen(false)} aria-label={language === 'hi' ? 'गोपनीयता विंडो बंद करें' : 'Close privacy dialog'}>×</button>
            </div>

            <div className="privacy-facts">
              <ul>
                <li>
                  {language === 'hi'
                    ? 'परिवार प्रोफ़ाइल, प्राथमिकताएं, घर का आकलन और सहेजी गई बातचीत केवल आपके इस ब्राउज़र (localStorage) में रहती हैं—ये डिवाइस के बीच सिंक नहीं होतीं।'
                    : 'Household profiles, preferences, home assessment, and saved conversations stay locally in this browser (localStorage) and are not synced across devices.'}
                </li>
                <li>
                  {language === 'hi'
                    ? 'वायु-गुणवत्ता डेटा लाने के लिए चुना गया स्थान/निर्देशांक Open-Meteo को भेजा जाता है।'
                    : 'Your selected city or coordinates are sent to Open-Meteo to retrieve modelled air-quality readings.'}
                </li>
                <li>
                  {language === 'hi'
                    ? 'AI सहायक के सवाल, चुने गए सदस्य और वायु संदर्भ को उत्तर के लिए हमारे बैकएंड के माध्यम से OpenRouter को भेजा जाता है। API कुंजी केवल सर्वर पर रहती है।'
                    : 'AI assistant questions and relevant household/air context are sent via our Express backend to OpenRouter. API keys remain exclusively on the server.'}
                </li>
              </ul>
            </div>

            <div className="data-management-list">
              <strong>{language === 'hi' ? 'स्थानीय डेटा प्रबंधन' : 'Manage local browser data'}</strong>
              {[
                {
                  key: 'conversations',
                  title: language === 'hi' ? `सहेजी गई बातचीत साफ़ करें (${conversations.length})` : `Clear saved conversations (${conversations.length})`,
                  desc: language === 'hi' ? 'सभी सहेजे गए चैट थ्रेड स्थायी रूप से हट जाएंगे।' : 'Permanently deletes all saved AI chat threads in this browser.',
                },
                {
                  key: 'household',
                  title: language === 'hi' ? 'परिवार प्रोफ़ाइल रीसेट करें' : 'Reset household profiles',
                  desc: language === 'hi' ? 'कस्टम सदस्य और प्रगति हटकर डिफ़ॉल्ट 4 प्रोफ़ाइल वापस आएंगी।' : 'Removes custom members and progress, restoring the 4 default profiles.',
                },
                {
                  key: 'preferences',
                  title: language === 'hi' ? 'प्राथमिकताएं और घर आकलन रीसेट करें' : 'Reset preferences & home assessment',
                  desc: language === 'hi' ? 'स्वास्थ्य/यात्रा सेटिंग्स और घर आकलन डिफ़ॉल्ट पर रीसेट होंगे।' : 'Resets preferences, home assessment answers, and saved/completed indoor tips.',
                },
              ].map((item) => (
                <div key={item.key} className="data-manage-row">
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.desc}</small>
                  </div>
                  {confirmResetTarget === item.key ? (
                    <div className="confirm-inline-actions">
                      <button type="button" className="danger-confirm-btn compact" onClick={() => handleResetLocalData(item.key)}>
                        {language === 'hi' ? 'पुष्टि करें' : 'Confirm'}
                      </button>
                      <button type="button" className="secondary-compact-btn" onClick={() => setConfirmResetTarget(null)}>
                        {language === 'hi' ? 'रद्द करें' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="danger-outline-btn" onClick={() => setConfirmResetTarget(item.key)}>
                      {language === 'hi' ? 'रीसेट / हटाएं' : 'Clear / Reset'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {allHistoryOpen && (
        <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAllHistoryOpen(false)
        }}>
          <section className="setup-modal history-modal" role="dialog" aria-modal="true" aria-labelledby="all-history-title">
            <div className="setup-heading">
              <div>
                <p className="eyebrow">{language === 'hi' ? 'ब्राउज़र में सहेजा गया इतिहास' : 'BROWSER-LOCAL CONVERSATIONS'}</p>
                <h2 id="all-history-title">{language === 'hi' ? 'सभी बातचीत इतिहास' : 'All conversations'}</h2>
              </div>
              <button type="button" onClick={() => setAllHistoryOpen(false)} aria-label={language === 'hi' ? 'इतिहास बंद करें' : 'Close conversation history'}>×</button>
            </div>
            <p className="setup-intro">
              {language === 'hi'
                ? 'बातचीत केवल इस ब्राउज़र में सहेजी जाती है। पुरानी बातचीत खोलने के लिए चुनें।'
                : 'Saved locally in this browser. Select any conversation to continue it.'}
            </p>
            <div className="history-modal-toolbar">
              <button type="button" className="add-member-btn" onClick={startNewConversation}>
                <Plus size={13} />
                <span>{language === 'hi' ? 'नई बातचीत' : 'New conversation'}</span>
              </button>
              <span className="history-count-label">
                {language === 'hi' ? `${conversations.length} सहेजी गईं` : `${conversations.length} saved`}
              </span>
            </div>
            {conversations.length > 0 ? (
              <div className="history-modal-list">
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId
                  return (
                    <article key={conv.id} className={`history-modal-item ${isActive ? 'selected' : ''}`}>
                      <button type="button" className="history-open-btn" onClick={() => openConversation(conv)}>
                        <MessageSquare size={15} />
                        <div>
                          <div className="conv-title-row">
                            <strong>{conv.title}</strong>
                            <span className="conv-lang-badge">{(conv.language || 'en').toUpperCase()}</span>
                          </div>
                          <small>{formatConversationTime(conv.updatedAt, language)} · {conv.messages.length} {language === 'hi' ? 'संदेश' : 'msgs'}</small>
                        </div>
                      </button>
                      {confirmDeleteConvId === conv.id ? (
                        <button type="button" className="danger-confirm-btn compact" onClick={() => deleteConversation(conv.id)}>
                          {language === 'hi' ? 'पक्का हटाएं' : 'Confirm'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="history-delete-btn"
                          aria-label={language === 'hi' ? `${conv.title} हटाएं` : `Delete ${conv.title}`}
                          onClick={() => setConfirmDeleteConvId(conv.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="history-empty-state">
                <MessageSquare size={22} />
                <strong>{language === 'hi' ? 'अभी कोई पिछली बातचीत नहीं है' : 'No previous conversations yet'}</strong>
                <p>{language === 'hi' ? 'जब आप सहायक से सवाल पूछेंगे, तो बातचीत यहाँ अपने आप सहेजी जाएगी।' : 'Ask the assistant a question and your conversation will appear here.'}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {tourOpen && (() => {
        const tourSteps = language === 'hi'
          ? [
              {
                title: 'वर्तमान वायु गुणवत्ता और पूर्वानुमान',
                body: tourPairArrangement === 'vertical'
                  ? 'ऊपर वाले कार्ड में Open-Meteo CAMS द्वारा मॉडल किया गया US AQI और नीचे वाले कार्ड में अगले घंटों का पूर्वानुमान दिखता है। यह आधिकारिक CPCB ग्राउंड माप से अलग है।'
                  : 'बाईं ओर Open-Meteo CAMS द्वारा मॉडल किया गया US AQI और दाईं ओर अगले घंटों का पूर्वानुमान दिखता है। यह आधिकारिक CPCB ग्राउंड माप से अलग है।',
              },
              {
                title: 'आधिकारिक CPCB और प्रमुख प्रदूषक',
                body: 'उपलब्ध होने पर नज़दीकी CPCB स्टेशन वास्तविक माप दिखाता है। नीचे 6 प्रदूषक कार्ड हैं—किसी भी शब्द को समझने के लिए "इन आंकड़ों का क्या मतलब है?" पर क्लिक करें।',
              },
              {
                title: 'परिवार, दैनिक प्रगति और कार्य योजना',
                body: 'सदस्य चुनें या जोड़ें, "विवरण देखें" से कारण और समय खोलें, और गोले पर टैप करके आज की प्रगति अपडेट करें (यह कार्य पूर्णता ट्रैक करता है)।',
              },
              {
                title: 'घर की हवा सुधारें — घर का आकलन',
                body: 'अपने घर की हवा के लिए "सटीक घर का आकलन" पर क्लिक करें। यहाँ कमरे, वेंटिलेशन, रसोई ईंधन और धुएं के स्रोत सहेजकर व्यक्तिगत सलाह पाएं।',
              },
              {
                title: 'घर की हवा सुधारें — कम बजट विकल्प',
                body: 'बिना प्यूरीफायर के सस्ते व व्यावहारिक उपाय देखने के लिए "कम बजट विकल्प" खोलें। आप उपायों को पूर्ण या सहेजा गया के रूप में फ़िल्टर कर सकते हैं।',
              },
              {
                title: 'स्मार्ट विकल्प और वायु गुणवत्ता 101',
                body: 'यात्रा या व्यायाम के सुरक्षित विकल्पों की तुलना करें, और नीचे "अपने वायु-गुणवत्ता नंबरों को समझें" व "वायु गुणवत्ता 101" से आसान भाषा में सीखें।',
              },
              {
                title: 'AirWise AI सहायक (लाइव चैट)',
                body: 'हमने आपके लिए AI सहायक खोला है। नीचे बॉक्स में AQI, प्रदूषक, पूर्वानुमान या स्वास्थ्य-सजग सुझाव पूछें और भेजें (स्वास्थ्य साझाकरण केवल आपकी अनुमति से)।',
              },
              {
                title: 'पिछली बातचीत का इतिहास',
                body: 'ऊपर घड़ी (इतिहास) आइकन से पिछली बातचीत कभी भी खोलें, किसी भी पुराने चैट पर क्लिक करके उसे वहीं से जारी रखें, या "सभी देखें" से पूरा इतिहास प्रबंधित करें।',
              },
              {
                title: 'प्रोफ़ाइल मेनू, भूमिकाएं और टूर',
                body: 'हमने ऊपर प्रोफ़ाइल मेनू खोला है। अपनी भूमिका बदलने के लिए Family, Student, Mother, Office या Senior चुनें, "अपना सेटअप चुनें" खोलें, या टूर दोबारा देखने के लिए "मार्गदर्शित टूर फिर से देखें" पर क्लिक करें।',
              },
            ]
          : [
              {
                title: 'Current Air Quality & Hourly Forecast',
                body: tourPairArrangement === 'vertical'
                  ? 'The top card shows your current US AQI modelled by Open-Meteo CAMS; the card below previews upcoming hours. Modelled estimates stay clearly separate from official CPCB measurements.'
                  : 'Left shows your current US AQI modelled by Open-Meteo CAMS; right previews upcoming hours. Modelled estimates stay clearly separate from official CPCB measurements.',
              },
              {
                title: 'Official CPCB & Pollutant Breakdown',
                body: 'When nearby, CPCB shows measured ground readings. Below are 6 pollutant cards—click any (i) button or "What do these numbers mean?" to learn what each metric means.',
              },
              {
                title: 'Household, Daily Progress & Action Plan',
                body: 'Switch or add household members, expand "View details" for why and timing, and tap circles to track completed actions (without claiming measured emission drops).',
              },
              {
                title: 'Improve Indoor Air — Assess My Home',
                body: 'Click "Assess my home" to enter your rooms, ventilation, cooking fuel, and indoor smoke sources. AirWise tailors indoor steps to your actual home setup.',
              },
              {
                title: 'Improve Indoor Air — Low-Budget Options',
                body: 'Click "Low-budget options" for practical, affordable steps without an air purifier. Filter recommendations and mark actions as Done or Saved.',
              },
              {
                title: 'Smart Choice & Air Quality 101',
                body: 'Compare commute and exercise options in Smart Choice, then scroll down to Understanding Your Numbers and Air Quality 101 for plain-language guides.',
              },
              {
                title: 'AirWise AI Assistant',
                body: 'We opened the assistant for you—type questions about AQI, pollutants, forecasts, or household actions below and press Send. Health sharing stays off unless you opt in.',
              },
              {
                title: 'Conversation History',
                body: 'Use the History icon in the assistant header to browse past chats, click any saved thread to reopen and continue it, or open "View all" to manage your history.',
              },
              {
                title: 'Profile Menu, Roles & Tour Replay',
                body: 'We opened the Profile menu above. Select Family, Student, Mother, Office, or Senior to switch your role, open "Personalize setup", or click "Replay guided tour" anytime to restart this guide.',
              },
            ]
        const currentStep = tourSteps[tourStep] || tourSteps[0]
        return (
          <aside
            ref={tourCardRef}
            className={`tour-card ${tourStep === 6 || tourStep === 7 ? 'step-assistant' : ''}`}
            data-placement={tourCardLayout.placement}
            style={tourCardLayout.top != null ? { left: `${tourCardLayout.left}px`, top: `${tourCardLayout.top}px`, bottom: 'auto' } : undefined}
            role="dialog"
            aria-modal="false"
            aria-labelledby="tour-step-title"
          >
            <div className="tour-card-head">
              <span className="tour-step-pill">
                {language === 'hi' ? `${tourStep + 1} / ${tourSteps.length}` : `Step ${tourStep + 1} of ${tourSteps.length}`}
              </span>
              <button
                type="button"
                className="tour-close-x"
                onClick={closeTour}
                aria-label={language === 'hi' ? 'टूर बंद करें' : 'Close guided tour'}
              >
                ×
              </button>
            </div>
            <h3 id="tour-step-title">{currentStep.title}</h3>
            <p>{currentStep.body}</p>
            <div className="tour-card-actions">
              <button type="button" className="tour-skip-btn" onClick={closeTour}>
                {language === 'hi' ? 'टूर छोड़ें' : 'Skip tour'}
              </button>
              <div className="tour-nav-group">
                <button
                  type="button"
                  className="tour-nav-btn"
                  disabled={tourStep === 0}
                  onClick={() => goToTourStep(Math.max(0, tourStep - 1))}
                >
                  {language === 'hi' ? 'पीछे' : 'Back'}
                </button>
                {tourStep < tourSteps.length - 1 ? (
                  <button
                    type="button"
                    className="tour-primary-btn"
                    onClick={() => goToTourStep(Math.min(tourSteps.length - 1, tourStep + 1))}
                  >
                    {language === 'hi' ? 'आगे' : 'Next'}
                  </button>
                ) : (
                  <button type="button" className="tour-primary-btn" onClick={closeTour}>
                    {language === 'hi' ? 'पूर्ण' : 'Done'}
                  </button>
                )}
              </div>
            </div>
          </aside>
        )
      })()}

      {assistantOpen ? (
        <aside className={`assistant ${tourOpen && tourStep === 6 ? 'tour-highlight' : ''}`}>
          <div className="assistant-header">
            <div className="assistant-title"><span><Sparkles size={16} /></span><div><strong>AirWise Assistant</strong><small><i /> {isThinking ? (language === 'hi' ? 'जवाब खोजा जा रहा है' : 'Finding the best answer') : (language === 'hi' ? 'ऑनलाइन' : 'Online')}</small></div></div>
            <div className="assistant-controls">
              <button
                type="button"
                className="assistant-icon-btn"
                onClick={startNewConversation}
                aria-label={language === 'hi' ? 'नई बातचीत' : 'New conversation'}
                title={language === 'hi' ? 'नई बातचीत' : 'New conversation'}
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                className={`assistant-icon-btn ${recentDrawerOpen ? 'active' : ''} ${tourOpen && tourStep === 7 ? 'tour-highlight-sub' : ''}`}
                onClick={() => setRecentDrawerOpen((open) => !open)}
                aria-label={language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}
                title={language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}
                aria-expanded={recentDrawerOpen}
              >
                <History size={15} />
              </button>
              <button
                className="assistant-minimize"
                onClick={() => setAssistantOpen(false)}
                aria-label={language === 'hi' ? 'सहायक छोटा करें' : 'Minimize assistant'}
                title={language === 'hi' ? 'सहायक छोटा करें' : 'Minimize assistant'}
              >
                <Minus size={16} />
              </button>
              <button
                className="assistant-close"
                onClick={() => { startNewConversation(); setAssistantOpen(false) }}
                aria-label={language === 'hi' ? 'सहायक बंद करें और रीसेट करें' : 'Close and reset assistant'}
                title={language === 'hi' ? 'सहायक बंद करें' : 'Close assistant'}
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>
          {recentDrawerOpen && (
            <div className={`recent-history-panel ${tourOpen && tourStep === 7 ? 'tour-highlight-sub' : ''}`} role="region" aria-label={language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}>
              <div className="recent-history-head">
                <strong>{language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}</strong>
                <button type="button" onClick={() => { setRecentDrawerOpen(false); setAllHistoryOpen(true) }}>
                  {language === 'hi' ? `सभी देखें (${conversations.length})` : `View all (${conversations.length})`}
                </button>
              </div>
              {conversations.length > 0 ? (
                <div className="recent-history-list">
                  {conversations.slice(0, 5).map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      className={`recent-history-item ${conv.id === activeConversationId ? 'selected' : ''}`}
                      onClick={() => openConversation(conv)}
                    >
                      <MessageSquare size={13} />
                      <div>
                        <div className="conv-title-row">
                          <strong>{conv.title}</strong>
                          <span className="conv-lang-badge">{(conv.language || 'en').toUpperCase()}</span>
                        </div>
                        <small>{formatConversationTime(conv.updatedAt, language)}</small>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="recent-history-empty">
                  {language === 'hi' ? 'कोई पिछली बातचीत नहीं।' : 'No saved conversations yet.'}
                </p>
              )}
            </div>
          )}
          <div className="messages">
            {messages.map((message, index) => (
              <div key={index} className={`message ${message.role}`}>
                {message.role === 'assistant' && <span className="bot-avatar"><Sparkles size={13} /></span>}
                <div className="message-body">
                  <div className="message-bubble">
                    <p>{formatAssistantText(message.text)}</p>
                    {Array.isArray(message.recommendations) && message.recommendations.length > 0 && (
                      <ul className="message-recs">
                        {message.recommendations.map((rec, rIdx) => (
                          <li key={rIdx}>{rec}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {message.role === 'assistant' && message.source && (
                    <small className={`message-meta ${message.source}`}>
                      {message.source === 'openrouter' || message.source === 'gemini'
                        ? `${message.model === 'google/gemini-2.5-flash' ? 'Gemini 2.5 Flash' : (message.model || 'AI')}${message.dataStatusLabel ? ` · ${message.dataStatusLabel}` : ''}`
                        : message.source === 'fallback'
                          ? `${language === 'hi' ? 'लोकल सुरक्षा सहायक' : 'Local safety assistant'}${message.fallbackReason ? ` · ${message.fallbackReason}` : ''}`
                          : (language === 'hi' ? 'ऑफ़लाइन सुरक्षा उत्तर' : 'Offline safety assistant')}
                    </small>
                  )}
                </div>
              </div>
            ))}
            {isThinking && (
              <div className="thinking-status" role="status" aria-live="polite">
                <span className="thinking-dots"><i /><i /><i /></span>
                <span>{chatProgress}</span>
              </div>
            )}
          </div>
            {messages.some((m) => m?.healthShared) && !selectedMemberProfile?.shareHealthWithAi && (
              <div className="assistant-privacy-note" role="status">
                {language === 'hi'
                  ? 'AI स्वास्थ्य साझाकरण बंद है — पहले के स्वास्थ्य-साझा संदेश नए AI अनुरोधों में नहीं भेजे जाएंगे (स्थानीय चैट हिस्ट्री सुरक्षित है)।'
                  : 'AI health sharing is off — earlier health-shared turns are excluded from new AI requests (local chat history is kept).'}
              </div>
            )}
          <div className="quick-prompts">
            <button onClick={() => setQuestion(
              language === 'hi'
                ? (profile === 'Mother'
                    ? 'आज मैं सुरक्षित तरीके से खाना कैसे बना सकती हूँ?'
                    : profile === 'Office'
                      ? 'आज ऑफिस जाते समय प्रदूषण से कैसे बचूं?'
                      : profile === 'Student'
                        ? 'क्या आज मेरे लिए बाहर खेल की कक्षा में जाना सुरक्षित है?'
                        : 'आज मुझे घर के अंदर क्या सावधानी रखनी चाहिए?')
                : (profile === 'Mother'
                    ? 'How can I cook safely today?'
                    : profile === 'Office'
                      ? 'How should I handle my office commute?'
                      : profile === 'Student'
                        ? 'Is it safe for me to attend sports class?'
                        : 'What should I do indoors today?'),
            )}>
              {language === 'hi'
                ? (profile === 'Mother' ? 'खाना बनाना सुरक्षित?' : profile === 'Office' ? 'ऑफिस जाना?' : profile === 'Student' ? 'खेल की कक्षा?' : 'घर के अंदर')
                : (profile === 'Mother' ? 'Cooking safely?' : profile === 'Office' ? 'Commute plan?' : profile === 'Student' ? 'Sports class?' : 'Indoor plan')}
            </button>
            <button onClick={() => setQuestion(
              language === 'hi'
                ? (profile === 'Senior' ? 'प्रदूषण के किन लक्षणों पर ध्यान देना चाहिए?' : 'आज घर के अंदर हवा और वेंटिलेशन कैसे संभालें?')
                : (profile === 'Senior' ? 'What symptoms should I watch for?' : 'How should I ventilate my home?'),
            )}>
              {language === 'hi'
                ? (profile === 'Senior' ? 'लक्षण निगरानी' : 'घर के अंदर सुझाव')
                : (profile === 'Senior' ? 'Health watch' : 'Indoor tips')}
            </button>
          </div>
          <form className="chat-form" onSubmit={submitQuestion}>
            <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={language === 'hi' ? 'हवा की गुणवत्ता पूछें...' : 'Ask about air quality...'} disabled={isThinking} />
            <button aria-label={language === 'hi' ? (isThinking ? 'उत्तर की प्रतीक्षा है' : 'संदेश भेजें') : (isThinking ? 'Waiting for response' : 'Send message')} disabled={isThinking}>
              {isThinking ? <span className="send-spinner" /> : <Send size={16} />}
            </button>
          </form>
        </aside>
      ) : (
        <button className={`assistant-fab ${tourOpen && tourStep === 6 ? 'tour-highlight' : ''}`} onClick={() => setAssistantOpen(true)} aria-label={language === 'hi' ? 'AI सहायक खोलें' : 'Open assistant'}><MessageCircle size={21} /></button>
      )}
    </main>
  )
}

export default App
