import { Check, ChevronRight, Clock, Info, Pencil, Sparkles, UserPlus } from 'lucide-react'
import { localizeRoutine, localizeValue } from '../data/actionEngine.js'
import { getLocalDateKey, toggleMemberAction } from '../data/dailyProgress.js'

/**
 * Household selector strip, Daily Progress bar, and expandable Action Plan cards.
 */
export default function ActionPlanCard({
  language,
  ui,
  tourHighlight,
  demoMode,
  airAqi,
  activeHouseholdList,
  selectedMemberProfile,
  activeMemberKey,
  actionCenter,
  completed,
  progress,
  completionPercent,
  expandedActionIndex,
  onSelectMember,
  onOpenAddMember,
  onOpenEditMember,
  onToggleAction,
  onToggleExpand,
}) {
  return (
    <article className={`card action-center-card ${tourHighlight ? 'tour-highlight' : ''}`}>
      <div className="card-heading">
        <div>
          <h2 className="card-label">{language === 'hi' ? 'आपकी हवा गुणवत्ता कार्य योजना' : 'Your Air Quality Action Plan'}</h2>
          <p className="location">
            {selectedMemberProfile
              ? (language === 'hi'
                  ? `${localizeValue(selectedMemberProfile.name, true)} के लिए व्यक्तिगत सलाह`
                  : `Personalized plan for ${selectedMemberProfile.name}`)
              : (language === 'hi' ? 'सामान्य घरेलू सलाह' : 'General household guidance')}
          </p>
        </div>
        <div className="action-header-controls">
          <button type="button" className="add-member-btn" onClick={onOpenAddMember}>
            <UserPlus size={13} />
            <span>{language === 'hi' ? 'सदस्य जोड़ें' : 'Add member'}</span>
          </button>
          <span className="spark-badge">
            <Sparkles size={14} />{' '}
            {selectedMemberProfile
              ? localizeValue(selectedMemberProfile.name, language === 'hi')
              : (language === 'hi' ? 'परिवार' : 'Household')} · AQI {airAqi ?? '--'}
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
                  onClick={() => onSelectMember(member)}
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
                    onClick={(event) => onOpenEditMember(member, event)}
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
          <button type="button" onClick={onOpenAddMember}>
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
                  onClick={() => onToggleAction((old) => (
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
                  onClick={() => onToggleExpand(index)}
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
  )
}
