import {
  generateAssistantReply,
  getAssistantBootstrap,
  type ChatMessage,
} from "@/lib/assistant/engine";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const langParam = url.searchParams.get("lang");
  return Response.json(getAssistantBootstrap(langParam), {
    headers: {
      "Cache-Control": "public, max-age=60",
    },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const message = typeof record.message === "string" ? record.message : "";
  const lang = record.lang;
  const historyRaw = Array.isArray(record.history) ? record.history : [];
  const history: ChatMessage[] = historyRaw
    .filter((item): item is ChatMessage => {
      if (!item || typeof item !== "object") return false;
      const row = item as Record<string, unknown>;
      return (row.role === "user" || row.role === "assistant") && typeof row.content === "string";
    })
    .slice(-12);

  if (!message.trim()) {
    return Response.json({ error: "Message is required" }, { status: 400 });
  }

  if (message.length > 2000) {
    return Response.json({ error: "Message is too long" }, { status: 400 });
  }

  const result = await generateAssistantReply(message, history, { lang });
  return Response.json(result);
}
