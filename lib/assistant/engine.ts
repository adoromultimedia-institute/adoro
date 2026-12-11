/**
 * Adoro assistant engine.
 *
 * Default path: internal RAG (free forever, no external APIs).
 * Optional path: when GEMINI_API_KEY is set, Gemini Flash rewrites the
 * RAG-grounded answer (and translates to Tamil / Hindi when requested).
 */

import {
  ASSISTANT_META,
  KNOWLEDGE,
  QUICK_PROMPTS,
} from "./knowledge";
import {
  detectLangFromText,
  expandQueryForRag,
  isAutoLang,
  LANG_META,
  resolveLang,
  uiFor,
  languagesForClient,
  type AssistantLang,
} from "./i18n";
import { isGeminiConfigured, polishWithGemini } from "./gemini";
import { normalize, retrieveChunks, uniqueLinksFromHits, type RagHit } from "./rag";
import type { AssistantReply, AssistantSource, ChatMessage } from "./types";

export type { AssistantReply, AssistantSource, ChatMessage, AssistantLang };

function isGreeting(text: string): boolean {
  const t = text.trim();
  return (
    /^(hi|hello|hey|hii|hola|namaste|good (morning|afternoon|evening)|yo)\b/i.test(t) ||
    /^(வணக்கம்|नमस्ते|नमस्कार|നമസ്കാരം|నమస్కారం|ನಮಸ್ಕಾರ)/.test(t)
  );
}

function isThanks(text: string): boolean {
  const t = text.trim();
  return (
    /^(thanks|thank you|thx|ok thanks|cool thanks)\b/i.test(t) ||
    /^(நன்றி|धन्यवाद|നന്ദി|ధన్యవాదాలు|ಧನ್ಯವಾದಗಳು)/.test(t)
  );
}

function isHelp(text: string): boolean {
  const t = text.trim();
  return (
    /^(help|menu|options|what can you do)\b/i.test(t) ||
    /^(உதவி|मदद|സഹായം|సహాయం|ಸಹಾಯ)/.test(t)
  );
}

/** Strip markdown-ish noise and keep speech natural. */
export function toCleanVoice(text: string, maxChars = 220): string {
  let out = text
    .replace(/\n+/g, ". ")
    .replace(/(^|[.!?।]\s+)\s*[•\-–—]\s+/g, "$1")
    .replace(/\s*[–—]\s*/g, ", ")
    .replace(/\s*\d+\.\s+/g, " ")
    .replace(/[()[\]{}*_`#]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.!?।])/g, "$1")
    .replace(/([.!?।]){2,}/g, "$1")
    .trim();

  if (out.length <= maxChars) return out;

  const cut = out.slice(0, maxChars);
  const lastStop = Math.max(
    cut.lastIndexOf(". "),
    cut.lastIndexOf("? "),
    cut.lastIndexOf("! "),
    cut.lastIndexOf("। "),
  );
  if (lastStop > 80) return cut.slice(0, lastStop + 1).trim();
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}.`;
}

function pack(
  reply: string,
  voice: string,
  links: AssistantReply["links"],
  suggestions: string[],
  matchedIds: string[],
  lang: AssistantLang,
  voiceAudio: string | null = null,
  source: AssistantSource = "internal-rag",
): AssistantReply {
  return {
    reply,
    voice: toCleanVoice(voice || reply),
    voiceAudio,
    links,
    suggestions,
    matchedIds,
    source,
    lang,
    speechLocale: LANG_META[lang].speechLocale,
  };
}

function suggestionsFor(entryIds: string[], lang: AssistantLang): string[] {
  const ui = uiFor(lang);
  if (lang !== "en") return ui.suggestions.slice(0, 3);

  const id = entryIds[0];
  const map: Record<string, string[]> = {
    "courses-overview": ["Tell me about 3D Animation", "Tell me about UI/UX", "How do I apply?"],
    "course-3d": ["What tools will I learn?", "How does placement work?", "Book counselling"],
    "course-uiux": ["What courses do you offer?", "Where is Coimbatore campus?", "How do I apply?"],
    "course-graphic": ["Tell me about Web Design", "What are the fees?", "Enquire about admissions"],
    "course-web": ["Tell me about Full-Stack", "Opening hours?", "Contact Bangalore campus"],
    "college-admissions": ["What documents do I need?", "Do you offer online classes?", "Where can I enquire?"],
    contact: ["What are your opening hours?", "Do you have online classes?", "What courses do you offer?"],
    fees: ["Book free counselling", "What courses do you offer?", "Call admissions"],
    placement: ["Student gallery", "What courses help with jobs?", "Contact placement"],
    hours: ["Where is Gandhipuram campus?", "Can I study online?", "How do I enquire?"],
  };
  return (id && map[id]) || [...QUICK_PROMPTS.slice(0, 3)];
}

function composeFromHits(hits: RagHit[]): { reply: string; voice: string; matchedIds: string[] } {
  const matchedIds = [...new Set(hits.map((h) => h.chunk.entryId))];
  const top = hits[0]!;
  const entry = KNOWLEDGE.find((k) => k.id === top.chunk.entryId);

  if (matchedIds.length === 1 && entry) {
    const reply = `${entry.summary}\n\n${entry.details}`;
    const voice = `${entry.summary} ${hits
      .slice(0, 2)
      .map((h) => h.chunk.text)
      .filter((t, i, arr) => arr.indexOf(t) === i)
      .join(" ")}`;
    return { reply, voice: toCleanVoice(voice, 240), matchedIds };
  }

  const lines = matchedIds.map((id, i) => {
    const e = KNOWLEDGE.find((k) => k.id === id);
    return e ? `${i + 1}. ${e.title} — ${e.summary}` : null;
  }).filter(Boolean);

  const reply = `Here’s what matches:\n\n${lines.join("\n")}\n\n${top.chunk.title}: ${top.chunk.text}`;
  const voice = entry
    ? `${entry.summary}`
    : toCleanVoice(top.chunk.text, 200);
  return { reply, voice, matchedIds };
}

function factsFromHits(hits: RagHit[]): string {
  return hits
    .map((hit) => {
      const entry = KNOWLEDGE.find((k) => k.id === hit.chunk.entryId);
      if (!entry) return `${hit.chunk.title}: ${hit.chunk.text}`;
      return [
        `Title: ${entry.title}`,
        `Summary: ${entry.summary}`,
        `Details: ${entry.details}`,
        `Chunk: ${hit.chunk.text}`,
      ].join("\n");
    })
    .join("\n\n---\n\n");
}

function topicHints(): string[] {
  return KNOWLEDGE.map((entry) => entry.title);
}

function withLangPreface(
  reply: string,
  voice: string,
  lang: AssistantLang,
): { reply: string; voice: string } {
  if (lang === "en") return { reply, voice };
  const preface = uiFor(lang).ragPreface;
  const note = LANG_META[lang].ragVoiceNote;
  return {
    reply: `${preface}${reply}`,
    voice: note ? `${note} ${voice}` : voice,
  };
}

/**
 * Build the deterministic internal-RAG reply (sync).
 * Used as the always-available baseline and as Gemini fallback.
 */
export function generateRagReply(
  message: string,
  _history: ChatMessage[] = [],
  lang: AssistantLang = "en",
): AssistantReply {
  const ui = uiFor(lang);
  const trimmed = message.trim();
  if (!trimmed) {
    return pack(
      ui.empty,
      ui.emptyVoice,
      [
        { label: "Courses", href: "/course.php" },
        { label: "Enquiry", href: "/enquiry.php" },
      ],
      ui.suggestions.slice(0, 4),
      [],
      lang,
    );
  }

  const searchQuery = expandQueryForRag(trimmed, lang);
  const query = normalize(searchQuery);

  if (isThanks(query) || isThanks(trimmed)) {
    return pack(
      ui.thanks,
      ui.thanksVoice,
      [{ label: "Enquire", href: "/enquiry.php" }],
      ui.suggestions.slice(0, 2),
      [],
      lang,
    );
  }

  if (isGreeting(query) || isHelp(query) || isGreeting(trimmed) || isHelp(trimmed)) {
    return pack(
      ui.greeting,
      ui.greetingVoice,
      [
        { label: "Courses", href: "/course.php" },
        { label: "Admissions", href: "/adorocollege/admissions.php" },
        { label: "Contact", href: "/contact.php" },
      ],
      ui.suggestions.slice(0, 4),
      ["about"],
      lang,
      ASSISTANT_META.voiceIntroSrc,
    );
  }

  if (
    /book (free )?counselling|enquire|inquiry|enquiry form|விசாரணை|पूछताछ|അന്വേഷണം|విచారణ|ವಿಚಾರಣೆ/.test(
      normalize(trimmed) + " " + trimmed,
    )
  ) {
    return pack(
      ui.enquiry,
      ui.enquiryVoice,
      [
        { label: "Enquiry form", href: "/enquiry.php" },
        { label: "Call 0422-4370439", href: "tel:+914224370439" },
        { label: "Email team", href: "mailto:info@adoromultimedia.com" },
      ],
      ui.suggestions.slice(0, 3),
      ["college-admissions", "contact"],
      lang,
    );
  }

  const hits = retrieveChunks(searchQuery, 4);
  if (hits.length === 0) {
    const q = trimmed.slice(0, 80);
    return pack(
      ui.fallback(q),
      ui.fallbackVoice,
      [
        { label: "All courses", href: "/course.php" },
        { label: "Enquiry", href: "/enquiry.php" },
        { label: "Contact", href: "/contact.php" },
      ],
      ui.suggestions.slice(0, 4),
      [],
      lang,
    );
  }

  const composed = composeFromHits(hits);
  const localized = withLangPreface(composed.reply, composed.voice, lang);
  return pack(
    localized.reply,
    localized.voice,
    uniqueLinksFromHits(hits),
    suggestionsFor(composed.matchedIds, lang),
    composed.matchedIds,
    lang,
  );
}

export type GenerateOptions = {
  lang?: unknown;
};

/**
 * Hybrid assistant: internal RAG first, optional Gemini Flash polish / translate.
 * Always returns a usable reply even when Gemini is off or fails.
 */
export async function generateAssistantReply(
  message: string,
  history: ChatMessage[] = [],
  options: GenerateOptions = {},
): Promise<AssistantReply> {
  const autoMode = isAutoLang(options.lang);
  const heuristic = detectLangFromText(message);
  let lang = resolveLang(options.lang, message);
  let langDetected = autoMode || (!isAutoLang(options.lang) && !options.lang && Boolean(heuristic));

  // Prefer script/romanized hit immediately for RAG grounding language.
  if (autoMode && heuristic) lang = heuristic;

  let rag = generateRagReply(message, history, lang);
  const ui = uiFor(lang);

  const query = normalize(expandQueryForRag(message.trim(), lang));
  const isSmallTalk =
    !message.trim() ||
    isGreeting(query) ||
    isThanks(query) ||
    isHelp(query) ||
    isGreeting(message) ||
    isThanks(message) ||
    isHelp(message);

  const attachMeta = (reply: AssistantReply): AssistantReply => ({
    ...reply,
    langDetected: Boolean(langDetected || autoMode),
    langMode: autoMode ? "auto" : reply.lang,
  });

  // English small-talk stays local unless Auto needs Gemini language confirm.
  if (!isGeminiConfigured()) return attachMeta(rag);
  if (isSmallTalk && lang === "en" && !autoMode) return attachMeta(rag);
  // Auto small-talk with a clear script/romanized hit stays on local UI strings.
  if (isSmallTalk && autoMode && heuristic) return attachMeta(rag);

  const searchQuery = expandQueryForRag(message.trim(), lang);
  const hits = retrieveChunks(searchQuery, 4);
  const facts =
    hits.length > 0
      ? factsFromHits(hits)
      : [
          rag.reply.replace(ui.ragPreface, ""),
          "",
          "Knowledge catalogue:",
          ...KNOWLEDGE.map((entry) => `- ${entry.title}: ${entry.summary}`),
        ].join("\n");

  // Auto + Latin-only (or uncertain): let Gemini detect language + reply.
  const needsGeminiDetect = autoMode && !heuristic;

  const polished = await polishWithGemini({
    userMessage: message.trim(),
    history,
    facts,
    topicHints: topicHints(),
    lang,
    autoDetectLang: needsGeminiDetect,
  });

  if (!polished) return attachMeta(rag);

  if (polished.lang && polished.lang !== lang) {
    lang = polished.lang;
    langDetected = true;
    // Refresh suggestions / preface language if Gemini corrected detection.
    rag = generateRagReply(message, history, lang);
  }

  const finalUi = uiFor(lang);
  return attachMeta({
    ...rag,
    reply: polished.text,
    voice: toCleanVoice(polished.text),
    voiceAudio: null,
    source: "rag+gemini",
    lang,
    speechLocale: LANG_META[lang].speechLocale,
    suggestions: rag.suggestions.length
      ? rag.suggestions
      : finalUi.suggestions.slice(0, 4),
  });
}

export function getAssistantBootstrap(langInput: unknown = "en") {
  const autoMode = isAutoLang(langInput);
  const lang = autoMode ? "en" : resolveLang(langInput, "");
  const ui = uiFor(lang);
  const gemini = isGeminiConfigured();
  return {
    name: ASSISTANT_META.name,
    tagline: ASSISTANT_META.tagline,
    voiceId: ASSISTANT_META.voiceId,
    welcome: autoMode
      ? "Hi! I’m Adoro AI. Speak or type in English, தமிழ், हिन्दी, മലയാളം, తెలుగు, or ಕನ್ನಡ — I’ll detect the language."
      : ui.welcome,
    voice: autoMode
      ? "Hi! I’m Adoro AI. Speak in your language and I’ll detect it."
      : ui.welcomeVoice,
    voiceAudio: ASSISTANT_META.voiceIntroSrc,
    afterIntro: autoMode
      ? "Speak naturally — I’ll detect your language automatically."
      : ui.afterIntro,
    placeholder: autoMode
      ? "Speak or type in any supported language…"
      : ui.placeholder,
    suggestions: ui.suggestions,
    source: gemini ? ("rag+gemini" as const) : ("internal-rag" as const),
    llm: gemini ? "gemini" : "off",
    lang,
    langMode: autoMode ? ("auto" as const) : lang,
    speechLocale: LANG_META[lang].speechLocale,
    languages: languagesForClient(),
    ui: {
      you: ui.you,
      assistant: ui.assistant,
      statusReady: autoMode ? "Adoro AI · Auto language" : ui.statusReady,
      statusGeminiReady: autoMode
        ? "Adoro AI · Auto + Gemini on"
        : ui.statusGeminiReady,
      statusThinking: ui.statusThinking,
      statusRetrieving: ui.statusRetrieving,
      statusListening: autoMode
        ? "Listening… language auto-detect on"
        : ui.statusListening,
      statusSpeaking: ui.statusSpeaking,
      statusMicOff: ui.statusMicOff,
      statusVoiceOn: ui.statusVoiceOn,
      statusVoiceOff: ui.statusVoiceOff,
      statusNoSpeech: ui.statusNoSpeech,
      statusMicBlocked: ui.statusMicBlocked,
      connectionError: ui.connectionError,
      connectionVoice: ui.connectionVoice,
    },
  };
}
