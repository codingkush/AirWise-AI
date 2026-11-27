export function getPollutantExplainer(id, { value, unit, aqi, language }) {
  const isHi = language === 'hi'
  const hasVal = value !== null && value !== undefined && Number.isFinite(Number(value))
  const readingText = hasVal
    ? (isHi
        ? `वर्तमान मॉडल अनुमानित रीडिंग: ${value} ${unit} (Open-Meteo CAMS बाहरी मॉडल, घर के अंदर का माप नहीं)।`
        : `Current modelled reading: ${value} ${unit} (Open-Meteo CAMS outdoor model, not an indoor measurement).`)
    : (isHi
        ? 'वर्तमान रीडिंग उपलब्ध नहीं है। यह कार्ड मॉडल से डेटा आने पर सांद्रता दिखाता है।'
        : 'Current reading is unavailable. When loaded, this card shows the modelled outdoor concentration.')

  const data = {
    pm25: {
      name: isHi ? 'सूक्ष्म कण (PM2.5)' : 'Fine particles (PM2.5)',
      short: 'PM2.5',
      whatIsIt: isHi
        ? 'ये 2.5 माइक्रोमीटर या उससे छोटे सूक्ष्म कण हैं—इतने छोटे कि बिना सूक्ष्मदर्शी के नहीं दिखते।'
        : 'Fine airborne particles with a diameter of 2.5 micrometres or smaller—much thinner than a human hair.',
      sources: isHi
        ? 'वाहन धुआँ, लकड़ी/कचरा जलाना, खाना पकाने का धुआँ, बिजली संयंत्र और औद्योगिक उत्सर्जन।'
        : 'Vehicle exhaust, smoke, fuel burning, cooking fumes, and industrial emissions.',
      whyCare: isHi
        ? 'बहुत छोटे होने के कारण ये फेफड़ों की गहराई तक जा सकते हैं और रक्तप्रवाह में प्रवेश कर सकते हैं।'
        : 'Because they are so small, they can travel deep into the lungs and may enter the bloodstream.',
      whatToDo: isHi
        ? 'बाहरी पीक समय में खिड़कियां बंद रखें, खाना बनाते समय एग्जॉस्ट चलाएं, धूपबत्ती से बचें और बाहर फिट N95/KN95 मास्क पहनें।'
        : 'Limit outdoor exertion during peaks, run kitchen exhaust while cooking, avoid indoor smoke, and use a well-fitted N95/KN95 outdoors if needed.',
      readingGuide: isHi
        ? `${readingText} µg/m³ का अर्थ प्रति घन मीटर हवा में कणों का द्रव्यमान है।`
        : `${readingText} µg/m³ measures the mass of particles per cubic metre of air.`,
    },
    pm10: {
      name: isHi ? 'धूल कण (PM10)' : 'Coarse particles (PM10)',
      short: 'PM10',
      whatIsIt: isHi
        ? '10 माइक्रोमीटर या उससे छोटे सांस लेने योग्य कण, जिनमें PM2.5 और मोटी धूल दोनों शामिल हैं।'
        : 'Inhalable particles with a diameter of 10 micrometres or smaller, including dust and finer particles.',
      sources: isHi
        ? 'सड़क की धूल, निर्माण कार्य, कच्चे रास्ते, परागकण और हवा से उड़ती मिट्टी।'
        : 'Road dust, construction dust, unpaved surfaces, pollen, and windblown soil.',
      whyCare: isHi
        ? 'ये नाक, गले और श्वसन तंत्र में प्रवेश कर आंखों व फेफड़ों में जलन पैदा कर सकते हैं।'
        : 'They can enter the respiratory system, irritate airways, and affect the lungs.',
      whatToDo: isHi
        ? 'धूल भरे निर्माण क्षेत्रों से दूर रहें, सूखी झाड़ू की जगह गीला पोंछा लगाएं और हवा चलने पर खिड़कियां बंद रखें।'
        : 'Avoid dusty construction corridors, wet-mop instead of dry sweeping, and close windows during dusty winds.',
      readingGuide: isHi
        ? `${readingText} "10" कण के आकार (माइक्रोमीटर) को दर्शाता है, प्रदूषण की मात्रा को नहीं।`
        : `${readingText} The "10" refers to particle diameter in micrometres, not the amount of pollution.`,
    },
    o3: {
      name: isHi ? 'ज़मीनी ओज़ोन (O₃)' : 'Ground-level Ozone (O₃)',
      short: 'O₃',
      whatIsIt: isHi
        ? 'ज़मीनी स्तर पर बनने वाली गैस, जो धूप में अन्य प्रदूषकों की रासायनिक क्रिया से बनती है (यह ऊपरी सुरक्षात्मक ओज़ोन परत से अलग है)।'
        : 'A ground-level gas formed by chemical reactions between other pollutants in sunlight—different from the protective upper-atmosphere ozone layer.',
      sources: isHi
        ? 'वाहन और औद्योगिक उत्सर्जन के साथ तेज धूप और गर्मी की रासायनिक प्रतिक्रिया।'
        : 'Formed outdoors when emissions from vehicles and industry react in strong sunlight.',
      whyCare: isHi
        ? 'यह फेफड़ों की परत में जलन पैदा कर सकती है और सांस लेने में असुविधा बढ़ा सकती है।'
        : 'It can irritate the lungs and airways, especially during afternoon outdoor exercise.',
      whatToDo: isHi
        ? 'तेज धूप वाली दोपहर में भारी बाहरी व्यायाम कम करें और छायादार/कम ट्रैफिक समय में बाहर निकलें।'
        : 'Shift vigorous outdoor workouts away from sunny afternoon peaks when ozone often rises.',
      readingGuide: isHi
        ? `${readingText} ध्यान दें कि धूप वाले दिनों में दोपहर के समय ओज़ोन बढ़ सकता है।`
        : `${readingText} Note that ground-level ozone often peaks on sunny afternoons.`,
    },
    no2: {
      name: isHi ? 'नाइट्रोजन डाइऑक्साइड (NO₂)' : 'Nitrogen dioxide (NO₂)',
      short: 'NO₂',
      whatIsIt: isHi
        ? 'ईंधन जलने से निकलने वाली एक तीखी गैस, जो मुख्य रूप से शहर के ट्रैफिक के पास अधिक मिलती है।'
        : 'A reactive gas produced mainly by burning fossil fuels in engines and power plants.',
      sources: isHi
        ? 'डीजल/पेट्रोल वाहन, ट्रैफिक जाम, बिजली उत्पादन, औद्योगिक भट्टियां और बिना एग्जॉस्ट के गैस चूल्हे।'
        : 'Vehicles, congested roadways, power generation, industrial activity, and unvented gas cooking.',
      whyCare: isHi
        ? 'यह श्वसन मार्ग में जलन पैदा कर सकती है और संवेदनशील लोगों में सांस की तकलीफ बढ़ा सकती है।'
        : 'It can irritate airways and affect respiratory health, particularly near busy roads.',
      whatToDo: isHi
        ? 'व्यस्त चौराहों के पास पैदल चलने/प्रतीक्षा से बचें और गैस चूल्हा चलाते समय रसोई में सुरक्षित वेंटिलेशन रखें।'
        : 'Avoid walking or waiting beside heavy traffic, and keep safe ventilation when cooking with gas.',
      readingGuide: isHi
        ? `${readingText} व्यस्त सड़कों के ठीक किनारे इसका स्तर क्षेत्रीय मॉडल से अधिक हो सकता है।`
        : `${readingText} Roadside levels beside heavy traffic can be higher than area-wide model estimates.`,
    },
    co: {
      name: isHi ? 'कार्बन मोनोऑक्साइड (CO)' : 'Carbon monoxide (CO)',
      short: 'CO',
      whatIsIt: isHi
        ? 'रंगहीन, गंधहीन और जहरीली गैस जो ईंधन के अधूरे दहन से बनती है।'
        : 'A colourless, odourless, and poisonous gas produced by incomplete fuel combustion.',
      sources: isHi
        ? 'बंद कमरे में कोयला/लकड़ी/गैस चूल्हा, जेनरेटर, हीटर और वाहन का धुआँ।'
        : 'Wood/charcoal/gas stoves, generators, heaters, and vehicle exhaust—especially dangerous in enclosed spaces.',
      whyCare: isHi
        ? 'यह शरीर में ऑक्सीजन ले जाने की क्षमता कम करती है और घर के अंदर बहुत खतरनाक हो सकती है।'
        : 'It reduces oxygen delivery in the body and can be particularly dangerous indoors.',
      whatToDo: isHi
        ? 'ईंधन जलाते समय कमरा कभी सील न करें, बाहर निकलने वाला एग्जॉस्ट उपयोग करें। ध्यान रखें: HEPA फ़िल्टर CO नहीं हटाते।'
        : 'Never seal a room during fuel combustion and use outdoor-venting exhaust. Important: HEPA purifiers do NOT remove CO.',
      readingGuide: isHi
        ? `${readingText} (Open-Meteo µg/m³ से mg/m³ में परिवर्तित)। यह बाहरी मॉडल है, घर के अंदर की CO रीडिंग नहीं।`
        : `${readingText} (Converted from Open-Meteo µg/m³ to mg/m³). This is an outdoor model estimate, not an indoor CO detector.`,
    },
    so2: {
      name: isHi ? 'सल्फर डाइऑक्साइड (SO₂)' : 'Sulphur dioxide (SO₂)',
      short: 'SO₂',
      whatIsIt: isHi
        ? 'तेज़ गंध वाली गैस जो सल्फर युक्त ईंधन (जैसे कोयला या भारी तेल) जलाने से निकलती है।'
        : 'A sharp-smelling gas released when sulphur-containing fuels are burned.',
      sources: isHi
        ? 'कोयला आधारित बिजली संयंत्र, औद्योगिक प्रक्रियाएं और भारी डीज़ल/ईंधन दहन।'
        : 'Coal-fired power plants, industrial boilers, metal smelting, and heavy fuel burning.',
      whyCare: isHi
        ? 'यह नाक, गले और फेफड़ों के श्वसन मार्ग में जलन पैदा कर सकती है।'
        : 'It can irritate the eyes, nose, throat, and respiratory system.',
      whatToDo: isHi
        ? 'औद्योगिक धुएँ वाले इलाकों से दूर रहें और बाहरी धुंध बढ़ने पर घर के लिविंग रूम की खिड़कियां बंद रखें।'
        : 'Limit time near industrial emission plumes and keep living-area windows closed during outdoor pollution spikes.',
      readingGuide: isHi
        ? `${readingText} ${Number.isFinite(aqi) ? `वर्तमान मॉडल US AQI ${aqi} है।` : ''}`
        : `${readingText} ${Number.isFinite(aqi) ? `Current modelled US AQI is ${aqi}.` : ''}`,
    },
  }

  return data[id] || data.pm25
}

export function getNumbersGuide(language) {
  const isHi = language === 'hi'
  return {
    title: isHi ? 'अपने वायु-गुणवत्ता नंबरों को समझें' : 'Understanding your air-quality numbers',
    items: [
      {
        term: 'US AQI',
        desc: isHi
          ? 'यह समग्र वायु गुणवत्ता और स्वास्थ्य चिंता बताने वाला सूचकांक (Index) है—यह किसी एक प्रदूषक की मात्रा नहीं है।'
          : 'An index used to communicate overall air quality and health concern—it is not a pollutant concentration.',
      },
      {
        term: 'µg/m³',
        desc: isHi
          ? 'माइक्रोग्राम प्रति घन मीटर—यह बताता है कि 1 घन मीटर हवा में किसी प्रदूषक का कितना वजन (द्रव्यमान) है।'
          : 'Micrograms per cubic metre—describes the mass of a pollutant inside one cubic metre of air.',
      },
      {
        term: 'PM2.5 / PM10',
        desc: isHi
          ? 'इसमें "2.5" और "10" कणों के आकार (माइक्रोमीटर में व्यास) को बताते हैं, प्रदूषण की संख्या या मात्रा को नहीं।'
          : 'The numbers 2.5 and 10 refer to particle diameter in micrometres, not the quantity of pollution.',
      },
      {
        term: isHi ? 'प्रदूषक सांद्रता (Concentration)' : 'Pollutant concentration',
        desc: isHi
          ? 'प्रत्येक कार्ड पर दिखने वाला अलग-अलग प्रदूषक का मान (जैसे PM2.5, PM10, O₃, NO₂, CO, SO₂)।'
          : 'The individual pollutant value displayed on each card.',
      },
    ],
    example: isHi
      ? 'उदाहरण: "PM2.5 = 144 µg/m³" का अर्थ है कि मॉडल प्रति घन मीटर हवा में 144 माइक्रोग्राम PM2.5 कणों का अनुमान लगाता है। (यह केवल इकाई समझने का उदाहरण है, कोई स्वास्थ्य सीमा नहीं। कार्ड पर दिखने वाले "कम / सामान्य / उच्च" बैज केवल सूचनात्मक सांद्रता स्तर हैं, आधिकारिक CPCB या US AQI श्रेणियां नहीं।)'
      : 'Example: "PM2.5 = 144 µg/m³" means the model estimates 144 micrograms of PM2.5 particles in each cubic metre of air. (This is an example to explain the unit, not a health threshold. Pollutant card badges are informational concentration tiers, not official CPCB or US AQI categories.)',
  }
}

export function getAirQuality101Topics({ aqi, pm25, language }) {
  const isHi = language === 'hi'
  const aqiText = Number.isFinite(aqi)
    ? (isHi ? `अभी का मॉडल US AQI ${aqi} है।` : `Current modelled US AQI here is ${aqi}.`)
    : (isHi ? 'अभी वर्तमान AQI डेटा उपलब्ध नहीं है।' : 'Current AQI data is currently unavailable.')
  const pmText = Number.isFinite(pm25)
    ? (isHi ? `अभी मॉडल अनुमानित PM2.5 ${pm25} µg/m³ है।` : `Current modelled PM2.5 here is ${pm25} µg/m³.`)
    : (isHi ? 'अभी वर्तमान PM2.5 रीडिंग उपलब्ध नहीं है।' : 'Current PM2.5 reading is unavailable.')

  return [
    {
      id: 'what-is-pollution',
      heading: isHi ? 'A. वायु प्रदूषण क्या है?' : 'A. What is air pollution?',
      summary: isHi ? 'हवा में हानिकारक कण और गैसें कैसे मिलती हैं' : 'How harmful particles and gases enter the air we breathe',
      points: isHi ? [
        'वायु प्रदूषण तब होता है जब हवा में सूक्ष्म कण, धुआँ या गैसें इतनी मात्रा में मिल जाएं कि वे स्वास्थ्य को प्रभावित कर सकें।',
        'शहरों में इसके मुख्य स्रोत वाहन, निर्माण धूल, खाना पकाने/कचरे का धुआँ, कारखाने और मौसम (ठहरी हवा) हैं।',
        'यह सिर्फ बाहर नहीं, बल्कि खाना पकाने या धूपबत्ती से घर के अंदर भी बन सकता है।',
      ] : [
        'Air pollution is a mix of tiny particles and gases in the air that can affect human health and comfort.',
        'Common drivers include traffic exhaust, road/construction dust, fuel burning, industry, and stagnant weather.',
        'It affects daily life outdoors (commutes, play) and indoors (cooking smoke, dust, and outdoor smog entering rooms).',
      ],
    },
    {
      id: 'understanding-aqi',
      heading: isHi ? 'B. AQI को समझना' : 'B. Understanding AQI',
      summary: isHi ? 'US AQI क्या मापता है और बड़ा नंबर क्या दर्शाता है' : 'What US AQI measures and why higher numbers mean greater concern',
      points: isHi ? [
        `US AQI एक सरल पैमाना (0–500+) है जो बताता है कि हवा कितनी साफ या अस्वस्थ है। ${aqiText}`,
        'नंबर जितना अधिक होगा, आम लोगों और संवेदनशील समूहों के लिए स्वास्थ्य चिंता उतनी ही अधिक मानी जाती है।',
        'AirWise AI अभी Open-Meteo CAMS का मॉडल आधारित US AQI दिखाता है—यह भारत के आधिकारिक CPCB स्टेशन का प्रत्यक्ष माप नहीं है।',
      ] : [
        `US AQI is a standardized scale (0–500+) that translates complex pollutant readings into health-concern levels. ${aqiText}`,
        'Higher AQI values generally indicate greater potential health concern and a stronger reason to reduce exposure.',
        'AirWise AI currently shows Open-Meteo CAMS modelled US AQI estimates—not direct CPCB ground-station measurements.',
      ],
    },
    {
      id: 'meet-pollutants',
      heading: isHi ? 'C. प्रदूषकों से परिचय' : 'C. Meet the pollutants',
      summary: isHi ? 'PM2.5, PM10, O₃, NO₂, CO और SO₂ सरल भाषा में' : 'PM2.5, PM10, O₃, NO₂, CO, and SO₂ in plain language',
      points: isHi ? [
        `PM2.5 (धुएँ/वाहन के बहुत सूक्ष्म कण) और PM10 (सड़क/निर्माण की धूल) फेफड़ों में जा सकते हैं। ${pmText}`,
        'O₃ (धूप में बनने वाली ज़मीनी ओज़ोन) और NO₂ (ट्रैफिक/ईंधन गैस) श्वसन मार्ग में जलन पैदा कर सकते हैं।',
        'CO (अधूरे दहन की जहरीली गैस, बंद कमरों में खतरनाक) और SO₂ (सल्फर ईंधन/उद्योग की गैस) अलग-अलग सावधानियां मांगते हैं।',
      ] : [
        `PM2.5 (fine combustion/smoke particles) and PM10 (road/construction dust) are inhalable particles. ${pmText}`,
        'O₃ (sunlight-formed ground-level ozone) and NO₂ (traffic and fuel-combustion gas) can irritate airways.',
        'CO (odourless toxic gas from incomplete burning) and SO₂ (from sulphur-rich fuels) require source control and safe ventilation.',
      ],
    },
    {
      id: 'indoor-vs-outdoor',
      heading: isHi ? 'D. घर के अंदर बनाम बाहर का प्रदूषण' : 'D. Indoor versus outdoor air pollution',
      summary: isHi ? 'बाहरी धुंध और रसोई/घर के स्रोत एक साथ कैसे असर करते हैं' : 'How outdoor smog enters homes and how indoor sources add up',
      points: isHi ? [
        'बाहरी प्रदूषित हवा खुली खिड़कियों, दरवाज़ों और दरारों से घर के अंदर आ सकती है।',
        'लेकिन घर के अंदर खाना पकाना (गैस/लकड़ी), धूपबत्ती, मोमबत्ती और धूम्रपान भी सीधे PM2.5 व CO बढ़ाते हैं।',
        'इसलिए बाहरी मॉडल रीडिंग को कभी घर के अंदर की मापी गई हवा न मानें—खाना बनाते समय सुरक्षित रसोई वेंटिलेशन हमेशा ज़रूरी है।',
      ] : [
        'Outdoor pollution can enter homes through open windows, doors, and frame gaps.',
        'Indoor activities—especially fuel-burning cooking, incense, candles, and smoking—add particles and gases directly inside.',
        'Never treat outdoor modelled readings as indoor measurements, and never seal a room while gas or solid-fuel cooking is happening.',
      ],
    },
    {
      id: 'protecting-family',
      heading: isHi ? 'E. परिवार की सुरक्षा कैसे करें' : 'E. Protecting your family',
      summary: isHi ? 'बच्चों, बुजुर्गों और संवेदनशील लोगों के लिए किफायती कदम' : 'Practical, low-cost everyday steps for every household member',
      points: isHi ? [
        'बच्चे: अधिक AQI में भारी दौड़-भाग/खेल घर के अंदर करें और स्कूल यात्रा में बंद वाहन चुनें।',
        'बुजुर्ग और संवेदनशील लोग: जरूरी बाहर जाना कम रखें, आराम का कमरा धुआँ-मुक्त रखें और सांस में तकलीफ होने पर डॉक्टर से मिलें।',
        'सभी परिवार: धूपबत्ती/धुआँ बंद करें, गीला पोंछा लगाएं, खाना पकाते समय बाहर जाने वाला एग्जॉस्ट चलाएं और बाहर फिट N95 मास्क उपयोग करें।',
      ] : [
        'Children: Move vigorous outdoor play indoors during elevated AQI and prefer enclosed school transit.',
        'Older adults & sensitive individuals: Pace exertion, keep resting rooms smoke-free, and seek medical advice for symptoms.',
        'General households: Stop indoor incense/smoke, wet-mop instead of dry sweeping, vent cooking smoke safely, and use fitted N95 masks outdoors when needed.',
      ],
    },
    {
      id: 'common-myths',
      heading: isHi ? 'F. वायु गुणवत्ता से जुड़े आम भ्रम' : 'F. Common air-quality myths',
      summary: isHi ? '4 आम गलतफहमियां और उनकी सच्चाई' : 'Four common misunderstandings corrected',
      points: isHi ? [
        'भ्रम: "HEPA प्यूरीफायर हर प्रदूषक हटा देता है।" — सच: HEPA सूक्ष्म कण पकड़ता है, लेकिन कार्बन मोनोऑक्साइड (CO) जैसी गैसें नहीं हटाता।',
        'भ्रम: "सारी खिड़कियां बंद रखना हमेशा सबसे सुरक्षित है।" — सच: गैस या खुली आग से खाना बनाते समय कमरा सील करने से CO जमा होने का खतरा रहता है।',
        'भ्रम: "बाहर AQI अच्छा है तो घर के अंदर भी हवा साफ होगी।" — सच: रसोई का धुआँ, धूपबत्ती और धूल बाहर अच्छी हवा होने पर भी घर की हवा खराब कर सकते हैं।',
        'भ्रम: "AQI और PM2.5 एक ही चीज़ हैं।" — सच: AQI एक सूचकांक है, जबकि PM2.5 µg/m³ में मापी जाने वाली कण सांद्रता है।',
      ] : [
        'Myth: "A HEPA purifier removes every pollutant." — Fact: HEPA filters capture particles, not carbon monoxide (CO) or cooking gases.',
        'Myth: "Closing every window is always safest." — Fact: Sealing a room during gas or solid-fuel combustion traps dangerous CO and smoke.',
        'Myth: "Good outdoor AQI guarantees good indoor air." — Fact: Cooking smoke, incense, and dust can still pollute indoor air.',
        'Myth: "AQI and PM2.5 are the same thing." — Fact: US AQI is a health-concern index; PM2.5 is a particle concentration in µg/m³.',
      ],
    },
  ]
}
