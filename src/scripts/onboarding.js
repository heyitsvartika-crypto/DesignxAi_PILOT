/* Stage 01 — Adaptive Onboarding (3 cards + live provisional intent summary). */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const esc = P.esc;
  const app = document.getElementById('app');
  app.className = 'page';

  const s0 = P.state;
  const draft = JSON.parse(JSON.stringify(s0.intent));
  draft.skipped = draft.skipped || {};
  draft.chips = draft.chips || [];
  const cons = Object.assign({}, s0.constraints, { incomeFloor: s0.constraints.incomeFloor || '' });
  let card = 0;
  let suggestions = []; // pending AI chips (not yet accepted)
  const dismissed = new Set();
  let draftingNow = false;
  let debounce = null;
  const t0 = Date.now();

  const EXAMPLES = [
    { label: 'Choice-driven example', role: 'Operations Manager', years: '12', text: 'I’ve been in operations for 12 years and I’m restless. I’m curious about urban planning and want work with more impact on how cities work, but I can’t afford a big pay cut.' },
    { label: 'Necessity-driven example', role: 'School Coordinator', years: '9', text: 'My school is restructuring and my role is being cut in 3 months. I need something stable soon — I have savings for about six months. Not sure what fits, I just know I’m good with people and logistics.' },
  ];

  const OPTS = {
    context: [['choice', 'Choice-driven', 'I want a change'], ['necessity', 'Necessity-driven', 'Change is happening to me'], ['unsure', 'Not sure yet', '']],
    clarity: [['exploring', 'Exploring openly', 'No specific role in mind'], ['comparing', 'Comparing a few', 'I have 2–3 options'], ['validating', 'Validating one role', 'I have one idea to test']],
    hours: [[8, 'Keep current job', '≈ 8 hrs / week'], [15, 'Part-time', '≈ 15 hrs / week'], [40, 'Full-time / sabbatical', '40 hrs / week']],
    budget: [['low-cost', 'Low-cost', 'Portfolio-led, free resources'], ['certifications', 'Targeted certifications', 'Some spend on courses'], ['degree', 'Formal degree', 'Open to a programme']],
    geo: [['india-metro', 'India Metro', 'Bengaluru · MMR · NCR'], ['global', 'Global / remote', 'Open to remote or abroad']],
  };

  function optGroup(key, list, current, multi) {
    return `<div class="opt-grid" role="group">${list.map(([v, t, sub]) => {
      const on = multi ? current.includes(v) : String(current) === String(v);
      return `<button type="button" class="opt" data-k="${key}" data-v="${v}" aria-pressed="${on}"><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
    }).join('')}</div>`;
  }

  function cardHTML() {
    const prog = `<div class="ob-progress">${[0, 1, 2].map((i) => `<span class="${i <= card ? 'on' : ''}"></span>`).join('')}</div><p class="wire-label">Card ${card + 1} of 3</p>`;
    let body = '';
    if (card === 0) {
      body = `<h2>What’s behind this change?</h2><p class="muted">There’s no wrong answer, and “not sure” is fine.</p>` +
        optGroup('context', OPTS.context, draft.context) +
        `<h2>How clear is your direction right now?</h2>` + optGroup('clarity', OPTS.clarity, draft.clarity);
    } else if (card === 1) {
      body = `<h2>Where are you starting from?</h2>` +
        `<div class="row" style="align-items:flex-start"><label class="field" style="flex:2">Current role<input type="text" data-f="currentRole" value="${esc(draft.currentRole)}" placeholder="e.g. Operations Manager"></label>` +
        `<label class="field" style="flex:1">Years of experience<input type="number" min="0" max="50" data-f="years" value="${esc(draft.years)}"></label></div>` +
        `<label class="field">In your own words — what’s prompting this change? <small>(optional · 2–3 lines · the AI will suggest how to read it, you decide)</small>` +
        `<textarea data-f="story" placeholder="e.g. I’ve been in operations for 12 years and I’m curious about…">${esc(draft.story)}</textarea></label>` +
        `<div class="row"><span class="muted" style="font-size:12px">Try:</span>${EXAMPLES.map((e, i) => `<button type="button" class="link-btn" data-example="${i}">${esc(e.label)}</button>`).join('')}</div>` +
        `<div id="suggest-area" style="margin-top:12px">${suggestHTML()}</div>`;
    } else {
      body = `<h2>Your top 2 priorities</h2><p class="muted">Pick up to two. These shape the Aspiration part of each Match Signal.</p>` +
        optGroup('priorities', P.D.priorities.map((p) => [p, p, '']), draft.priorities || [], true) +
        `<h2>Real-life constraints</h2><p class="muted">You can change these any time — the Roadmap recalculates live.</p>` +
        `<h3>Time</h3>` + optGroup('hours', OPTS.hours, cons.hours) +
        `<h3>Budget &amp; route</h3>` + optGroup('budget', OPTS.budget, cons.budget) +
        `<h3>Target market</h3>` + optGroup('geo', OPTS.geo, cons.geo) +
        `<label class="field">Income floor <small>(optional · private, stays on this device · used only to flag pay dips)</small><input type="text" data-f="incomeFloor" value="${esc(cons.incomeFloor)}" placeholder="e.g. ₹18 LPA"></label>`;
    }
    const hero = card < 2 ? 'Continue →' : 'Start reflecting →';
    return `<div class="panel ob-card">${prog}${body}` +
      `<div class="ob-foot">${card > 0 ? '<button type="button" class="btn" data-nav="back">← Back</button>' : ''}` +
      `<button type="button" class="link-btn" data-nav="skip">Skip / I’m not sure yet</button><span class="spacer"></span>` +
      `<button type="button" class="btn-hero" data-nav="next">${hero}</button></div></div>`;
  }

  function suggestHTML() {
    if (draftingNow) return `<p class="drafting">AI is reading your words…</p>`;
    const pending = suggestions.filter((c) => !dismissed.has(c.dim + c.value) && !draft.chips.some((a) => a.dim === c.dim && a.value === c.value));
    if (!pending.length && !draft.chips.length) return draft.story && draft.story.length > 8 ? `<p class="muted" style="font-size:13px">No clear signals in that text — that’s fine, you can choose directly.</p>` : '';
    return (pending.length ? `<h4>Draft for your review ${P.provTag('ai')}</h4><p class="muted" style="font-size:12px">Suggested from your words. Nothing is applied until you accept it.</p>` +
      pending.map((c) => `<span class="suggest-chip prov-ai" title="Because you wrote: “${esc(c.because)}”">${esc(c.label)} <small>· “${esc(c.because)}”</small>` +
        `<button type="button" data-accept="${esc(c.dim)}|${esc(c.value)}">✓ Accept</button><button type="button" data-dismiss="${esc(c.dim)}|${esc(c.value)}">✕</button></span>`).join('') : '') +
      (draft.chips.length ? `<h4 style="margin-top:10px">Accepted by you</h4>` + draft.chips.map((c) => `<span class="suggest-chip prov-user">✓ ${esc(c.label)} <button type="button" data-unaccept="${esc(c.dim)}|${esc(c.value)}">undo</button></span>`).join('') : '');
  }

  const LABEL = (key, v) => { const o = (OPTS[key] || []).find((x) => String(x[0]) === String(v)); return o ? o[1] : v; };

  function summaryHTML() {
    const val = (v, key) => (v ? esc(key ? LABEL(key, v) : v) : '<span class="not-shared">not shared</span>');
    const fromAI = (dim) => draft.chips.some((c) => c.dim === dim) ? ' <span class="prov-tag tag-user">accepted</span>' : '';
    const pendingN = suggestions.filter((c) => !dismissed.has(c.dim + c.value) && !draft.chips.some((a) => a.dim === c.dim && a.value === c.value)).length;
    const secs = Math.round((Date.now() - t0) / 1000);
    return `<div class="panel summary"><h3>Your intent profile</h3><p class="muted" style="font-size:12px">Provisional — editable later from “Profile &amp; constraints”.</p><dl>` +
      `<dt>Context</dt><dd>${val(draft.context, 'context')}${fromAI('context')}</dd>` +
      `<dt>Clarity</dt><dd>${val(draft.clarity, 'clarity')}${fromAI('clarity')}</dd>` +
      `<dt>Urgency</dt><dd>${draft.urgency === 'high' ? 'Time-sensitive' + fromAI('urgency') : '<span class="not-shared">not shared</span>'}</dd>` +
      `<dt>Background</dt><dd>${val(draft.currentRole)}${draft.years ? ` · ${esc(draft.years)} yrs` : ''}${fromAI('background')}</dd>` +
      `<dt>Curious about</dt><dd>${draft.curiousRole ? esc(P.roleById(draft.curiousRole).title) + fromAI('curiousRole') : '<span class="not-shared">—</span>'}</dd>` +
      `<dt>Priorities</dt><dd>${(draft.priorities || []).length ? esc(draft.priorities.join(' · ')) : '<span class="not-shared">not shared</span>'}${fromAI('priority')}</dd>` +
      `<dt>Time</dt><dd>${esc(LABEL('hours', cons.hours))}</dd><dt>Route</dt><dd>${esc(LABEL('budget', cons.budget))}</dd><dt>Market</dt><dd>${esc(LABEL('geo', cons.geo))}</dd>` +
      `<dt>Income floor</dt><dd>${cons.incomeFloor ? '•••• (private)' : '<span class="not-shared">not shared</span>'}</dd></dl>` +
      (pendingN ? `<p class="note" style="margin-top:12px">${pendingN} AI suggestion${pendingN > 1 ? 's' : ''} waiting for your review.</p>` : '') +
      `<p class="wire-label" style="margin-top:12px">Dry-run timer · target &lt; 90 s · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</p></div>`;
  }

  function render() {
    app.innerHTML = `<div class="stage-head"><span class="stage-num">01</span><div><p class="wire-label">Adaptive onboarding</p><h1>Let’s get just enough context to start</h1><p>Three quick cards, under 90 seconds. Skip anything.</p></div></div>` +
      `<div class="ob-wrap"><div id="card">${cardHTML()}</div><aside id="summary">${summaryHTML()}</aside></div>`;
  }
  function renderSuggest() { const el = document.getElementById('suggest-area'); if (el) el.innerHTML = suggestHTML(); document.getElementById('summary').innerHTML = summaryHTML(); }
  function renderSummary() { document.getElementById('summary').innerHTML = summaryHTML(); }

  function runSuggest() {
    draftingNow = true;
    renderSuggest();
    AI.drafting(600).then(() => {
      draftingNow = false;
      suggestions = AI.suggestIntent(draft.story);
      renderSuggest();
    });
  }

  function applyChip(c) {
    if (c.dim === 'context') draft.context = c.value;
    if (c.dim === 'clarity') draft.clarity = c.value;
    if (c.dim === 'urgency') draft.urgency = c.value;
    if (c.dim === 'curiousRole') draft.curiousRole = c.value;
    if (c.dim === 'background' && !draft.currentRole) draft.currentRole = c.value;
    if (c.dim === 'priority') {
      draft.priorities = (draft.priorities || []).filter((p) => p !== c.value);
      draft.priorities.unshift(c.value);
      draft.priorities = draft.priorities.slice(0, 2);
    }
    draft.chips = draft.chips.filter((x) => !(x.dim === c.dim && x.dim !== 'priority')).concat([c]);
  }

  function finish() {
    draft.mode = AI.startingMode(draft);
    P.update((s) => {
      s.intent = draft;
      s.constraints = { hours: cons.hours, budget: cons.budget, geo: cons.geo, incomeFloor: cons.incomeFloor };
      s.onboarded = true;
      if (draft.curiousRole) s.lastRole = draft.curiousRole;
    });
    window.location.href = P.url('pages/reflection.html');
  }

  app.addEventListener('click', (e) => {
    const t = e.target;
    const opt = t.closest('.opt');
    if (opt) {
      const k = opt.dataset.k;
      let v = opt.dataset.v;
      if (k === 'priorities') {
        const cur = draft.priorities || [];
        if (cur.includes(v)) draft.priorities = cur.filter((x) => x !== v);
        else draft.priorities = cur.concat([v]).slice(-2); // max 2: oldest drops off
      } else if (['hours', 'budget', 'geo'].includes(k)) {
        cons[k] = k === 'hours' ? Number(v) : v;
      } else {
        if (v === 'unsure') v = null;
        draft[k] = v;
      }
      delete draft.skipped[card];
      document.getElementById('card').innerHTML = cardHTML();
      renderSummary();
      return;
    }
    const nav = t.closest('[data-nav]');
    if (nav) {
      const n = nav.dataset.nav;
      if (n === 'back') card = Math.max(0, card - 1);
      if (n === 'skip') {
        draft.skipped[card] = true;
        if (card === 0) { draft.context = null; draft.clarity = null; }
        if (card === 2) { draft.priorities = []; }
        if (card === 2) return finish();
        card++;
      }
      if (n === 'next') { if (card === 2) return finish(); card++; }
      render();
      return;
    }
    const ex = t.closest('[data-example]');
    if (ex) {
      const e2 = EXAMPLES[Number(ex.dataset.example)];
      draft.story = e2.text; draft.currentRole = e2.role; draft.years = e2.years;
      document.getElementById('card').innerHTML = cardHTML();
      runSuggest();
      return;
    }
    const find = (attr) => { const [dim, value] = t.closest(`[${attr}]`).getAttribute(attr).split('|'); return { dim, value }; };
    if (t.closest('[data-accept]')) {
      const { dim, value } = find('data-accept');
      const c = suggestions.find((x) => x.dim === dim && x.value === value);
      if (c) applyChip(c);
      renderSuggest();
      return;
    }
    if (t.closest('[data-dismiss]')) { const { dim, value } = find('data-dismiss'); dismissed.add(dim + value); renderSuggest(); return; }
    if (t.closest('[data-unaccept]')) {
      const { dim, value } = find('data-unaccept');
      draft.chips = draft.chips.filter((x) => !(x.dim === dim && x.value === value));
      if (dim === 'priority') draft.priorities = (draft.priorities || []).filter((p) => p !== value);
      else if (dim === 'curiousRole') draft.curiousRole = null;
      else if (dim !== 'background') draft[dim] = null;
      renderSuggest();
    }
  });

  app.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    if (f === 'incomeFloor') cons.incomeFloor = e.target.value; else draft[f] = e.target.value;
    renderSummary();
    if (f === 'story') { clearTimeout(debounce); debounce = setTimeout(runSuggest, 900); }
  });

  setInterval(() => { if (document.getElementById('summary') && !document.activeElement.matches('input, textarea')) renderSummary(); }, 5000);
  render();
  if (draft.story) suggestions = AI.suggestIntent(draft.story);
})();
