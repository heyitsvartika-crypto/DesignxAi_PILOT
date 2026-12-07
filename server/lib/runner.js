// The one path every AI call takes:
//   prompt template (server/prompts/<ID>.md) → provider chain → JSON parse → schema validation
//   (one self-repair retry) → use-case guardrails → disk cache → call log (AI Inspector).
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./env');
const providers = require('./providers');
const { validate, sketch } = require('./schema');
const store = require('./store');

const PROMPT_DIR = path.join(ROOT, 'server', 'prompts');

function loadPrompt(id) {
  const raw = fs.readFileSync(path.join(PROMPT_DIR, `${id}.md`), 'utf8');
  const sys = raw.split('---SYSTEM---')[1];
  if (!sys) throw new Error(`prompt ${id}.md has no ---SYSTEM--- section`);
  const [system, user] = sys.split('---USER---');
  return { system: system.trim(), user: (user || '').trim() };
}

function fill(tpl, vars) {
  return tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => {
    const v = k.split('.').reduce((o, p) => (o == null ? o : o[p]), vars);
    if (v == null) return '(not provided)';
    return typeof v === 'string' ? v : JSON.stringify(v, null, 1);
  });
}

// Mode: 'live' always calls the provider (and refreshes the cache); 'cached' replays a cached answer when one exists.
async function runLLM(uc, vars, ctx) {
  const t0 = Date.now();
  const p = loadPrompt(uc.id);
  const system = `${fill(p.system, vars)}\n\nRespond with ONLY a JSON object (no prose, no markdown fences) of this shape:\n${sketch(uc.schema)}`;
  const user = fill(p.user, vars);
  const key = `llm-${uc.id}-${store.hash({ system, user, v: uc.version || 1 })}`;
  const base = { useCase: uc.id, name: uc.name, stage: uc.stage, kind: 'llm', page: ctx.page };

  if (ctx.mode !== 'live') {
    const hit = store.cacheGet(key);
    if (hit) {
      const meta = store.logCall(Object.assign({}, base, { provider: hit.provider, model: hit.model, ms: Date.now() - t0, cached: true, tokens: hit.tokens, guards: hit.guards, prompt: `SYSTEM:\n${system}\n\nUSER:\n${user}`, output: hit.data, ok: true }));
      return { data: hit.data, meta };
    }
  }

  let out;
  let errors = [];
  let repaired = false;
  try {
    out = await providers.generate({ system, user, json: true, temperature: uc.temperature });
    errors = validate(uc.schema, out.data);
    if (errors.length) {
      repaired = true;
      const retryUser = `${user}\n\nYour previous answer was rejected by the validator:\n- ${errors.join('\n- ')}\nReturn the corrected JSON only.`;
      out = await providers.generate({ system, user: retryUser, json: true, temperature: 0.2 });
      errors = validate(uc.schema, out.data);
    }
  } catch (e) {
    const meta = store.logCall(Object.assign({}, base, { provider: 'none', ms: Date.now() - t0, ok: false, error: e.message, attempts: e.attempts, prompt: `SYSTEM:\n${system}\n\nUSER:\n${user}`, noKey: !!e.noKey }));
    const err = new Error(e.message); err.meta = meta; err.noKey = e.noKey; throw err;
  }
  if (errors.length) {
    const meta = store.logCall(Object.assign({}, base, { provider: out.provider, model: out.model, ms: Date.now() - t0, ok: false, error: `Schema check failed after one repair attempt: ${errors.join('; ')}`, prompt: `SYSTEM:\n${system}\n\nUSER:\n${user}`, output: out.data }));
    const err = new Error(meta.error); err.meta = meta; throw err;
  }

  const guards = [];
  if (repaired) guards.push('Schema repair: first answer failed validation and was regenerated');
  if (out.attempts && out.attempts.length) guards.push(`Provider fallback: ${out.attempts.join(' → ')}`);
  let data = out.data;
  if (uc.guard) data = uc.guard(data, vars, guards) || data;

  store.cacheSet(key, { data, provider: out.provider, model: out.model, tokens: out.tokens, guards });
  const meta = store.logCall(Object.assign({}, base, { provider: out.provider, model: out.model, ms: Date.now() - t0, cached: false, tokens: out.tokens, guards, prompt: `SYSTEM:\n${system}\n\nUSER:\n${user}`, output: data, ok: true }));
  return { data, meta };
}

// Non-LLM service calls (search, jobs data, media) go through the same cache + log.
async function runService(opts, ctx) {
  const t0 = Date.now();
  const key = `svc-${store.hash({ p: opts.provider, r: opts.request })}`;
  const base = { useCase: opts.useCase, name: opts.name, stage: opts.stage, kind: opts.kind || 'data', provider: opts.provider, page: ctx.page, prompt: typeof opts.request === 'string' ? opts.request : JSON.stringify(opts.request) };
  if (ctx.mode !== 'live') {
    const hit = store.cacheGet(key);
    if (hit) return { data: hit, meta: store.logCall(Object.assign({}, base, { ms: Date.now() - t0, cached: true, ok: true, output: summarise(hit) })) };
  }
  try {
    const data = await opts.fn();
    store.cacheSet(key, data);
    return { data, meta: store.logCall(Object.assign({}, base, { ms: Date.now() - t0, cached: false, ok: true, output: summarise(data) })) };
  } catch (e) {
    const meta = store.logCall(Object.assign({}, base, { ms: Date.now() - t0, ok: false, error: e.message, noKey: !!e.noKey }));
    const err = new Error(e.message); err.meta = meta; err.noKey = e.noKey; throw err;
  }
}

function summarise(data) {
  // generated images are inline data: URLs — keep the call log and AI Inspector readable
  if (data && typeof data.src === 'string' && data.src.startsWith('data:')) return Object.assign({}, data, { src: `[${data.src.slice(5, data.src.indexOf(';'))} image · ${Math.round((data.src.length * 3) / 4 / 1024)} KB, inline]` });
  if (Array.isArray(data)) return data.slice(0, 6);
  return data;
}

// Embeddings: cached per text, so the map only embeds new capabilities/roles.
async function runEmbed(texts, ctx, uc) {
  const t0 = Date.now();
  const keys = texts.map((t) => `emb-${store.hash(t)}`);
  const vectors = keys.map((k) => (ctx.mode !== 'live' ? store.cacheGet(k) : null));
  const missing = texts.map((t, i) => (vectors[i] ? null : i)).filter((i) => i != null);
  let provider = 'cache'; let model = null;
  if (missing.length) {
    try {
      const res = await providers.embed(missing.map((i) => texts[i]));
      provider = res.provider; model = res.model;
      missing.forEach((i, j) => { vectors[i] = res.vectors[j]; store.cacheSet(keys[i], res.vectors[j]); });
    } catch (e) {
      const meta = store.logCall({ useCase: uc.id, name: uc.name, stage: uc.stage, kind: 'embed', provider: 'none', page: ctx.page, ms: Date.now() - t0, ok: false, error: e.message, noKey: !!e.noKey });
      const err = new Error(e.message); err.meta = meta; err.noKey = e.noKey; throw err;
    }
  }
  const meta = store.logCall({
    useCase: uc.id, name: uc.name, stage: uc.stage, kind: 'embed', provider: missing.length ? provider : 'Gemini', model: model || (providers.models.geminiEmbed || '').replace('models/', ''),
    page: ctx.page, ms: Date.now() - t0, cached: !missing.length, ok: true,
    prompt: `${texts.length} texts (${missing.length} newly embedded):\n${texts.slice(0, 30).map((t) => `• ${t.slice(0, 120)}`).join('\n')}`,
    output: `${vectors.length} vectors × ${vectors[0] ? vectors[0].length : 0} dimensions`,
  });
  return { vectors, meta };
}

module.exports = { runLLM, runService, runEmbed, loadPrompt };
