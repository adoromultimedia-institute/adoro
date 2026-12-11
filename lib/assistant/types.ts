/** Shared assistant message / reply types. */

import type { AssistantLang } from "./i18n";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AssistantSource = "internal-rag" | "rag+gemini";

export type AssistantReply = {
  reply: string;
  /** Short, punctuation-clean line for TTS — kept under ~220 chars. */
  voice: string;
  /** Optional branded Annette sample (mp3) instead of / before synthesis. */
  voiceAudio?: string | null;
  links: { label: string; href: string }[];
  suggestions: string[];
  matchedIds: string[];
  source: AssistantSource;
  /** Resolved reply language after auto-detect / picker. */
  lang: AssistantLang;
  /** BCP-47 locale for browser speech APIs */
  speechLocale: string;
  /** true when lang came from voice/text auto-detection */
  langDetected?: boolean;
  /** Client picker mode that produced this reply */
  langMode?: "auto" | AssistantLang;
};
