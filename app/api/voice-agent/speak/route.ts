import { LANG_META, isAssistantLang } from "@/lib/assistant/i18n";
import {
  getTtsModel,
  getTtsVoice,
  isVoiceAgentTtsConfigured,
  synthesizeWithGeminiTts,
} from "@/lib/voice-agent/tts";

/** Standalone Google TTS for the Voice Agent UI (replay / intro). */
export async function POST(request: Request) {
  if (!isVoiceAgentTtsConfigured()) {
    return Response.json(
      {
        error: "Google TTS not configured",
        ttsProvider: "browser",
        voice: getTtsVoice(),
        model: getTtsModel(),
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const text = typeof record.text === "string" ? record.text.trim() : "";
  const lang = isAssistantLang(record.lang) ? record.lang : "en";

  if (!text) {
    return Response.json({ error: "text is required" }, { status: 400 });
  }
  if (text.length > 1500) {
    return Response.json({ error: "text is too long" }, { status: 400 });
  }

  const audio = await synthesizeWithGeminiTts(text, {
    langHint: LANG_META[lang].geminiName,
  });

  if (!audio) {
    return Response.json(
      { error: "TTS synthesis failed", ttsProvider: "browser" },
      { status: 502 },
    );
  }

  return Response.json({
    audioBase64: audio.audioBase64,
    mimeType: audio.mimeType,
    voice: audio.voice,
    model: audio.model,
    ttsProvider: "gemini-tts",
  });
}

export async function GET() {
  return Response.json({
    configured: isVoiceAgentTtsConfigured(),
    voice: getTtsVoice(),
    model: getTtsModel(),
    provider: isVoiceAgentTtsConfigured() ? "gemini-tts" : "browser",
  });
}
