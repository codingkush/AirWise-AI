import { useState } from 'react'
import { Bookmark, Check, Trash2 } from 'lucide-react'
import CustomSelect from './CustomSelect.jsx'
import { HEALTH_SENSITIVITY_OPTIONS } from '../data/actionEngine.js'

export function HomeAssessmentModal({
  open,
  language,
  homeAssessment,
  homeSummary,
  onChangeField,
  onSave,
  onViewAffordable,
  onClose,
}) {
  if (!open) return null
  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="setup-modal assessment-modal" role="dialog" aria-modal="true" aria-labelledby="home-assessment-title">
        <div className="setup-heading">
          <div>
            <p className="eyebrow">{language === 'hi' ? 'घर की हवा का आकलन' : 'INDOOR AIR ASSESSMENT'}</p>
            <h2 id="home-assessment-title">{language === 'hi' ? 'अपने घर की हवा की स्थिति जांचें' : 'Assess your home indoor air'}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close home assessment">×</button>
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
                onChange={(nextVal) => onChangeField(key, nextVal)}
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
          <button type="button" className="setup-save" onClick={onSave}>
            {language === 'hi' ? 'आकलन सहेजें' : 'Save assessment'}
          </button>
          <button type="button" className="secondary-modal-btn" onClick={onViewAffordable}>
            {language === 'hi' ? 'किफायती सुझाव देखें' : 'View affordable options'}
          </button>
        </div>
      </section>
    </div>
  )
}

export function LowBudgetModal({
  open,
  language,
  memberLabel,
  budget,
  airAqi,
  homeCompleted,
  lowBudgetGroups,
  lowBudgetDone,
  lowBudgetSaved,
  onToggleDone,
  onToggleSaved,
  onOpenAssessment,
  onClose,
}) {
  const [showSavedOnly, setShowSavedOnly] = useState(false)

  if (!open) return null
  const savedCount = Object.values(lowBudgetSaved).filter(Boolean).length

  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="setup-modal low-budget-modal" role="dialog" aria-modal="true" aria-labelledby="low-budget-title">
        <div className="setup-heading">
          <div>
            <p className="eyebrow">{language === 'hi' ? 'व्यावहारिक और किफायती उपाय' : 'PRACTICAL INDOOR IMPROVEMENTS'}</p>
            <h2 id="low-budget-title">{language === 'hi' ? 'घर की हवा सुधारने के किफायती तरीके' : 'Affordable ways to improve your indoor air'}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close affordable indoor air options">×</button>
        </div>
        <p className="setup-intro">
          {language === 'hi'
            ? `प्रोफ़ाइल: ${memberLabel} · बजट: ${budget} · बाहरी AQI: ${airAqi ?? '--'}`
            : `Tailored for ${memberLabel} · Budget: ${budget} · Outdoor US AQI: ${airAqi ?? '--'}`}
        </p>

        {!homeCompleted && (
          <div className="assessment-prompt-banner">
            <span>
              {language === 'hi'
                ? 'और सटीक सुझावों के लिए अपना त्वरित घर आकलन पूरा करें।'
                : 'Complete a quick home assessment for suggestions tailored to your kitchen and rooms.'}
            </span>
            <button type="button" onClick={onOpenAssessment}>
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
              ? `सहेजे गए (${savedCount})`
              : `Saved (${savedCount})`}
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
                          onClick={() => onToggleDone(item.id)}
                        >
                          <Check size={13} />
                          <span>{isDone ? (language === 'hi' ? 'पूर्ण' : 'Completed') : (language === 'hi' ? 'पूर्ण चिह्नित करें' : 'Mark complete')}</span>
                        </button>
                        <button
                          type="button"
                          className={isSaved ? 'active-saved' : ''}
                          onClick={() => onToggleSaved(item.id)}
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

        {showSavedOnly && savedCount === 0 && (
          <p className="empty-saved-note">
            {language === 'hi'
              ? 'अभी कोई सुझाव सहेजा नहीं गया है। बाद में देखने के लिए किसी भी कार्ड पर "सहेजें" दबाएं।'
              : 'No recommendations saved yet. Click "Save" on any item to revisit it here.'}
          </p>
        )}
      </section>
    </div>
  )
}

export function HouseholdMemberModal({
  open,
  language,
  editingMemberId,
  canDeleteMember = true,
  memberForm,
  setMemberForm,
  confirmDeleteId,
  setConfirmDeleteId,
  onSubmit,
  onToggleHealthOption,
  onDeleteMember,
  onClose,
}) {
  if (!open) return null
  return (
    <div className="setup-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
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
          <button type="button" onClick={onClose} aria-label={language === 'hi' ? 'सदस्य संवाद बंद करें' : 'Close member dialog'}>×</button>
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
        <form onSubmit={onSubmit}>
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
                      onChange={() => onToggleHealthOption(opt.id)}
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
            {editingMemberId && canDeleteMember && (
              confirmDeleteId === editingMemberId ? (
                <button
                  type="button"
                  className="danger-confirm-btn"
                  onClick={() => onDeleteMember(editingMemberId)}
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
  )
}
