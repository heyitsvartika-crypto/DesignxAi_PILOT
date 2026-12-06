// LLM + embedding providers (free tiers): Google Gemini (primary) and Groq (fallback).
// Models are auto-discovered from each provider's /models list so a renamed free model
// doesn't break the demo; .env can pin one (GEMINI_MODEL, GEMINI_EMBED_MODEL, GROQ_MODEL).
const { get, has } = require('./env');

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const GROQ = 'https://api.groq.com/openai/v1';
const TIMEOUT = 45000;
// Free-tier full "flash" models were queueing 30–60 s per call (6 Dec 2026 test) while flash-lite answered in ~1 s,
// so flash-lite is the default and a slow Gemini call is abandoned quickly for the next provider.
const GEMINI_TIMEOUT = Number(get('GEMINI_TIMEOUT_MS', '25000'));

const models = { gemini: null, geminiEmbed: null, groq: null, discovered: false, errors: {} };

async function fetchJSON(url, opts, timeout) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout || TIMEOUT);
  try {
    const res = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
    const text = await res.text();
    let body = null;
    try { body = JSON.parse(text); } catch (e) { body = { raw: text.slice(0, 500) }; }
    if (!res.ok) {
      const msg = (body && body.error && (body.error.message || body.error)) || (body && body.message) || text.slice(0, 300);
      const err = new Error(`${res.status} ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`);
      err.status = res.status;
      throw err;
    }
    return body;
  } catch (e) {
    if (e.name === 'AbortError') { const err = new Error(`timeout after ${(timeout || TIMEOUT) / 1000}s`); err.status = 408; throw err; }
    throw e;
  } finally { clearTimeout(t); }
}

const version = (name) => (name.match(/(\d+(?:\.\d+)?)/) || [0, '0'])[1] * 1;

async function discover() {
  if (has('GEMINI_API_KEY')) {
    try {
      const body = await fetchJSON(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': get('GEMINI_API_KEY') } }, 15000);
      const list = body.models || [];
      const gen = list.filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/.test(m.name));
      const score = (m) => {
        const n = m.name;
        let s = version(n) * 10;
        if (/flash/.test(n)) s += 50;

        if (/preview|exp/.test(n)) s -= 30;
        if (/image|tts|audio|live|vision|thinking|computer|robotics|embedding|nano|learnlm|gemma/.test(n)) s -= 1000;
        if (/pro/.test(n)) s -= 20; // pro models have far tighter free quotas
        return s;
      };
      const pinned = get('GEMINI_MODEL');
      const ranked = gen.filter((m) => score(m) > 0).sort((a, b) => score(b) - score(a));
      const lite = ranked.find((m) => /flash-lite/.test(m.name) && version(m.name) > 0);
      const full = ranked.find((m) => /flash/.test(m.name) && !/lite/.test(m.name));
      models.gemini = pinned ? `models/${pinned.replace(/^models\//, '')}` : ((lite || full || ranked[0] || {}).name || null);
      models.geminiCandidates = [full, lite].concat(ranked).filter(Boolean).map((m) => m.name).filter((n, i, a) => a.indexOf(n) === i).slice(0, 4);
      const emb = list.filter((m) => (m.supportedGenerationMethods || []).some((x) => /embed/i.test(x)));
      const pinnedE = get('GEMINI_EMBED_MODEL');
      models.geminiEmbed = pinnedE ? `models/${pinnedE.replace(/^models\//, '')}` : ((emb.find((m) => /gemini-embedding/.test(m.name)) || emb.find((m) => /text-embedding/.test(m.name)) || emb[0] || {}).name || null);
      delete models.errors.gemini;
    } catch (e) { models.errors.gemini = e.message; }
  }
  if (has('GROQ_API_KEY')) {
    try {
      const body = await fetchJSON(`${GROQ}/models`, { headers: { Authorization: `Bearer ${get('GROQ_API_KEY')}` } }, 15000);
      const ids = (body.data || []).map((m) => m.id);
      const prefs = [/gpt-oss-120b/, /llama-3\.3-70b/, /llama-4-maverick/, /llama-4-scout/, /qwen/, /gpt-oss-20b/, /llama/];
      const pinned = get('GROQ_MODEL');
      models.groq = pinned || prefs.map((re) => ids.find((id) => re.test(id) && !/guard|whisper|tts|prompt/.test(id))).find(Boolean) || ids[0] || null;
      delete models.errors.groq;
    } catch (e) { models.errors.groq = e.message; }
  }
  models.discovered = true;
  return models;
}

function parseJSON(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(t); } catch (e) { /* try to cut the outer object */ }
  const a = t.indexOf('{'); const b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { /* fallthrough */ } }
  const err = new Error('model returned text that is not valid JSON');
  err.badJSON = true;
  throw err;
}

async function geminiGenerate({ system, user, json, temperature, maxTokens, model }) {
  const name = model || models.gemini;
  if (!name) throw new Error('no Gemini model available');
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: { temperature: temperature == null ? 0.4 : temperature, maxOutputTokens: maxTokens || 8192 },
  };
  if (json) body.generationConfig.responseMimeType = 'application/json';
  const res = await fetchJSON(`${GEMINI}/${name}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': get('GEMINI_API_KEY') }, body: JSON.stringify(body),
  }, GEMINI_TIMEOUT);
  const cand = (res.candidates || [])[0];
  if (!cand || !cand.content) throw new Error(`Gemini returned no content (${(res.promptFeedback && res.promptFeedback.blockReason) || (cand && cand.finishReason) || 'unknown'})`);
  const text = (cand.content.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  return { text, tokens: (res.usageMetadata && res.usageMetadata.totalTokenCount) || null, provider: 'Gemini', model: name.replace('models/', '') };
}

async function groqGenerate({ system, user, json, temperature, maxTokens }) {
  if (!models.groq) throw new Error('no Groq model available');
  const body = {
    model: models.groq, temperature: temperature == null ? 0.4 : temperature, max_tokens: maxTokens || 8192,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
  };
  if (json) body.response_format = { type: 'json_object' };
  const res = await fetchJSON(`${GROQ}/chat/completions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get('GROQ_API_KEY')}` }, body: JSON.stringify(body),
  });
  const text = res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content;
  if (!text) throw new Error('Groq returned no content');
  return { text, tokens: (res.usage && res.usage.total_tokens) || null, provider: 'Groq', model: models.groq };
}

// Provider chain: Gemini → (second Gemini model on quota errors) → Groq.
async function generate(opts) {
  if (!models.discovered) await discover();
  const chain = [];
  if (models.gemini) chain.push({ label: `Gemini ${models.gemini.replace('models/', '')}`, fn: () => geminiGenerate(opts) });
  const alt = (models.geminiCandidates || []).find((m) => m !== models.gemini);
  if (alt) chain.push({ label: `Gemini ${alt.replace('models/', '')}`, fn: () => geminiGenerate(Object.assign({}, opts, { model: alt })), onlyOn: [429, 503, 500, 404, 400] });
  if (models.groq) chain.push({ label: `Groq ${models.groq}`, fn: () => groqGenerate(opts) });
  if (!chain.length) { const e = new Error('No LLM key configured (GEMINI_API_KEY or GROQ_API_KEY in .env)'); e.noKey = true; throw e; }
  const attempts = [];
  let lastErr = null;
  for (const step of chain) {
    if (step.onlyOn && lastErr && !step.onlyOn.includes(lastErr.status)) continue;
    try {
      const out = await step.fn();
      if (opts.json) out.data = parseJSON(out.text);
      out.attempts = attempts;
      return out;
    } catch (e) {
      attempts.push(`${step.label}: ${e.message}`);
      lastErr = e;
    }
  }
  const err = new Error(`All providers failed — ${attempts.join(' | ')}`);
  err.attempts = attempts;
  throw err;
}

async function embed(texts) {
  if (!models.discovered) await discover();
  if (!models.geminiEmbed) { const e = new Error('No embedding model (needs GEMINI_API_KEY)'); e.noKey = true; throw e; }
  const out = [];
  for (let i = 0; i < texts.length; i += 90) {
    const chunk = texts.slice(i, i + 90);
    const res = await fetchJSON(`${GEMINI}/${models.geminiEmbed}:batchEmbedContents`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': get('GEMINI_API_KEY') },
      body: JSON.stringify({ requests: chunk.map((t) => ({ model: models.geminiEmbed, content: { parts: [{ text: t }] }, taskType: 'SEMANTIC_SIMILARITY' })) }),
    });
    (res.embeddings || []).forEach((e) => out.push(e.values));
  }
  return { vectors: out, provider: 'Gemini', model: models.geminiEmbed.replace('models/', '') };
}

module.exports = { models, discover, generate, embed, fetchJSON, parseJSON };
