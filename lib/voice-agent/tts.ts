/**
 * Google Gemini TTS for the Adoro Voice Agent.
 *
 * Uses the same GEMINI_API_KEY as chat polish. Soft-fails to null so the
 * client can fall back to browser speechSynthesis Google voices.
 *
 * Always-free provider cascade (see lib/assistant/providers):
 *   gemini-3.8-flash-lite-tts → gemini-3.8-flash-tts →
 *   gemini-2.5-flash-preview-tts → gemini-3.1-flash-tts-preview
 *
 * Env:
 *   GEMINI_API_KEY / GOOGLE_AI_API_KEY
 *   GEMINI_TTS_MODEL — primary TTS model
 *   GEMINI_TTS_FALLBACK_MODELS — comma-separated extras
 *   GEMINI_TTS_VOICE — default Kore
 *   GEMINI_TTS_ENABLED — "0" / "false" forces off
 *   GEMINI_PROVIDER_TIER — always-free (default) | paid
 */

import { getGeminiConfig } from "@/lib/assistant/gemini";
import {
  getPrimaryModel,
  resolveModelFallbackChain,
  shouldFallbackToNextModel,
} from "@/lib/assistant/providers";
import { VOICE_AGENT_META } from "./meta";

const REQUEST_TIMEOUT_MS = 28_000;

export type VoiceAgentTtsResult = {
  /** audio/wav base64 (no data: prefix) */
  audioBase64: string;
  mimeType: "audio/wav";
  voice: string;
  model: string;
};

function ttsEnabled(): boolean {
  const flag = process.env.GEMINI_TTS_ENABLED;
  if (flag === "0" || flag === "false") return false;
  return getGeminiConfig() !== null;
}

export function isVoiceAgentTtsConfigured(): boolean {
  return ttsEnabled();
}

export function getTtsModel(): string {
  return getPrimaryModel("tts");
}

export function getTtsFallbackModels(): string[] {
  return resolveModelFallbackChain("tts");
}

export function getTtsVoice(): string {
  return (
    process.env.GEMINI_TTS_VOICE?.trim() || VOICE_AGENT_META.googleVoice
  );
}

/** Wrap raw 16-bit PCM LE mono into a WAV container. */
function pcmToWav(
  pcm: Buffer,
  sampleRate: number,
  numChannels = 1,
  bitsPerSample = 16,
): Buffer {
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcm.length;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcm]);
}

function parseAudioMime(mime: string): {
  alreadyWav: boolean;
  sampleRate: number;
} {
  const lower = mime.toLowerCase();
  if (lower.includes("wav") || lower.includes("wave")) {
    return { alreadyWav: true, sampleRate: 24000 };
  }
  const rateMatch = lower.match(/rate=(\d+)/);
  return {
    alreadyWav: false,
    sampleRate: rateMatch ? Number(rateMatch[1]) : 24000,
  };
}

async function synthesizeOnce(
  model: string,
  apiKey: string,
  prompt: string,
  voice: string,
): Promise<VoiceAgentTtsResult | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voice,
          },
        },
      },
    },
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    console.warn(
      `[adoro-voice-tts] HTTP ${response.status} model=${model}`,
      errBody.slice(0, 400),
    );
    // Signal caller to try next free model.
    if (shouldFallbackToNextModel(response.status)) {
      return null;
    }
    // Auth / hard failure — stop cascade.
    throw new Error(`tts-hard-fail:${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
          inline_data?: { mime_type?: string; data?: string };
        }>;
      };
    }>;
  };

  const part = data.candidates?.[0]?.content?.parts?.[0];
  const inlineRaw = part?.inlineData || part?.inline_data;
  const inline = inlineRaw as
    | {
        mimeType?: string;
        mime_type?: string;
        data?: string;
      }
    | undefined;
  const b64 = inline?.data;
  const mime =
    inline?.mimeType ||
    inline?.mime_type ||
    "audio/L16;codec=pcm;rate=24000";

  if (!b64) return null;

  const raw = Buffer.from(b64, "base64");
  const { alreadyWav, sampleRate } = parseAudioMime(mime);
  const wav = alreadyWav ? raw : pcmToWav(raw, sampleRate);

  return {
    audioBase64: wav.toString("base64"),
    mimeType: "audio/wav",
    voice,
    model,
  };
}

/**
 * Synthesize speech with Google Gemini TTS.
 * Cascades always-free TTS models; returns null on total failure (quota, network).
 */
export async function synthesizeWithGeminiTts(
  text: string,
  opts: { langHint?: string } = {},
): Promise<VoiceAgentTtsResult | null> {
  if (!ttsEnabled()) return null;

  const config = getGeminiConfig();
  if (!config) return null;

  const spoken = text.replace(/\s+/g, " ").trim().slice(0, 1200);
  if (!spoken) return null;

  const models = getTtsFallbackModels();
  const voice = getTtsVoice();
  const langNote = opts.langHint
    ? ` Speak naturally in ${opts.langHint}.`
    : "";

  // Classic generateContent audio modality — works with AI Studio keys.
  const prompt = [
    `You are the voice of ${VOICE_AGENT_META.name} for ${VOICE_AGENT_META.institute}.`,
    VOICE_AGENT_META.stylePrompt + langNote,
    "Read the following reply aloud exactly — do not add extra words:",
    spoken,
  ].join("\n");

  try {
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      try {
        const result = await synthesizeOnce(
          model,
          config.apiKey,
          prompt,
          voice,
        );
        if (result) return result;
        // Soft miss / rate limit → next always-free TTS model.
        console.warn(
          `[adoro-voice-tts] fallback → next free model after ${model}`,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.startsWith("tts-hard-fail:")) {
          console.warn(`[adoro-voice-tts] stopping cascade: ${msg}`);
          return null;
        }
        console.warn(`[adoro-voice-tts] model=${model} error`, err);
      }
    }
    return null;
  } catch (err) {
    console.warn("[adoro-voice-tts] failed", err);
    return null;
  }
}
