// Disk cache (demo replay) + AI call log (the evidence trail the AI Inspector shows).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ROOT } = require('./env');

const CACHE_DIR = path.join(ROOT, 'server', 'cache');
const LOG_FILE = path.join(CACHE_DIR, 'ai-calls.jsonl');
fs.mkdirSync(CACHE_DIR, { recursive: true });

const hash = (obj) => crypto.createHash('sha1').update(JSON.stringify(obj)).digest('hex').slice(0, 20);

function cacheGet(key) {
  const f = path.join(CACHE_DIR, `${key}.json`);
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; }
}
function cacheSet(key, value) {
  try { fs.writeFileSync(path.join(CACHE_DIR, `${key}.json`), JSON.stringify(value)); } catch (e) { /* demo: ignore */ }
}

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

module.exports = { hash, cacheGet, cacheSet, logCall, logSince, logClear, CACHE_DIR };
