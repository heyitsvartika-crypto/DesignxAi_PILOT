/* Stage 05A — Industry Simulation Whiteboard: 4 zones, draggable cards, pan/zoom, tone meters, adaptive 3-question gut-check, Guided Walkthrough. */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const D = P.D;
  const esc = P.esc;
  const app = document.getElementById('app');

  const roleId = P.currentRole();
  const role = P.roleById(roleId);
  P.markExplored(roleId);

  // ---------- curated content (mock "practitioner media" — placeholders, credited, never "a typical day") ----------
  const THEME_MEDIA = {
    urban: {
      videos: [
        { t: `Site walk: reading a junction with ${AI.an(role.title)} ${role.title}`, len: '6 min', quote: '“Half the job is noticing what people actually do, not what the plan says they do.”', sum: ['Morning walk-through of a congested junction', 'Counting pedestrians by hand for 40 minutes', 'Sketching three quick options on a clipboard'] },
        { t: 'The ward-committee meeting that went sideways', len: '9 min', quote: '“We lost the vote, and that’s normal. You come back in three months.”', sum: ['Residents push back on a parking change', 'Planner negotiates a phased trial instead', 'Decision deferred to the next cycle'] },
        { t: 'The unglamorous part: drafting a compliance note', len: '4 min', quote: '“Most days are documents. The site walks are the fun 20%.”', sum: ['Checking a layout against setback rules', 'Formatting for the approval authority', 'Waiting for comments — often weeks'] }],
      mood: ['Hand-annotated ward map on a site table', 'Community workshop with sticky notes', 'Office desk: GIS screen + printed by-laws'],
      deliverables: [['Zoning masterplan', 'Land-use map + rules for a ward or town', 'Development authority, councillors', '6–18 months'], ['Mobility blueprint', 'Street and transit changes with phasing', 'Metro/transport authority', '3–9 months'], ['Policy deck', '15 slides arguing for one change', 'Commissioner, elected reps', '2–4 weeks'], ['Ward survey report', 'What residents need, with evidence', 'Municipal corporation', '1–3 months']],
    },
    strategy: {
      videos: [
        { t: `A week of workshops with ${AI.an(role.title)} ${role.title}`, len: '7 min', quote: '“The workshop is the easy bit. Getting the follow-up to happen is the job.”', sum: ['Running a 3-hour mapping session', 'Disagreement between ops and finance', 'Turning sticky notes into a plan'] },
        { t: 'When the client changes the brief', len: '8 min', quote: '“You re-scope on a Sunday night more often than you’d like.”', sum: ['Brief changes 48 hours before a review', 'Team re-prioritises', 'Partner reframes the story'] },
        { t: 'The unglamorous part: slide polishing at 11 pm', len: '3 min', quote: '“Nobody tells you about the formatting.”', sum: ['Aligning charts for a steering deck', 'Three rounds of comments', 'Version control chaos'] }],
      mood: ['Wall of process sticky notes', 'Client steering-committee room', 'Laptop with a service blueprint'],
      deliverables: [['Service blueprint', 'Front-stage and back-stage map of a service', 'Product & ops leads', '2–6 weeks'], ['Steering-committee deck', 'Options, trade-offs, recommendation', 'Leadership team', '1–3 weeks'], ['Process map', 'Current vs future state with pain points', 'Operations managers', '1–2 weeks'], ['Business case', 'Costs, benefits, risks for one change', 'Finance & sponsors', '2–4 weeks']],
    },
    climate: {
      videos: [
        { t: `Inside an emissions audit with ${AI.an(role.title)} ${role.title}`, len: '6 min', quote: '“The data is never complete. Your job is to say how incomplete, honestly.”', sum: ['Visiting a supplier’s plant', 'Reconciling fuel bills with meter data', 'Flagging gaps for the disclosure'] },
        { t: 'Board meeting: the target that slipped', len: '8 min', quote: '“You become the person who brings bad news, kindly.”', sum: ['Presenting a missed interim target', 'Board pushes for offsets', 'Analyst argues for real reductions'] },
        { t: 'The unglamorous part: a 200-row disclosure template', len: '4 min', quote: '“Most of my March is spreadsheets.”', sum: ['Filling a BRSR template', 'Chasing three departments for numbers', 'Assurance comments'] }],
      mood: ['Plant floor with metering equipment', 'Spreadsheet of supplier emissions', 'Field visit to a recycling yard'],
      deliverables: [['Emissions inventory', 'Scope 1–3 baseline with assumptions', 'Sustainability head, auditors', '1–3 months'], ['Disclosure section', 'BRSR / GRI section with evidence', 'Regulators, investors', '4–8 weeks'], ['Supplier scorecard', 'Ranking suppliers by impact + risk', 'Procurement', '2–6 weeks'], ['Transition plan', 'Pathway to an interim target', 'Board', '2–4 months']],
    },
  };
  const M = THEME_MEDIA[role.theme];
  const DIMS = D.toneDims;

  const st = () => P.state;
  const quiz = () => (st().quiz[roleId] = st().quiz[roleId] || { answers: [] });
  const userSliders = () => (st().tonePrefs[roleId] = st().tonePrefs[roleId] || {});
  let view = 'board';
  let guidedStep = 0;
  let openCards = new Set();
  let bv = { x: 0, y: 0, k: 1 };

  // ---------- zone content builders (shared by Board + Guided) ----------
  function videoCard(v, i) {
    const open = openCards.has(`v${i}`);
    return `<span class="grip">⠿ drag</span><b>▶ ${esc(v.t)}</b><br><small>${v.len} · Practitioner channel (placeholder link) · one clip is not “a typical day”</small>` +
      (open ? `<div class="ph-img" style="height:120px">video frame<br>(clip unavailable offline)</div>` +
        `<p style="margin:4px 0"><span class="prov-tag tag-sample">Direct quote</span> ${esc(v.quote)}</p>` +
        `<div class="prov-ai" style="padding:6px"><span class="prov-tag tag-ai">AI paraphrase</span><ul style="margin:4px 0;padding-left:16px">${v.sum.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` +
        `<button type="button" class="btn sm" data-toggle-card="v${i}">Collapse</button>`
        : `<div class="ph-img" style="height:70px">▶ preview</div><button type="button" class="btn sm" data-toggle-card="v${i}">Play / expand</button>`);
  }
  function moodCard(m) { return `<span class="grip">⠿</span><div class="ph-img">photo</div><small>${esc(m)}</small>`; }
  function delivCard(d, i) {
    const open = openCards.has(`d${i}`);
    return `<span class="grip">⠿</span><b>📄 ${esc(d[0])}</b>` + (open
      ? `<dl style="margin:6px 0;font-size:12px"><dt class="muted">What it is</dt><dd style="margin:0 0 4px">${esc(d[1])}</dd><dt class="muted">Who it’s for</dt><dd style="margin:0 0 4px">${esc(d[2])}</dd><dt class="muted">Time to make</dt><dd style="margin:0">${esc(d[3])}</dd></dl><button type="button" class="btn sm" data-toggle-card="d${i}">Flip back</button>`
      : `<div class="ph-img" style="height:50px">sample page</div><button type="button" class="btn sm" data-toggle-card="d${i}">What is this?</button>`);
  }

  function inferredPrefs() { return AI.gutCheck(roleId, quiz().answers, {}).prefs; }

  function metersHTML() {
    const mine = userSliders();
    const inf = inferredPrefs();
    return `<p class="muted" style="font-size:11px;margin-bottom:8px">Black line = this role (curated estimate). Slider = where you’d like to be — drag it.</p>` + DIMS.map((d, i) => {
      const own = mine[d.id] != null;
      const v = own ? mine[d.id] : inf[d.id];
      const gap = v == null ? null : Math.abs(role.tone[i] - v);
      const gapTxt = gap == null ? '<span class="muted">not set yet</span>' : gap < 20 ? 'Close match' : gap < 35 ? 'Some gap' : '<b>Notable gap</b>';
      const prov = own ? '<span class="prov-tag tag-user">set by you</span>' : v != null ? '<span class="prov-tag tag-ai">AI · from quiz</span>' : '';
      return `<div class="meter"><div class="row"><b>${esc(d.label)}</b>${prov}<span class="spacer"></span><span class="gap">${gapTxt}</span></div>` +
        `<div class="track ${own ? 'prov-user' : v != null ? 'prov-ai' : ''}"><span class="role-mark" style="left:${role.tone[i]}%" title="Role: ${role.tone[i]}"></span></div>` +
        `<input type="range" min="0" max="100" value="${v == null ? 50 : v}" data-slider="${d.id}" aria-label="${esc(d.label)}: where you'd like to be" style="${v == null ? 'opacity:.4' : ''}">` +
        `<div class="ends"><span>${esc(d.lo)}</span><span>${esc(d.hi)}</span></div></div>`;
    }).join('') + (Object.keys(mine).length ? `<button type="button" class="link-btn" data-reset-sliders>Reset my sliders to quiz inference</button>` : '');
  }

  function quizHTML() {
    const q = quiz();
    if (q.answers.length >= 3) return feedbackHTML();
    const nx = AI.nextQuestion(roleId, q.answers);
    return `<p class="wire-label">Question ${q.answers.length + 1} of 3 · answer before any feedback</p>` +
      (nx.reason ? `<p class="probe prov-ai" style="font-size:11px">${P.provTag('ai')} ${esc(nx.reason)}</p>` : '') +
      `<p><b>${esc(nx.q.text)}</b></p>${nx.q.opts.map((o, i) => `<button type="button" class="opt" data-answer="${nx.q.id}|${i}">${esc(o.t)}</button>`).join('')}` +
      (q.answers.length ? `<button type="button" class="link-btn" data-quiz-back>← change previous answer</button>` : '');
  }

  function feedbackHTML() {
    const fb = AI.gutCheck(roleId, quiz().answers, userSliders());
    return `<div class="feedback prov-ai"><p>${P.provTag('ai')} <b>Gut-check feedback</b></p><p style="font-size:14px"><b>${esc(fb.headline)}</b></p>` +
      (fb.frictions.length ? `<ul>${fb.frictions.map((f) => `<li><b>${esc(f.label)}:</b> ${esc(f.text)}</li>`).join('')}</ul>` : '') +
      (fb.type === 'aligned' ? `<p><b>▼ What could still go wrong:</b> ${esc(fb.stillWrong)}.</p>` : '') +
      (fb.inconsistent.length ? `<p class="note">Your answers pulled in two directions on ${esc(fb.inconsistent.join(', '))} — worth sitting with before deciding.</p>` : '') +
      `<p style="margin-top:8px"><b>${fb.type === 'aligned' ? 'Also with a similar texture:' : 'Adjacent roles that may fit your answers better:'}</b></p>` +
      `<ul class="plain-list">${fb.alts.map((a) => `<li style="margin-bottom:4px"><a href="#" data-open-role="${a.id}">${esc(a.title)}</a> <small class="muted">— ${esc(a.why)}</small> · <a href="${P.url(`index.html?focus=${a.id}`)}" style="font-size:12px">see on map</a></li>`).join('')}</ul>` +
      `<p class="muted" style="font-size:11px">Feedback is rule-based on your answers${Object.keys(userSliders()).length ? ' and your slider settings' : ''}. It reflects patterns, not your future — you decide.</p>` +
      `<button type="button" class="btn sm" data-quiz-reset>Retake the gut-check</button></div>`;
  }

  // ---------- Board view ----------
  const BOARD_W = 1400; const BOARD_H = 900;
  const ZONES = [
    { n: 1, t: 'Day-in-the-life video wall', s: 'Real practitioner voices — including the boring parts', x: 10, y: 10, w: 680, h: 430 },
    { n: 2, t: 'Field moodboard & tangible outputs', s: 'What you’d actually spend your hours producing', x: 710, y: 10, w: 680, h: 430 },
    { n: 3, t: 'Tone & texture meters', s: 'Spot mismatches with how you like to work', x: 10, y: 460, w: 680, h: 430 },
    { n: 4, t: '3-question gut-check', s: 'Honest feedback, not cheerleading', x: 710, y: 460, w: 680, h: 430 },
  ];
  function cards() {
    const c = [];
    M.videos.forEach((v, i) => c.push({ id: `v${i}`, x: 24 + i * 222, y: 70, w: 210, html: () => videoCard(v, i) }));
    M.mood.forEach((m, i) => c.push({ id: `m${i}`, x: 724 + i * 150, y: 70, w: 140, html: () => moodCard(m) }));
    M.deliverables.forEach((d, i) => c.push({ id: `d${i}`, x: 724 + i * 164, y: 250, w: 156, html: () => delivCard(d, i) }));
    c.push({ id: 'meters', x: 24, y: 510, w: 650, html: () => `<span class="grip">⠿ drag</span><div id="meters">${metersHTML()}</div>`, big: true });
    c.push({ id: 'quiz', x: 724, y: 510, w: 650, html: () => `<span class="grip">⠿ drag</span><div id="quiz" class="quiz-card">${quizHTML()}</div>`, big: true });
    return c;
  }

  function boardHTML() {
    const pos = (st().board[roleId]) || {};
    return `<div class="board-viewport" id="bvp"><div class="board-ctrl"><button type="button" class="btn sm" data-bzoom="-1">−</button><button type="button" class="btn sm" data-bzoom="1">+</button><button type="button" class="btn sm" data-bfit>Fit board</button><button type="button" class="btn sm" data-bresetcards>Tidy cards</button></div>` +
      `<div class="board" id="board" style="width:${BOARD_W}px;height:${BOARD_H}px">` +
      ZONES.map((z) => `<div class="zone" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px"><header><span class="zn">${z.n}</span><b>${esc(z.t)}</b><small class="muted">${esc(z.s)}</small></header></div>`).join('') +
      cards().map((c) => { const p = pos[c.id] || c; return `<div class="card ${openCards.has(c.id) ? 'is-open' : ''}" data-card="${c.id}" style="left:${p.x}px;top:${p.y}px;width:${c.w}px">${c.html()}</div>`; }).join('') +
      `</div></div>`;
  }

  function fitBoard() {
    const vp = document.getElementById('bvp');
    if (!vp) return;
    const k = Math.min(vp.clientWidth / (BOARD_W + 20), vp.clientHeight / (BOARD_H + 20));
    bv = { k, x: (vp.clientWidth - BOARD_W * k) / 2, y: 10 };
    applyBoard();
  }
  function applyBoard() { const b = document.getElementById('board'); if (b) b.style.transform = `translate(${bv.x}px,${bv.y}px) scale(${bv.k})`; }

  // ---------- Guided view (linear, rule 6 alternative) ----------
  function guidedHTML() {
    const z = ZONES[guidedStep];
    let body = '';
    if (guidedStep === 0) body = M.videos.map((v, i) => `<div class="panel" style="margin-bottom:10px">${videoCard(v, i).replace(/<span class="grip">.*?<\/span>/, '')}</div>`).join('');
    if (guidedStep === 1) body = `<div class="row">${M.mood.map((m) => `<div style="flex:1">${moodCard(m).replace(/<span class="grip">.*?<\/span>/, '')}</div>`).join('')}</div><h4 style="margin-top:12px">Deliverables</h4>` + M.deliverables.map((d, i) => `<div class="panel" style="margin-bottom:8px">${delivCard(d, i).replace(/<span class="grip">.*?<\/span>/, '')}</div>`).join('');
    if (guidedStep === 2) body = `<div id="meters">${metersHTML()}</div>`;
    if (guidedStep === 3) body = `<div id="quiz" class="quiz-card">${quizHTML()}</div>`;
    return `<div class="guided"><p class="wire-label">Guided walkthrough · zone ${z.n} of 4</p><div class="zone-g"><h2>${z.n}. ${esc(z.t)}</h2><p class="muted">${esc(z.s)}</p>${body}</div>` +
      `<div class="row"><button type="button" class="btn" data-gstep="-1" ${guidedStep === 0 ? 'disabled' : ''}>← Previous zone</button><span class="spacer"></span><button type="button" class="btn" data-gstep="1" ${guidedStep === 3 ? 'disabled' : ''}>Next zone →</button></div></div>`;
  }

  // ---------- page ----------
  function render() {
    const done = quiz().answers.length >= 3;
    app.innerHTML = `<div class="sim-top"><a class="btn sm" href="${P.url(`pages/market-report.html?role=${roleId}`)}">← Back to Market Report</a><h1 style="font-size:18px;margin:0">${esc(role.title)} simulation</h1>` +
      `<small class="muted">05A · curated mock media — placeholders</small><span class="spacer"></span>` +
      `<div class="seg" role="group" aria-label="View as"><button type="button" data-view="board" aria-pressed="${view === 'board'}">Board</button><button type="button" data-view="guided" aria-pressed="${view === 'guided'}">Guided walkthrough</button></div></div>` +
      `<div id="view">${view === 'board' ? boardHTML() : guidedHTML()}</div>` +
      `<div class="decision-bar"><a class="btn" href="${P.url(`index.html?focus=${roleId}`)}">Explore another bubble</a><span class="spacer"></span>` +
      `<small class="muted">${done ? 'Gut-check done.' : 'Tip: try the gut-check first (zone 4).'} The direction is your call.</small>` +
      `<button type="button" class="btn-hero" data-confirm>Confirm direction &amp; build draft roadmap →</button></div>`;
    if (view === 'board') fitBoard();
  }

  function refreshDynamic() {
    const m = document.getElementById('meters'); if (m) m.innerHTML = metersHTML();
    const q = document.getElementById('quiz'); if (q) q.innerHTML = quizHTML();
  }
  function refreshCard(id) {
    if (view !== 'board') { document.getElementById('view').innerHTML = guidedHTML(); return; }
    const el = app.querySelector(`[data-card="${id}"]`);
    const c = cards().find((x) => x.id === id);
    el.innerHTML = c.html();
    el.classList.toggle('is-open', openCards.has(id));
  }

  app.addEventListener('click', (e) => {
    const t = e.target;
    const v = t.closest('[data-view]');
    if (v) { view = v.dataset.view; render(); return; }
    const g = t.closest('[data-gstep]');
    if (g) { guidedStep = Math.max(0, Math.min(3, guidedStep + Number(g.dataset.gstep))); document.getElementById('view').innerHTML = guidedHTML(); return; }
    const tc = t.closest('[data-toggle-card]');
    if (tc) { const id = tc.dataset.toggleCard; if (openCards.has(id)) openCards.delete(id); else openCards.add(id); refreshCard(id); return; }
    const a = t.closest('[data-answer]');
    if (a) {
      const [qid, opt] = a.dataset.answer.split('|');
      P.update((s) => { quiz().answers.push({ qid, opt: Number(opt) }); }, { silent: true });
      refreshDynamic();
      if (quiz().answers.length >= 3) document.getElementById('announcer').textContent = 'Gut-check feedback is ready.';
      return;
    }
    if (t.closest('[data-quiz-back]')) { P.update(() => { quiz().answers.pop(); }, { silent: true }); refreshDynamic(); return; }
    if (t.closest('[data-quiz-reset]')) { P.update(() => { quiz().answers = []; }, { silent: true }); refreshDynamic(); return; }
    if (t.closest('[data-reset-sliders]')) { P.update((s) => { s.tonePrefs[roleId] = {}; }, { silent: true }); refreshDynamic(); return; }
    const z = t.closest('[data-bzoom]');
    if (z) { const vp = document.getElementById('bvp'); zoomBoard(bv.k * (z.dataset.bzoom === '1' ? 1.2 : 1 / 1.2), vp.clientWidth / 2, vp.clientHeight / 2); return; }
    if (t.closest('[data-bfit]')) { fitBoard(); return; }
    if (t.closest('[data-bresetcards]')) { P.update((s) => { s.board[roleId] = {}; }, { silent: true }); render(); return; }
    if (t.closest('[data-confirm]')) {
      P.update((s) => { s.directionRole = roleId; s.lastRole = roleId; });
      window.location.href = P.url(`pages/roadmap.html?role=${roleId}`);
    }
  });

  app.addEventListener('input', (e) => {
    const d = e.target.dataset.slider;
    if (!d) return;
    P.update(() => { userSliders()[d] = Number(e.target.value); }, { silent: true });
    // live: update this meter's text + the feedback, keep the slider being dragged intact
    const meter = e.target.closest('.meter');
    const i = DIMS.findIndex((x) => x.id === d);
    const gap = Math.abs(role.tone[i] - Number(e.target.value));
    meter.querySelector('.gap').innerHTML = gap < 20 ? 'Close match' : gap < 35 ? 'Some gap' : '<b>Notable gap</b>';
    e.target.style.opacity = 1;
    const q = document.getElementById('quiz'); if (q && quiz().answers.length >= 3) q.innerHTML = quizHTML();
  });
  app.addEventListener('change', (e) => { if (e.target.dataset.slider) { const m = document.getElementById('meters'); if (m) m.innerHTML = metersHTML(); } });

  // ---------- drag cards + pan/zoom board ----------
  function zoomBoard(k, cx, cy) {
    k = Math.max(0.3, Math.min(2, k));
    bv.x = cx - ((cx - bv.x) * k) / bv.k; bv.y = cy - ((cy - bv.y) * k) / bv.k; bv.k = k;
    applyBoard();
  }
  let drag = null;
  app.addEventListener('pointerdown', (e) => {
    const vp = e.target.closest('#bvp');
    if (!vp || e.target.closest('button, input, select, a, textarea, .board-ctrl')) return;
    const card = e.target.closest('[data-card]');
    if (card) {
      drag = { kind: 'card', el: card, id: card.dataset.card, sx: e.clientX, sy: e.clientY, ox: parseFloat(card.style.left), oy: parseFloat(card.style.top) };
      card.classList.add('is-dragging');
    } else drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: bv.x, oy: bv.y };
    try { vp.setPointerCapture(e.pointerId); } catch (err) { /* pointer already released */ }
  });
  app.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.sx; const dy = e.clientY - drag.sy;
    if (drag.kind === 'card') {
      drag.el.style.left = `${Math.max(0, Math.min(BOARD_W - 60, drag.ox + dx / bv.k))}px`;
      drag.el.style.top = `${Math.max(0, Math.min(BOARD_H - 40, drag.oy + dy / bv.k))}px`;
    } else { bv.x = drag.ox + dx; bv.y = drag.oy + dy; applyBoard(); }
  });
  app.addEventListener('pointerup', () => {
    if (!drag) return;
    if (drag.kind === 'card') {
      drag.el.classList.remove('is-dragging');
      const id = drag.id; const x = parseFloat(drag.el.style.left); const y = parseFloat(drag.el.style.top);
      P.update((s) => { s.board[roleId] = s.board[roleId] || {}; s.board[roleId][id] = { x, y }; }, { silent: true });
    }
    drag = null;
  });
  app.addEventListener('wheel', (e) => {
    const vp = e.target.closest('#bvp');
    if (!vp) return;
    e.preventDefault();
    const r = vp.getBoundingClientRect();
    zoomBoard(bv.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  window.addEventListener('resize', () => { if (view === 'board') fitBoard(); });

  render();
})();
