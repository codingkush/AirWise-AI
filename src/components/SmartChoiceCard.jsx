import { useState } from 'react'
import { Dumbbell, TrainFront } from 'lucide-react'
import CustomSelect from './CustomSelect.jsx'
import {
  EXERCISE_ACTIVITIES,
  TRANSPORT_MODES,
  getExerciseGuidance,
  getTransportModeComparison,
  updateTransportModeSelection,
} from '../data/smartChoice.js'

/**
 * Smart Choice Comparison card — compares transport modes or outdoor/indoor exercise
 * using illustrative estimates and air-quality-aware guidance.
 * Owns its local comparison controls (`transportModeA/B`, `transportDistanceKm`, `exerciseActivity`).
 */
export default function SmartChoiceCard({
  language,
  tourHighlight,
  decisionChoice,
  onChangeDecisionChoice,
  air,
  cpcb,
  forecast,
}) {
  const [transportModeA, setTransportModeA] = useState('metro')
  const [transportModeB, setTransportModeB] = useState('motorbike')
  const [transportDistanceKm, setTransportDistanceKm] = useState(8)
  const [exerciseActivity, setExerciseActivity] = useState('walking')

  return (
    <article className={`card decision-card ${tourHighlight ? 'tour-highlight' : ''}`}>
      <div className="card-heading">
        <div>
          <h2 className="card-label">{language === 'hi' ? 'स्मार्ट विकल्प तुलना' : 'Smart choice comparison'}</h2>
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
        <button type="button" className={decisionChoice === 'metro' ? 'selected' : ''} onClick={() => onChangeDecisionChoice('metro')}>
          <TrainFront size={16} /><span>{language === 'hi' ? 'यात्रा साधन तुलना' : 'Transport comparison'}</span>
        </button>
        <button type="button" className={decisionChoice === 'exercise' ? 'selected' : ''} onClick={() => onChangeDecisionChoice('exercise')}>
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
  )
}
