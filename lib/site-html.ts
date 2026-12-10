import { existsSync } from "fs";
import { readFile } from "fs/promises";
import path from "path";

const HTML_ROOT = path.join(process.cwd(), "_mirror", "html");

function safeJoin(root: string, candidate: string): string | null {
  const resolved = path.resolve(root, candidate);
  const normalizedRoot = path.resolve(root) + path.sep;
  if (resolved !== path.resolve(root) && !resolved.startsWith(normalizedRoot)) {
    return null;
  }
  return resolved;
}

/** Map a request pathname to a mirrored HTML file on disk. */
export function resolveHtmlPath(pathname: string): string | null {
  let clean = pathname.split("?")[0].split("#")[0];
  if (!clean.startsWith("/")) clean = `/${clean}`;
  if (clean === "/") return safeJoin(HTML_ROOT, "index.html");

  const segments = clean.replace(/^\/+|\/+$/g, "").split("/");
  const last = segments[segments.length - 1] ?? "";

  const candidates: string[] = [];

  if (!last.includes(".")) {
    candidates.push(path.join(...segments, "index.html"));
    candidates.push(`${path.join(...segments)}.html`);
  } else if (last.endsWith(".php")) {
    const withoutPhp = last.slice(0, -4);
    const base = [...segments.slice(0, -1), withoutPhp].join(path.sep);
    candidates.push(`${base}.html`);
    if (withoutPhp === "index") {
      candidates.push(path.join(...segments.slice(0, -1), "index.html"));
    }
  } else if (last.endsWith(".html")) {
    candidates.push(path.join(...segments));
  } else {
    candidates.push(path.join(...segments));
    candidates.push(`${path.join(...segments)}.html`);
  }

  // Common aliases from the live site
  if (clean === "/home.php" || clean === "/home") {
    candidates.unshift("index.html");
  }

  for (const rel of candidates) {
    const abs = safeJoin(HTML_ROOT, rel);
    if (abs && existsSync(abs)) return abs;
  }
  return null;
}

export async function readSiteHtml(pathname: string): Promise<string | null> {
  const file = resolveHtmlPath(pathname);
  if (!file) return null;
  return readFile(file, "utf8");
}
