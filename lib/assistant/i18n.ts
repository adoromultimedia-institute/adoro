/**
 * Adoro AI multilingual support —
 * English, Tamil, Hindi, Malayalam, Telugu, Kannada.
 * RAG knowledge stays in English; replies / UI / voice follow `AssistantLang`.
 */

export const ASSISTANT_LANGS = ["en", "ta", "hi", "ml", "te", "kn"] as const;
export type AssistantLang = (typeof ASSISTANT_LANGS)[number];

export type LangMeta = {
  code: AssistantLang;
  label: string;
  nativeLabel: string;
  /** BCP-47 for SpeechRecognition + speechSynthesis */
  speechLocale: string;
  geminiName: string;
  /** Short spoken note when falling back to English RAG facts. */
  ragVoiceNote: string;
};

export const LANG_META: Record<AssistantLang, LangMeta> = {
  en: {
    code: "en",
    label: "English",
    nativeLabel: "English",
    speechLocale: "en-IN",
    geminiName: "English",
    ragVoiceNote: "",
  },
  ta: {
    code: "ta",
    label: "Tamil",
    nativeLabel: "தமிழ்",
    speechLocale: "ta-IN",
    geminiName: "Tamil (தமிழ்)",
    ragVoiceNote: "தகவல் ஆங்கிலத்தில் உள்ளது.",
  },
  hi: {
    code: "hi",
    label: "Hindi",
    nativeLabel: "हिन्दी",
    speechLocale: "hi-IN",
    geminiName: "Hindi (हिन्दी)",
    ragVoiceNote: "जानकारी अंग्रेज़ी में है.",
  },
  ml: {
    code: "ml",
    label: "Malayalam",
    nativeLabel: "മലയാളം",
    speechLocale: "ml-IN",
    geminiName: "Malayalam (മലയാളം)",
    ragVoiceNote: "വിവരങ്ങൾ ഇംഗ്ലീഷിലാണ്.",
  },
  te: {
    code: "te",
    label: "Telugu",
    nativeLabel: "తెలుగు",
    speechLocale: "te-IN",
    geminiName: "Telugu (తెలుగు)",
    ragVoiceNote: "సమాచారం ఆంగ్లంలో ఉంది.",
  },
  kn: {
    code: "kn",
    label: "Kannada",
    nativeLabel: "ಕನ್ನಡ",
    speechLocale: "kn-IN",
    geminiName: "Kannada (ಕನ್ನಡ)",
    ragVoiceNote: "ಮಾಹಿತಿ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿದೆ.",
  },
};

export function isAssistantLang(value: unknown): value is AssistantLang {
  return (
    value === "en" ||
    value === "ta" ||
    value === "hi" ||
    value === "ml" ||
    value === "te" ||
    value === "kn"
  );
}

export function isAutoLang(value: unknown): boolean {
  return value === "auto";
}

/** Detect script when the visitor did not pick a language explicitly. */
export function detectLangFromScript(text: string): AssistantLang | null {
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta"; // Tamil
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml"; // Malayalam
  if (/[\u0C00-\u0C7F]/.test(text)) return "te"; // Telugu
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn"; // Kannada
  if (/[\u0900-\u097F]/.test(text)) return "hi"; // Devanagari / Hindi
  return null;
}

/**
 * Detect language from native script or common romanized speech/STT output.
 * Voice Auto path: Chrome often returns Latin letters even for Indian speech
 * when the mic locale is still en-IN — these heuristics cover that case.
 *
 * Scoring: strong tokens (greetings / question words) weigh 2; weak glue
 * words (hai, undi…) weigh 1 so a lone weak hit does not steal English.
 */
export function detectLangFromText(text: string): AssistantLang | null {
  const script = detectLangFromScript(text);
  if (script) return script;

  const t = text.toLowerCase();

  type Bucket = {
    lang: AssistantLang;
    strong: RegExp;
    weak: RegExp;
  };

  const buckets: Bucket[] = [
    {
      lang: "ta",
      strong:
        /\b(vanakkam|vanakam|epdi|eppadi|enga|yenga|yenna|enna|irukka|irukku|sollunga|sollu|nandri|nandi|padippu|padikka|serkal|serkka|vilaasam|kotpadam)\b/gi,
      weak: /\b(illa|illai|aama|aamaa|romba|konjam|seri|sari)\b/gi,
    },
    {
      lang: "hi",
      strong:
        /\b(namaste|namaskar|kaise|kaisa|kahan|kahaan|kya|kyun|chahiye|dhanyavad|kripya|mujhe|aapko|batao|batayiye|kitna|kab)\b/gi,
      weak: /\b(hai|hain|hoga|karo|karna|bahut|acha|accha)\b/gi,
    },
    {
      lang: "ml",
      strong:
        /\b(namaskaram|entha|enthu|evide|parayu|nanni|kurichu|aano|vendo|vendi|padikkuka)\b/gi,
      weak: /\b(undu|alle|aanu|illa|sheri)\b/gi,
    },
    {
      lang: "te",
      strong:
        /\b(namaskaram|enti|ela|ekkada|cheppu|cheppandi|dhanyavadalu|meeru|kavali|elaundi|undi?\s*ka)\b/gi,
      weak: /\b(undi|ledu|avunu|sare|baga)\b/gi,
    },
    {
      lang: "kn",
      strong:
        /\b(namaskara|enu|hege|elli|heli|dhanyavada|neevu|beku|yelli|hegiriri)\b/gi,
      weak: /\b(ide|illa|sari|chennagide|hoguttade)\b/gi,
    },
  ];

  let best: { lang: AssistantLang; score: number } | null = null;
  for (const row of buckets) {
    const strongHits = t.match(row.strong);
    const weakHits = t.match(row.weak);
    const score =
      (strongHits ? strongHits.length * 2 : 0) +
      (weakHits ? weakHits.length : 0);
    // Need at least one strong token, or 2+ weak tokens.
    if (score < 2 && !(strongHits && strongHits.length > 0)) continue;
    if (!best || score > best.score) best = { lang: row.lang, score };
  }

  return best ? best.lang : null;
}

export function resolveLang(
  requested: unknown,
  message: string,
): AssistantLang {
  if (isAssistantLang(requested)) return requested;
  // "auto" / missing → analyze the visitor message (script, then romanized).
  return detectLangFromText(message) || "en";
}

/**
 * Map common regional course questions into English tokens so the
 * English knowledge base still retrieves useful chunks.
 */
const QUERY_EXPANSIONS: Array<{ re: RegExp; en: string }> = [
  {
    re: /பாடம்|படிப்பு|கோர்ஸ்|कोर्स|पाठ्यक्रम|कोर्सेस|കോഴ്‌സ്|കോഴ്സ്|పాఠ్య|కోర్సు|ಕೋರ್ಸ್|ಕೋರ್ಸು/i,
    en: "courses",
  },
  {
    re: /சேர்க்கை|சேர|प्रवेश|एडमिशन|आवेदन|പ്രവേശനം|అడ్మిషన్|ప్రవేశం|ಪ್ರವೇಶ|ಅಡ್ಮಿಷನ್/i,
    en: "admissions apply",
  },
  { re: /கட்டணம்|फीस|शुल्क|ഫീസ്|ఫీజు|ಶುಲ್ಕ|ಫೀಸ್/i, en: "fees" },
  {
    re: /நேரம்|மணி|समय|खुलने|സമയം|సమయం|ಸಮಯ|ತೆರೆಯುವ/i,
    en: "opening hours",
  },
  {
    re: /கோயம்புத்தூர்|गांधीपुरम|कोयंबटूर|കോയമ്പത്തൂർ|కోయంబత్తూరు|ಕೊಯಂಬತ್ತೂರು/i,
    en: "coimbatore gandhipuram campus",
  },
  {
    re: /பெங்களூர்|बैंगलोर|जयानगर|ബെംഗളൂരു|బెంగళూరు|ಬೆಂಗಳೂರು/i,
    en: "bangalore jayanagar campus",
  },
  { re: /ஆன்லைன்|ऑनलाइन|ഓൺലൈൻ|ఆన్‌లైన్|ಆನ್‌ಲೈನ್/i, en: "online classes" },
  {
    re: /வேலை|प्लेसमेंट|नौकरी|പ്ലേസ്‌മെന്റ്|ప్లేస్‌మెంట్|ಪ್ಲೇಸ್‌ಮೆಂಟ್/i,
    en: "placement jobs",
  },
  { re: /தொடர்பு|संपर्क|फोन|ബന്ധപ്പെടുക|సంప్రదించండి|ಸಂಪರ್ಕ/i, en: "contact phone" },
  {
    re: /அனிமேஷன்|एनिमेशन|അനിമേഷൻ|యానిమేషన్|ಅನಿಮೇಷನ್|3டி|3डी|3ഡി|3డి|3ಡಿ/i,
    en: "3d animation",
  },
  {
    re: /வடிவமைப்பு|डिज़ाइन|यूआई|यूएक्स|ഡിസൈൻ|డిజైన్|ವಿನ್ಯಾಸ|ui\s*ux/i,
    en: "ui ux design",
  },
  { re: /வரைகலை|ग्राफिक|ഗ്രാഫിക്|గ్రాఫిక్|ಗ್ರಾಫಿಕ್/i, en: "graphic design" },
  { re: /வலை|वेब|വെബ്|వెబ్|ವೆಬ್/i, en: "web design fullstack" },
  {
    re: /சான்றிதழ்|प्रमाणपत्र|സർട്ടിഫിക്കറ്റ്|సర్టిఫికేట్|ಪ್ರಮಾಣಪತ್ರ/i,
    en: "certificate verification",
  },
  {
    re: /விசாரணை|पूछताछ|enquiry|അന്വേഷണം|విచారణ|ವಿಚಾರಣೆ/i,
    en: "enquiry counselling",
  },
];

/** Build an English-oriented search string for RAG retrieval. */
export function expandQueryForRag(message: string, lang: AssistantLang): string {
  const extras: string[] = [];
  for (const row of QUERY_EXPANSIONS) {
    if (row.re.test(message)) extras.push(row.en);
  }
  if (lang === "en" && !extras.length) return message;
  return [message, ...extras].join(" ").trim();
}

type UiBundle = {
  welcome: string;
  welcomeVoice: string;
  afterIntro: string;
  placeholder: string;
  statusReady: string;
  statusGeminiReady: string;
  statusThinking: string;
  statusRetrieving: string;
  statusListening: string;
  statusSpeaking: string;
  statusMicOff: string;
  statusVoiceOn: string;
  statusVoiceOff: string;
  statusNoSpeech: string;
  statusMicBlocked: string;
  statusError: string;
  connectionError: string;
  connectionVoice: string;
  you: string;
  assistant: string;
  suggestions: string[];
  greeting: string;
  greetingVoice: string;
  thanks: string;
  thanksVoice: string;
  empty: string;
  emptyVoice: string;
  enquiry: string;
  enquiryVoice: string;
  fallback: (q: string) => string;
  fallbackVoice: string;
  ragPreface: string;
};

const UI: Record<AssistantLang, UiBundle> = {
  en: {
    welcome:
      "Hi! I’m Adoro AI. Ask about courses, admissions, campuses, or tap the mic to talk.",
    welcomeVoice: "Hi! I’m Adoro AI. Ask about courses, admissions, or campuses.",
    afterIntro: "Ask me about courses, admissions, campuses, or fees counselling.",
    placeholder: "Ask about courses, admissions, campuses…",
    statusReady: "Adoro AI · ready",
    statusGeminiReady: "Adoro AI voice ready · Gemini on",
    statusThinking: "Adoro AI thinking…",
    statusRetrieving: "Adoro AI retrieving…",
    statusListening: "Listening… speak now",
    statusSpeaking: "Adoro AI speaking…",
    statusMicOff: "Mic off",
    statusVoiceOn: "Voice on",
    statusVoiceOff: "Voice off",
    statusNoSpeech: "No speech heard — tap mic again.",
    statusMicBlocked: "Microphone permission blocked.",
    statusError: "I couldn’t reach the assistant just now. Please try again, or call 0422-4370439.",
    connectionError:
      "I couldn’t reach the assistant just now. Please try again, or call 0422-4370439.",
    connectionVoice:
      "I could not reach the assistant just now. Please try again, or call admissions.",
    you: "You",
    assistant: "Adoro AI",
    suggestions: [
      "What courses do you offer?",
      "How do I apply for admissions?",
      "Where is the Coimbatore campus?",
      "Tell me about 3D Animation",
      "What are your opening hours?",
      "How does placement work?",
    ],
    greeting:
      "Hello! I’m Adoro AI — your course & admissions voice guide.\n\nAsk in text or tap the mic. I can help with courses, admissions, campuses, hours, placement, certificates, and careers.",
    greetingVoice:
      "Hello! I’m Adoro AI. Ask about courses, admissions, campuses, hours, or placement.",
    thanks: "You’re welcome! Ask anytime about courses or campuses.",
    thanksVoice: "You’re welcome. Ask anytime about courses or campuses.",
    empty:
      "Hi — I’m Adoro AI. Ask about courses, admissions, campuses, fees counselling, placement, or hours.",
    emptyVoice: "Hi, I’m Adoro AI. Ask about courses, admissions, campuses, or hours.",
    enquiry:
      "Start a course enquiry online or call admissions for free counselling. Share your name, preferred course, and campus (Coimbatore, Bangalore, or Online).",
    enquiryVoice:
      "You can enquire online or call admissions for free counselling. Share your name, course, and campus.",
    fallback: (q) =>
      `I didn’t find an exact match for “${q}”. Ask about a course (Maya, UI/UX, Full-Stack), a campus (Coimbatore / Bangalore), admissions, hours, or placement.`,
    fallbackVoice:
      "I didn’t find an exact match. Try asking about a course, campus, admissions, hours, or placement.",
    ragPreface: "",
  },
  ta: {
    welcome:
      "வணக்கம்! நான் Adoro AI. பாடங்கள், சேர்க்கை, வளாகங்கள் பற்றி கேளுங்கள் — அல்லது மைக்-ஐ தொட்டு பேசுங்கள்.",
    welcomeVoice:
      "வணக்கம்! நான் Adoro AI. பாடங்கள், சேர்க்கை அல்லது வளாகங்கள் பற்றி கேளுங்கள்.",
    afterIntro: "பாடங்கள், சேர்க்கை, வளாகங்கள் அல்லது கட்டண ஆலோசனை பற்றி கேளுங்கள்.",
    placeholder: "பாடங்கள், சேர்க்கை, வளாகங்கள் பற்றி கேளுங்கள்…",
    statusReady: "Adoro AI · தயார்",
    statusGeminiReady: "Adoro AI குரல் தயார் · Gemini இயக்கம்",
    statusThinking: "Adoro AI யோசிக்கிறது…",
    statusRetrieving: "Adoro AI தேடுகிறது…",
    statusListening: "கேட்கிறேன்… இப்போது பேசுங்கள்",
    statusSpeaking: "Adoro AI பேசுகிறது…",
    statusMicOff: "மைக் ஆஃப்",
    statusVoiceOn: "குரல் ஆன்",
    statusVoiceOff: "குரல் ஆஃப்",
    statusNoSpeech: "பேச்சு கேட்கவில்லை — மீண்டும் மைக் தொடுங்கள்.",
    statusMicBlocked: "மைக்ரோஃபோன் அனுமதி தடுக்கப்பட்டது.",
    statusError: "இப்போது இணைக்க முடியவில்லை. மீண்டும் முயலவும் அல்லது 0422-4370439 அழைக்கவும்.",
    connectionError:
      "இப்போது இணைக்க முடியவில்லை. மீண்டும் முயலவும் அல்லது 0422-4370439 அழைக்கவும்.",
    connectionVoice:
      "இப்போது உதவியை அடைய முடியவில்லை. மீண்டும் முயலவும் அல்லது சேர்க்கையை அழைக்கவும்.",
    you: "நீங்கள்",
    assistant: "Adoro AI",
    suggestions: [
      "என்ன பாடங்கள் உள்ளன?",
      "சேர்க்கைக்கு எப்படி விண்ணப்பிப்பது?",
      "கோயம்புத்தூர் வளாகம் எங்கே?",
      "3D அனிமேஷன் பற்றி சொல்லுங்கள்",
      "திறக்கும் நேரம் என்ன?",
      "பிளேஸ்மென்ட் எப்படி?",
    ],
    greeting:
      "வணக்கம்! நான் Adoro AI — உங்கள் பாடம் & சேர்க்கை குரல் வழிகாட்டி.\n\nஉரை அல்லது மைக் மூலம் கேளுங்கள். பாடங்கள், சேர்க்கை, வளாகங்கள், நேரம், பிளேஸ்மென்ட், சான்றிதழ் ஆகியவற்றில் உதவ முடியும்.",
    greetingVoice:
      "வணக்கம்! நான் Adoro AI. பாடங்கள், சேர்க்கை, வளாகங்கள் அல்லது நேரம் பற்றி கேளுங்கள்.",
    thanks: "வரவேற்கிறோம்! பாடங்கள் அல்லது வளாகங்கள் பற்றி எப்போதும் கேளுங்கள்.",
    thanksVoice: "வரவேற்கிறோம். பாடங்கள் அல்லது வளாகங்கள் பற்றி கேளுங்கள்.",
    empty:
      "வணக்கம் — நான் Adoro AI. பாடங்கள், சேர்க்கை, வளாகங்கள், கட்டண ஆலோசனை, பிளேஸ்மென்ட் அல்லது நேரம் பற்றி கேளுங்கள்.",
    emptyVoice: "வணக்கம், நான் Adoro AI. பாடங்கள் அல்லது வளாகங்கள் பற்றி கேளுங்கள்.",
    enquiry:
      "ஆன்லைனில் பாட விசாரணை தொடங்குங்கள் அல்லது இலவச ஆலோசனைக்கு சேர்க்கையை அழைக்கவும். பெயர், விருப்ப பாடம், வளாகம் (கோயம்புத்தூர், பெங்களூர் அல்லது ஆன்லைன்) பகிரவும்.",
    enquiryVoice:
      "ஆன்லைனில் விசாரிக்கலாம் அல்லது சேர்க்கையை அழைக்கலாம். பெயர், பாடம், வளாகம் சொல்லுங்கள்.",
    fallback: (q) =>
      `“${q}” க்கு சரியான பொருத்தம் கிடைக்கவில்லை. ஒரு பாடம் (Maya, UI/UX, Full-Stack), வளாகம் (கோயம்புத்தூர் / பெங்களூர்), சேர்க்கை, நேரம் அல்லது பிளேஸ்மென்ட் பற்றி கேளுங்கள்.`,
    fallbackVoice:
      "சரியான பொருத்தம் இல்லை. பாடம், வளாகம், சேர்க்கை, நேரம் அல்லது பிளேஸ்மென்ட் பற்றி கேளுங்கள்.",
    ragPreface: "கீழே உள்ள தகவல் (ஆங்கிலம்):\n\n",
  },
  hi: {
    welcome:
      "नमस्ते! मैं Adoro AI हूँ। पाठ्यक्रम, प्रवेश या कैंपस के बारे में पूछें — या माइक पर टैप करके बोलें।",
    welcomeVoice:
      "नमस्ते! मैं Adoro AI हूँ। पाठ्यक्रम, प्रवेश या कैंपस के बारे में पूछें।",
    afterIntro: "पाठ्यक्रम, प्रवेश, कैंपस या फीस सलाह के बारे में पूछें।",
    placeholder: "पाठ्यक्रम, प्रवेश, कैंपस के बारे में पूछें…",
    statusReady: "Adoro AI · तैयार",
    statusGeminiReady: "Adoro AI आवाज़ तैयार · Gemini चालू",
    statusThinking: "Adoro AI सोच रहा है…",
    statusRetrieving: "Adoro AI खोज रहा है…",
    statusListening: "सुन रहा हूँ… अब बोलें",
    statusSpeaking: "Adoro AI बोल रहा है…",
    statusMicOff: "माइक बंद",
    statusVoiceOn: "आवाज़ चालू",
    statusVoiceOff: "आवाज़ बंद",
    statusNoSpeech: "आवाज़ नहीं सुनी — फिर से माइक टैप करें।",
    statusMicBlocked: "माइक्रोफ़ोन अनुमति ब्लॉक है।",
    statusError: "अभी कनेक्ट नहीं हो सका। फिर कोशिश करें या 0422-4370439 पर कॉल करें।",
    connectionError:
      "अभी कनेक्ट नहीं हो सका। फिर कोशिश करें या 0422-4370439 पर कॉल करें।",
    connectionVoice:
      "अभी सहायक तक नहीं पहुँच सके। फिर कोशिश करें या एडमिशन को कॉल करें।",
    you: "आप",
    assistant: "Adoro AI",
    suggestions: [
      "आप कौन से कोर्स देते हैं?",
      "प्रवेश के लिए कैसे आवेदन करें?",
      "कोयंबटूर कैंपस कहाँ है?",
      "3D एनिमेशन के बारे में बताएँ",
      "खुलने का समय क्या है?",
      "प्लेसमेंट कैसे होता है?",
    ],
    greeting:
      "नमस्ते! मैं Adoro AI हूँ — आपका कोर्स और एडमिशन वॉइस गाइड।\n\nटेक्स्ट या माइक से पूछें। कोर्स, प्रवेश, कैंपस, समय, प्लेसमेंट और सर्टिफिकेट में मदद कर सकता हूँ।",
    greetingVoice:
      "नमस्ते! मैं Adoro AI हूँ। कोर्स, प्रवेश, कैंपस या समय के बारे में पूछें।",
    thanks: "आपका स्वागत है! कोर्स या कैंपस के बारे में कभी भी पूछें।",
    thanksVoice: "आपका स्वागत है। कोर्स या कैंपस के बारे में पूछें।",
    empty:
      "नमस्ते — मैं Adoro AI हूँ। कोर्स, प्रवेश, कैंपस, फीस सलाह, प्लेसमेंट या समय के बारे में पूछें।",
    emptyVoice: "नमस्ते, मैं Adoro AI हूँ। कोर्स या कैंपस के बारे में पूछें।",
    enquiry:
      "ऑनलाइन कोर्स पूछताछ शुरू करें या मुफ़्त काउंसलिंग के लिए एडमिशन को कॉल करें। अपना नाम, पसंदीदा कोर्स और कैंपस (कोयंबटूर, बैंगलोर या ऑनलाइन) बताएँ।",
    enquiryVoice:
      "ऑनलाइन पूछताछ कर सकते हैं या एडमिशन को कॉल करें। नाम, कोर्स और कैंपस बताएँ।",
    fallback: (q) =>
      `“${q}” का सटीक मिलान नहीं मिला। किसी कोर्स (Maya, UI/UX, Full-Stack), कैंपस (कोयंबटूर / बैंगलोर), प्रवेश, समय या प्लेसमेंट के बारे में पूछें।`,
    fallbackVoice:
      "सटीक मिलान नहीं मिला। कोर्स, कैंपस, प्रवेश, समय या प्लेसमेंट के बारे में पूछें।",
    ragPreface: "नीचे जानकारी (अंग्रेज़ी):\n\n",
  },
  ml: {
    welcome:
      "നമസ്കാരം! ഞാൻ Adoro AI. കോഴ്‌സുകൾ, പ്രവേശനം, കാമ്പസുകൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ — അല്ലെങ്കിൽ മൈക്ക് ടാപ്പ് ചെയ്ത് സംസാരിക്കൂ.",
    welcomeVoice:
      "നമസ്കാരം! ഞാൻ Adoro AI. കോഴ്‌സുകൾ, പ്രവേശനം അല്ലെങ്കിൽ കാമ്പസുകൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.",
    afterIntro: "കോഴ്‌സുകൾ, പ്രവേശനം, കാമ്പസുകൾ അല്ലെങ്കിൽ ഫീസ് കൗൺസലിംഗിനെക്കുറിച്ച് ചോദിക്കൂ.",
    placeholder: "കോഴ്‌സുകൾ, പ്രവേശനം, കാമ്പസുകൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ…",
    statusReady: "Adoro AI · തയ്യാർ",
    statusGeminiReady: "Adoro AI ശബ്ദം തയ്യാർ · Gemini ഓൺ",
    statusThinking: "Adoro AI ചിന്തിക്കുന്നു…",
    statusRetrieving: "Adoro AI തിരയുന്നു…",
    statusListening: "കേൾക്കുന്നു… ഇപ്പോൾ സംസാരിക്കൂ",
    statusSpeaking: "Adoro AI സംസാരിക്കുന്നു…",
    statusMicOff: "മൈക്ക് ഓഫ്",
    statusVoiceOn: "ശബ്ദം ഓൺ",
    statusVoiceOff: "ശബ്ദം ഓഫ്",
    statusNoSpeech: "സംസാരം കേട്ടില്ല — വീണ്ടും മൈക്ക് ടാപ്പ് ചെയ്യൂ.",
    statusMicBlocked: "മൈക്രോഫോൺ അനുമതി തടഞ്ഞു.",
    statusError: "ഇപ്പോൾ കണക്റ്റ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ 0422-4370439 വിളിക്കുക.",
    connectionError:
      "ഇപ്പോൾ കണക്റ്റ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ 0422-4370439 വിളിക്കുക.",
    connectionVoice:
      "ഇപ്പോൾ അസിസ്റ്റന്റിനെ എത്തിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ അഡ്മിഷനെ വിളിക്കുക.",
    you: "നിങ്ങൾ",
    assistant: "Adoro AI",
    suggestions: [
      "ഏതൊക്കെ കോഴ്‌സുകളുണ്ട്?",
      "പ്രവേശനത്തിന് എങ്ങനെ അപേക്ഷിക്കാം?",
      "കോയമ്പത്തൂർ കാമ്പസ് എവിടെയാണ്?",
      "3D അനിമേഷനെക്കുറിച്ച് പറയൂ",
      "തുറക്കുന്ന സമയം എന്താണ്?",
      "പ്ലേസ്‌മെന്റ് എങ്ങനെ?",
    ],
    greeting:
      "നമസ്കാരം! ഞാൻ Adoro AI — നിങ്ങളുടെ കോഴ്‌സ് & അഡ്മിഷൻ വോയ്‌സ് ഗൈഡ്.\n\nടെക്സ്റ്റ് അല്ലെങ്കിൽ മൈക്ക് ഉപയോഗിച്ച് ചോദിക്കൂ. കോഴ്‌സുകൾ, പ്രവേശനം, കാമ്പസുകൾ, സമയം, പ്ലേസ്‌മെന്റ്, സർട്ടിഫിക്കറ്റ് എന്നിവയിൽ സഹായിക്കാം.",
    greetingVoice:
      "നമസ്കാരം! ഞാൻ Adoro AI. കോഴ്‌സുകൾ, പ്രവേശനം, കാമ്പസുകൾ അല്ലെങ്കിൽ സമയത്തെക്കുറിച്ച് ചോദിക്കൂ.",
    thanks: "സ്വാഗതം! കോഴ്‌സുകളോ കാമ്പസുകളോ സംബന്ധിച്ച് എപ്പോഴും ചോദിക്കൂ.",
    thanksVoice: "സ്വാഗതം. കോഴ്‌സുകളോ കാമ്പസുകളോ സംബന്ധിച്ച് ചോദിക്കൂ.",
    empty:
      "നമസ്കാരം — ഞാൻ Adoro AI. കോഴ്‌സുകൾ, പ്രവേശനം, കാമ്പസുകൾ, ഫീസ് കൗൺസലിംഗ്, പ്ലേസ്‌മെന്റ് അല്ലെങ്കിൽ സമയം എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.",
    emptyVoice: "നമസ്കാരം, ഞാൻ Adoro AI. കോഴ്‌സുകളോ കാമ്പസുകളോ സംബന്ധിച്ച് ചോദിക്കൂ.",
    enquiry:
      "ഓൺലൈനിൽ കോഴ്‌സ് അന്വേഷണം ആരംഭിക്കുക അല്ലെങ്കിൽ സൗജന്യ കൗൺസലിംഗിന് അഡ്മിഷനെ വിളിക്കുക. പേര്, ഇഷ്ട കോഴ്‌സ്, കാമ്പസ് (കോയമ്പത്തൂർ, ബെംഗളൂരു അല്ലെങ്കിൽ ഓൺലൈൻ) പങ്കിടുക.",
    enquiryVoice:
      "ഓൺലൈനിൽ അന്വേഷിക്കാം അല്ലെങ്കിൽ അഡ്മിഷനെ വിളിക്കാം. പേര്, കോഴ്‌സ്, കാമ്പസ് പറയൂ.",
    fallback: (q) =>
      `“${q}” ന് കൃത്യമായ പൊരുത്തം കണ്ടെത്തിയില്ല. ഒരു കോഴ്‌സ് (Maya, UI/UX, Full-Stack), കാമ്പസ് (കോയമ്പത്തൂർ / ബെംഗളൂരു), പ്രവേശനം, സമയം അല്ലെങ്കിൽ പ്ലേസ്‌മെന്റ് എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.`,
    fallbackVoice:
      "കൃത്യമായ പൊരുത്തം ഇല്ല. കോഴ്‌സ്, കാമ്പസ്, പ്രവേശനം, സമയം അല്ലെങ്കിൽ പ്ലേസ്‌മെന്റ് ചോദിക്കൂ.",
    ragPreface: "താഴെയുള്ള വിവരങ്ങൾ (ഇംഗ്ലീഷ്):\n\n",
  },
  te: {
    welcome:
      "నమస్కారం! నేను Adoro AI. కోర్సులు, అడ్మిషన్, క్యాంపస్‌ల గురించి అడగండి — లేదా మైక్ ట్యాప్ చేసి మాట్లాడండి.",
    welcomeVoice:
      "నమస్కారం! నేను Adoro AI. కోర్సులు, అడ్మిషన్ లేదా క్యాంపస్‌ల గురించి అడగండి.",
    afterIntro: "కోర్సులు, అడ్మిషన్, క్యాంపస్‌లు లేదా ఫీజు కౌన్సెలింగ్ గురించి అడగండి.",
    placeholder: "కోర్సులు, అడ్మిషన్, క్యాంపస్‌ల గురించి అడగండి…",
    statusReady: "Adoro AI · సిద్ధం",
    statusGeminiReady: "Adoro AI వాయిస్ సిద్ధం · Gemini ఆన్",
    statusThinking: "Adoro AI ఆలోచిస్తోంది…",
    statusRetrieving: "Adoro AI వెతుకుతోంది…",
    statusListening: "వింటున్నాను… ఇప్పుడు మాట్లాడండి",
    statusSpeaking: "Adoro AI మాట్లాడుతోంది…",
    statusMicOff: "మైక్ ఆఫ్",
    statusVoiceOn: "వాయిస్ ఆన్",
    statusVoiceOff: "వాయిస్ ఆఫ్",
    statusNoSpeech: "మాట వినబడలేదు — మళ్లీ మైక్ ట్యాప్ చేయండి.",
    statusMicBlocked: "మైక్రోఫోన్ అనుమతి బ్లాక్ అయింది.",
    statusError: "ఇప్పుడు కనెక్ట్ కాలేదు. మళ్లీ ప్రయత్నించండి లేదా 0422-4370439కి కాల్ చేయండి.",
    connectionError:
      "ఇప్పుడు కనెక్ట్ కాలేదు. మళ్లీ ప్రయత్నించండి లేదా 0422-4370439కి కాల్ చేయండి.",
    connectionVoice:
      "ఇప్పుడు అసిస్టెంట్‌ను చేరుకోలేకపోయాం. మళ్లీ ప్రయత్నించండి లేదా అడ్మిషన్‌కు కాల్ చేయండి.",
    you: "మీరు",
    assistant: "Adoro AI",
    suggestions: [
      "ఏయే కోర్సులు ఉన్నాయి?",
      "అడ్మిషన్‌కు ఎలా దరఖాస్తు చేయాలి?",
      "కోయంబత్తూరు క్యాంపస్ ఎక్కడ ఉంది?",
      "3D యానిమేషన్ గురించి చెప్పండి",
      "తెరిచే సమయం ఏమిటి?",
      "ప్లేస్‌మెంట్ ఎలా ఉంటుంది?",
    ],
    greeting:
      "నమస్కారం! నేను Adoro AI — మీ కోర్సు & అడ్మిషన్ వాయిస్ గైడ్.\n\nటెక్స్ట్ లేదా మైక్‌తో అడగండి. కోర్సులు, అడ్మిషన్, క్యాంపస్‌లు, సమయం, ప్లేస్‌మెంట్, సర్టిఫికేట్‌లలో సహాయం చేయగలను.",
    greetingVoice:
      "నమస్కారం! నేను Adoro AI. కోర్సులు, అడ్మిషన్, క్యాంపస్‌లు లేదా సమయం గురించి అడగండి.",
    thanks: "స్వాగతం! కోర్సులు లేదా క్యాంపస్‌ల గురించి ఎప్పుడైనా అడగండి.",
    thanksVoice: "స్వాగతం. కోర్సులు లేదా క్యాంపస్‌ల గురించి అడగండి.",
    empty:
      "నమస్కారం — నేను Adoro AI. కోర్సులు, అడ్మిషన్, క్యాంపస్‌లు, ఫీజు కౌన్సెలింగ్, ప్లేస్‌మెంట్ లేదా సమయం గురించి అడగండి.",
    emptyVoice: "నమస్కారం, నేను Adoro AI. కోర్సులు లేదా క్యాంపస్‌ల గురించి అడగండి.",
    enquiry:
      "ఆన్‌లైన్‌లో కోర్సు విచారణ ప్రారంభించండి లేదా ఉచిత కౌన్సెలింగ్ కోసం అడ్మిషన్‌కు కాల్ చేయండి. పేరు, ఇష్టమైన కోర్సు, క్యాంపస్ (కోయంబత్తూరు, బెంగళూరు లేదా ఆన్‌లైన్) చెప్పండి.",
    enquiryVoice:
      "ఆన్‌లైన్‌లో విచారించవచ్చు లేదా అడ్మిషన్‌కు కాల్ చేయవచ్చు. పేరు, కోర్సు, క్యాంపస్ చెప్పండి.",
    fallback: (q) =>
      `“${q}”కి సరైన మ్యాచ్ దొరకలేదు. ఒక కోర్సు (Maya, UI/UX, Full-Stack), క్యాంపస్ (కోయంబత్తూరు / బెంగళూరు), అడ్మిషన్, సమయం లేదా ప్లేస్‌మెంట్ గురించి అడగండి.`,
    fallbackVoice:
      "సరైన మ్యాచ్ లేదు. కోర్సు, క్యాంపస్, అడ్మిషన్, సమయం లేదా ప్లేస్‌మెంట్ అడగండి.",
    ragPreface: "కింది సమాచారం (ఆంగ్లం):\n\n",
  },
  kn: {
    welcome:
      "ನಮಸ್ಕಾರ! ನಾನು Adoro AI. ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ, ಕ್ಯಾಂಪಸ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ — ಅಥವಾ ಮೈಕ್ ಟ್ಯಾಪ್ ಮಾಡಿ ಮಾತನಾಡಿ.",
    welcomeVoice:
      "ನಮಸ್ಕಾರ! ನಾನು Adoro AI. ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ ಅಥವಾ ಕ್ಯಾಂಪಸ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ.",
    afterIntro: "ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ, ಕ್ಯಾಂಪಸ್‌ಗಳು ಅಥವಾ ಫೀಸ್ ಕೌನ್ಸೆಲಿಂಗ್ ಬಗ್ಗೆ ಕೇಳಿ.",
    placeholder: "ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ, ಕ್ಯಾಂಪಸ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ…",
    statusReady: "Adoro AI · ಸಿದ್ಧ",
    statusGeminiReady: "Adoro AI ಧ್ವನಿ ಸಿದ್ಧ · Gemini ಆನ್",
    statusThinking: "Adoro AI ಯೋಚಿಸುತ್ತಿದೆ…",
    statusRetrieving: "Adoro AI ಹುಡುಕುತ್ತಿದೆ…",
    statusListening: "ಕೇಳುತ್ತಿದ್ದೇನೆ… ಈಗ ಮಾತನಾಡಿ",
    statusSpeaking: "Adoro AI ಮಾತನಾಡುತ್ತಿದೆ…",
    statusMicOff: "ಮೈಕ್ ಆಫ್",
    statusVoiceOn: "ಧ್ವನಿ ಆನ್",
    statusVoiceOff: "ಧ್ವನಿ ಆಫ್",
    statusNoSpeech: "ಮಾತು ಕೇಳಿಸಲಿಲ್ಲ — ಮತ್ತೆ ಮೈಕ್ ಟ್ಯಾಪ್ ಮಾಡಿ.",
    statusMicBlocked: "ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ.",
    statusError: "ಈಗ ಸಂಪರ್ಕಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ 0422-4370439 ಕರೆ ಮಾಡಿ.",
    connectionError:
      "ಈಗ ಸಂಪರ್ಕಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ 0422-4370439 ಕರೆ ಮಾಡಿ.",
    connectionVoice:
      "ಈಗ ಸಹಾಯಕರನ್ನು ತಲುಪಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಅಡ್ಮಿಷನ್‌ಗೆ ಕರೆ ಮಾಡಿ.",
    you: "ನೀವು",
    assistant: "Adoro AI",
    suggestions: [
      "ಯಾವ ಕೋರ್ಸ್‌ಗಳಿವೆ?",
      "ಪ್ರವೇಶಕ್ಕೆ ಹೇಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದು?",
      "ಕೊಯಂಬತ್ತೂರು ಕ್ಯಾಂಪಸ್ ಎಲ್ಲಿದೆ?",
      "3D ಅನಿಮೇಷನ್ ಬಗ್ಗೆ ಹೇಳಿ",
      "ತೆರೆಯುವ ಸಮಯ ಏನು?",
      "ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಹೇಗೆ?",
    ],
    greeting:
      "ನಮಸ್ಕಾರ! ನಾನು Adoro AI — ನಿಮ್ಮ ಕೋರ್ಸ್ & ಅಡ್ಮಿಷನ್ ವಾಯ್ಸ್ ಗೈಡ್.\n\nಟೆಕ್ಸ್ಟ್ ಅಥವಾ ಮೈಕ್ ಮೂಲಕ ಕೇಳಿ. ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ, ಕ್ಯಾಂಪಸ್‌ಗಳು, ಸಮಯ, ಪ್ಲೇಸ್‌ಮೆಂಟ್, ಪ್ರಮಾಣಪತ್ರಗಳಲ್ಲಿ ಸಹಾಯ ಮಾಡಬಹುದು.",
    greetingVoice:
      "ನಮಸ್ಕಾರ! ನಾನು Adoro AI. ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ, ಕ್ಯಾಂಪಸ್‌ಗಳು ಅಥವಾ ಸಮಯದ ಬಗ್ಗೆ ಕೇಳಿ.",
    thanks: "ಸ್ವಾಗತ! ಕೋರ್ಸ್‌ಗಳು ಅಥವಾ ಕ್ಯಾಂಪಸ್‌ಗಳ ಬಗ್ಗೆ ಯಾವಾಗ ಬೇಕಾದರೂ ಕೇಳಿ.",
    thanksVoice: "ಸ್ವಾಗತ. ಕೋರ್ಸ್‌ಗಳು ಅಥವಾ ಕ್ಯಾಂಪಸ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ.",
    empty:
      "ನಮಸ್ಕಾರ — ನಾನು Adoro AI. ಕೋರ್ಸ್‌ಗಳು, ಪ್ರವೇಶ, ಕ್ಯಾಂಪಸ್‌ಗಳು, ಫೀಸ್ ಕೌನ್ಸೆಲಿಂಗ್, ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಅಥವಾ ಸಮಯದ ಬಗ್ಗೆ ಕೇಳಿ.",
    emptyVoice: "ನಮಸ್ಕಾರ, ನಾನು Adoro AI. ಕೋರ್ಸ್‌ಗಳು ಅಥವಾ ಕ್ಯಾಂಪಸ್‌ಗಳ ಬಗ್ಗೆ ಕೇಳಿ.",
    enquiry:
      "ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೋರ್ಸ್ ವಿಚಾರಣೆ ಪ್ರಾರಂಭಿಸಿ ಅಥವಾ ಉಚಿತ ಕೌನ್ಸೆಲಿಂಗ್‌ಗಾಗಿ ಅಡ್ಮಿಷನ್‌ಗೆ ಕರೆ ಮಾಡಿ. ಹೆಸರು, ಇಷ್ಟದ ಕೋರ್ಸ್, ಕ್ಯಾಂಪಸ್ (ಕೊಯಂಬತ್ತೂರು, ಬೆಂಗಳೂರು ಅಥವಾ ಆನ್‌ಲೈನ್) ಹಂಚಿಕೊಳ್ಳಿ.",
    enquiryVoice:
      "ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ವಿಚಾರಿಸಬಹುದು ಅಥವಾ ಅಡ್ಮಿಷನ್‌ಗೆ ಕರೆ ಮಾಡಬಹುದು. ಹೆಸರು, ಕೋರ್ಸ್, ಕ್ಯಾಂಪಸ್ ಹೇಳಿ.",
    fallback: (q) =>
      `“${q}” ಗೆ ನಿಖರ ಹೊಂದಾಣಿಕೆ ಸಿಗಲಿಲ್ಲ. ಒಂದು ಕೋರ್ಸ್ (Maya, UI/UX, Full-Stack), ಕ್ಯಾಂಪಸ್ (ಕೊಯಂಬತ್ತೂರು / ಬೆಂಗಳೂರು), ಪ್ರವೇಶ, ಸಮಯ ಅಥವಾ ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಬಗ್ಗೆ ಕೇಳಿ.`,
    fallbackVoice:
      "ನಿಖರ ಹೊಂದಾಣಿಕೆ ಇಲ್ಲ. ಕೋರ್ಸ್, ಕ್ಯಾಂಪಸ್, ಪ್ರವೇಶ, ಸಮಯ ಅಥವಾ ಪ್ಲೇಸ್‌ಮೆಂಟ್ ಕೇಳಿ.",
    ragPreface: "ಕೆಳಗಿನ ಮಾಹಿತಿ (ಇಂಗ್ಲಿಷ್):\n\n",
  },
};

export function uiFor(lang: AssistantLang): UiBundle {
  return UI[lang] || UI.en;
}

export function languagesForClient() {
  return [
    {
      code: "auto" as const,
      label: "Auto",
      nativeLabel: "Auto",
      speechLocale: "en-IN",
    },
    ...ASSISTANT_LANGS.map((code) => ({
      code,
      label: LANG_META[code].label,
      nativeLabel: LANG_META[code].nativeLabel,
      speechLocale: LANG_META[code].speechLocale,
    })),
  ];
}
