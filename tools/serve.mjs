import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, appendFile } from 'node:fs/promises';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT || 3000);
const types = {'.php':'text/html; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon','.pdf':'application/pdf'};
async function readJson(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  return JSON.parse(data || '{}');
}

async function handleApi(req, res) {
  if (req.method !== 'POST') { res.writeHead(405).end('Method not allowed'); return true; }
  let body;
  try { body = await readJson(req); } catch { res.writeHead(400, {'Content-Type':'application/json'}).end(JSON.stringify({error:'Invalid JSON'})); return true; }
  if (req.url === '/api/leads') {
    await mkdir(path.resolve(root, '../.local-data'), {recursive: true});
    await appendFile(path.resolve(root, '../.local-data/leads.jsonl'), JSON.stringify({...body, createdAt: new Date().toISOString()}) + '\n');
    res.writeHead(201, {'Content-Type':'application/json'}).end(JSON.stringify({ok:true}));
    return true;
  }
  if (req.url === '/api/chat') {
    const model = process.env.OLLAMA_MODEL || 'llama3.2';
    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const prompt = {model, stream:false, messages:[{role:'system', content:'You are Adoro Multimedia\'s helpful admissions assistant. Answer concisely using only known context: Adoro offers multimedia, animation, visual communication, UI/UX, web design, full stack and related creative courses. If unsure, say so and invite the visitor to submit an enquiry. Never invent fees, dates, accreditation or placement statistics. If the visitor shows buying/admission intent, encourage an enquiry.'}, ...history]};
    try {
      const upstream = await fetch(process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(prompt)});
      const result = await upstream.json();
      if (!upstream.ok) throw new Error(result.error || 'Ollama request failed');
      const reply = result.message?.content || 'Please submit an enquiry and our team will help you.';
      res.writeHead(200, {'Content-Type':'application/json'}).end(JSON.stringify({reply, suggestLead:/admission|enroll|join|fee|course|contact|call|phone/i.test(body.message || ''), whatsappText: body.message || ''}));
    } catch (error) { res.writeHead(503, {'Content-Type':'application/json'}).end(JSON.stringify({error:'Local AI is unavailable'})); }
    return true;
  }
  res.writeHead(404).end('API route not found');
  return true;
}

http.createServer(async (req,res) => {
  if (req.url?.startsWith('/api/')) { await handleApi(req, res); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  if (pathname.endsWith('/')) pathname += 'index.php';
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root)) { res.writeHead(403).end('Forbidden'); return; }
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) { res.writeHead(404).end('Page not found'); return; }
    const headers = {'Content-Type': types[path.extname(file)] || 'application/octet-stream','Accept-Ranges':'bytes'};
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    let start = 0, end = stat.size - 1, status = 200;
    if (range) {
      start = Number(range[1]); end = range[2] ? Math.min(Number(range[2]), end) : end;
      if (start > end) { res.writeHead(416, {'Content-Range':`bytes */${stat.size}`}).end(); return; }
      status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    headers['Content-Length'] = end - start + 1;
    res.writeHead(status, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, {start, end}).pipe(res);
  });
}).listen(port, '127.0.0.1', () => console.log(`Local: http://localhost:${port}`));
