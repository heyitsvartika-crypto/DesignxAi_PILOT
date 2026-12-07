/*
 * PIVOT — live AI client. Talks to server/ai-proxy.js (/api/*), records every AI call for the
 * AI Inspector, and falls back to the rule-based mock (ai-mock.js) when a call fails, a key is
 * missing, or the mode is Offline. Loaded after ai-mock.js and before main.js on every page.
 *
 *   PIVOT_LIVE.ai(id, vars)            → data from one LLM use case (A1, B2, E5, F1, …)
 *   PIVOT_LIVE.pipe(name, body)        → data from a composite pipeline (reflection, map, report, chat, …)
 *   PIVOT_LIVE.attempt(id, liveFn, fallbackFn) → { data, live, error }   (never throws)
 *   PIVOT_LIVE.noAI(id, note)          → logs a deliberate "no AI here" decision (A4, C5, D4)
 *   PIVOT_LIVE.mode / setMode('live' | 'cached' | 'offline')
 */
(function () {
  'use strict';
  const MODE_KEY = 'pivot.aimode';
  const LOG_KEY = 'pivot.ailog.v1';
  const page = (document.body && document.body.dataset.stage) || 'page';

  // Names used when the server can't be reached (the server's /api/status registry wins when it can).
  const NAMES = {
    A1: 'Intent interpretation', A2: 'CV / LinkedIn parsing', A3: 'Voice dictation', A4: 'Starting mode',
    B1: 'Capability extraction', B2: 'Follow-up probes', B3: 'Capability ↔ taxonomy mapping', B4: 'ESCO skill grounding',
    C1: 'Role universe generation', C2: 'Skill distance (ring placement)', C3: 'Market size (bubble size)', C4: '"Connected via" adjacency lines', C5: 'Match Signal',
    D1: 'Live market numbers', D2: 'Evidence retrieval', D3: 'Report synthesis (RAG)', D4: '5–10 year outlook', D5: 'Research-partner chat (RAG)', D6: 'Suggested questions', D7: 'Similar roles',
    E1: 'Day-in-the-life clip curation', E2: 'Field moodboard photos', E3: 'Role reality: deliverables + tone', E4: 'Tone & texture meters', E5: 'Adaptive gut-check question', E6: 'Honest gut-check feedback',
    F1: 'Roadmap draft', F2: 'Constraint ripple', F3: 'Swap: new alternative step', F4: 'Free resource links', F5: 'Mentor brief',
  };

  let mode = 'cached';
  try { mode = localStorage.getItem(MODE_KEY) || 'cached'; } catch (e) { /* storage blocked */ }
  let log = [];
  try { log = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { log = []; }
  const listeners = [];
  let status = null;
  let localSeq = 0;

  function saveLog() { try { localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-150))); } catch (e) { /* quota: drop */ } }
  function emit() { listeners.forEach((fn) => { try { fn(); } catch (e) { /* listener error */ } }); }
  function record(entries) {
    (entries || []).filter(Boolean).forEach((e) => { log.push(Object.assign({ page, at: Date.now() }, e)); });
    if (log.length > 150) log = log.slice(-150);
    saveLog();
    emit();
  }

  const statusP = fetch('/api/status').then((r) => r.json()).then((s) => { status = s; emit(); return s; }).catch(() => { status = { offline: true, keys: {}, models: {}, registry: {} }; emit(); return status; });

  async function post(path, body) {
    if (mode === 'offline') { const e = new Error('Offline mode — using the rule-based fallback'); e.offline = true; throw e; }
    let res;
    try {
      res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ai-mode': mode, 'x-page': page }, body: JSON.stringify(body || {}) });
    } catch (e) { const err = new Error('AI server not reachable (start it with: node server/ai-proxy.js)'); err.unreachable = true; throw err; }
    let json = {};
    try { json = await res.json(); } catch (e) { /* non-JSON */ }
    record(json.calls);
    if (!res.ok) { const err = new Error(json.error || `HTTP ${res.status}`); err.noKey = json.noKey; err.status = res.status; throw err; }
    return json.data;
  }

  const ai = (id, vars) => post(`/api/ai/${id}`, { vars });
  const pipe = (name, body) => post(`/api/pipeline/${name}`, body);

  function fallbackEntry(id, reason) {
    record([{ seq: `f${++localSeq}`, useCase: id, name: name(id), kind: 'fallback', provider: 'Rule-based fallback (ai-mock.js)', ok: true, fallback: true, error: reason }]);
  }

  // Run the live path; on any failure use the mock and log why. Never throws.
  async function attempt(id, liveFn, fallbackFn) {
    try {
      const data = await liveFn();
      return { data, live: true };
    } catch (e) {
      const reason = e.offline ? 'Offline mode selected' : e.noKey ? `AI isn’t connected on this server (no API key set) — ${e.message}` : e.message;
      fallbackEntry(id, reason);
      let data = null;
      try { data = fallbackFn ? await fallbackFn() : null; } catch (err) { data = null; }
      return { data, live: false, error: reason };
    }
  }

  function noAI(id, note) {
    record([{ seq: `n${++localSeq}`, useCase: id, name: name(id), kind: 'none', provider: 'No AI — deterministic code', ok: true, noAI: true, output: note }]);
  }

  function name(id) { return (status && status.registry && status.registry[id] && status.registry[id].name) || NAMES[id] || id; }

  function setMode(m) {
    mode = m;
    try { localStorage.setItem(MODE_KEY, m); } catch (e) { /* ignore */ }
    emit();
  }

  // Small "powered by" tag for any AI-produced block.
  function poweredBy(id, live, extra) {
    const last = [...log].reverse().find((e) => e.useCase === id && !e.noAI);
    if (!live || !last || last.fallback) return `<span class="pb pb-off" title="${id} · ${name(id)} — rule-based offline fallback">⚙ ${id} · offline fallback</span>`;
    const ms = last.ms != null ? ` · ${(last.ms / 1000).toFixed(1)} s` : '';
    return `<span class="pb" title="${id} · ${name(id)}${last.model ? ` · ${last.model}` : ''}">✦ ${id} · ${last.provider}${last.cached ? ' · cached' : ms}${extra ? ` · ${extra}` : ''}</span>`;
  }

  window.PIVOT_LIVE = {
    get mode() { return mode; }, setMode, get status() { return status; }, statusP,
    get log() { return log; }, clearLog() { log = []; saveLog(); emit(); fetch('/api/log/clear', { method: 'POST' }).catch(() => {}); },
    on: (fn) => listeners.push(fn), ai, pipe, attempt, noAI, name, poweredBy, record, NAMES,
  };
})();
