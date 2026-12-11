/** Shared assistant message / reply types. */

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
};
