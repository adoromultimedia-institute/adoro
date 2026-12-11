/**
 * Optional Gemini Flash polish layer for the Adoro assistant.
 *
 * Enabled when GEMINI_API_KEY (or GOOGLE_AI_API_KEY) is set on the server.
 * Uses the public Generative Language REST API — no extra npm package —
 * so Hostinger Node.js deploys stay light.
 *
 * Provider setup defaults to always-free Google AI Studio models with
 * auto-fallback (see `./providers`). On 429/503/404 the next free chat
 * model is tried; any total failure returns null so callers use RAG.
 *
 * Env:
 *   GEMINI_API_KEY / GOOGLE_AI_API_KEY  — required to enable
 *   GEMINI_MODEL                       — primary chat model
 *   GEMINI_FALLBACK_MODELS             — comma-separated extras
 *   GEMINI_PROVIDER_TIER               — always-free (default) | paid
 *   GEMINI_ENABLED                     — "0" / "false" forces off even with a key
 */

import { ASSISTANT_META } from "./knowledge";
import {
  isAssistantLang,
  LANG_META,
  type AssistantLang,
} from "./i18n";
import {
  getPrimaryModel,
  resolveModelFallbackChain,
  shouldFallbackToNextModel,
} from "./providers";
import type { ChatMessage } from "./types";

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_OUTPUT_CHARS = 1600;

export type GeminiConfig = {
  apiKey: string;
  /** Primary chat model (first in the free fallback chain). */
  model: string;
  /** Ordered auto-fallback chat models (always-free by default). */
  fallbackModels: string[];
};

export function getGeminiConfig(): GeminiConfig | null {
  const enabled = process.env.GEMINI_ENABLED;
  if (enabled === "0" || enabled === "false") return null;

  const apiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    "";
  if (!apiKey) return null;

  const chain = resolveModelFallbackChain("chat");
  return {
    apiKey,
    model: chain[0] || getPrimaryModel("chat"),
    fallbackModels: chain,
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
  /** Which free-tier model produced the reply. */
  model?: string;
};

type GeminiApiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
};

function modelSupportsThinkingBudget(model: string): boolean {
  const id = model.toLowerCase();
  // Flash-Lite / latest aliases reject thinkingConfig on free tier.
  if (id.includes("flash-lite") || id.endsWith("-lite")) return false;
  return true;
}

function buildPayload(
  system: string,
  historyTurns: Array<{ role: string; parts: Array<{ text: string }> }>,
  userTurn: { role: string; parts: Array<{ text: string }> },
  auto: boolean,
  model: string,
) {
  return {
    systemInstruction: {
      parts: [{ text: system }],
    },
    contents: [...historyTurns, userTurn],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 1024,
      // Flash 3.x can spend the budget on "thinking" and truncate the
      // visible reply — keep thinking off for short help-desk answers.
      ...(modelSupportsThinkingBudget(model)
        ? {
            thinkingConfig: {
              thinkingBudget: 0,
            },
          }
        : {}),
      ...(auto
        ? {
            responseMimeType: "application/json",
          }
        : {}),
    },
  };
}

function parsePolishText(
  text: string,
  auto: boolean,
): GeminiPolishResult | null {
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

/**
 * Ask Gemini to rewrite a helpful Adoro reply using ONLY the provided facts.
 * Tries always-free chat models in order; returns null so callers fall back to RAG.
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

  const models = config.fallbackModels.length
    ? config.fallbackModels
    : [config.model];

  for (let mi = 0; mi < models.length; mi++) {
    const model = models[mi];
    const payload = buildPayload(system, historyTurns, userTurn, auto, model);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    // Later fallbacks get a shorter budget so the whole cascade stays snappy.
    const timeoutMs = mi === 0 ? REQUEST_TIMEOUT_MS : 8_000;

    try {
      // One soft retry for transient 503 only. Quota 429 skips straight to
      // the next always-free model (same-model wait rarely recovers in time).
      let retried503 = false;
      while (true) {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": config.apiKey,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(timeoutMs),
        });

        if (!response.ok) {
          const errBody = await response.text().catch(() => "");
          console.warn(
            `[adoro-gemini] HTTP ${response.status} model=${model}`,
            errBody.slice(0, 400),
          );

          if (response.status === 503 && !retried503) {
            retried503 = true;
            await new Promise((resolve) => setTimeout(resolve, 500));
            continue;
          }

          if (
            shouldFallbackToNextModel(response.status) &&
            mi < models.length - 1
          ) {
            console.warn(
              `[adoro-gemini] always-free fallback → ${models[mi + 1]}`,
            );
            break;
          }
          return null;
        }

        const data = (await response.json()) as GeminiApiResponse;
        const candidate = data.candidates?.[0];
        const text = candidate?.content?.parts
          ?.map((part) => part.text || "")
          .join("")
          .trim();

        if (!text) {
          if (mi < models.length - 1) {
            console.warn(
              `[adoro-gemini] empty reply; always-free fallback → ${models[mi + 1]}`,
            );
            break;
          }
          return null;
        }

        // Incomplete generations (cut mid-word) → try next free model, else RAG.
        const finish = candidate?.finishReason || "";
        if (finish === "MAX_TOKENS" && !/[.!?)]\s*$/.test(text) && !auto) {
          if (mi < models.length - 1) {
            console.warn(
              `[adoro-gemini] truncated; always-free fallback → ${models[mi + 1]}`,
            );
            break;
          }
          return null;
        }

        const parsed = parsePolishText(text, auto);
        if (!parsed) {
          if (mi < models.length - 1) {
            console.warn(
              `[adoro-gemini] parse miss; always-free fallback → ${models[mi + 1]}`,
            );
            break;
          }
          return null;
        }

        return { ...parsed, model };
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      console.warn(`[adoro-gemini] model=${model} error`, name || err);
      if (mi < models.length - 1) {
        console.warn(
          `[adoro-gemini] always-free fallback → ${models[mi + 1]}`,
        );
        continue;
      }
      return null;
    }
  }

  return null;
}
