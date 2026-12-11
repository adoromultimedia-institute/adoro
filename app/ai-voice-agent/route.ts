import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Dedicated Adoro AI Voice Agent add-on page.
 * Served as a full HTML document (separate from the mirrored site + chat widget).
 */
export async function GET() {
  const filePath = path.join(
    process.cwd(),
    "public",
    "ai-voice-agent",
    "index.html",
  );
  const html = await readFile(filePath, "utf8");
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
