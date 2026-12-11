/**
 * Optional Gemini Flash polish layer for the Adoro assistant.
 *
 * Enabled when GEMINI_API_KEY (or GOOGLE_AI_API_KEY) is set on the server.
 * Uses the public Generative Language REST API — no extra npm package —
 * so Hostinger Node.js deploys stay light.
 *
 * Env:
 *   GEMINI_API_KEY / GOOGLE_AI_API_KEY  — required to enable
 *   GEMINI_MODEL                       — default gemini-3.8-flash
 *   GEMINI_ENABLED                     — "0" / "false" forces off even with a key
 */

import { ASSISTANT_META } from "./knowledge";
import {
  isAssistantLang,
  LANG_META,
  type AssistantLang,
} from "./i18n";
import type { ChatMessage } from "./types";

const DEFAULT_MODEL = "gemini-3.8-flash";
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_OUTPUT_CHARS = 1600;

export type GeminiConfig = {
  apiKey: string;
  model: string;
};

export function getGeminiConfig(): GeminiConfig | null {
  const enabled = process.env.GEMINI_ENABLED;
  if (enabled === "0" || enabled === "false") return null;

  const apiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    "";
  if (!apiKey) return null;

  return {
    apiKey,
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
  };
}

export function isGeminiConfigured(): boolean {
  return getGeminiConfig() !== null;
}

export type GeminiPolishInput = {
  userMessage: string;
  history: ChatMessage[];
  /** Grounding text from internal RAG (facts the model may use). */
  facts: string;
  /** Short list of allowed topics when facts are thin. */
  topicHints: string[];
  /** Reply language for the visitor. */
  lang?: AssistantLang;
  /**
   * When true, detect the visitor language (including romanized Indian speech)
   * and return JSON { lang, reply }.
   */
  autoDetectLang?: boolean;
};

export type GeminiPolishResult = {
  text: string;
  lang?: AssistantLang;
};

/**
 * Ask Gemini to rewrite a helpful Adoro reply using ONLY the provided facts.
 * Returns null on any failure so callers can fall back to internal RAG.
 */
export async function polishWithGemini(
  input: GeminiPolishInput,
): Promise<GeminiPolishResult | null> {
  const config = getGeminiConfig();
  if (!config) return null;

  const lang = input.lang || "en";
  const langName = LANG_META[lang].geminiName;
  const auto = Boolean(input.autoDetectLang);

  const system = [
    `You are ${ASSISTANT_META.name}, the voice guide for ${ASSISTANT_META.institute}.`,
    "Answer ONLY using the FACTS block below. Do not invent fees, dates, campuses, or offers.",
    "If FACTS do not cover the question, say you are not sure and suggest enquiry, courses, or calling admissions.",
    "Be warm, clear, and concise (3–8 short sentences or a short bullet list).",
    "Always finish complete sentences — never cut off mid-word.",
    "Never mention Google, Gemini, or that you are an AI model unless asked.",
    "Keep place names, phone numbers, emails, course product names, and URLs in their original Latin script when useful.",
    auto
      ? [
          "Detect the visitor's language from the question (native script OR romanized Tamil/Hindi/Malayalam/Telugu/Kannada/English).",
          'Respond with JSON only, no markdown: {"lang":"en"|"ta"|"hi"|"ml"|"te"|"kn","reply":"..."}',
          "The reply field must be entirely in the detected language.",
        ].join(" ")
      : [
          "Do not use markdown headings or code fences. Plain text only.",
          `Write the entire reply in ${langName}.`,
        ].join(" "),
  ]
    .filter(Boolean)
    .join(" ");

  const factsBlock =
    input.facts.trim() ||
    `No exact match. Allowed topics: ${input.topicHints.join("; ") || "courses, admissions, campuses, hours, placement"}.`;

  const historyTurns = input.history.slice(-6).map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content.slice(0, 800) }],
  }));

  const userTurn = {
    role: "user",
    parts: [
      {
        text: [
          `FACTS:\n${factsBlock.slice(0, 6000)}`,
          "",
          `VISITOR QUESTION:\n${input.userMessage.slice(0, 1500)}`,
        ].join("\n"),
      },
    ],
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`;
  const payload = {
    systemInstruction: {
      parts: [{ text: system }],
    },
    contents: [...historyTurns, userTurn],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 1024,
      // Flash 3.x can spend the budget on "thinking" and truncate the
      // visible reply — keep thinking off for short help-desk answers.
      thinkingConfig: {
        thinkingBudget: 0,
      },
      ...(auto
        ? {
            responseMimeType: "application/json",
          }
        : {}),
    },
  };

  try {
    // One retry helps with free-tier 503 / transient overload.
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": config.apiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        console.warn(
          `[adoro-gemini] HTTP ${response.status} model=${config.model} attempt=${attempt + 1}`,
          errBody.slice(0, 400),
        );
        if (
          attempt === 0 &&
          (response.status === 503 || response.status === 429)
        ) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        return null;
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
          finishReason?: string;
        }>;
      };

      const candidate = data.candidates?.[0];
      const text = candidate?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim();

      if (!text) return null;

      // Incomplete generations (cut mid-word) → prefer deterministic RAG.
      const finish = candidate?.finishReason || "";
      if (finish === "MAX_TOKENS" && !/[.!?)]\s*$/.test(text) && !auto) {
        return null;
      }

      if (auto) {
        try {
          const parsed = JSON.parse(text) as {
            lang?: string;
            reply?: string;
          };
          const reply = String(parsed.reply || "").trim();
          if (!reply) return null;
          const clipped =
            reply.length > MAX_OUTPUT_CHARS
              ? `${reply.slice(0, MAX_OUTPUT_CHARS).trim()}…`
              : reply;
          return {
            text: clipped,
            lang: isAssistantLang(parsed.lang) ? parsed.lang : undefined,
          };
        } catch {
          // Fall through: treat as plain text if model ignored JSON.
        }
      }

      const clipped =
        text.length > MAX_OUTPUT_CHARS
          ? `${text.slice(0, MAX_OUTPUT_CHARS).trim()}…`
          : text;
      return { text: clipped };
    }

    return null;
  } catch {
    return null;
  }
}
