/**
 * Guided tour overlay card and bilingual step copy.
 * Keeps `tourCardRef`, positioning measurements, and step/snapshot state in App.jsx.
 */
export default function GuidedTourOverlay({
  open,
  tourStep,
  tourPairArrangement,
  tourCardLayout,
  tourCardRef,
  language,
  onGoToStep,
  onClose,
}) {
  if (!open) return null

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
          onClick={onClose}
          aria-label={language === 'hi' ? 'टूर बंद करें' : 'Close guided tour'}
        >
          ×
        </button>
      </div>
      <h3 id="tour-step-title">{currentStep.title}</h3>
      <p>{currentStep.body}</p>
      <div className="tour-card-actions">
        <button type="button" className="tour-skip-btn" onClick={onClose}>
          {language === 'hi' ? 'टूर छोड़ें' : 'Skip tour'}
        </button>
        <div className="tour-nav-group">
          <button
            type="button"
            className="tour-nav-btn"
            disabled={tourStep === 0}
            onClick={() => onGoToStep(Math.max(0, tourStep - 1))}
          >
            {language === 'hi' ? 'पीछे' : 'Back'}
          </button>
          {tourStep < tourSteps.length - 1 ? (
            <button
              type="button"
              className="tour-primary-btn"
              onClick={() => onGoToStep(Math.min(tourSteps.length - 1, tourStep + 1))}
            >
              {language === 'hi' ? 'आगे' : 'Next'}
            </button>
          ) : (
            <button type="button" className="tour-primary-btn" onClick={onClose}>
              {language === 'hi' ? 'पूर्ण' : 'Done'}
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
