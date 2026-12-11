/**
 * Adoro assistant engine.
 *
 * Default path: internal RAG (free forever, no external APIs).
 * Optional path: when GEMINI_API_KEY is set, Gemini Flash rewrites the
 * RAG-grounded answer; any Gemini failure falls back to pure RAG.
 */

import {
  ASSISTANT_META,
  KNOWLEDGE,
  QUICK_PROMPTS,
} from "./knowledge";
import { isGeminiConfigured, polishWithGemini } from "./gemini";
import { normalize, retrieveChunks, uniqueLinksFromHits, type RagHit } from "./rag";
import type { AssistantReply, AssistantSource, ChatMessage } from "./types";

export type { AssistantReply, AssistantSource, ChatMessage };

function isGreeting(query: string): boolean {
  return /^(hi|hello|hey|hii|hola|namaste|good (morning|afternoon|evening)|yo)\b/.test(query);
}

function isThanks(query: string): boolean {
  return /^(thanks|thank you|thx|ok thanks|cool thanks)\b/.test(query);
}

function isHelp(query: string): boolean {
  return /^(help|menu|options|what can you do)\b/.test(query);
}

/** Strip markdown-ish noise and keep speech natural. */
export function toCleanVoice(text: string, maxChars = 220): string {
  let out = text
    .replace(/\n+/g, ". ")
    .replace(/(^|[.!?]\s+)\s*[•\-–—]\s+/g, "$1")
    .replace(/\s*[–—]\s*/g, ", ")
    .replace(/\s*\d+\.\s+/g, " ")
    .replace(/[()[\]{}*_`#]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/([.!?]){2,}/g, "$1")
    .trim();

  if (out.length <= maxChars) return out;

  const cut = out.slice(0, maxChars);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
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
  };
}

function suggestionsFor(entryIds: string[]): string[] {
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

function fallbackReply(message: string): AssistantReply {
  const reply = `I didn’t find an exact match for “${message.trim().slice(0, 80)}”. Ask about a course (Maya, UI/UX, Full-Stack), a campus (Coimbatore / Bangalore), admissions, hours, or placement.`;
  return pack(
    reply,
    "I didn’t find an exact match. Try asking about a course, campus, admissions, hours, or placement.",
    [
      { label: "All courses", href: "/course.php" },
      { label: "Enquiry", href: "/enquiry.php" },
      { label: "Contact", href: "/contact.php" },
    ],
    [...QUICK_PROMPTS.slice(0, 4)],
    [],
  );
}

/**
 * Build the deterministic internal-RAG reply (sync).
 * Used as the always-available baseline and as Gemini fallback.
 */
export function generateRagReply(
  message: string,
  _history: ChatMessage[] = [],
): AssistantReply {
  const trimmed = message.trim();
  if (!trimmed) {
    return pack(
      `Hi — I’m ${ASSISTANT_META.name}. Ask about courses, admissions, campuses, fees counselling, placement, or hours.`,
      `Hi, I’m ${ASSISTANT_META.name}. Ask about courses, admissions, campuses, or hours.`,
      [
        { label: "Courses", href: "/course.php" },
        { label: "Enquiry", href: "/enquiry.php" },
      ],
      [...QUICK_PROMPTS.slice(0, 4)],
      [],
    );
  }

  const query = normalize(trimmed);

  if (isThanks(query)) {
    return pack(
      "You’re welcome! Ask anytime about courses or campuses — I’m free on this site forever.",
      "You’re welcome. Ask anytime about courses or campuses.",
      [{ label: "Enquire", href: "/enquiry.php" }],
      ["What courses do you offer?", "Where is the Coimbatore campus?"],
      [],
    );
  }

  if (isGreeting(query) || isHelp(query)) {
    const reply = `Hello! I’m ${ASSISTANT_META.name} — ${ASSISTANT_META.tagline}.\n\nAsk in text or tap the mic. I can help with courses, admissions, campuses, hours, placement, certificates, and careers.`;
    return pack(
      reply,
      `Hello! I’m ${ASSISTANT_META.name}. Ask about courses, admissions, campuses, hours, or placement.`,
      [
        { label: "Courses", href: "/course.php" },
        { label: "Admissions", href: "/adorocollege/admissions.php" },
        { label: "Contact", href: "/contact.php" },
      ],
      [...QUICK_PROMPTS.slice(0, 4)],
      ["about"],
      ASSISTANT_META.voiceIntroSrc,
    );
  }

  if (/book (free )?counselling|enquire|inquiry|enquiry form/.test(query)) {
    return pack(
      "Start a course enquiry online or call admissions for free counselling. Share your name, preferred course, and campus (Coimbatore, Bangalore, or Online).",
      "You can enquire online or call admissions for free counselling. Share your name, course, and campus.",
      [
        { label: "Enquiry form", href: "/enquiry.php" },
        { label: "Call 0422-4370439", href: "tel:+914224370439" },
        { label: "Email team", href: "mailto:info@adoromultimedia.com" },
      ],
      ["What courses do you offer?", "What documents do I need?", "Opening hours?"],
      ["college-admissions", "contact"],
    );
  }

  const hits = retrieveChunks(trimmed, 4);
  if (hits.length === 0) return fallbackReply(trimmed);

  const composed = composeFromHits(hits);
  return pack(
    composed.reply,
    composed.voice,
    uniqueLinksFromHits(hits),
    suggestionsFor(composed.matchedIds),
    composed.matchedIds,
  );
}

/**
 * Hybrid assistant: internal RAG first, optional Gemini Flash polish.
 * Always returns a usable reply even when Gemini is off or fails.
 */
export async function generateAssistantReply(
  message: string,
  history: ChatMessage[] = [],
): Promise<AssistantReply> {
  const rag = generateRagReply(message, history);

  // Skip Gemini for empty / greeting / thanks — save free-tier quota.
  const query = normalize(message.trim());
  if (
    !message.trim() ||
    isGreeting(query) ||
    isThanks(query) ||
    isHelp(query) ||
    !isGeminiConfigured()
  ) {
    return rag;
  }

  const hits = retrieveChunks(message, 4);
  const facts =
    hits.length > 0
      ? factsFromHits(hits)
      : [
          rag.reply,
          "",
          "Knowledge catalogue:",
          ...KNOWLEDGE.map(
            (entry) => `- ${entry.title}: ${entry.summary}`,
          ),
        ].join("\n");

  const polished = await polishWithGemini({
    userMessage: message.trim(),
    history,
    facts,
    topicHints: topicHints(),
  });

  if (!polished) return rag;

  return {
    ...rag,
    reply: polished,
    voice: toCleanVoice(polished),
    // Prefer spoken synthesis over the branded intro once we have a real answer.
    voiceAudio: null,
    source: "rag+gemini",
  };
}

export function getAssistantBootstrap() {
  const gemini = isGeminiConfigured();
  return {
    name: ASSISTANT_META.name,
    tagline: ASSISTANT_META.tagline,
    voiceId: ASSISTANT_META.voiceId,
    welcome: `Hi! I’m ${ASSISTANT_META.name}. Ask about courses, admissions, campuses, or tap the mic to talk.`,
    voice: `Hi! I’m ${ASSISTANT_META.name}. Ask about courses, admissions, or campuses.`,
    voiceAudio: ASSISTANT_META.voiceIntroSrc,
    suggestions: [...QUICK_PROMPTS],
    source: gemini ? ("rag+gemini" as const) : ("internal-rag" as const),
    llm: gemini ? "gemini" : "off",
  };
}
