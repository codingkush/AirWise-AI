export const DEFAULT_HOME_ASSESSMENT = {
  completed: false,
  rooms: '2-3 rooms',
  ventilation: 'Cross-ventilation',
  cookingFuel: 'Gas',
  exhaust: 'Window / wall fan only',
  purifier: 'None',
  indoorSmoke: 'None',
  kitchenLayout: 'Separate kitchen with door',
}

function isOutdoorExhaust(exhaust) {
  return exhaust === 'Outdoor-venting exhaust / chimney' || exhaust === 'Working range hood / exhaust fan'
}

function isCombustionFuel(cookingFuel) {
  return cookingFuel === 'Gas' || cookingFuel === 'Solid fuel / open flame'
}

export function buildHomeSummary(assessment, aqi, language) {
  const isHi = language === 'hi'
  const findings = []
  const highOutdoor = !Number.isFinite(aqi) || aqi > 100
  const hasOutdoorExhaust = isOutdoorExhaust(assessment.exhaust)
  const isRecirculating = assessment.exhaust === 'Recirculating hood (no outdoor vent)'
  const hasNoExhaust = assessment.exhaust === 'No exhaust'
  const isSolidFuel = assessment.cookingFuel === 'Solid fuel / open flame'
  const isGas = assessment.cookingFuel === 'Gas'
  const hasCombustion = isCombustionFuel(assessment.cookingFuel)
  const isSeparateDoor = assessment.kitchenLayout === 'Separate kitchen with door'

  if (isSolidFuel && (hasNoExhaust || isRecirculating)) {
    findings.push(isHi
      ? 'ठोस ईंधन या खुली आग के साथ बाहर जाने वाला एग्जॉस्ट नहीं है—अधूरे दहन से कार्बन मोनोऑक्साइड (CO) और धुएँ का गंभीर जोखिम होता है। खाना बनाते समय रसोई को कभी पूरी तरह बंद न करें और धुआँ सीधे बाहर निकालने की व्यवस्था करें।'
      : 'Solid fuel or open flame without outdoor-venting exhaust creates high smoke and carbon monoxide (CO) risk from incomplete combustion. Never seal the room while cooking and prioritize venting smoke directly outdoors.')
  } else if (isSolidFuel && hasOutdoorExhaust) {
    findings.push(isHi
      ? 'ठोस ईंधन पर खाना बनाते समय बाहर जाने वाला एग्जॉस्ट लगातार चलाएं और सुरक्षित हवा का प्रवाह बनाए रखें; अधूरे दहन से CO बन सकता है जिसे HEPA फ़िल्टर नहीं हटाते।'
      : 'Run your outdoor-venting exhaust throughout solid-fuel cooking and maintain safe make-up airflow; incomplete combustion can produce CO, which HEPA filters do not remove.')
  } else if (isGas && (hasNoExhaust || isRecirculating)) {
    findings.push(isHi
      ? 'गैस चूल्हे के साथ बाहर जाने वाला एग्जॉस्ट नहीं है (रीसर्कुलेटिंग हुड हवा को बाहर नहीं भेजता)। खाना बनाते समय सुरक्षित वेंटिलेशन बनाए रखें, कमरे को सील न करें, और बाहर निकलने वाले एग्जॉस्ट पंखे पर विचार करें।'
      : 'Gas cooking without an outdoor-venting exhaust (recirculating hoods do not vent gases outdoors) requires safe ventilation during cooking—never seal the kitchen, and consider an outdoor-venting exhaust fan.')
  } else if (isGas && hasOutdoorExhaust) {
    findings.push(isHi
      ? (isSeparateDoor
          ? 'खाना बनाते समय बाहर जाने वाला एग्जॉस्ट चलाएं और रसोई का दरवाज़ा बंद रखें ताकि धुआँ व कण लिविंग रूम में न जाएं।'
          : 'खाना बनाते समय बाहर जाने वाला एग्जॉस्ट चलाएं और हल्का सुरक्षित वायु प्रवाह बनाए रखें।')
      : (isSeparateDoor
          ? 'Run your outdoor-venting exhaust while cooking and keep the kitchen door closed so particles and gases stay out of living areas.'
          : 'Run your outdoor-venting exhaust whenever cooking with gas and maintain safe airflow.'))
  } else {
    findings.push(isHi
      ? 'इंडक्शन/इलेक्ट्रिक कुकिंग से दहन का धुआँ कम होता है, फिर भी तेल या भाप कम करने के लिए ढक्कन और एग्जॉस्ट का उपयोग करें।'
      : 'Induction or electric cooking avoids fuel combustion, though covered pans and exhaust still help clear cooking steam and oil aerosols.')
  }

  if (assessment.indoorSmoke !== 'None') {
    findings.push(isHi
      ? 'धूपबत्ती, मोमबत्ती या धूम्रपान जैसे अनावश्यक घरेलू धुआँ स्रोत पहले बंद करें—यह मुफ़्त है और तुरंत घर की हवा साफ रखने में मदद करता है।'
      : 'Reduce or eliminate unnecessary indoor combustion (incense, candles, or smoking) first—this is free and immediately avoids adding indoor smoke.')
  }

  if (highOutdoor) {
    findings.push(hasCombustion && !hasOutdoorExhaust
      ? (isHi
          ? 'बाहरी AQI अधिक होने पर अनावश्यक खिड़कियां बंद रखें, लेकिन दहन के समय सुरक्षा के लिए रसोई में लक्षित वेंटिलेशन और स्रोत नियंत्रण बनाए रखें।'
          : 'When outdoor AQI is high, limit unnecessary window opening in living/sleeping rooms while keeping safe, targeted ventilation where fuel combustion occurs.')
      : (isHi
          ? 'बाहरी AQI अधिक है—जब घर के अंदर कोई दहन न हो रहा हो, तब बाहरी प्रदूषण रोकने के लिए खिड़की-दरवाज़े बंद रखें।'
          : 'Outdoor AQI is elevated—keep doors and windows closed in living and sleeping areas when no indoor combustion is occurring.'))
  }

  if (assessment.purifier === 'None') {
    findings.push(isHi
      ? 'प्यूरीफायर न होने पर स्रोत नियंत्रण और सही वेंटिलेशन को प्राथमिकता दें। ध्यान दें: HEPA प्यूरीफायर कण (PM2.5) पकड़ते हैं, लेकिन कार्बन मोनोऑक्साइड (CO) नहीं हटाते।'
      : 'Without a purifier, prioritize source control and practical ventilation. Note: HEPA filters capture particles but do not remove carbon monoxide (CO).')
  } else {
    findings.push(isHi
      ? 'HEPA प्यूरीफायर को बंद लिविंग/बेडरूम में चलाएं; ध्यान रखें कि HEPA फ़िल्टर कण पकड़ते हैं लेकिन कार्बन मोनोऑक्साइड (CO) या गैसें नहीं हटाते।'
      : 'Run your HEPA purifier in a closed living or sleeping room; remember HEPA filters capture particles but do not remove carbon monoxide (CO) or cooking gases.')
  }

  return findings
}

export function getLowBudgetRecommendations({ assessment, preferences, aqi, language }) {
  const isHi = language === 'hi'
  const highOutdoor = !Number.isFinite(aqi) || aqi > 100
  const noPurifier = assessment.purifier === 'None' && preferences?.indoor !== 'HEPA purifier'
  const hasOutdoorExhaust = isOutdoorExhaust(assessment.exhaust)
  const isRecirculating = assessment.exhaust === 'Recirculating hood (no outdoor vent)'
  const hasCombustion = isCombustionFuel(assessment.cookingFuel)
  const hasIndoorSmoke = assessment.indoorSmoke !== 'None'
  const isSeparateDoor = assessment.kitchenLayout === 'Separate kitchen with door'
  const lowBudgetOnly = preferences?.budget === 'Low cost'

  const free = [
    {
      id: 'stop-indoor-smoke',
      category: 'free',
      priority: hasIndoorSmoke ? 'high' : 'medium',
      title: isHi ? 'पहले अनावश्यक घरेलू धुआँ स्रोत बंद करें' : 'Reduce or eliminate indoor smoke sources first',
      what: isHi
        ? 'धूपबत्ती, अगरबत्ती, सुगंधित मोमबत्तियां, मच्छर कॉइल और घर के अंदर धूम्रपान बंद करें।'
        : 'Avoid burning incense, scented candles, mosquito coils, or smoking indoors.',
      why: isHi
        ? 'बाहरी हवा से पहले घर के अंदर के धुएँ को रोकना सबसे आसान और प्रभावी कदम है।'
        : 'Stopping avoidable indoor combustion prevents fine particles from building up inside your home.',
      cost: isHi ? 'निःशुल्क' : 'Free',
      precaution: isHi
        ? 'यदि किसी कारण से अंदर धुआँ हो जाए, तो सुरक्षित रूप से उसे बाहर निकालने की व्यवस्था करें।'
        : 'If smoke does occur indoors, clear it safely rather than trapping it in a sealed room.',
    },
    {
      id: 'kitchen-exhaust-lids',
      category: 'free',
      priority: hasCombustion && !hasOutdoorExhaust ? 'high' : 'medium',
      title: isHi ? 'खाना बनाते समय सुरक्षित वेंटिलेशन और कम धुआँ अपनाएं' : 'Use safe cooking ventilation and low-smoke methods',
      what: isHi
        ? (hasOutdoorExhaust
            ? 'बर्तन ढककर पकाएं, भाप/प्रेशर कुकिंग चुनें, और खाना बनाते समय बाहर जाने वाला एग्जॉस्ट लगातार चलाएं।'
            : 'बर्तन ढककर पकाएं, भाप/प्रेशर कुकिंग चुनें, और गैस या खुली आग पर खाना बनाते समय रसोई में सुरक्षित हवा का प्रवाह रखें।')
        : (hasOutdoorExhaust
            ? 'Use pan lids, prefer steaming or pressure cooking, and run your outdoor-venting exhaust throughout cooking.'
            : 'Use pan lids, prefer steaming or pressure cooking, and keep safe airflow in the kitchen whenever cooking with gas or open flame.'),
      why: isHi
        ? 'खाना पकाने और अधूरे दहन से PM2.5 तथा कार्बन मोनोऑक्साइड (CO) जैसी खतरनाक गैसें बन सकती हैं।'
        : 'Cooking fumes and incomplete fuel combustion release particles and can produce dangerous carbon monoxide (CO).',
      cost: isHi ? 'निःशुल्क' : 'Free',
      precaution: isHi
        ? 'गैस, लकड़ी या कोयले से खाना बनाते समय रसोई को कभी सील न करें—CO का जोखिम होता है और HEPA फ़िल्टर CO नहीं हटाते।'
        : 'Never seal a room during gas, solid-fuel, or open-flame cooking—CO buildup is hazardous and HEPA filters do not remove CO.',
    },
    {
      id: 'timed-ventilation',
      category: 'free',
      priority: highOutdoor ? 'high' : 'medium',
      title: isHi ? 'दहन और बाहरी AQI के अनुसार वेंटिलेशन संतुलित करें' : 'Balance outdoor AQI limits with safe indoor ventilation',
      what: isHi
        ? (hasCombustion && !hasOutdoorExhaust
            ? 'लिविंग और सोने के कमरों की खिड़कियां पीक AQI में बंद रखें; रसोई में तेज़ बाहर-धुआँ खिड़की पूरी खोलने के बजाय स्रोत नियंत्रण व लक्षित रसोई वेंटिलेशन अपनाएं।'
            : isSeparateDoor && hasOutdoorExhaust
              ? 'खाना बनाते समय रसोई का दरवाज़ा बंद करके बाहर वाला एग्जॉस्ट चलाएं, और बाहरी पीक AQI में बाकी कमरों की खिड़कियां बंद रखें।'
              : 'जब कोई दहन न हो रहा हो तब बाहरी पीक AQI में खिड़कियां बंद रखें, और बाहरी हवा साफ होने पर ही थोड़ी देर खोलें।')
        : (hasCombustion && !hasOutdoorExhaust
            ? 'Limit unnecessary window opening in living/sleeping rooms during high outdoor AQI, while keeping safe targeted airflow in the cooking area and minimizing smoke at the source.'
            : isSeparateDoor && hasOutdoorExhaust
              ? 'Close the kitchen door while running outdoor-venting exhaust, and keep living-area windows closed during outdoor AQI peaks.'
              : 'Limit unnecessary outdoor air entering living spaces during pollution peaks when no combustion is occurring, and air out when outdoor readings improve.'),
      why: isHi
        ? 'इससे बाहरी धुंध कम आती है और साथ ही रसोई में दहन के दौरान सुरक्षित ऑक्सीजन व CO निकासी बनी रहती है।'
        : 'Limits outdoor smog intrusion in living areas without trapping combustion gases or smoke in the kitchen.',
      cost: isHi ? 'निःशुल्क' : 'Free',
      precaution: isHi
        ? 'कभी भी केवल बाहरी प्रदूषण से बचने के लिए चलती गैस या आग वाले कमरे का सारा वेंटिलेशन बंद न करें।'
        : 'Never shut off all ventilation while fuel combustion is occurring, even during high outdoor pollution.',
    },
  ]

  const lowCost = [
    {
      id: 'wet-mopping',
      category: 'lowCost',
      priority: 'high',
      title: isHi ? 'सूखी झाड़ू की जगह गीला पोंछा लगाएं' : 'Wet-mop instead of dry sweeping',
      what: isHi
        ? 'फर्श और सतहों को गीले कपड़े या पोंछे से साफ करें ताकि जमी धूल फिर से हवा में न उड़े।'
        : 'Clean floors and surfaces with a damp cloth or wet mop rather than dry brooms or dusters.',
      why: isHi
        ? 'सूखी झाड़ू से बारीक धूल फिर से हवा में फैलती है और सांस के साथ अंदर जाती है।'
        : 'Dry sweeping resuspends settled dust and particles back into breathing height.',
      cost: isHi ? 'कम खर्च' : 'Low cost',
      precaution: isHi
        ? 'तेज गंध वाले केमिकल या ब्लीच क्लीनर से बचें; सादा पानी या हल्का साबुन काफी है।'
        : 'Avoid harsh chemical sprays or strong fragrances; plain water or mild soap works well.',
    },
    {
      id: 'door-window-seals',
      category: 'lowCost',
      priority: highOutdoor ? 'high' : 'medium',
      title: isHi ? 'बेडरूम/स्टडी रूम की दरारें ढकें (रसोई नहीं)' : 'Seal sleeping or study room gaps (never combustion rooms)',
      what: isHi
        ? 'सोने या पढ़ने वाले कमरे के दरवाज़े के नीचे डोर-स्वीप या खिड़की पर फोम स्ट्रिप लगाएं।'
        : 'Add a simple door draft stopper or foam strip to your main sleeping or study room.',
      why: isHi
        ? 'इससे बाहर की धूल और धुंध उन कमरों में कम आती है जहां कोई दहन नहीं होता।'
        : 'Helps keep outdoor dust out of rooms where no fuel combustion is taking place.',
      cost: isHi ? 'कम खर्च' : 'Low cost',
      precaution: isHi
        ? 'रसोई, गैस चूल्हे, गीज़र या किसी भी ईंधन उपकरण वाले कमरे को कभी सील न करें।'
        : 'Never seal kitchens or any room containing gas stoves, heaters, or fuel-burning appliances.',
    },
    {
      id: 'exhaust-fan-maintenance',
      category: 'lowCost',
      priority: hasOutdoorExhaust || isRecirculating ? 'high' : 'medium',
      title: isHi ? 'एग्जॉस्ट और खिड़की की जाली साफ रखें' : 'Maintain exhaust fans and improve outdoor venting',
      what: isHi
        ? (isRecirculating
            ? 'रीसर्कुलेटिंग हुड के फ़िल्टर हर महीने साफ करें; यदि संभव हो तो बाहर हवा फेंकने वाला एग्जॉस्ट पंखा लगवाने की योजना बनाएं।'
            : 'रसोई के एग्जॉस्ट पंखे, चिमनी फ़िल्टर और खिड़की की जाली से चिकनाई व धूल हर महीने साफ करें।')
        : (isRecirculating
            ? 'Clean recirculating hood grease/charcoal filters regularly, and plan to add an outdoor-venting exhaust fan if feasible.'
            : 'Clean kitchen exhaust blades, range hood meshes, and window screens monthly.'),
      why: isHi
        ? 'साफ बाहर-जाने वाला एग्जॉस्ट धुआँ व गैसें बाहर फेंकता है; रीसर्कुलेटिंग हुड CO या गैसें बाहर नहीं निकालते।'
        : 'Clean outdoor-venting exhausts move smoke outside; recirculating hoods do not vent CO or cooking gases outdoors.',
      cost: isHi ? 'कम खर्च' : 'Low cost',
      precaution: isHi
        ? 'सफाई से पहले पंखे का स्विच और मेन प्लग बंद करना न भूलें।'
        : 'Always switch off and unplug fans before cleaning blades or housings.',
    },
  ]

  const longerTerm = [
    {
      id: 'hepa-purifier-sizing',
      category: 'longerTerm',
      priority: noPurifier && !lowBudgetOnly ? 'medium' : 'optional',
      title: noPurifier
        ? (isHi ? 'कमरे के आकार के अनुसार HEPA प्यूरीफायर पर विचार करें' : 'Consider a room-sized HEPA purifier when feasible')
        : (isHi ? 'मौजूदा HEPA प्यूरीफायर का सही रखरखाव करें' : 'Maintain your HEPA purifier and filter schedule'),
      what: noPurifier
        ? (isHi
            ? `यदि बजट अनुमति दे, तो ${assessment.rooms} में से एक बंद सोने/लिविंग कमरे के लिए True HEPA प्यूरीफायर चुनें और रिप्लेसमेंट फ़िल्टर की लागत जांचें।`
            : `If budget allows later, choose a True HEPA unit sized for one closed sleeping/living room (${assessment.rooms}) and check replacement filter costs.`)
        : (isHi
            ? 'प्री-फ़िल्टर को नियमित साफ करें और समय पर रिप्लेसमेंट HEPA फ़िल्टर की लागत का ध्यान रखें।'
            : 'Clean the pre-filter every 2–4 weeks and budget for periodic True HEPA filter replacements.'),
      why: isHi
        ? 'True HEPA फ़िल्टर बंद कमरे में सूक्ष्म कण (PM2.5) पकड़ते हैं, लेकिन वे कार्बन मोनोऑक्साइड (CO) या खाना पकाने की गैसें नहीं हटाते।'
        : 'True HEPA filters capture fine particles in a closed room, though they do not remove carbon monoxide (CO) or cooking gases.',
      cost: isHi ? 'अधिक खर्च' : 'Higher cost',
      precaution: isHi
        ? 'आयोनाइज़र/ओज़ोन वाले उपकरणों से बचें और HEPA प्यूरीफायर को कभी CO सुरक्षा या रसोई वेंटिलेशन का विकल्प न मानें।'
        : 'Avoid ozone-producing ionizers, and never rely on a HEPA purifier as protection against carbon monoxide (CO).',
    },
  ]

  return { free, lowCost, longerTerm }
}
