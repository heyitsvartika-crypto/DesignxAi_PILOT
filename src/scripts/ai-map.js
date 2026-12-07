/* X3 — "How AI runs PIVOT": every AI use case by stage, its technique, autonomy level, live status,
 * guardrails and prompt, plus the places we deliberately did NOT use AI. Reads /api/status + the call log. */
(function () {
  'use strict';
  const P = window.PIVOT;
  const LIVE = P.LIVE;
  const esc = P.esc;
  const app = document.getElementById('app');
  app.className = 'page';

  const LADDER = [
    [0, 'No AI', 'Deterministic code — chosen on purpose where users must be able to predict and challenge the result.'],
    [1, 'Assist', 'A tool or model supplies raw material (speech-to-text, search results, live data); the user or code does the rest.'],
    [2, 'Suggest', 'AI drafts something specific (dashed lavender); nothing counts until the user confirms it.'],
    [3, 'Compose', 'AI chains several steps into a draft (a report, a plan); code checks it, the user reviews and locks.'],
    [4, 'Act with approval', 'AI would take an action after a yes. Not used in PIVOT.'],
    [5, 'Autonomous', 'AI acts alone. Never used — career decisions stay with the person.'],
  ];

  const STAGE_ORDER = [
    ['01', 'Onboarding', 'Understands why you’re here'],
    ['02', 'Reflection', 'Finds capabilities in your stories'],
    ['03', 'Bubble Map', 'Builds your personal role universe'],
    ['04', 'Market Report', 'Researches one role with sources'],
    ['05', 'Simulation & Roadmap', 'Lets you feel the work, then plan the route'],
  ];
  const stageOf = (u) => { const s = String(u.stage); return s.startsWith('01') ? '01' : s.startsWith('02') ? '02' : s.startsWith('03') ? '03' : s.startsWith('04') ? '04' : '05'; };

  // Guardrails that run as code (server/usecases.js · pipelines.js), not as prompt wishes.
  const GUARDS = {
    A1: ['Every chip must quote your words verbatim — otherwise dropped', 'Values limited to an allowed set', 'Nothing applies until you accept it'],
    A2: ['Unknown fields come back empty, never invented', 'Output is a draft you edit'],
    A3: ['Runs in the browser; transcript lands in an editable box'],
    B1: ['Evidence quote must appear in your story — otherwise dropped', 'Invented capability IDs reset and re-mapped by embeddings (B3)', 'Duplicates and previously rejected chips suppressed'],
    B2: ['Questions only — never suggestions or judgements'],
    B3: ['Similarity below the threshold → not mapped (stays on your profile, doesn’t move the map)'],
    C1: ['Rule 5: bubbles that are skills or sectors, not professions, are removed', 'Requirements limited to the capability taxonomy', 'The model’s market guess is only a fallback — size comes from live job data'],
    C2: ['Ring = deterministic maths over coverage; the model never places bubbles'],
    C3: ['Live Adzuna vacancy counts → fixed size buckets; source shown on every bubble'],
    C4: ['Each line must name a capability you actually share; verdicts replaced'],
    D2: ['Sources numbered and de-duplicated before the model sees them'],
    D3: ['Claims without a valid source are dropped', 'No sourced growth figure → “insufficient evidence”, not a number', 'Upside without a sourced downside → explicit gap added (rule 8)', 'Directive language removed'],
    D4: ['Curve drawn by code from the sourced figure, with a scenario band'],
    D5: ['“Should I…?” questions are answered as reflection, never a verdict', 'Invented source IDs stripped', 'Directive sentences replaced'],
    E1: ['Only clips that exist in the search results can be picked'],
    E3: ['Grounded in the report’s sources when they exist'],
    E5: ['Each option carries a tone vector the code scores — the model never scores you'],
    E6: ['Gaps computed by code; the model only words them', 'Anti-sycophancy: zero-friction feedback gets one added', 'Verdict language removed'],
    F1: ['Locked steps are restored from your lock store, never from the model', 'Job-guarantee claims removed', 'Calendar floors per phase enforced by code'],
    F3: ['Must differ from the alternatives already offered'],
    F5: ['Your own notes are printed verbatim — the model never rewrites them'],
  };
  const NO_AI_WHY = {
    A4: 'The starting mode changes how PIVOT talks to you, so it’s a visible rule (context + urgency + clarity), not a model’s guess.',
    C5: 'Match Signal = 45% skill overlap + 30% aspiration + 25% viability. A formula you can open and argue with beats an opaque score.',
    D4: 'Forecast curves are drawn by code from a sourced number. An LLM drawing a chart would invent precision.',
    E4: 'Tone meters come from the same E3 call — no extra model, so one estimate and one set of reasons.',
    D6: 'Suggested questions come from the same D3 call that wrote the report, so they are grounded in its sources.',
    F2: 'The ripple is just F1 re-run with your locks as fixed context — the guarantee comes from code, not the model.',
  };
  const SERVICES = [
    ['gemini', 'Google Gemini', 'LLM for every drafting step + embeddings (B3, C2, D7)', 'free tier, no card'],
    ['groq', 'Groq', 'Fallback LLM when Gemini is rate-limited', 'free tier'],
    ['tavily', 'Tavily', 'Web search for report evidence, chat and resources', '1,000 searches / month free'],
    ['adzuna', 'Adzuna India', 'Live vacancies, salaries, employers, regions', 'free developer API'],
    ['esco', 'ESCO (EU)', 'Public skills taxonomy grounding', 'open, no key'],
    ['youtube', 'YouTube Data API', 'Real day-in-the-life clips', 'free quota'],
    ['pexels', 'Pexels', 'Real workplace photos', 'free API'],
    ['speech', 'Web Speech API', 'Voice dictation in the browser', 'built into Chrome / Edge'],
  ];

  function render() {
    const st = LIVE.status || { keys: {}, models: {}, registry: {} };
    const reg = Object.keys(st.registry || {}).length ? st.registry : Object.fromEntries(Object.keys(LIVE.NAMES).map((id) => [id, { id, name: LIVE.NAMES[id], stage: { A: '01', B: '02', C: '03', D: '04', E: '05A', F: '05B' }[id[0]], technique: '', level: null, kind: '' }]));
    const log = LIVE.log;
    const calls = (id) => log.filter((e) => e.useCase === id && !e.fallback && !e.noAI);
    const liveOK = (id) => calls(id).some((e) => e.ok);
    const fellBack = (id) => log.some((e) => e.useCase === id && e.fallback);
    const guardHits = log.reduce((n, e) => n + ((e.guards && e.guards.length) || 0), 0);
    const nKeys = ['gemini', 'groq', 'tavily', 'adzuna', 'youtube', 'pexels'].filter((k) => st.keys && st.keys[k]).length;
    const ids = Object.keys(reg);
    const usesAI = ids.filter((id) => reg[id].kind !== 'none');

    const card = (u) => {
      const none = u.kind === 'none';
      const n = calls(u.id).length;
      const replayed = n && calls(u.id).every((e) => e.cached);
      const state = none ? '<span class="pb pb-off">⚙ no AI by design</span>' : liveOK(u.id) ? `<span class="pb" title="${replayed ? 'Every call this session was served from the cache or the demo recording' : 'Called the live service this session'}">✦ ${replayed ? 'replayed' : 'live'} · ${n} call${n === 1 ? '' : 's'}</span>` : fellBack(u.id) ? '<span class="pb pb-off">⚙ ran on fallback</span>' : '<span class="muted" style="font-size:11px">not run yet</span>';
      const g = GUARDS[u.id];
      const prompt = u.kind === 'llm' ? `<a href="/prompts/${esc(u.id)}.md" target="_blank" rel="noopener" style="font-size:12px">prompt →</a>` : '';
      return `<div class="aim-card ${none ? '' : 'prov-ai'}"><div class="row"><span class="src-id">${esc(u.id)}</span><b>${esc(u.name)}</b><span class="spacer"></span>${u.level != null ? `<span class="aim-lvl" title="${esc(LADDER[u.level][1])}">L${u.level}</span>` : ''}</div>` +
        `<small class="muted">${esc(u.technique || '')}</small>` +
        (none && NO_AI_WHY[u.id] ? `<p style="font-size:12px;margin:6px 0 0">${esc(NO_AI_WHY[u.id])}</p>` : '') +
        (g ? `<ul class="aim-guards">${g.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '') +
        `<div class="row" style="margin-top:6px">${state}<span class="spacer"></span>${prompt}</div></div>`;
    };

    app.innerHTML = `<div class="stage-head"><span class="stage-num">AI</span><div><p class="wire-label">Showcase · how AI runs PIVOT</p><h1>Every place AI works in this platform</h1>` +
      `<p>${usesAI.length} AI use cases across five stages, running only on free services. Each one drafts, the person decides, and code checks the output before anyone sees it. A few places use no AI on purpose.</p></div></div>` +
      `<div class="kpis" style="margin-bottom:18px">` +
      `<div class="kpi"><div class="l">AI use cases</div><div class="v">${usesAI.length}</div><small>${ids.length - usesAI.length} deliberate no-AI decisions</small></div>` +
      `<div class="kpi"><div class="l">Free services connected</div><div class="v">${nKeys + 2} / 8</div><small>ESCO + Web Speech need no key</small></div>` +
      `<div class="kpi"><div class="l">AI calls this session</div><div class="v">${log.filter((e) => !e.noAI && !e.fallback && e.ok).length}</div><small>${log.filter((e) => e.fallback).length} fell back to offline rules</small></div>` +
      `<div class="kpi"><div class="l">Guardrail interventions</div><div class="v">${guardHits}</div><small>times code corrected or blocked an AI output</small></div></div>` +
      `<div class="ai-banner"><span>Mode:</span>${['live', 'cached', 'offline'].map((m) => `<button type="button" class="btn sm" data-mode="${m}" aria-pressed="${LIVE.mode === m}">${{ live: 'Live — always call the models', cached: 'Cached — replay recorded answers when available', offline: 'Offline — rule-based fallback only' }[m]}</button>`).join('')}<span class="spacer"></span><button type="button" class="btn sm" data-open-inspector>✦ Open the AI Inspector</button></div>` +
      demoPanel(st) +

      `<h2>The pipeline, stage by stage</h2>` +
      STAGE_ORDER.map(([n, label, sub]) => {
        const us = ids.map((id) => reg[id]).filter((u) => stageOf(u) === n);
        return `<section class="aim-stage"><h3><span class="stage-num" style="font-size:14px">${n}</span> ${esc(label)} <small class="muted">— ${esc(sub)}</small></h3><div class="aim-grid">${us.map(card).join('')}</div></section>`;
      }).join('') +

      `<div class="two-col" style="margin-top:24px"><div class="panel"><h3>Autonomy ladder</h3><p class="muted" style="font-size:12px">How much each step is allowed to do on its own. PIVOT stops at level 3: AI composes, people decide.</p>` +
      `<ol class="aim-ladder">${LADDER.map(([l, t, d]) => `<li class="${l >= 4 ? 'muted' : ''}"><b>L${l} · ${esc(t)}</b> — ${esc(d)} <small>(${ids.filter((id) => reg[id].level === l).length} use cases)</small></li>`).join('')}</ol></div>` +
      `<div class="panel"><h3>Free services</h3><ul class="src-list">${SERVICES.map(([k, name, what, cost]) => {
        const on = k === 'esco' || k === 'speech' || (st.keys && st.keys[k]);
        return `<li><b>${on ? '●' : '○'} ${esc(name)}</b> — ${esc(what)} <small class="muted">· ${esc(cost)}${on ? '' : ' · key not added'}</small></li>`;
      }).join('')}</ul>` +
      `<p class="muted" style="font-size:12px;margin-top:8px">Models in use: ${esc((st.models && st.models.llm) || '—')} (LLM) · ${esc((st.models && st.models.embed) || '—')} (embeddings)${st.models && st.models.groq ? ` · ${esc(st.models.groq)} (fallback)` : ''}</p></div></div>` +

      `<div class="panel" style="margin-top:16px"><h3>AI in the process (how this was built)</h3><p style="font-size:13px">The concept, research synthesis and this whole AI layer were built with AI in the loop: research and strategy synthesis, wireframe generation, and an AI coding agent that planned the pipelines, wrote the prompts, guardrails and fallbacks, and tested every stage. The build plan is the trace of that process.</p>` +
      `<p><a class="btn sm" href="/docs/AI_PROCESS.md" target="_blank" rel="noopener">Read how AI was used in the process →</a> <a href="/docs/AI_PIPELINE_PLAN.md" target="_blank" rel="noopener" style="font-size:12px;margin-left:8px">the AI pipeline plan</a> · <a href="/docs/offload-log.md" target="_blank" rel="noopener" style="font-size:12px">offload log</a> · <a href="/docs/verification-log.md" target="_blank" rel="noopener" style="font-size:12px">verification log</a></p></div>`;
  }

  // Demo recording: anyone can load it; recording needs the keys (it calls the live services).
  let recNote = '';
  function demoPanel(st) {
    const d = st.demo || {};
    const when = d.recordedAt ? new Date(d.recordedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;
    const canRecord = st.keys && st.keys.gemini && (st.demo || {}).canRecord !== false; // not on Vercel: its files are read-only
    const rec = d.recording != null;
    return `<div class="ai-banner"><span><b>Demo recording</b> · ${when ? `${d.entries} recorded answers from ${esc(when)} — replays in Cached mode, no keys needed` : 'none yet'}${rec ? ` · <b>● recording (${d.recording} answers so far)</b>` : ''}${recNote ? ` · ${esc(recNote)}` : ''}${!rec && canRecord ? ' · <small class="muted">Recording saves every AI answer until you press Save; see docs/DEMO_SCRIPT.md</small>' : ''}</span><span class="spacer"></span>` +
      (d.hasState ? '<button type="button" class="btn sm" data-demo-load>Load demo journey</button>' : '') +
      (canRecord ? (rec ? '<button type="button" class="btn sm" data-demo-save>■ Save recording</button>' : '<button type="button" class="btn sm" data-demo-start>● Start recording</button>') : '') +
      `</div>`;
  }
  async function demoCall(path, body) {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }
  async function refreshDemo() { try { const r = await fetch('/api/status'); LIVE.status.demo = (await r.json()).demo; } catch (e) { /* ignore */ } render(); }

  app.addEventListener('click', async (e) => {
    if (e.target.closest('[data-demo-start]')) {
      try { await demoCall('/api/demo/start'); recNote = 'now reset the prototype (Profile & constraints) and click through the journey, then come back and save'; } catch (err) { recNote = err.message; }
      refreshDemo(); return;
    }
    if (e.target.closest('[data-demo-save]')) {
      try { const d = await demoCall('/api/demo/save', { state: P.state }); recNote = `saved ${d.entries} answers to server/demo/ — commit that folder`; } catch (err) { recNote = err.message; }
      refreshDemo(); return;
    }
    const m = e.target.closest('[data-mode]');
    if (m) { LIVE.setMode(m.dataset.mode); render(); return; }
    if (e.target.closest('[data-open-inspector]')) P.openDrawer('ai');
  });
  LIVE.on(render);
  render();
})();
