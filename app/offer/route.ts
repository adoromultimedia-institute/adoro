import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Dedicated Adoro admissions offer landing page (static HTML from public/offer).
 */
export async function GET() {
  const filePath = path.join(process.cwd(), "public", "offer", "index.html");
  const html = await readFile(filePath, "utf8");
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
