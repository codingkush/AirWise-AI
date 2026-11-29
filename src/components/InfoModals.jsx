import { FlaskConical, MapPin, MessageSquare, Plus, Trash2, Wind } from 'lucide-react'
import CustomSelect from './CustomSelect.jsx'
import { formatConversationTime } from '../data/chatHistory.js'

export function WelcomeModal({
  open,
  language,
  onChangeLanguage,
  onFinish,
  onStartDemo,
}) {
  if (!open) return null
  return (
    <div className="setup-backdrop welcome-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onFinish(false)
    }}>
      <section className="setup-modal welcome-modal" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <div className="setup-heading">
          <div className="welcome-brand"><span className="brand-mark"><Wind size={19} /></span><strong>AirWise AI</strong></div>
          <button type="button" onClick={() => onFinish(false)} aria-label={language === 'hi' ? 'स्वागत विंडो बंद करें' : 'Close welcome dialog'}>×</button>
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
            <button type="button" className={language === 'en' ? 'selected' : ''} onClick={() => onChangeLanguage('en')}>
              <strong>English</strong><span>Default</span>
            </button>
            <button type="button" className={language === 'hi' ? 'selected' : ''} onClick={() => onChangeLanguage('hi')}>
              <strong>हिंदी</strong><span>हिन्दी में जवाब</span>
            </button>
          </div>
        </div>

        <div className="welcome-section">
          <small>{language === 'hi' ? 'स्थान चुनें' : 'Choose location'}</small>
          <button type="button" className="welcome-location" onClick={() => onFinish(true)}>
            <MapPin size={16} />
            <span>
              <strong>{language === 'hi' ? 'मेरा वर्तमान स्थान उपयोग करें' : 'Use my location'}</strong>
              <small>{language === 'hi' ? 'स्थानीय मॉडल वायु-गुणवत्ता डेटा के लिए' : 'For local modelled air-quality data'}</small>
            </span>
          </button>
          <button type="button" className="welcome-manual" onClick={() => onFinish(false)}>
            {language === 'hi' ? 'छोड़ें · नई दिल्ली से जारी रखें' : 'Skip · Continue with New Delhi'}
          </button>
          <button type="button" className="welcome-demo-btn" onClick={onStartDemo}>
            <FlaskConical size={14} />
            <span>{language === 'hi' ? 'नमूना परिवार के साथ मूल्यांकन डेमो आज़माएं' : 'Try Evaluator Demo with sample household'}</span>
          </button>
        </div>
      </section>
    </div>
  )
}

export function SetupPreferencesModal({
  open,
  language,
  preferences,
  setPreferences,
  onClose,
}) {
  if (!open) return null
  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="setup-modal" role="dialog" aria-modal="true" aria-labelledby="setup-title">
        <div className="setup-heading">
          <div>
            <p className="eyebrow">{language === 'hi' ? 'AIRWISE को व्यक्तिगत बनाएं' : 'PERSONALIZE AIRWISE'}</p>
            <h2 id="setup-title">{language === 'hi' ? 'अपनी दैनिक साफ-हवा योजना बनाएं' : 'Build your daily clean-air plan'}</h2>
          </div>
          <button onClick={onClose} aria-label="Close personalization">×</button>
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
        <button className="setup-save" onClick={onClose}>{language === 'hi' ? 'मेरी व्यक्तिगत योजना बनाएं' : 'Create my personalized plan'}</button>
      </section>
    </div>
  )
}

export function PollutantExplainerModal({
  explainer,
  card,
  language,
  onClose,
}) {
  if (!explainer) return null
  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="setup-modal pollutant-modal" role="dialog" aria-modal="true" aria-labelledby="pollutant-modal-title">
        <div className="setup-heading">
          <div>
            <p className="eyebrow">{language === 'hi' ? 'प्रदूषक मार्गदर्शिका' : 'POLLUTANT EXPLAINER'}</p>
            <h2 id="pollutant-modal-title">{explainer.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={language === 'hi' ? 'बंद करें' : 'Close pollutant explainer'}>×</button>
        </div>
        <div className="pollutant-modal-reading">
          <strong>{card?.value ?? '--'} {card?.unit}</strong>
          <span>{language === 'hi' ? 'मॉडल बाहरी रीडिंग · Open-Meteo CAMS' : 'Modelled outdoor reading · Open-Meteo CAMS'}</span>
        </div>
        <div className="pollutant-modal-sections">
          <div>
            <strong>{language === 'hi' ? '1. यह क्या है?' : '1. What is it?'}</strong>
            <p>{explainer.whatIsIt}</p>
          </div>
          <div>
            <strong>{language === 'hi' ? '2. मुख्य स्रोत' : '2. Common sources'}</strong>
            <p>{explainer.sources}</p>
          </div>
          <div>
            <strong>{language === 'hi' ? '3. यह क्यों महत्वपूर्ण है?' : '3. Why should I care?'}</strong>
            <p>{explainer.whyCare}</p>
          </div>
          <div>
            <strong>{language === 'hi' ? '4. आप क्या कर सकते हैं?' : '4. What can I do?'}</strong>
            <p>{explainer.whatToDo}</p>
          </div>
          <div>
            <strong>{language === 'hi' ? '5. इस रीडिंग को समझना' : '5. Understanding this reading'}</strong>
            <p>{explainer.readingGuide}</p>
          </div>
        </div>
      </section>
    </div>
  )
}

export function PrivacyDataModal({
  open,
  language,
  conversationCount,
  confirmResetTarget,
  setConfirmResetTarget,
  onResetLocalData,
  onClose,
}) {
  if (!open) return null
  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="setup-modal privacy-modal" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
        <div className="setup-heading">
          <div>
            <p className="eyebrow">{language === 'hi' ? 'पारदर्शिता और नियंत्रण' : 'PRIVACY & DATA CONTROLS'}</p>
            <h2 id="privacy-title">{language === 'hi' ? 'आपका डेटा कैसे उपयोग होता है' : 'How AirWise handles your data'}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={language === 'hi' ? 'गोपनीयता विंडो बंद करें' : 'Close privacy dialog'}>×</button>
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
              title: language === 'hi' ? `सहेजी गई बातचीत साफ़ करें (${conversationCount})` : `Clear saved conversations (${conversationCount})`,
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
                  <button type="button" className="danger-confirm-btn compact" onClick={() => onResetLocalData(item.key)}>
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
  )
}

export function ConversationHistoryModal({
  open,
  language,
  conversations,
  activeConversationId,
  confirmDeleteConvId,
  setConfirmDeleteConvId,
  onStartNew,
  onOpenConversation,
  onDeleteConversation,
  onClose,
}) {
  if (!open) return null
  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="setup-modal history-modal" role="dialog" aria-modal="true" aria-labelledby="all-history-title">
        <div className="setup-heading">
          <div>
            <p className="eyebrow">{language === 'hi' ? 'ब्राउज़र में सहेजा गया इतिहास' : 'BROWSER-LOCAL CONVERSATIONS'}</p>
            <h2 id="all-history-title">{language === 'hi' ? 'सभी बातचीत इतिहास' : 'All conversations'}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={language === 'hi' ? 'इतिहास बंद करें' : 'Close conversation history'}>×</button>
        </div>
        <p className="setup-intro">
          {language === 'hi'
            ? 'बातचीत केवल इस ब्राउज़र में सहेजी जाती है। पुरानी बातचीत खोलने के लिए चुनें।'
            : 'Saved locally in this browser. Select any conversation to continue it.'}
        </p>
        <div className="history-modal-toolbar">
          <button type="button" className="add-member-btn" onClick={onStartNew}>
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
                  <button type="button" className="history-open-btn" onClick={() => onOpenConversation(conv)}>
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
                    <button type="button" className="danger-confirm-btn compact" onClick={() => onDeleteConversation(conv.id)}>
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
  )
}
