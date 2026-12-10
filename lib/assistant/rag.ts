import { KNOWLEDGE, type KnowledgeEntry } from "./knowledge";

export type RagChunk = {
  id: string;
  entryId: string;
  title: string;
  text: string;
  tokens: string[];
  links: { label: string; href: string }[];
};

export type RagHit = {
  chunk: RagChunk;
  score: number;
};

const STOP = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "to",
  "in",
  "on",
  "for",
  "is",
  "are",
  "was",
  "were",
  "be",
  "with",
  "at",
  "by",
  "from",
  "as",
  "it",
  "this",
  "that",
  "you",
  "your",
  "our",
  "we",
  "i",
  "me",
  "my",
  "do",
  "does",
  "did",
  "can",
  "could",
  "would",
  "should",
  "what",
  "where",
  "when",
  "who",
  "how",
  "which",
  "about",
  "tell",
  "please",
  "need",
  "want",
  "know",
]);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP.has(t));
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildChunks(entry: KnowledgeEntry): RagChunk[] {
  const baseLinks = entry.links ?? [];
  const chunks: RagChunk[] = [];

  chunks.push({
    id: `${entry.id}:summary`,
    entryId: entry.id,
    title: entry.title,
    text: `${entry.title}. ${entry.summary}`,
    tokens: tokenize(`${entry.title} ${entry.tags.join(" ")} ${entry.summary}`),
    links: baseLinks,
  });

  const sentences = splitSentences(entry.details);
  for (let i = 0; i < sentences.length; i += 2) {
    const slice = sentences.slice(i, i + 2).join(" ");
    chunks.push({
      id: `${entry.id}:d${i}`,
      entryId: entry.id,
      title: entry.title,
      text: slice,
      tokens: tokenize(`${entry.title} ${entry.tags.join(" ")} ${slice}`),
      links: baseLinks,
    });
  }

  // Tag-boost pseudo chunk for precise course/topic hits
  chunks.push({
    id: `${entry.id}:tags`,
    entryId: entry.id,
    title: entry.title,
    text: `${entry.title}. Topics: ${entry.tags.join(", ")}. ${entry.summary}`,
    tokens: tokenize(`${entry.title} ${entry.tags.join(" ")}`),
    links: baseLinks,
  });

  return chunks;
}

const CORPUS: RagChunk[] = KNOWLEDGE.flatMap(buildChunks);

const DOC_FREQ = (() => {
  const df = new Map<string, number>();
  for (const chunk of CORPUS) {
    const unique = new Set(chunk.tokens);
    for (const token of unique) df.set(token, (df.get(token) ?? 0) + 1);
  }
  return df;
})();

const N = CORPUS.length;

function idf(token: string): number {
  const df = DOC_FREQ.get(token) ?? 0;
  return Math.log(1 + (N - df + 0.5) / (df + 0.5));
}

/** BM25-lite over internal knowledge chunks. */
export function retrieveChunks(query: string, limit = 4): RagHit[] {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return [];

  const qSet = new Set(qTokens);
  const avgdl = CORPUS.reduce((sum, c) => sum + c.tokens.length, 0) / Math.max(N, 1);
  const k1 = 1.4;
  const b = 0.75;

  const scored: RagHit[] = [];

  for (const chunk of CORPUS) {
    const tfMap = new Map<string, number>();
    for (const t of chunk.tokens) tfMap.set(t, (tfMap.get(t) ?? 0) + 1);

    let score = 0;
    for (const qt of qSet) {
      const tf = tfMap.get(qt) ?? 0;
      if (!tf) continue;
      const dl = chunk.tokens.length || 1;
      const denom = tf + k1 * (1 - b + (b * dl) / avgdl);
      score += idf(qt) * ((tf * (k1 + 1)) / denom);
    }

    // Exact phrase / title boosts for snappy course matching
    const hay = normalize(`${chunk.title} ${chunk.text}`);
    const nq = normalize(query);
    if (hay.includes(nq) && nq.length > 4) score += 4;
    if (qTokens.some((t) => normalize(chunk.title).includes(t))) score += 1.2;

    if (score > 0.85) scored.push({ chunk, score });
  }

  scored.sort((a, b) => b.score - a.score);

  // Diversity: prefer unique entryIds first
  const picked: RagHit[] = [];
  const seenEntries = new Set<string>();
  for (const hit of scored) {
    if (seenEntries.has(hit.chunk.entryId) && picked.length >= 2) continue;
    seenEntries.add(hit.chunk.entryId);
    picked.push(hit);
    if (picked.length >= limit) break;
  }

  return picked;
}

export function uniqueLinksFromHits(hits: RagHit[], max = 4) {
  const seen = new Set<string>();
  const links: { label: string; href: string }[] = [];
  for (const hit of hits) {
    for (const link of hit.chunk.links) {
      if (seen.has(link.href)) continue;
      seen.add(link.href);
      links.push(link);
      if (links.length >= max) return links;
    }
  }
  return links;
}
