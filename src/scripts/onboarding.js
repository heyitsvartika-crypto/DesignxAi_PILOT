/* Stage 01 — Adaptive Onboarding: six one-question steps (see docs/SIMPLIFICATION.md). Answers stay editable in Profile. */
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
  const LIVE = P.LIVE;
  let suggestLive = false;   // did the current suggestions come from the live model?
  let suggestSeq = 0;        // drops stale responses when the user keeps typing
  let readBack = '';
  let cvOpen = false;
  let helpOpen = false; // CV paste · voice · examples live under "Need a hand?"
  let cvBusy = false;
  let cvNote = '';
  let cvDrafted = false;
  let listening = false;
  let recog = null;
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

  const STEPS = 6;
  const QUESTIONS = [
    ['What’s behind this change?', 'There’s no wrong answer, and “not sure” is fine.'],
    ['How clear is your direction right now?', 'This only changes how we guide you — not what you’ll see.'],
    ['Where are you starting from?', 'Your current role and how long you’ve been doing this kind of work.'],
    ['In your own words, what’s prompting this?', 'Two or three lines is plenty. The AI suggests how to read it — you decide.'],
    ['What matters most in what comes next?', 'Pick up to two. They shape the “aspiration” part of each Match Signal.'],
    ['What does real life allow right now?', 'You can change these any time — the roadmap recalculates.'],
  ];
  function cardHTML() {
    const prog = `<div class="ob-progress" aria-hidden="true">${Array.from({ length: STEPS }, (_, i) => `<span class="${i <= card ? 'on' : ''}"></span>`).join('')}</div><p class="wire-label">Step ${card + 1} of ${STEPS}</p>`;
    const [q, hint] = QUESTIONS[card];
    let body = '';
    if (card === 0) body = optGroup('context', OPTS.context, draft.context);
    else if (card === 1) body = optGroup('clarity', OPTS.clarity, draft.clarity);
    else if (card === 2) {
      body = `<div class="row" style="align-items:flex-start"><label class="field" style="flex:2">Current role<input type="text" data-f="currentRole" value="${esc(draft.currentRole)}" placeholder="e.g. Operations Manager"></label>` +
        `<label class="field" style="flex:1">Years of experience<input type="number" min="0" max="50" data-f="years" value="${esc(draft.years)}"></label></div>`;
    } else if (card === 3) {
      body = `<label class="field"><span class="visually-hidden">What’s prompting this change?</span><textarea data-f="story" placeholder="e.g. I’ve been in operations for 12 years and I’m curious about…">${esc(draft.story)}</textarea></label>` +
        (cvDrafted ? `<p class="note">${P.provTag('ai')} Drafted from your CV — edit it so it sounds like you. ${LIVE ? LIVE.poweredBy('A2', true) : ''}</p>` : '') +
        `<div id="suggest-area">${suggestHTML()}</div>` +
        `<details class="ob-help" ${helpOpen || cvOpen ? 'open' : ''}><summary data-help-toggle>Need a hand?</summary><div class="ob-help-body">` +
        `<div class="row">${micBtn()}<button type="button" class="btn sm" data-cv-toggle>${cvOpen ? 'Hide CV paste' : 'Paste your CV / LinkedIn'}</button></div>` +
        (cvOpen ? cvHTML() : '') +
        `<div class="row"><span class="muted" style="font-size:13px">Or try an example:</span>${EXAMPLES.map((e, i) => `<button type="button" class="link-btn" data-example="${i}">${esc(e.label.replace(' example', ''))}</button>`).join('')}</div></div></details>`;
    } else if (card === 4) body = optGroup('priorities', P.D.priorities.map((x) => [x, x, '']), draft.priorities || [], true);
    else {
      const seg = (key) => `<div class="seg" role="group" aria-label="${key}">${OPTS[key].map(([v, t]) => `<button type="button" class="opt-seg" data-k="${key}" data-v="${v}" aria-pressed="${String(cons[key]) === String(v)}">${esc(t)}</button>`).join('')}</div>`;
      body = `<div class="ob-cons"><div><span class="lbl">Time each week</span>${seg('hours')}</div><div><span class="lbl">Budget &amp; route</span>${seg('budget')}</div><div><span class="lbl">Where you’d work</span>${seg('geo')}</div></div>` +
        `<details class="ob-help"><summary>Optional: an income floor</summary><div class="ob-help-body"><label class="field">Private — stays on this device, only used to flag pay dips<input type="text" data-f="incomeFloor" value="${esc(cons.incomeFloor)}" placeholder="e.g. ₹18 LPA"></label></div></details>`;
    }
    const hero = card < STEPS - 1 ? 'Continue →' : 'Start reflecting →';
    return `<div class="ob-card">${prog}<h1 class="ob-q">${q}</h1><p class="muted ob-hint">${hint}</p>${body}` +
      `<div class="ob-foot">${card > 0 ? '<button type="button" class="btn" data-nav="back">← Back</button>' : ''}` +
      `<button type="button" class="link-btn" data-nav="skip">Skip</button><span class="spacer"></span>` +
      `<button type="button" class="btn-hero" data-nav="next">${hero}</button></div></div>`;
  }

  // A3 — voice dictation (browser Web Speech API: free, no key)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function micBtn() {
    if (!SR) return `<span class="muted" style="font-size:12px" title="This browser has no Web Speech API (try Chrome or Edge)">🎙 voice not supported in this browser</span>`;
    return `<button type="button" class="btn sm" data-mic aria-pressed="${listening}">${listening ? '■ Stop dictation' : '🎙 Speak instead'}</button>`;
  }
  function toggleMic() {
    if (!SR) return;
    if (listening && recog) { recog.stop(); return; }
    recog = new SR();
    recog.lang = 'en-IN'; recog.interimResults = true; recog.continuous = true;
    const base = draft.story ? draft.story.trim() + ' ' : '';
    let finalText = '';
    const tStart = Date.now();
    recog.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript + ' '; else interim += ev.results[i][0].transcript;
      }
      draft.story = (base + finalText + interim).trim();
      const ta = app.querySelector('[data-f="story"]');
      if (ta) ta.value = draft.story;
    };
    recog.onerror = (ev) => { if (LIVE) LIVE.record([{ seq: `v${Date.now()}`, useCase: 'A3', name: LIVE.name('A3'), kind: 'browser', provider: 'Web Speech API (browser)', ok: false, error: ev.error }]); };
    recog.onend = () => {
      listening = false;
      if (LIVE && finalText.trim()) LIVE.record([{ seq: `v${Date.now()}`, useCase: 'A3', name: LIVE.name('A3'), kind: 'browser', provider: 'Web Speech API (browser)', model: 'speech recognition · en-IN', ok: true, ms: Date.now() - tStart, output: finalText.trim() }]);
      document.getElementById('card').innerHTML = cardHTML();
      renderSummary();
      if (finalText.trim()) runSuggest();
    };
    listening = true;
    try { recog.start(); } catch (e) { listening = false; }
    document.getElementById('card').innerHTML = cardHTML();
  }

  // A2 — CV / LinkedIn paste → role, years, first-person story draft
  function cvHTML() {
    return `<div class="panel" style="margin:10px 0;padding:12px"><label class="field">Paste your CV or LinkedIn “About + Experience” <small>(sent only to the AI provider for this one call; not stored on a server)</small>` +
      `<textarea data-cv rows="6" placeholder="Paste text here…"></textarea></label>` +
      `<div class="row"><button type="button" class="btn sm" data-cv-run ${cvBusy ? 'disabled' : ''}>Draft my answers from this</button></div>${cvBusy ? P.aiWorking('A2', 'Reading your CV…') : ''}` +
      (cvNote ? `<p class="muted" style="font-size:12px">${cvNote}</p>` : '') + `</div>`;
  }
  async function runCV() {
    const ta = app.querySelector('[data-cv]');
    const text = ta ? ta.value.trim() : '';
    if (text.length < 40) { cvNote = 'Paste a bit more — at least a few lines of your experience.'; document.getElementById('card').innerHTML = cardHTML(); return; }
    cvBusy = true; cvNote = '';
    document.getElementById('card').innerHTML = cardHTML();
    app.querySelector('[data-cv]').value = text;
    const r = await LIVE.attempt('A2', () => LIVE.ai('A2', { text: text.slice(0, 12000) }), () => null);
    cvBusy = false;
    if (r.data) {
      const d = r.data;
      if (d.currentRole) draft.currentRole = d.currentRole;
      if (d.years != null) draft.years = String(d.years);
      if (d.story) draft.story = d.story;
      draft.cvDraft = { domain: d.domain, projects: d.projects || [] };
      cvOpen = false; cvDrafted = true;
      document.getElementById('card').innerHTML = cardHTML();
      renderSummary();
      runSuggest();
    } else {
      cvNote = `The AI couldn’t read this right now (${esc(r.error || 'unavailable')}). CV parsing has no offline fallback — type a few lines in the box above instead.`;
      document.getElementById('card').innerHTML = cardHTML();
    }
  }

  function suggestHTML() {
    if (draftingNow) return P.aiWorking('A1', 'AI is reading your words…');
    const pending = suggestions.filter((c) => !dismissed.has(c.dim + c.value) && !draft.chips.some((a) => a.dim === c.dim && a.value === c.value));
    if (!pending.length && !draft.chips.length) return draft.story && draft.story.length > 8 ? `<p class="muted" style="font-size:13px">No clear signals in that text — that’s fine, you can choose directly.</p>` : '';
    return (readBack && pending.length ? `<p class="readback">${esc(readBack)}</p>` : '') + (pending.length ? `<h4>What the AI heard ${P.provTag('ai')} ${LIVE ? LIVE.poweredBy('A1', suggestLive) : ''}</h4><p class="muted" style="font-size:13px">Accept what’s right. Nothing is applied until you do.</p>` +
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
      `<p class="wire-label test-only" style="margin-top:12px">Dry-run timer · target &lt; 90 s · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</p></div>`;
  }

  function render() {
    app.innerHTML = `<div class="ob-single"><div id="card">${cardHTML()}</div><aside id="summary" hidden></aside></div>`;
    const first = app.querySelector('.opt, input, textarea'); if (first && card > 0) first.focus({ preventScroll: true });
  }
  function renderSuggest() { const el = document.getElementById('suggest-area'); if (el) el.innerHTML = suggestHTML(); document.getElementById('summary').innerHTML = summaryHTML(); }
  function renderSummary() { document.getElementById('summary').innerHTML = summaryHTML(); }

  // A1 — live intent interpretation (Gemini → Groq); rule-based fallback from ai-mock.js
  async function runSuggest() {
    const story = draft.story || '';
    if (story.trim().length < 8) { suggestions = []; readBack = ''; renderSuggest(); return; }
    const my = ++suggestSeq;
    draftingNow = true;
    renderSuggest();
    const roles = P.D.professions.map((r) => ({ id: r.id, title: r.title }));
    const r = LIVE
      ? await LIVE.attempt('A1', () => LIVE.ai('A1', { story, currentRole: draft.currentRole || 'not given', years: draft.years || 'not given', roles }), () => AI.drafting(400).then(() => ({ chips: AI.suggestIntent(story), readBack: '' })))
      : { data: { chips: AI.suggestIntent(story) }, live: false };
    if (my !== suggestSeq) return; // a newer request superseded this one
    draftingNow = false;
    suggestLive = r.live;
    suggestions = ((r.data && r.data.chips) || []).map((c) => (c.dim === 'curiousRole' && !/curious/i.test(c.label) ? Object.assign({}, c, { label: `Already curious about: ${P.roleById(c.value).title}` }) : c));
    readBack = (r.data && r.data.readBack) || '';
    renderSuggest();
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
    // A4 — deliberately NOT AI: a transparent rule the user can predict and challenge.
    if (LIVE) LIVE.noAI('A4', `Starting mode "${draft.mode}" from rules: context=${draft.context || '—'}, urgency=${draft.urgency || '—'}, clarity=${draft.clarity || '—'}. Kept rule-based on purpose.`);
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
    const opt = t.closest('.opt, .opt-seg');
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
      // one-question steps: a single choice moves you on (with a beat so the selection is seen)
      if (card === 0 || card === 1) setTimeout(() => { if (card <= 1) { card++; render(); } }, 260);
      return;
    }
    const nav = t.closest('[data-nav]');
    if (nav) {
      const n = nav.dataset.nav;
      if (n === 'back') card = Math.max(0, card - 1);
      if (n === 'skip') {
        draft.skipped[card] = true;
        if (card === 0) draft.context = null;
        if (card === 1) draft.clarity = null;
        if (card === 4) draft.priorities = [];
        if (card === STEPS - 1) return finish();
        card++;
      }
      if (n === 'next') { if (card === STEPS - 1) return finish(); card++; }
      render();
      return;
    }
    if (t.closest('[data-mic]')) { toggleMic(); return; }
    if (t.closest('[data-cv-toggle]')) { cvOpen = !cvOpen; helpOpen = true; document.getElementById('card').innerHTML = cardHTML(); return; }
    if (t.closest('[data-cv-run]')) { runCV(); return; }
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

  app.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('.ob-help') && card === 3) helpOpen = e.target.open; }, true);

  app.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    if (f === 'incomeFloor') cons.incomeFloor = e.target.value; else draft[f] = e.target.value;
    renderSummary();
    if (f === 'story') { cvDrafted = false; clearTimeout(debounce); debounce = setTimeout(runSuggest, 1400); } // longer pause = fewer free-tier calls
  });

  setInterval(() => { if (document.getElementById('summary') && !document.activeElement.matches('input, textarea')) renderSummary(); }, 5000);
  render();
  if (draft.story) runSuggest();
})();
