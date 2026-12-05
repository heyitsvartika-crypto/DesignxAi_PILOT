/* Stage 05B — Co-Design Roadmap: live constraint ripple, lock / edit / swap, notes, print export. */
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
  let lastChange = null;    // label of the constraint that just changed
  let editing = null;

  const money = (n) => (n === 0 ? '≈ ₹0' : n >= 100000 ? `₹${(n / 100000).toFixed(n % 100000 ? 1 : 0)} L` : `₹${n.toLocaleString('en-IN')}`);

  function compute() {
    const plan = AI.draftRoadmap(roleId, P.state);
    const r = rm();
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
    return `<div class="step-card ${cls}" data-step="${s.key}">` +
      `<div class="row">${s.locked ? P.provTag('user').replace('Confirmed by you', 'Locked by you') : s.prov === 'edited' ? P.provTag('edited') : P.provTag('ai')}` +
      (changed ? `<span class="changed">↻ updated for ${esc(lastChange)}</span>` : '') + `</div>` +
      `<div class="st-title" ${isEditing ? 'contenteditable="true"' : ''} data-title="${s.key}">${esc(s.title)}</div>` +
      `<dl><dt>Tests</dt><dd>${esc(s.tests)}</dd><dt>Effort</dt><dd>${s.hrs ? `${s.hrs} hrs` : 'within programme'}</dd><dt>Cost</dt><dd>${money(s.cost || 0)}</dd><dt>Needs</dt><dd>${esc(s.prereq)}</dd></dl>` +
      `<div class="caveat">▼ ${esc(s.caveat)}</div>` +
      (s.locked && s.aiNow && s.aiNow !== s.title ? `<p class="muted" style="font-size:11px;margin:4px 0 0">AI would now suggest “${esc(s.aiNow)}” — kept yours because it’s locked.</p>` : '') +
      `<div class="row" style="margin-top:6px">` +
      (isEditing ? `<button type="button" class="btn sm" data-edit-save="${s.key}">Save</button><button type="button" class="btn sm" data-edit-cancel>Cancel</button>`
        : `<button type="button" class="btn sm" data-lock="${s.key}">${s.locked ? 'Unlock' : '🔒 Lock'}</button>` +
          `<button type="button" class="btn sm" data-edit="${s.key}" ${s.locked ? 'disabled' : ''}>✎ Edit</button>` +
          `<button type="button" class="btn sm" data-swap="${s.key}" ${s.locked || s.altCount < 2 ? 'disabled' : ''}>⇄ Swap${s.altCount > 1 ? ` (${(s.altIdx || 0) + 1}/${s.altCount})` : ''}</button>` +
          (s.prov === 'edited' ? `<button type="button" class="link-btn" data-revert="${s.key}">revert to AI</button>` : '')) +
      `</div></div>`;
  }

  function render() {
    const plan = compute();
    const c = plan.constraints;
    const caps = AI.confirmedCaps(P.state);
    const prevPh = prev ? prev.phases : null;
    app.innerHTML = `<a class="crumb" href="${P.url(`pages/simulation.html?role=${roleId}`)}">← Back to ${esc(role.title)} simulation</a>` +
      `<div class="stage-head"><span class="stage-num">05B</span><div><span class="draft-badge">DRAFT v0.1 · WORK IN PROGRESS — CO-DESIGN WITH AI</span>` +
      `<h1 style="margin-top:8px">Your draft route into ${esc(role.title)}</h1><p>A starting draft shaped around your real life — toggle your constraints below and lock only the steps that feel right. Nothing is final until you lock it.</p></div></div>` +
      `<div class="row" style="justify-content:space-between"><p style="margin:0"><b>${plan.locked} of ${plan.total} steps confirmed by you</b></p>` +
      `<div class="legend-prov">${P.provTag('ai')} AI draft ${P.provTag('user').replace('Confirmed by you', 'Locked by you')} never overwritten ${P.provTag('edited')} your wording</div></div>` +
      `<div class="panel cstrip" aria-label="Constraints"><div><span class="lbl">Time commitment</span>${seg('hours', { 8: 'Keep job · 8 hrs/wk', 15: 'Part-time · 15', 40: 'Full-time' }, c.hours)}</div>` +
      `<div><span class="lbl">Budget &amp; route</span>${seg('budget', L.budget, c.budget)}</div><div><span class="lbl">Target market</span>${seg('geo', L.geo, c.geo)}</div></div>` +
      (lastChange ? `<p class="note">Recalculated for <b>${esc(lastChange)}</b>. Highlighted steps changed; locked steps were kept exactly as you locked them.</p>` : '') +
      `<div class="totals" style="margin-bottom:16px"><div><small class="muted">Total duration</small><b>${plan.totalWeeks} weeks (≈ ${Math.round(plan.totalWeeks / 4.33)} months)</b>${prev && prev.totalWeeks !== plan.totalWeeks ? `<small class="muted">was ${prev.totalWeeks} wks</small>` : ''}</div>` +
      `<div><small class="muted">Est. out-of-pocket</small><b>${money(plan.totalCost)}</b></div><div><small class="muted">Pace</small><b>${c.hours} hrs / week</b></div>` +
      `<div><small class="muted">Built from</small><b>${plan.gaps.length} skill gaps</b><small class="muted">from the ${esc(role.title)} report</small></div></div>` +
      `<p class="muted" style="font-size:12px;margin-top:-8px">This covers preparation up to applying. The job search itself typically adds 3–6 months, which is why the report’s pivot-time estimate is longer.</p>` +
      `<div class="phases">${plan.phases.map((ph, i) => {
        const pp = prevPh && prevPh[i];
        return `<div class="phase"><div class="pn">${ph.n}</div><h3>${esc(ph.title)}</h3><div class="when">${when(ph)} · ${ph.weeks} wks${pp && pp.weeks !== ph.weeks ? `<span class="was">${pp.weeks} wks</span>` : ''}</div>` +
          `${ph.floored ? `<div class="muted" style="font-size:11px">Paced by other people’s calendars, not your hours</div>` : ""}<div class="gr">▲ ${esc(ph.gain)}<br>▼ ${esc(ph.risk)}</div>` +
          ph.steps.map((s, j) => stepHTML(s, pp && pp.steps[j])).join('') + `</div>`;
      }).join('')}</div>` +
      `<div class="rm-foot"><div class="panel"><h3>Co-design notes <small class="muted">— yours; the AI never rewrites these</small></h3>` +
      `<textarea id="notes" placeholder="Questions for a mentor, doubts, things to test…">${esc(P.state.notes || '')}</textarea><small class="muted" id="notes-status">Autosaves as you type</small></div>` +
      `<div class="panel"><h3>Share with a mentor or counsellor</h3><p class="muted" style="font-size:13px">Opens a print-friendly view (save as PDF): your confirmed capabilities, this role, and the roadmap with what’s locked vs draft.</p>` +
      `<button type="button" class="btn-hero" data-export>Export draft for a mentor →</button>` +
      `<p class="muted" style="font-size:12px;margin-top:10px">No plan guarantees a job. Steps assume nothing about what’s affordable for you — swap anything that isn’t.</p></div></div>` +
      `<div class="print-only"><h2>For mentor review</h2><p><b>Capabilities (confirmed by the user):</b> ${caps.map((x) => esc(x.label)).join(', ')}</p><p><b>Direction:</b> ${esc(role.title)} · ${esc(L.hours[c.hours])} · ${esc(L.budget[c.budget])} · ${esc(L.geo[c.geo])}</p><p><b>Notes:</b> ${esc(P.state.notes || '—')}</p></div>`;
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
    if (t.closest('[data-export]')) window.print();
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
  });
  render();
})();
