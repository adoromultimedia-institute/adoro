/**
 * Voice Agent turn engine — reuses Adoro RAG + Gemini polish,
 * then optionally attaches Google Gemini TTS audio.
 */

import {
  generateAssistantReply,
  getAssistantBootstrap,
  toCleanVoice,
  type AssistantReply,
  type ChatMessage,
} from "@/lib/assistant/engine";
import { LANG_META, isAutoLang, type AssistantLang } from "@/lib/assistant/i18n";
import { isGeminiConfigured } from "@/lib/assistant/gemini";
import {
  getAlwaysFreeProviderSetup,
  getPrimaryModel,
  type ProviderSetupSummary,
} from "@/lib/assistant/providers";
import { VOICE_AGENT_META } from "./meta";
import {
  getTtsFallbackModels,
  getTtsModel,
  getTtsVoice,
  isVoiceAgentTtsConfigured,
  synthesizeWithGeminiTts,
} from "./tts";

export type VoiceAgentTurn = AssistantReply & {
  agent: typeof VOICE_AGENT_META.name;
  institute: typeof VOICE_AGENT_META.institute;
  /** Google TTS WAV as base64 when synthesis succeeds */
  googleAudioBase64?: string | null;
  googleAudioMime?: "audio/wav" | null;
  ttsProvider: "gemini-tts" | "browser";
  ttsVoice?: string;
  ttsModel?: string;
};

export type VoiceAgentBootstrap = Omit<
  ReturnType<typeof getAssistantBootstrap>,
  "name" | "tagline"
> & {
  name: string;
  tagline: string;
  agent: typeof VOICE_AGENT_META;
  tts: {
    configured: boolean;
    provider: "gemini-tts" | "browser";
    voice: string;
    model: string;
    /** Always-free TTS auto-fallback chain. */
    fallbackModels: string[];
  };
  geminiChat: boolean;
  /** Always-free Google AI Studio provider + Live/chat/TTS fallbacks. */
  providers: ProviderSetupSummary & {
    livePrimary: string;
  };
};

export function getVoiceAgentBootstrap(
  langInput: unknown = "auto",
): VoiceAgentBootstrap {
  const base = getAssistantBootstrap(langInput);
  const ttsOn = isVoiceAgentTtsConfigured();
  const providers = getAlwaysFreeProviderSetup();
  return {
    ...base,
    name: VOICE_AGENT_META.name,
    tagline: VOICE_AGENT_META.tagline,
    welcome: isAutoLang(langInput)
      ? `Hi! I’m the ${VOICE_AGENT_META.name} for ${VOICE_AGENT_META.institute}. Tap Start call and speak in English, தமிழ், हिन्दी, മലയാളം, తెలుగు, or ಕನ್ನಡ — I’ll detect your language.`
      : base.welcome,
    voice: isAutoLang(langInput)
      ? `Hi! I’m the Adoro Voice Agent for Adoro College of Multimedia. Tap Start call and speak — I’ll detect your language.`
      : base.voice,
    afterIntro:
      "Hands-free mode: after I answer, I’ll listen again. Say stop when you’re done.",
    placeholder: "Or type a question while on a call…",
    agent: VOICE_AGENT_META,
    geminiChat: isGeminiConfigured(),
    providers: {
      ...providers,
      livePrimary: getPrimaryModel("live"),
    },
    tts: {
      configured: ttsOn,
      provider: ttsOn ? "gemini-tts" : "browser",
      voice: getTtsVoice(),
      model: getTtsModel(),
      fallbackModels: getTtsFallbackModels(),
    },
    ui: {
      ...base.ui,
      statusReady: ttsOn
        ? "Voice Agent · Google TTS ready (always-free)"
        : "Voice Agent · browser voice ready",
      statusGeminiReady: ttsOn
        ? "Voice Agent · Gemini + free TTS cascade on"
        : "Voice Agent · Gemini on · browser TTS",
      statusListening: "Listening… speak naturally",
      statusSpeaking: "Voice Agent speaking…",
    },
  };
}

export async function generateVoiceAgentTurn(
  message: string,
  history: ChatMessage[] = [],
  options: { lang?: unknown; speak?: boolean } = {},
): Promise<VoiceAgentTurn> {
  const reply = await generateAssistantReply(message, history, {
    lang: options.lang,
  });

  // Longer spoken line for the dedicated agent (still TTS-safe).
  const spoken = toCleanVoice(reply.voice || reply.reply, 480);
  const wantSpeak = options.speak !== false;
  let googleAudioBase64: string | null = null;
  let ttsProvider: VoiceAgentTurn["ttsProvider"] = "browser";
  let ttsVoice: string | undefined;
  let ttsModel: string | undefined;

  if (wantSpeak && isVoiceAgentTtsConfigured()) {
    const langName = LANG_META[reply.lang as AssistantLang]?.geminiName;
    const audio = await synthesizeWithGeminiTts(spoken, {
      langHint: langName,
    });
    if (audio) {
      googleAudioBase64 = audio.audioBase64;
      ttsProvider = "gemini-tts";
      ttsVoice = audio.voice;
      ttsModel = audio.model;
    }
  }

  return {
    ...reply,
    voice: spoken,
    agent: VOICE_AGENT_META.name,
    institute: VOICE_AGENT_META.institute,
    googleAudioBase64,
    googleAudioMime: googleAudioBase64 ? "audio/wav" : null,
    ttsProvider,
    ttsVoice,
    ttsModel,
  };
}
