// PIVOT local server: serves the prototype (src/) and the AI API (/api/*).
// Zero dependencies — Node 18+ built-ins only. Run:  node server/ai-proxy.js   → http://localhost:5173
// Keys come from the git-ignored .env at the repo root (see .env.example). Demo-grade, not production.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./lib/env');
const providers = require('./lib/providers');
const svc = require('./lib/services');
const store = require('./lib/store');
const { runLLM } = require('./lib/runner');
const { U } = require('./usecases');
const pipes = require('./pipelines');

const SRC = path.join(ROOT, 'src');
const PORT = Number(process.argv[2]) || Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.md': 'text/markdown' };

// LLM use cases that are a single prompt → JSON call (composites live in pipelines.js).
const DIRECT = ['A1', 'A2', 'B2', 'C4', 'E5', 'E6', 'F1', 'F3', 'F5'];
const PIPES = { reflection: pipes.reflection, 'map-label': pipes.mapLabel, map: pipes.map, report: pipes.report, chat: pipes.chat, simulation: pipes.simulation, image: pipes.image, resources: pipes.resources };

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 8e6) req.destroy(); });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { resolve({}); } });
  });
}
function registry() {
  const out = {};
  Object.values(U).forEach((u) => { out[u.id] = { id: u.id, name: u.name, stage: u.stage, technique: u.technique, level: u.level, kind: u.kind }; });
  return out;
}

async function api(req, res, url) {
  const ctx = { mode: req.headers['x-ai-mode'] === 'live' ? 'live' : 'cached', page: req.headers['x-page'] || '' };
  const p = url.pathname;

  if (p === '/api/status') {
    if (!providers.models.discovered || url.searchParams.get('refresh')) await providers.discover();
    return send(res, 200, {
      keys: svc.keyStatus(),
      models: { llm: providers.models.gemini && providers.models.gemini.replace('models/', ''), embed: providers.models.geminiEmbed && providers.models.geminiEmbed.replace('models/', ''), groq: providers.models.groq, errors: providers.models.errors },
      registry: registry(),
      demo: store.demoInfo(),
    });
  }
  // Demo recording: start → click through the journey → save (writes server/demo/, which is committed).
  if (p === '/api/demo/state') { const s = store.demoState(); return s ? send(res, 200, { state: s, demo: store.demoInfo() }) : send(res, 404, { error: 'No demo recording yet' }); }
  if (p === '/api/demo/start' && req.method === 'POST') return send(res, 200, store.recordStart());
  if (p === '/api/demo/save' && req.method === 'POST') {
    const body = await readBody(req);
    try { return send(res, 200, store.recordSave(body.state)); } catch (e) { return send(res, 409, { error: e.message }); }
  }
  if (p === '/api/log') return send(res, 200, { entries: store.logSince(Number(url.searchParams.get('since') || 0)) });
  if (p === '/api/log/clear' && req.method === 'POST') { store.logClear(); return send(res, 200, { ok: true }); }

  const m = p.match(/^\/api\/(ai|pipeline)\/([\w-]+)$/);
  if (m && req.method === 'POST') {
    const body = await readBody(req);
    try {
      if (m[1] === 'ai') {
        if (!DIRECT.includes(m[2])) return send(res, 404, { error: `unknown use case ${m[2]}` });
        const r = await runLLM(U[m[2]], body.vars || {}, ctx);
        return send(res, 200, { data: r.data, calls: [r.meta] });
      }
      const fn = PIPES[m[2]];
      if (!fn) return send(res, 404, { error: `unknown pipeline ${m[2]}` });
      const r = await fn(body, ctx);
      return send(res, 200, r);
    } catch (e) {
      return send(res, e.noKey ? 424 : 502, { error: e.message, noKey: !!e.noKey, calls: e.calls || (e.meta ? [e.meta] : []) });
    }
  }
  return send(res, 404, { error: 'not found' });
}

// One handler for both hosts: the local server below, and the Vercel function (api/index.js).
async function handle(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  // On Vercel, rewrites pass the original path as ?__p= (see vercel.json)
  const orig = url.searchParams.get('__p');
  if (orig) { url.pathname = orig; url.searchParams.delete('__p'); }
  if (url.pathname.startsWith('/api/')) {
    try { return await api(req, res, url); } catch (e) { return send(res, 500, { error: e.message }); }
  }
  let rel = decodeURIComponent(url.pathname);
  // project docs (plan, process write-up, logs, demo script) are part of the showcase: readable from the AI map page
  if (rel.startsWith('/docs/') && rel.endsWith('.md')) return fs.readFile(path.join(ROOT, 'docs', path.basename(rel)), (err, d) => { res.writeHead(err ? 404 : 200, { 'Content-Type': 'text/markdown; charset=utf-8' }); res.end(d); });
  if (rel.startsWith('/prompts/')) { // prompts are part of the showcase: readable from the AI map page
    const f = path.join(ROOT, 'server', 'prompts', path.basename(rel));
    return fs.readFile(f, (err, d) => { res.writeHead(err ? 404 : 200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(d); });
  }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(SRC, rel);
  if (!file.startsWith(SRC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': `${TYPES[path.extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(data);
  });
}
module.exports = handle;

if (require.main === module) http.createServer(handle).listen(PORT, '127.0.0.1', async () => {
  const k = svc.keyStatus();
  console.log(`PIVOT prototype + AI proxy on http://localhost:${PORT}`);
  console.log(`Keys: ${Object.entries(k).map(([n, v]) => `${n} ${v ? '✓' : '✗'}`).join(' · ')}`);
  await providers.discover();
  console.log(`Models: LLM ${providers.models.gemini || '—'} · embeddings ${providers.models.geminiEmbed || '—'} · Groq ${providers.models.groq || '—'}`);
  if (Object.keys(providers.models.errors).length) console.log('Discovery errors:', providers.models.errors);
});
