/**
 * Always-free Google AI Studio provider setup for Adoro.
 *
 * Catalog + ordered auto-fallback chains for:
 *   - chat polish (generateContent)
 *   - Gemini TTS (generateContent audio)
 *   - Live API voice (WebSocket / BidiGenerateContent only)
 *
 * Free-tier models mirror Google AI Studio Rate limits (Live API section)
 * and Developer API pricing ("Free of charge" input/output on Free tier).
 * Quotas are rate-limited, not unlimited — when a model returns 429/503
 * we try the next id in the chain, then soft-fall back to internal RAG /
 * browser speech.
 *
 * Env overrides (comma-separated lists optional):
 *   GEMINI_MODEL / GEMINI_FALLBACK_MODELS
 *   GEMINI_TTS_MODEL / GEMINI_TTS_FALLBACK_MODELS
 *   GEMINI_LIVE_MODEL / GEMINI_LIVE_FALLBACK_MODELS
 *   GEMINI_PROVIDER_TIER — "always-free" (default) | "paid"
 */

export type ProviderKind = "chat" | "tts" | "live" | "transcribe";

export type ProviderModel = {
  id: string;
  label: string;
  kind: ProviderKind;
  /** Google AI Studio free tier — no per-token charge. */
  alwaysFree: true;
  /** Approximate free-tier RPM/TPM note for operators (not enforced here). */
  freeQuotaNote?: string;
  /** Live API models only speak WebSocket BidiGenerateContent. */
  transport: "generateContent" | "liveWebsocket";
};

/** Chat polish — REST generateContent, free-tier Flash / Lite cascade. */
export const ALWAYS_FREE_CHAT_MODELS: readonly ProviderModel[] = [
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    kind: "chat",
    alwaysFree: true,
    freeQuotaNote: "Free tier TPM/RPM",
    transport: "generateContent",
  },
  {
    id: "gemini-3.6-flash",
    label: "Gemini 3.6 Flash",
    kind: "chat",
    alwaysFree: true,
    transport: "generateContent",
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    kind: "chat",
    alwaysFree: true,
    freeQuotaNote: "High-throughput free tier",
    transport: "generateContent",
  },
  {
    id: "gemini-3.1-flash-lite",
    label: "Gemini 3.1 Flash-Lite",
    kind: "chat",
    alwaysFree: true,
    transport: "generateContent",
  },
  {
    id: "gemini-flash-lite-latest",
    label: "Gemini Flash-Lite Latest",
    kind: "chat",
    alwaysFree: true,
    transport: "generateContent",
  },
] as const;

/**
 * TTS — free-tier audio models (generateContent + AUDIO modality).
 * Prefer Lite first for volume; cascade to fuller TTS if needed.
 */
export const ALWAYS_FREE_TTS_MODELS: readonly ProviderModel[] = [
  {
    id: "gemini-3.8-flash-lite-tts",
    label: "Gemini 3.8 Flash-Lite TTS",
    kind: "tts",
    alwaysFree: true,
    freeQuotaNote: "Best free-tier volume TTS",
    transport: "generateContent",
  },
  {
    id: "gemini-3.8-flash-tts",
    label: "Gemini 3.8 Flash TTS",
    kind: "tts",
    alwaysFree: true,
    transport: "generateContent",
  },
  {
    id: "gemini-2.5-flash-preview-tts",
    label: "Gemini 2.5 Flash Preview TTS",
    kind: "tts",
    alwaysFree: true,
    freeQuotaNote: "Legacy free TTS — tighter daily caps",
    transport: "generateContent",
  },
  {
    id: "gemini-3.1-flash-tts-preview",
    label: "Gemini 3.1 Flash TTS Preview",
    kind: "tts",
    alwaysFree: true,
    transport: "generateContent",
  },
] as const;

/**
 * Live API — from Google AI Studio Rate limits (Live API), all free of charge
 * on Free tier with TPM caps (20K–1M). WebSocket only; not generateContent.
 */
export const ALWAYS_FREE_LIVE_MODELS: readonly ProviderModel[] = [
  {
    id: "gemini-4-live",
    label: "Gemini 4 Live",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~65K TPM free",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-3.8-live",
    label: "Gemini 3.8 Live",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~65K TPM free",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-3.1-flash-live-preview",
    label: "Gemini 3 Flash Live",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~65K TPM free",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-2.5-flash-native-audio-preview-12-2025",
    label: "Gemini 2.5 Flash Native Audio Dialog",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~1M TPM free",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-3.8-live-extended-thinking",
    label: "Gemini 3.8 Live Extended Thinking",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~65K TPM free",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-4-live-translate",
    label: "Gemini 4 Live Translate",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~20K TPM free",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-3.5-live-translate-preview",
    label: "Gemini 3.5 Live Translate",
    kind: "live",
    alwaysFree: true,
    freeQuotaNote: "~20K TPM free",
    transport: "liveWebsocket",
  },
] as const;

/** Streaming / batch STT on free tier (Live + REST where available). */
export const ALWAYS_FREE_TRANSCRIBE_MODELS: readonly ProviderModel[] = [
  {
    id: "gemini-transcribe-live-1",
    label: "Gemini Transcribe Live 1",
    kind: "transcribe",
    alwaysFree: true,
    freeQuotaNote: "~50K TPM free · Live WebSocket",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-3.5-transcribe-live",
    label: "Gemini 3.5 Transcribe Live",
    kind: "transcribe",
    alwaysFree: true,
    freeQuotaNote: "~20K TPM free · Live WebSocket",
    transport: "liveWebsocket",
  },
  {
    id: "gemini-transcribe-1",
    label: "Gemini Transcribe 1",
    kind: "transcribe",
    alwaysFree: true,
    freeQuotaNote: "REST generateContent STT",
    transport: "generateContent",
  },
  {
    id: "gemini-3.5-transcribe",
    label: "Gemini 3.5 Transcribe",
    kind: "transcribe",
    alwaysFree: true,
    transport: "generateContent",
  },
] as const;

export type ProviderTier = "always-free" | "paid";

export function getProviderTier(): ProviderTier {
  const raw = process.env.GEMINI_PROVIDER_TIER?.trim().toLowerCase();
  if (raw === "paid") return "paid";
  return "always-free";
}

function parseModelList(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function uniquePreserve(ids: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * Ordered model ids to try for a capability.
 * Primary env model is first; then explicit fallbacks; then always-free defaults.
 */
export function resolveModelFallbackChain(
  kind: "chat" | "tts" | "live" | "transcribe",
): string[] {
  const defaults =
    kind === "chat"
      ? ALWAYS_FREE_CHAT_MODELS
      : kind === "tts"
        ? ALWAYS_FREE_TTS_MODELS
        : kind === "live"
          ? ALWAYS_FREE_LIVE_MODELS
          : ALWAYS_FREE_TRANSCRIBE_MODELS;

  const primaryEnv =
    kind === "chat"
      ? process.env.GEMINI_MODEL
      : kind === "tts"
        ? process.env.GEMINI_TTS_MODEL
        : kind === "live"
          ? process.env.GEMINI_LIVE_MODEL
          : process.env.GEMINI_TRANSCRIBE_MODEL;

  const fallbackEnv =
    kind === "chat"
      ? process.env.GEMINI_FALLBACK_MODELS
      : kind === "tts"
        ? process.env.GEMINI_TTS_FALLBACK_MODELS
        : kind === "live"
          ? process.env.GEMINI_LIVE_FALLBACK_MODELS
          : process.env.GEMINI_TRANSCRIBE_FALLBACK_MODELS;

  const primary = primaryEnv?.trim();
  const explicit = parseModelList(fallbackEnv);
  const defaultIds = defaults.map((m) => m.id);

  // Always-free tier: keep cascade on free catalog (plus any explicit overrides).
  if (getProviderTier() === "always-free") {
    return uniquePreserve([
      ...(primary ? [primary] : []),
      ...explicit,
      ...defaultIds,
    ]);
  }

  // Paid: primary + explicit only (no automatic free cascade).
  return uniquePreserve([
    ...(primary ? [primary] : []),
    ...explicit,
    ...(primary ? [] : defaultIds.slice(0, 1)),
  ]);
}

export function getPrimaryModel(kind: "chat" | "tts" | "live" | "transcribe"): string {
  return resolveModelFallbackChain(kind)[0];
}

/** Statuses where trying the next free model is worthwhile. */
export function shouldFallbackToNextModel(httpStatus: number): boolean {
  return (
    httpStatus === 429 ||
    httpStatus === 503 ||
    httpStatus === 500 ||
    httpStatus === 404 ||
    // Unsupported generationConfig / model capability mismatch.
    httpStatus === 400
  );
}

export type ProviderSetupSummary = {
  tier: ProviderTier;
  chat: string[];
  tts: string[];
  live: string[];
  transcribe: string[];
};

export function getAlwaysFreeProviderSetup(): ProviderSetupSummary {
  return {
    tier: getProviderTier(),
    chat: resolveModelFallbackChain("chat"),
    tts: resolveModelFallbackChain("tts"),
    live: resolveModelFallbackChain("live"),
    transcribe: resolveModelFallbackChain("transcribe"),
  };
}
