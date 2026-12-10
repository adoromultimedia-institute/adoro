#!/usr/bin/env node
/**
 * Mirror adoromultimedia.com into public/ + _mirror/html preserving hierarchy.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, extname } from 'path';

const ROOT = process.cwd();
const PUBLIC = join(ROOT, 'public');
const HTML_DIR = join(ROOT, '_mirror', 'html');
const BASE = 'https://www.adoromultimedia.com';

const PAGE_PATHS = new Set([
  '/',
  '/index.php',
  '/onlineverification.php',
  '/certificate.php',
  '/home.php',
  '/search.php',
  '/favicon.ico',
  '/site.webmanifest',
]);

const sitemap = readFileSync(join(ROOT, '_mirror', 'sitemap.xml'), 'utf8');
for (const m of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  try {
    const u = new URL(m[1]);
    if (u.hostname.includes('adoromultimedia.com')) PAGE_PATHS.add(u.pathname);
  } catch {
    /* ignore */
  }
}

const assetExt = new Set([
  '.css',
  '.js',
  '.mjs',
  '.map',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.avif',
  '.mp4',
  '.webm',
  '.ogg',
  '.mp3',
  '.wav',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.json',
  '.webmanifest',
  '.xml',
  '.txt',
  '.pdf',
]);

const seen = new Set();
const queue = [];
const failures = [];

function enqueue(urlOrPath, referer = '/') {
  let u;
  try {
    if (
      urlOrPath.startsWith('data:') ||
      urlOrPath.startsWith('mailto:') ||
      urlOrPath.startsWith('tel:') ||
      urlOrPath.startsWith('javascript:') ||
      urlOrPath.startsWith('#')
    ) {
      return;
    }
    u = new URL(urlOrPath, BASE + referer);
  } catch {
    return;
  }
  if (!u.hostname.replace(/^www\./, '').includes('adoromultimedia.com')) return;
  u.hash = '';
  const key = u.origin + u.pathname + u.search;
  if (seen.has(key)) return;
  seen.add(key);
  queue.push(u);
}

function localPathFor(u) {
  let p = u.pathname;
  if (p.endsWith('/')) p += 'index.html';
  if (p === '') p = '/index.html';
  const ext = extname(p).toLowerCase();
  if (
    assetExt.has(ext) ||
    p.startsWith('/images/') ||
    p.startsWith('/assets/') ||
    p.startsWith('/icons/') ||
    p.startsWith('/css/') ||
    p.startsWith('/js/') ||
    p.startsWith('/fonts/') ||
    p.startsWith('/video')
  ) {
    return join(PUBLIC, p.replace(/^\//, ''));
  }
  let htmlName = p.replace(/^\//, '');
  if (htmlName.endsWith('.php')) htmlName = htmlName.slice(0, -4) + '.html';
  if (!htmlName || htmlName === 'index.php') htmlName = 'index.html';
  if (!extname(htmlName)) htmlName = htmlName.replace(/\/?$/, '/index.html');
  return join(HTML_DIR, htmlName);
}

async function fetchBuf(u) {
  const res = await fetch(u.href, {
    headers: {
      'User-Agent': 'AdoroSiteMirror/1.0 (+local clone; owner)',
      Accept: '*/*',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get('content-type') || '';
  const buf = Buffer.from(await res.arrayBuffer());
  return { buf, ct };
}

function extractUrls(text, refererPath) {
  const patterns = [
    /(?:href|src|poster|data-src|data-poster)=["']([^"']+)["']/gi,
    /url\(\s*["']?([^"')]+)["']?\s*\)/gi,
    /srcset=["']([^"']+)["']/gi,
    /imagesrcset=["']([^"']+)["']/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text))) {
      if (re.source.includes('srcset')) {
        for (const part of m[1].split(',')) {
          const url = part.trim().split(/\s+/)[0];
          if (url) enqueue(url, refererPath);
        }
      } else {
        enqueue(m[1], refererPath);
      }
    }
  }
  const abs = text.matchAll(
    /https?:\/\/(?:www\.)?adoromultimedia\.com(\/[^"'\\\s)]+)/gi,
  );
  for (const m of abs) enqueue(m[1], refererPath);
}

function ensureDir(file) {
  mkdirSync(dirname(file), { recursive: true });
}

async function save(u, buf) {
  const dest = localPathFor(u);
  ensureDir(dest);
  writeFileSync(dest, buf);
  if (
    u.pathname.startsWith('/css/') ||
    u.pathname.startsWith('/js/') ||
    u.pathname.endsWith('.js')
  ) {
    const mirror = join(ROOT, '_mirror', u.pathname.replace(/^\//, ''));
    ensureDir(mirror);
    writeFileSync(mirror, buf);
  }
  return dest;
}

async function processOne(u) {
  try {
    const { buf, ct } = await fetchBuf(u);
    await save(u, buf);
    const textTypes =
      /html|css|javascript|json|xml|text|manifest/i.test(ct) ||
      /\.(css|js|html|php|json|xml|webmanifest|svg)$/i.test(u.pathname);
    if (textTypes) {
      extractUrls(buf.toString('utf8'), u.pathname);
    }
    process.stdout.write(`OK ${u.pathname}${u.search} (${buf.length})\n`);
  } catch (err) {
    failures.push({ url: u.href, err: String(err.message || err) });
    process.stdout.write(`FAIL ${u.pathname} ${err.message}\n`);
  }
}

for (const p of PAGE_PATHS) enqueue(p);
for (const p of [
  '/css/site-theme.css',
  '/css/landing.css',
  '/css/shared-header.css',
  '/css/shared-footer.css',
  '/js/landing.js',
  '/clone.js',
  '/shared-header.js',
  '/assets/external/650dac2664ae60a7.ttf',
  '/assets/external/5a87f4b8748eb300.ttf',
  '/assets/external/22d43f06832a07ed.ttf',
  '/images/adoro-landing.mp4',
  '/icons/adoro-16.png',
  '/icons/adoro-32.png',
  '/icons/adoro-180.png',
  '/favicon.ico',
  '/site.webmanifest',
]) {
  enqueue(p);
}

mkdirSync(PUBLIC, { recursive: true });
mkdirSync(HTML_DIR, { recursive: true });

const concurrency = 8;
let active = 0;
let idx = 0;

async function pump() {
  while (idx < queue.length || active > 0) {
    while (active < concurrency && idx < queue.length) {
      const u = queue[idx++];
      active++;
      processOne(u).finally(() => {
        active--;
      });
    }
    await new Promise((r) => setTimeout(r, 40));
  }
}

await pump();
writeFileSync(
  join(ROOT, '_mirror', 'mirror-report.json'),
  JSON.stringify({ downloaded: seen.size, failures, pages: [...PAGE_PATHS] }, null, 2),
);
console.log(`\nDone. Queued/seen=${seen.size} failures=${failures.length}`);
