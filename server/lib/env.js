// Minimal .env loader (no dotenv). Reads KEY=value lines from the repo-root .env.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

function loadEnv() {
  const file = path.join(ROOT, '.env');
  const out = {};
  if (!fs.existsSync(file)) return out;
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) return;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  });
  return out;
}

// --no-keys (or PIVOT_NO_KEYS=1) ignores .env: shows what a teammate without keys sees (demo recording + offline fallback)
const NO_KEYS = !!process.env.PIVOT_NO_KEYS || process.argv.includes('--no-keys');
const env = NO_KEYS ? {} : Object.assign({}, loadEnv());
const get = (k, d) => (env[k] != null && env[k] !== '' ? env[k] : (NO_KEYS && /_KEY|_ID|_SECRET/.test(k) ? '' : process.env[k]) || d || '');
const has = (k) => !!get(k);

module.exports = { ROOT, env, get, has };
