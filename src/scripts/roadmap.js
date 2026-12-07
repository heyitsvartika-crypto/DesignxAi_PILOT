/* Stage 05B — Co-Design Roadmap: live constraint ripple, lock / edit / swap, notes, print export.
 * Steps are compact rows; one opens at a time for its detail and secondary actions (docs/SIMPLIFICATION.md). */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const esc = P.esc;
  const app = document.getElementById('app');
  app.className = 'page';

  const roleId = P.currentRole();
  const role = P.roleById(roleId);
  const L = P.CONSTRAINT_LABELS;

  const rm = () => { const s = P.state; s.roadmap[roleId] = s.roadmap[roleId] || { locks: {}, edits: {}, swaps: {} }; return s.roadmap[roleId]; };
  let prev = null;          // previous computed plan (for ripple highlighting)
  let openStep = null;      // key of the step whose details are expanded
  let lastChange = null;    // label of the constraint that just changed
  let editing = null;

  // ---------- live roadmap: F1 draft, F2 ripple (re-run with locks as fixed context), F3 new alternative, F4 resources, F5 mentor brief ----------
  const LIVE = P.LIVE;
  const MIN_WEEKS = { 1: 3, 2: 6, 3: 8, 4: 8 };
  let f1Busy = false;
  let f1Err = '';
  let f1Timer = null;
  const busyKeys = new Set();
  let briefBusy = false;
  const cSig = () => { const c = P.state.constraints; return `${c.hours}|${c.budget}|${c.geo}`; };
  const toStep = (x) => ({ title: x.title, tests: x.tests, hrs: Math.round(x.hrs || 0), cost: Math.round(x.costINR != null ? x.costINR : x.cost || 0), prereq: x.prereq, caveat: x.caveat });
  function aiPhases() {
    const a = rm().ai;
    if (!a || !a.phases) return null;
    const extra = rm().extraAlts || {};
    const phases = a.phases.map((ph, i) => ({
      n: i + 1, minWeeks: MIN_WEEKS[i + 1], title: ph.title, gain: ph.gain, risk: ph.risk,
      slots: ph.steps.map((s) => ({ key: s.key, alts: [toStep(s)].concat((s.alternatives || []).map(toStep), (extra[`${i + 1}:${s.key}`] || []).map(toStep)) })),
    }));
    // Lock guard (code, not prompt): a locked step the new draft doesn't contain is put back in its phase, unchanged.
    Object.keys(rm().locks).forEach((k) => {
      const [n, slotKey] = k.split(':');
      const ph = phases[Number(n) - 1];
      if (ph && !ph.slots.some((s) => s.key === slotKey)) ph.slots.push({ key: slotKey, alts: [rm().locks[k]] });
    });
    return phases;
  }
  function userCtx() {
    const it = P.state.intent || {};
    return { currentRole: it.currentRole || 'not shared', years: it.years || 'not shared', capabilities: AI.confirmedCaps(P.state).map((c) => c.label) };
  }
  function consText() {
    const c = P.state.constraints;
    return { hoursPerWeek: c.hours, budgetRoute: L.budget[c.budget], targetMarket: L.geo[c.geo] };
  }
  async function runF1() {
    if (!LIVE || f1Busy) return;
    f1Busy = true; f1Err = '';
    render();
    const base = AI.draftRoadmap(roleId, P.state);
    const r0 = rm();
    const locked = Object.keys(r0.locks).map((k) => Object.assign({ slot: k }, r0.locks[k]));
    const rep = P.state.reports && P.state.reports[roleId];
    const gaps = base.gaps.map((g) => `${g.name} (${{ S: 'small', M: 'medium', L: 'large' }[g.effort]} effort)`).concat(rep ? rep.synthesis.bear.slice(0, 2).map((b) => `Risk from market report: ${b.text}`) : []);
    const sig = cSig();
    const r = await LIVE.attempt('F1', () => LIVE.ai('F1', { role: role.title, user: userCtx(), gaps, constraints: consText(), locked: locked.length ? locked : 'none' }), () => null);
    f1Busy = false;
    if (r.data) {
      const last = [...LIVE.log].reverse().find((e) => e.useCase === 'F1' && e.ok && !e.fallback);
      P.update(() => { const x = rm(); x.ai = { sig, phases: r.data.phases, at: Date.now(), by: last ? `${last.provider}${last.cached ? ' · cached' : ''}` : 'LLM' }; x.extraAlts = {}; x.swaps = {}; }, { silent: true });
    } else f1Err = r.error;
    render();
  }
  function f1Banner() {
    if (!LIVE) return '';
    const a = rm().ai;
    if (f1Busy) return P.aiWorking('F1', a ? `Re-drafting the unlocked steps for ${lastChange || 'your new constraints'} — locked steps stay exactly as you locked them…` : 'Drafting your 4-phase route around your gaps, time and budget…');
    if (a) {
      const stale = a.sig !== cSig();
      return `<div class="ai-banner${stale ? ' is-off' : ''}">${P.provTag('ai')} <span><b>AI-drafted roadmap</b> · ${esc(a.by)} · ${new Date(a.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}${stale ? ' · <b>drafted for different constraints</b>' : ' · locks enforced by code, never by the model'}</span><span class="pb">✦ F1</span><span class="pb">✦ F2 ripple</span><span class="spacer"></span><button type="button" class="btn sm" data-f1>↻ Re-draft unlocked steps</button><button type="button" class="link-btn" data-f1-off>use rule-based draft</button></div>`;
    }
    return `<div class="ai-banner is-off">⚙ <span>Rule-based <b>offline draft</b>${f1Err ? ` — AI draft unavailable: ${esc(f1Err)}` : ''}.</span><span class="spacer"></span><button type="button" class="btn sm" data-f1>✦ Draft my roadmap with AI</button></div>`;
  }
  async function runF3(key) {
    const step = prev.phases.flatMap((p) => p.steps).find((s) => s.key === key);
    const ph = prev.phases.find((p) => p.steps.includes(step));
    const slot = ph.slots.find((s) => `${ph.n}:${s.key}` === key);
    busyKeys.add(key); render();
    const r = await LIVE.attempt('F3', () => LIVE.ai('F3', { role: role.title, phase: ph.title, step: { title: step.title, tests: step.tests }, existing: slot.alts.map((a) => a.title), constraints: consText() }), () => null);
    busyKeys.delete(key);
    if (r.data) P.update(() => { const x = rm(); x.extraAlts = x.extraAlts || {}; (x.extraAlts[key] = x.extraAlts[key] || []).push(r.data.alternative); x.swaps[key] = slot.alts.length; delete x.edits[key]; }, { silent: true });
    render();
  }
  async function runF4(key) {
    const step = prev.phases.flatMap((p) => p.steps).find((s) => s.key === key);
    busyKeys.add(key); render();
    const r = await LIVE.attempt('F4', () => LIVE.pipe('resources', { topic: `${step.title} (${role.title})` }), () => []);
    busyKeys.delete(key);
    P.update(() => { const x = rm(); x.res = x.res || {}; x.res[key] = (r.data || []).map((s) => ({ title: s.title, url: s.url })); if (!r.live) x.res[key].failed = true; }, { silent: true });
    render();
  }
  async function exportBrief() {
    if (LIVE && LIVE.mode !== 'offline') {
      briefBusy = true; render();
      const plan = prev;
      const q = P.state.quiz && P.state.quiz[roleId];
      const fr = q && q.answers && q.answers.length >= 3 ? AI.gutCheck(roleId, q.answers, P.state.tonePrefs[roleId] || {}).frictions.map((f) => `${f.label}: ${f.text}`) : [];
      const rep = P.state.reports && P.state.reports[roleId];
      const r = await LIVE.attempt('F5', () => LIVE.ai('F5', { role: role.title, user: Object.assign(userCtx(), { constraints: consText() }), roadmap: plan.phases.map((ph) => ({ phase: ph.title, steps: ph.steps.map((s) => `${s.locked ? '[locked] ' : ''}${s.title}`) })), frictions: fr.length ? fr : 'gut-check not taken', bear: rep ? rep.synthesis.bear.map((b) => b.text) : AI.buildReport(roleId, P.state).bear }), () => null);
      briefBusy = false;
      if (r.data) P.update(() => { rm().brief = Object.assign({ at: Date.now() }, r.data); }, { silent: true });
      render();
    }
    setTimeout(() => window.print(), 50);
  }
  function briefHTML() {
    const b = rm().brief;
    if (!b) return '';
    return `<h3>Brief (AI summary for your conversation · F5)</h3><p>${esc(b.summary)}</p><p><b>Transferable strengths:</b></p><ul>${b.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` +
      `<p><b>What I’m unsure about:</b></p><ul>${b.openQuestions.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p><b>Questions for you:</b></p><ul>${b.askTheMentor.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }

  const money = (n) => (n === 0 ? '≈ ₹0' : n >= 100000 ? `₹${(n / 100000).toFixed(n % 100000 ? 1 : 0)} L` : `₹${n.toLocaleString('en-IN')}`);

  function compute() {
    const plan = AI.draftRoadmap(roleId, P.state);
    const r = rm();
    const ai = aiPhases();
    if (ai) { plan.phases = ai; plan.source = 'ai'; }
    const hours = plan.constraints.hours;
    let week = 1;
    plan.phases.forEach((ph) => {
      let hrs = 0;
      let fixed = 0;
      ph.steps = ph.slots.map((slot) => {
        const key = `${ph.n}:${slot.key}`;
        const idx = (r.swaps[key] || 0) % slot.alts.length;
        const aiStep = slot.alts[idx];
        let step = Object.assign({ key, altIdx: idx, altCount: slot.alts.length, prov: 'ai' }, aiStep);
        if (r.locks[key]) { step = Object.assign({}, r.locks[key], { key, locked: true, prov: 'user', altCount: slot.alts.length, aiNow: aiStep.title }); }
        else if (r.edits[key]) { step.title = r.edits[key]; step.prov = 'edited'; }
        hrs += step.hrs || 0;
        if (step.fixedWeeks) fixed = Math.max(fixed, step.fixedWeeks);
        return step;
      });
      ph.weeks = fixed || Math.max(ph.minWeeks || 2, Math.ceil(hrs / hours));
      ph.floored = !fixed && ph.weeks > Math.ceil(hrs / hours);
      ph.hrs = hrs;
      ph.start = week; ph.end = week + ph.weeks - 1; week = ph.end + 1;
      ph.cost = ph.steps.reduce((s, x) => s + (x.cost || 0), 0);
    });
    plan.totalWeeks = week - 1;
    plan.totalCost = plan.phases.reduce((s, p) => s + p.cost, 0);
    plan.total = plan.phases.reduce((s, p) => s + p.steps.length, 0);
    plan.locked = plan.phases.reduce((s, p) => s + p.steps.filter((x) => x.locked).length, 0);
    return plan;
  }

  function when(ph) {
    const m = (w) => Math.ceil(w / 4.33);
    return ph.end <= 8 ? `Weeks ${ph.start}–${ph.end}` : `Months ${m(ph.start)}–${m(ph.end)}`;
  }

  function seg(key, opts, cur) {
    return `<div class="seg" role="group" aria-label="${key}">${Object.keys(opts).map((v) => `<button type="button" data-c="${key}|${v}" aria-pressed="${String(cur) === v}">${esc(opts[v])}</button>`).join('')}</div>`;
  }

  function stepHTML(s, prevStep) {
    const cls = s.prov === 'ai' ? 'prov-ai' : 'prov-user';
    const changed = prevStep && !s.locked && prevStep.title !== s.title && lastChange;
    const isEditing = editing === s.key;
    const open = isEditing || openStep === s.key || busyKeys.has(s.key);
    const meta = `${s.hrs ? `${s.hrs} hrs` : 'within programme'} · ${money(s.cost || 0)}`;
    return `<div class="step-card ${cls}${open ? ' is-open' : ''}" data-step="${s.key}">` +
      `<div class="row st-head">${s.locked ? P.provTag('user').replace('Confirmed by you', 'Locked') : s.prov === 'edited' ? P.provTag('edited') : P.provTag('ai')}` +
      (changed ? `<span class="changed">↻ updated</span>` : '') + `<span class="spacer"></span>` +
      (isEditing ? '' : `<button type="button" class="btn sm st-lock" data-lock="${s.key}" aria-pressed="${!!s.locked}">${s.locked ? 'Unlock' : 'Lock'}</button>`) + `</div>` +
      `<div class="st-title" ${isEditing ? 'contenteditable="true"' : ''} data-title="${s.key}">${esc(s.title)}</div>` +
      `<button type="button" class="st-toggle" data-open="${s.key}" aria-expanded="${open}"><span>${meta}</span><span>${open ? 'Less ▴' : 'Details ▾'}</span></button>` +
      (open ? `<div class="st-more"><dl><dt>Tests</dt><dd>${esc(s.tests)}</dd><dt>Effort</dt><dd>${s.hrs ? `${s.hrs} hrs` : 'within programme'}</dd><dt>Cost</dt><dd>${money(s.cost || 0)}</dd><dt>Needs</dt><dd>${esc(s.prereq)}</dd></dl>` +
      `<div class="caveat">▼ ${esc(s.caveat)}</div>` +
      (s.locked && s.aiNow && s.aiNow !== s.title ? `<p class="muted" style="font-size:11px;margin:4px 0 0">AI would now suggest “${esc(s.aiNow)}” — kept yours because it’s locked.</p>` : '') +
      `<div class="row" style="margin-top:6px">` +
      (isEditing ? `<button type="button" class="btn sm" data-edit-save="${s.key}">Save</button><button type="button" class="btn sm" data-edit-cancel>Cancel</button>`
        : `<button type="button" class="btn sm" data-edit="${s.key}" ${s.locked ? 'disabled' : ''}>✎ Edit</button>` +
          `<button type="button" class="btn sm" data-swap="${s.key}" ${s.locked || s.altCount < 2 ? 'disabled' : ''}>⇄ Swap${s.altCount > 1 ? ` (${(s.altIdx || 0) + 1}/${s.altCount})` : ''}</button>` +
          (s.prov === 'edited' ? `<button type="button" class="link-btn" data-revert="${s.key}">revert to AI</button>` : '') +
          (LIVE && !s.locked ? `<button type="button" class="btn sm" data-f3="${s.key}" title="F3 · ask the AI for a genuinely different way to reach the same goal" ${busyKeys.has(s.key) ? 'disabled' : ''}>✦ New idea</button>` : '') +
          (LIVE ? `<button type="button" class="link-btn" data-f4="${s.key}" ${busyKeys.has(s.key) ? 'disabled' : ''}>free resources</button>` : '')) +
      `</div>` +
      (busyKeys.has(s.key) ? P.aiWorking('F3', 'Working on this step…') : '') +
      (rm().res && rm().res[s.key] ? (rm().res[s.key].length ? `<ul class="src-list" style="margin-top:6px">${rm().res[s.key].map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></li>`).join('')}</ul><small class="muted">F4 · web search (Tavily) — check that it really is free</small>` : `<small class="muted">No free resources found${rm().res[s.key].failed ? ' (search unavailable — add a Tavily key)' : ''}.</small>`) : '') +
      `</div>` : '') + `</div>`;
  }

  function render() {
    const plan = compute();
    const c = plan.constraints;
    const caps = AI.confirmedCaps(P.state);
    const prevPh = prev ? prev.phases : null;
    app.innerHTML = `<a class="crumb" href="${P.url(`pages/simulation.html?role=${roleId}`)}">← Back to ${esc(role.title)} simulation</a>` +
      `<div class="stage-head"><div><span class="draft-badge">Draft for your review</span>` +
      `<h1 style="margin-top:8px">Your draft route into ${esc(role.title)}</h1><p>Four phases, shaped around your time and budget. Lock the steps that feel right — nothing is final until you do.</p></div></div>` +
      f1Banner() +
      `<div class="panel cstrip" aria-label="Constraints"><div><span class="lbl">Time</span>${seg('hours', { 8: 'Keep job · 8 hrs/wk', 15: 'Part-time · 15', 40: 'Full-time' }, c.hours)}</div>` +
      `<div><span class="lbl">Budget &amp; route</span>${seg('budget', L.budget, c.budget)}</div><div><span class="lbl">Where</span>${seg('geo', L.geo, c.geo)}</div></div>` +
      (lastChange ? `<p class="note">Recalculated for <b>${esc(lastChange)}</b>. Steps marked ↻ changed; locked steps stayed as you locked them.</p>` : '') +
      `<div class="totals" style="margin-bottom:16px"><div><small class="muted">Total duration</small><b>${plan.totalWeeks} weeks (≈ ${Math.round(plan.totalWeeks / 4.33)} months)</b>${prev && prev.totalWeeks !== plan.totalWeeks ? `<small class="muted">was ${prev.totalWeeks} wks</small>` : ''}</div>` +
      `<div><small class="muted">Est. out-of-pocket</small><b>${money(plan.totalCost)}</b></div>` +
      `<div><small class="muted">Built from</small><b>${plan.gaps.length} skill gaps</b><small class="muted">from the ${esc(role.title)} report</small></div><div><small class="muted">Locked by you</small><b>${plan.locked} of ${plan.total} steps</b></div></div>` +
      `<p class="muted" style="font-size:12px;margin-top:-8px">Covers preparation up to applying; the job search usually adds 3–6 months.</p>` +
      `<div class="phases">${plan.phases.map((ph, i) => {
        const pp = prevPh && prevPh[i];
        return `<div class="phase"><div class="pn">${ph.n}</div><h3>${esc(ph.title)}</h3><div class="when">${when(ph)} · ${ph.weeks} wks${pp && pp.weeks !== ph.weeks ? `<span class="was">${pp.weeks} wks</span>` : ''}</div>` +
          `${ph.floored ? `<div class="muted" style="font-size:11px">Paced by other people’s calendars, not your hours</div>` : ""}<button type="button" class="gr" data-gr aria-expanded="false" title="Show the full gain and risk"><span>▲ ${esc(ph.gain)}</span><span>▼ ${esc(ph.risk)}</span></button>` +
          ph.steps.map((s, j) => stepHTML(s, pp && pp.steps[j])).join('') + `</div>`;
      }).join('')}</div>` +
      `<div class="rm-foot"><div class="panel"><h3>Co-design notes <small class="muted">— yours; the AI never rewrites these</small></h3>` +
      `<textarea id="notes" placeholder="Questions for a mentor, doubts, things to test…">${esc(P.state.notes || '')}</textarea><small class="muted" id="notes-status">Autosaves as you type</small></div>` +
      `<div class="panel"><h3>Share with a mentor or counsellor</h3><p class="muted" style="font-size:13px">Opens a print-friendly view (save as PDF): your confirmed capabilities, this role, and the roadmap with what’s locked vs draft.</p>` +
      `<button type="button" class="btn-hero" data-export ${briefBusy ? 'disabled' : ''}>Export draft for a mentor →</button>` +
      (briefBusy ? P.aiWorking('F5', 'Writing a short mentor brief — your notes are copied word for word, not rewritten…') : rm().brief ? `<p class="muted" style="font-size:12px">${P.provTag('ai')} Mentor brief drafted (F5) — it’s in the export.</p>` : '') +
      `<p class="muted" style="font-size:12px;margin-top:10px">No plan guarantees a job. Steps assume nothing about what’s affordable for you — swap anything that isn’t.</p></div></div>` +
      `<div class="print-only"><h2>For mentor review</h2><p><b>Capabilities (confirmed by the user):</b> ${caps.map((x) => esc(x.label)).join(', ')}</p><p><b>Direction:</b> ${esc(role.title)} · ${esc(L.hours[c.hours])} · ${esc(L.budget[c.budget])} · ${esc(L.geo[c.geo])}</p>${briefHTML()}<p><b>My own notes (verbatim):</b> ${esc(P.state.notes || '—')}</p></div>`;
    prev = plan;
  }

  app.addEventListener('click', (e) => {
    const t = e.target;
    const c = t.closest('[data-c]');
    if (c) {
      const [k, v] = c.dataset.c.split('|');
      const val = k === 'hours' ? Number(v) : v;
      if (P.state.constraints[k] === val) return;
      lastChange = k === 'hours' ? L.hours[val] : L[k][val];
      P.update((s) => { s.constraints[k] = val; }); // P.on → render (ripple)
      return;
    }
    const gr = t.closest('[data-gr]');
    if (gr) { const x = gr.getAttribute('aria-expanded') !== 'true'; gr.setAttribute('aria-expanded', String(x)); return; }
    const op = t.closest('[data-open]');
    if (op) { const k = op.dataset.open; openStep = openStep === k ? null : k; lastChange = null; render(); const f = app.querySelector('[data-open="' + k + '"]'); if (f) f.focus(); return; }
    const lk = t.closest('[data-lock]');
    if (lk) {
      const key = lk.dataset.lock;
      const plan = prev;
      const step = plan.phases.flatMap((p) => p.steps).find((s) => s.key === key);
      P.update(() => {
        const r = rm();
        if (r.locks[key]) delete r.locks[key];
        else r.locks[key] = { title: step.title, tests: step.tests, hrs: step.hrs, cost: step.cost, prereq: step.prereq, caveat: step.caveat, fixedWeeks: step.fixedWeeks, altIdx: step.altIdx };
      }, { silent: true });
      lastChange = null; render();
      return;
    }
    const sw = t.closest('[data-swap]');
    if (sw) { P.update(() => { const r = rm(); r.swaps[sw.dataset.swap] = (r.swaps[sw.dataset.swap] || 0) + 1; delete r.edits[sw.dataset.swap]; }, { silent: true }); lastChange = null; render(); return; }
    const ed = t.closest('[data-edit]');
    if (ed) {
      editing = ed.dataset.edit; lastChange = null; render();
      const el = app.querySelector(`[data-title="${editing}"]`); el.focus();
      document.getSelection().selectAllChildren(el);
      return;
    }
    const es = t.closest('[data-edit-save]');
    if (es) {
      const key = es.dataset.editSave;
      const txt = app.querySelector(`[data-title="${key}"]`).textContent.trim();
      P.update(() => { if (txt) rm().edits[key] = txt; }, { silent: true });
      editing = null; render();
      return;
    }
    if (t.closest('[data-edit-cancel]')) { editing = null; render(); return; }
    const rv = t.closest('[data-revert]');
    if (rv) { P.update(() => { delete rm().edits[rv.dataset.revert]; }, { silent: true }); render(); return; }
    if (t.closest('[data-export]')) { exportBrief(); return; }
    if (t.closest('[data-f1]')) { runF1(); return; }
    if (t.closest('[data-f1-off]')) { P.update(() => { const x = rm(); delete x.ai; x.swaps = {}; }, { silent: true }); render(); return; }
    const f3 = t.closest('[data-f3]');
    if (f3) { runF3(f3.dataset.f3); return; }
    const f4 = t.closest('[data-f4]');
    if (f4) { runF4(f4.dataset.f4); return; }
  });

  app.addEventListener('keydown', (e) => {
    if (e.target.dataset && e.target.dataset.title && e.key === 'Enter') { e.preventDefault(); app.querySelector('[data-edit-save]').click(); }
    if (e.target.dataset && e.target.dataset.title && e.key === 'Escape') { editing = null; render(); }
  });

  let noteTimer = null;
  app.addEventListener('input', (e) => {
    if (e.target.id !== 'notes') return;
    const v = e.target.value;
    clearTimeout(noteTimer);
    document.getElementById('notes-status').textContent = 'Saving…';
    noteTimer = setTimeout(() => { P.update((s) => { s.notes = v; }, { silent: true }); document.getElementById('notes-status').textContent = 'Saved on this device'; }, 400);
  });

  P.on(() => {
    // constraint changed from the Profile drawer (not the strip) → still label the ripple
    if (prev && !lastChange) {
      const c = P.state.constraints;
      const k = ['hours', 'budget', 'geo'].find((x) => String(prev.constraints[x]) !== String(c[x]));
      if (k) lastChange = L[k][c[k]];
    }
    render();
    // F2 — constraint ripple: an AI plan drafted for other constraints is re-run (locked steps passed as fixed context).
    if (rm().ai && rm().ai.sig !== cSig() && LIVE && LIVE.mode !== 'offline') { clearTimeout(f1Timer); f1Timer = setTimeout(runF1, 700); }
  });
  render();
  if (LIVE && LIVE.mode !== 'offline' && (!rm().ai || rm().ai.sig !== cSig())) runF1();
})();
