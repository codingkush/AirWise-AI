import { useState } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'

/**
 * Educational section containing "Understanding Your Numbers" and "Air Quality 101" accordion.
 * Owns its own expanded topic state (`open101Topic`).
 */
export default function AirQualityEducationSection({
  language,
  numbersGuide,
  numbersGuideHighlighted,
  aq101Topics,
}) {
  const [open101Topic, setOpen101Topic] = useState('what-is-pollution')

  return (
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
            <h2 className="card-label" id="aq101-title">
              {language === 'hi' ? 'वायु गुणवत्ता 101 — अपनी हवा को समझें' : 'Air Quality 101 — Understand your air'}
            </h2>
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
  )
}
