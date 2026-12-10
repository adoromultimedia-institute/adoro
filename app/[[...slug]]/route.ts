import { injectAssistant } from "@/lib/assistant/inject";
import { readSiteHtml } from "@/lib/site-html";

type RouteContext = {
  params: Promise<{ slug?: string[] }>;
};

function pathnameFromSlug(slug?: string[]): string {
  if (!slug || slug.length === 0) return "/";
  return `/${slug.join("/")}`;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const pathname = pathnameFromSlug(slug);
  const html = await readSiteHtml(pathname);

  if (!html) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(injectAssistant(html), {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
