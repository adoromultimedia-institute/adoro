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
import type { ChatMessage } from "./types";

const DEFAULT_MODEL = "gemini-3.8-flash";
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_OUTPUT_CHARS = 1200;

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
};

/**
 * Ask Gemini to rewrite a helpful Adoro reply using ONLY the provided facts.
 * Returns null on any failure so callers can fall back to internal RAG.
 */
export async function polishWithGemini(
  input: GeminiPolishInput,
): Promise<string | null> {
  const config = getGeminiConfig();
  if (!config) return null;

  const system = [
    `You are ${ASSISTANT_META.name}, the voice guide for ${ASSISTANT_META.institute}.`,
    "Answer ONLY using the FACTS block below. Do not invent fees, dates, campuses, or offers.",
    "If FACTS do not cover the question, say you are not sure and suggest enquiry, courses, or calling admissions.",
    "Be warm, clear, and concise (3–8 short sentences or a short bullet list).",
    "Do not use markdown headings or code fences. Plain text only.",
    "Never mention Google, Gemini, or that you are an AI model unless asked.",
  ].join(" ");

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

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: system }],
        },
        contents: [...historyTurns, userTurn],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 512,
          // Prefer short, stable replies for a college help desk.
        },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      // Quota / model / auth failures → silent RAG fallback.
      return null;
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!text) return null;

    return text.length > MAX_OUTPUT_CHARS
      ? `${text.slice(0, MAX_OUTPUT_CHARS).trim()}…`
      : text;
  } catch {
    return null;
  }
}
