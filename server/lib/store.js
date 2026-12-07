// Disk cache (demo replay) + AI call log (the evidence trail the AI Inspector shows).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ROOT } = require('./env');

// Vercel's bundle is read-only: cache answers in /tmp there (lost between cold starts; the demo recording still replays)
const CACHE_DIR = process.env.VERCEL ? path.join(require('os').tmpdir(), 'pivot-cache') : path.join(ROOT, 'server', 'cache');
// Committed demo recording: one clean journey's answers, replayed in Cached mode on any machine (no keys needed).
const DEMO_DIR = path.join(ROOT, 'server', 'demo');
const DEMO_STATE = path.join(DEMO_DIR, 'state.json');
const DEMO_MANIFEST = path.join(DEMO_DIR, 'manifest.json');
const LOG_FILE = path.join(CACHE_DIR, 'ai-calls.jsonl');
fs.mkdirSync(CACHE_DIR, { recursive: true });

const hash = (obj) => crypto.createHash('sha1').update(JSON.stringify(obj)).digest('hex').slice(0, 20);

// Keys read or written since the recording started; "save" copies exactly these into server/demo/.
let recording = null;
const touch = (key) => { if (recording) recording.keys.add(key); };

function readJSON(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }

function cacheGet(key) {
  const hit = readJSON(path.join(CACHE_DIR, `${key}.json`)) || readJSON(path.join(DEMO_DIR, `${key}.json`));
  if (hit) touch(key);
  return hit;
}
function cacheSet(key, value) {
  touch(key);
  try { fs.writeFileSync(path.join(CACHE_DIR, `${key}.json`), JSON.stringify(value)); } catch (e) { /* demo: ignore */ }
}

// ---------- demo recording ----------
function demoInfo() {
  const m = readJSON(DEMO_MANIFEST);
  return { available: !!m, recordedAt: m && m.recordedAt, entries: m ? m.entries : 0, hasState: fs.existsSync(DEMO_STATE), recording: recording ? recording.keys.size : null, canRecord: !process.env.VERCEL };
}
function recordStart() { recording = { keys: new Set(), at: new Date().toISOString() }; return demoInfo(); }
function recordSave(state) {
  if (!recording) throw new Error('No recording in progress — press "Start recording" first');
  fs.mkdirSync(DEMO_DIR, { recursive: true });
  // replace the old recording completely, so it never mixes two journeys
  fs.readdirSync(DEMO_DIR).filter((f) => f.endsWith('.json')).forEach((f) => fs.unlinkSync(path.join(DEMO_DIR, f)));
  const counts = {};
  let entries = 0;
  recording.keys.forEach((key) => {
    let v = readJSON(path.join(CACHE_DIR, `${key}.json`));
    if (v == null) return;
    // embeddings: 4 decimals is plenty for similarity scores and halves the file size
    if (key.startsWith('emb-') && Array.isArray(v)) v = v.map((x) => Math.round(x * 1e4) / 1e4);
    fs.writeFileSync(path.join(DEMO_DIR, `${key}.json`), JSON.stringify(v));
    const kind = key.split('-')[0] === 'llm' ? `llm-${key.split('-')[1]}` : key.split('-')[0];
    counts[kind] = (counts[kind] || 0) + 1; entries++;
  });
  if (state) fs.writeFileSync(DEMO_STATE, JSON.stringify(state));
  fs.writeFileSync(DEMO_MANIFEST, JSON.stringify({ recordedAt: new Date().toISOString(), startedAt: recording.at, entries, counts }, null, 1));
  recording = null;
  return demoInfo();
}
const demoState = () => readJSON(DEMO_STATE);

// ---------- call log ----------
const LOG = [];
let seq = 0;
try {
  fs.readFileSync(LOG_FILE, 'utf8').split('\n').filter(Boolean).slice(-300).forEach((l) => { const e = JSON.parse(l); LOG.push(e); seq = Math.max(seq, e.seq || 0); });
} catch (e) { /* no log yet */ }

const clip = (v, n) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v, null, 2);
  return s && s.length > n ? `${s.slice(0, n)}\n… (${s.length - n} more characters)` : s;
};

function logCall(entry) {
  const e = Object.assign({ seq: ++seq, ts: new Date().toISOString() }, entry);
  if (e.prompt) e.prompt = clip(e.prompt, 12000);
  if (e.output) e.output = clip(e.output, 12000);
  LOG.push(e);
  if (LOG.length > 400) LOG.shift();
  try { fs.appendFileSync(LOG_FILE, `${JSON.stringify(e)}\n`); } catch (err) { /* ignore */ }
  return e;
}
const logSince = (n) => LOG.filter((e) => e.seq > (n || 0));
function logClear() { LOG.length = 0; try { fs.writeFileSync(LOG_FILE, ''); } catch (e) { /* ignore */ } }

module.exports = { hash, cacheGet, cacheSet, logCall, logSince, logClear, CACHE_DIR, demoInfo, recordStart, recordSave, demoState };
