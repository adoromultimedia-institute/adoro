import {
  generateVoiceAgentTurn,
  getVoiceAgentBootstrap,
} from "@/lib/voice-agent/engine";
import type { ChatMessage } from "@/lib/assistant/engine";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const langParam = url.searchParams.get("lang") || "auto";
  return Response.json(getVoiceAgentBootstrap(langParam), {
    headers: { "Cache-Control": "public, max-age=30" },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const message = typeof record.message === "string" ? record.message : "";
  const lang = record.lang;
  const speak = record.speak !== false;
  const historyRaw = Array.isArray(record.history) ? record.history : [];
  const history: ChatMessage[] = historyRaw
    .filter((item): item is ChatMessage => {
      if (!item || typeof item !== "object") return false;
      const row = item as Record<string, unknown>;
      return (
        (row.role === "user" || row.role === "assistant") &&
        typeof row.content === "string"
      );
    })
    .slice(-12);

  if (!message.trim()) {
    return Response.json({ error: "Message is required" }, { status: 400 });
  }
  if (message.length > 2000) {
    return Response.json({ error: "Message is too long" }, { status: 400 });
  }

  const result = await generateVoiceAgentTurn(message, history, {
    lang,
    speak,
  });
  return Response.json(result);
}
