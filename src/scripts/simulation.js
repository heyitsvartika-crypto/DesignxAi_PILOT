/* Stage 05A — Industry Simulation: Guided walkthrough (default) or Board, 4 zones, tone meters, adaptive 3-question gut-check.
 * Every piece of media comes from the AI pipeline (E3 role reality → E1 YouTube clips, E2 generated scene images).
 * Nothing is hardcoded: before the pipeline runs there is a loading state, and if it can't run an honest empty state. */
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

  const DIMS = D.toneDims;
  const LIVE = P.LIVE;
  // ---------- live simulation (E3 reality+tone → E2 Pexels photos, E1 YouTube + LLM curation) ----------
  let sim = (P.state.sims && P.state.sims[roleId]) || null;
  let simBusy = false;
  let simErr = '';
  const seedTone = role.tone.slice();
  function applySimTone() {
    if (sim && sim.reality && sim.reality.tone) {
      const by = {}; sim.reality.tone.forEach((t) => { by[t.dim] = t; });
      role.tone = DIMS.map((d, i) => (by[d.id] ? Math.round(by[d.id].score) : seedTone[i]));
    } else role.tone = seedTone.slice();
  }
  applySimTone();
  const toneReason = (id) => { const t = sim && sim.reality && sim.reality.tone.find((x) => x.dim === id); return t ? t.reason : ''; };
  const liveVideos = () => (sim && sim.videos && sim.videos.length ? sim.videos : null);
  const liveDeliv = () => (sim && sim.reality ? sim.reality.deliverables.map((d) => [d.name, d.what, d.forWhom, d.timeToMake]) : null);
  const videos = () => liveVideos() || [];
  const deliverables = () => liveDeliv() || [];
  // E2 scene images: generated one at a time after the board appears (pipeline "image"), kept in memory only —
  // the server caches them, so revisits are instant without filling localStorage with image data.
  const scenePrompt = (q) => `Candid documentary photograph, ${q}, India, realistic workplace, natural light, no text, no logos`;
  const scenes = () => (sim && sim.reality ? (sim.scenes || sim.reality.photoQueries.map(scenePrompt)).map((prompt, i) => ({ prompt, query: sim.reality.photoQueries[i] })) : []);
  let imgs = {}; // i → { status: 'busy' | 'ok' | 'err', src, error, generator }
  let imgRun = 0;
  async function loadImages() {
    if (!LIVE || !sim) return;
    const run = ++imgRun; imgs = {};
    const list = scenes();
    for (let i = 0; i < list.length; i++) {
      if (run !== imgRun) return;
      imgs[i] = { status: 'busy' }; paintImage(i);
      const r = await LIVE.attempt('E2', () => LIVE.pipe('image', list[i]), () => null);
      if (run !== imgRun) return;
      imgs[i] = r.data && r.data.src ? { status: 'ok', src: r.data.src, generator: r.data.generator, photographer: r.data.photographer, url: r.data.url } : { status: 'err', error: r.error };
      paintImage(i);
    }
  }
  function paintImage(i) { document.querySelectorAll(`[data-img="${i}"]`).forEach((el) => { el.outerHTML = sceneCard(scenes()[i], i); }); }

  async function loadSim(force) {
    if (!LIVE || simBusy) return;
    if (!force && LIVE.mode === 'offline') return;
    simBusy = true; simErr = '';
    render();
    const rep = P.state.reports && P.state.reports[roleId];
    const sources = rep ? rep.sources.filter((s) => !s.adzuna).slice(0, 8).map((s) => ({ id: s.id, title: s.title, snippet: String(s.snippet || '').slice(0, 400) })) : [];
    const r = await LIVE.attempt('E3', () => LIVE.pipe('simulation', { role: { title: role.title, upside: role.upside, tradeOff: role.tradeOff }, sources }), () => null);
    simBusy = false;
    if (r.data) {
      sim = Object.assign({ at: Date.now(), grounded: sources.length }, r.data);
      P.update((s) => { s.sims = s.sims || {}; s.sims[roleId] = sim; const ids = Object.keys(s.sims); if (ids.length > 6) delete s.sims[ids[0]]; }, { silent: true });
      applySimTone();
    } else simErr = r.error;
    render();
    if (sim) loadImages();
  }
  function simBanner() {
    if (!LIVE || simBusy || !sim) return '';
    const v = liveVideos();
    return `<div class="ai-banner">${P.provTag('ai')} <span>Built by AI for this role · a starting picture, not the truth.</span><span class="muted" style="font-size:12px" title="${sim.grounded ? `Grounded in ${sim.grounded} report sources · ` : ''}${v ? `${v.length} real clips from YouTube` : 'no clips found'} · ${scenes().length} AI-generated scenes">ⓘ</span>` +
      `<span class="spacer"></span><button type="button" class="link-btn" data-sim-refresh>↻ Rebuild</button></div>`;
  }
  // Loading + empty states replace the old placeholder media
  function pendingHTML(what) {
    if (simBusy) return `<div class="sim-empty">${P.aiWorking('E3', `Building ${what}: reading the report sources, then finding clips and drafting scenes…`)}</div>`;
    const off = !LIVE || LIVE.mode === 'offline';
    return `<div class="sim-empty"><p><b>${off ? 'This part needs the AI pipeline.' : 'Nothing built yet.'}</b></p><p class="muted">${off ? 'You’re in offline mode, so there are no clips, outputs or scenes to show — switch the AI mode in the AI Inspector.' : simErr ? `The live board couldn’t be built: ${esc(simErr)}` : 'It builds automatically from the market report.'}</p>${off ? '' : '<button type="button" class="btn" data-sim-refresh>Build with AI</button>'}</div>`;
  }

  const st = () => P.state;
  const quiz = () => (st().quiz[roleId] = st().quiz[roleId] || { answers: [] });
  const userSliders = () => (st().tonePrefs[roleId] = st().tonePrefs[roleId] || {});
  let view = 'guided'; // guided walkthrough is the default: readable, linear, keyboard-friendly. The board is one click away.
  let guidedStep = 0;
  let openCards = new Set();
  let bv = { x: 0, y: 0, k: 1 };

  // ---------- zone content builders (shared by Board + Guided) ----------
  function videoCard(v, i) {
    const open = openCards.has(`v${i}`);
    return `<span class="grip" aria-hidden="true">⠿</span><div class="clip">` +
      (open ? `<iframe width="100%" height="200" src="https://www.youtube-nocookie.com/embed/${esc(v.videoId)}" title="${esc(v.title)}" frameborder="0" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`
        : `<button type="button" class="clip-thumb" data-toggle-card="v${i}" aria-label="Play ${esc(v.title)}">${v.thumb ? `<img src="${esc(v.thumb)}" alt="">` : ''}<span class="play">▶</span></button>`) +
      `<div class="clip-body"><span class="tag tag-angle">${esc(v.angle)}</span><b class="clip-title">${esc(v.title)}</b><small class="muted">${esc(v.channel || '')} · one clip is not “a typical day”</small>` +
      (open ? `<p class="clip-why">${P.provTag('ai')} Why this clip: ${esc(v.why)}</p>` +
        (v.paraphrase && v.paraphrase.length ? `<ul class="clip-points">${v.paraphrase.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><small class="muted">AI paraphrase of the title &amp; description</small>` : '') +
        `<button type="button" class="btn sm" data-toggle-card="v${i}">Close video</button>` : '') +
      `</div></div>`;
  }
  function videosHTML() {
    if (!sim) return pendingHTML('the video wall');
    const v = videos();
    if (!v.length) return `<div class="sim-empty"><p><b>No practitioner clips found.</b></p><p class="muted">The search for honest day-in-the-life videos came back empty.${sim.videoQuery || (sim.reality && sim.reality.videoQuery) ? ` <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(sim.videoQuery || sim.reality.videoQuery)}" target="_blank" rel="noopener">Search YouTube yourself ↗</a>` : ''}</p></div>`;
    return `<div class="clip-grid">${v.slice(0, 3).map((x, i) => `<div class="card-flat">${videoCard(x, i)}</div>`).join('')}</div>`;
  }
  function sceneCard(sc, i) {
    const im = imgs[i] || { status: 'idle' };
    const media = im.status === 'ok' ? `<img src="${esc(im.src)}" alt="${esc(sc.query)}" draggable="false">`
      : im.status === 'err' ? `<div class="scene-ph"><small>Image not generated: ${esc(im.error || 'unavailable')}</small><button type="button" class="btn sm" data-img-retry="${i}">Try again</button></div>`
      : `<div class="scene-ph is-busy"><small>${im.status === 'busy' ? 'Generating image…' : 'Queued'}</small></div>`;
    const credit = im.status === 'ok' && im.photographer ? `Photo: <a href="${esc(im.url)}" target="_blank" rel="noopener">${esc(im.photographer)} / Pexels</a>` : '<span class="tag tag-ai-soft">AI-generated · not a real photo</span>';
    return `<figure class="scene" data-img="${i}">${media}<figcaption>${esc(sc.query)}<br>${credit}</figcaption></figure>`;
  }
  function delivCard(d) {
    return `<div class="deliv"><b>${esc(d[0])}</b><p>${esc(d[1])}</p><dl><dt>For</dt><dd>${esc(d[2])}</dd><dt>Takes</dt><dd>${esc(d[3])}</dd></dl></div>`;
  }
  function workHTML() {
    if (!sim) return pendingHTML('the work outputs');
    return `<h3 class="sub">Scenes from the work</h3><div class="scene-grid">${scenes().map(sceneCard).join('')}</div>` +
      `<h3 class="sub">What you’d actually produce</h3><div class="deliv-grid">${deliverables().slice(0, 4).map(delivCard).join('')}</div>`;
  }

  function inferredPrefs() { return AI.gutCheck(roleId, quiz().answers, {}).prefs; }

  function metersHTML() {
    const mine = userSliders();
    const inf = inferredPrefs();
    return `<p class="muted" style="font-size:11px;margin-bottom:8px">White marker = this role (${sim ? 'AI estimate — the reason is under each name' : 'AI estimate from the map'}). Slider = where you’d like to be — drag it.</p>` + DIMS.map((d, i) => {
      const own = mine[d.id] != null;
      const v = own ? mine[d.id] : inf[d.id];
      const gap = v == null ? null : Math.abs(role.tone[i] - v);
      const gapTxt = gap == null ? '<span class="muted">not set yet</span>' : gap < 20 ? 'Close match' : gap < 35 ? 'Some gap' : '<b>Notable gap</b>';
      const prov = own ? '<span class="prov-tag tag-user">set by you</span>' : v != null ? '<span class="prov-tag tag-ai">AI · from quiz</span>' : '';
      return `<div class="meter" title="${esc(toneReason(d.id))}"><div class="row"><b>${esc(d.label)}</b>${prov}<span class="spacer"></span><span class="gap">${gapTxt}</span></div>` +
        (toneReason(d.id) ? `<small class="muted" style="display:block;font-size:11px">${esc(toneReason(d.id))}</small>` : '') +
        `<div class="track ${own ? 'prov-user' : v != null ? 'prov-ai' : ''}"><span class="role-mark" style="left:${role.tone[i]}%" title="Role: ${role.tone[i]}"></span></div>` +
        `<input type="range" min="0" max="100" value="${v == null ? 50 : v}" data-slider="${d.id}" aria-label="${esc(d.label)}: where you'd like to be" style="${v == null ? 'opacity:.4' : ''}">` +
        `<div class="ends"><span>${esc(d.lo)}</span><span>${esc(d.hi)}</span></div></div>`;
    }).join('') + (Object.keys(mine).length ? `<button type="button" class="link-btn" data-reset-sliders>Reset my sliders to quiz inference</button>` : '');
  }

  // ---------- E5: adaptive questions written live; each option carries a tone vector the code scores ----------
  let qBusy = false;
  let qFailed = false; // after one failure this session, use the curated questions
  function focusDim() {
    const prefs = AI.gutCheck(roleId, quiz().answers, {}).prefs;
    let best = null; let bestScore = -1;
    DIMS.forEach((d, i) => {
      const known = prefs[d.id] != null;
      const score = known ? Math.abs(role.tone[i] - prefs[d.id]) : Math.abs(role.tone[i] - 50) + 20;
      if (score > bestScore) { bestScore = score; best = d; }
    });
    return best;
  }
  async function fetchQ() {
    if (qBusy) return;
    qBusy = true;
    const q = quiz();
    const n = q.answers.length;
    const f = focusDim();
    const tone = {}; DIMS.forEach((d, i) => { tone[d.id] = role.tone[i]; });
    const r = await LIVE.attempt('E5', () => LIVE.ai('E5', { role: role.title, index: n + 1, focus: `${f.id} (${f.label}: ${f.lo} ↔ ${f.hi})`, tone, previous: q.answers.map((a) => ({ question: a.text || a.qid, answer: a.t || `option ${a.opt + 1}` })) }), () => null);
    qBusy = false;
    if (r.data && quiz().answers.length === n) {
      P.update(() => { quiz().pending = { id: `live-${n}-${Date.now()}`, n, text: r.data.text, reason: r.data.reason, opts: r.data.options.map((o) => ({ t: o.t, p: Object.fromEntries(o.p.map((x) => [x.dim, Math.round(x.score)])) })) }; }, { silent: true });
    } else if (!r.data) qFailed = true;
    refreshDynamic();
  }
  const liveQuiz = () => LIVE && LIVE.mode !== 'offline' && !qFailed;

  function quizHTML() {
    const q = quiz();
    if (q.answers.length >= 3) return feedbackHTML();
    let nx;
    if (liveQuiz()) {
      if (!q.pending || q.pending.n !== q.answers.length) { setTimeout(fetchQ, 0); return `<p class="wire-label">Question ${q.answers.length + 1} of 3</p>${P.aiWorking('E5', 'Writing a scenario that probes what we know least about…')}`; }
      nx = { q: { id: q.pending.id, text: q.pending.text, opts: q.pending.opts }, reason: q.pending.reason, live: true };
    } else nx = AI.nextQuestion(roleId, q.answers);
    return `<p class="wire-label">Question ${q.answers.length + 1} of 3 · answer before any feedback ${nx.live ? LIVE.poweredBy('E5', true) : ''}</p>` +
      (nx.reason ? `<p class="probe prov-ai" style="font-size:11px">${P.provTag('ai')} ${esc(nx.reason)}</p>` : '') +
      `<p><b>${esc(nx.q.text)}</b></p>${nx.q.opts.map((o, i) => `<button type="button" class="opt" data-answer="${esc(nx.q.id)}|${i}">${esc(o.t)}</button>`).join('')}` +
      (q.answers.length ? `<button type="button" class="link-btn" data-quiz-back>← change previous answer</button>` : '');
  }

  // ---------- E6: gaps computed by code (gutCheck), wording by the LLM — never a verdict ----------
  let fbBusy = false;
  const ansSig = () => quiz().answers.map((a) => `${a.qid}:${a.opt}`).join('|');
  async function fetchFeedback(fb) {
    if (fbBusy) return;
    fbBusy = true;
    const sig = ansSig();
    const gaps = DIMS.filter((d) => fb.prefs[d.id] != null).map((d) => { const i = DIMS.indexOf(d); return { dim: d.label, role: role.tone[i], you: fb.prefs[d.id], gap: role.tone[i] - fb.prefs[d.id] }; });
    const r = await LIVE.attempt('E6', () => LIVE.ai('E6', { role: role.title, gaps, answers: quiz().answers.map((a) => ({ q: a.text || a.qid, a: a.t || a.opt })), alts: fb.alts.map((a) => ({ id: a.id, title: a.title })) }), () => null);
    fbBusy = false;
    P.update(() => { quiz().fbLive = r.data ? Object.assign({ sig }, r.data) : { sig, failed: true }; }, { silent: true });
    refreshDynamic();
  }
  function feedbackHTML() {
    const fb = AI.gutCheck(roleId, quiz().answers, userSliders());
    const L = quiz().fbLive && quiz().fbLive.sig === ansSig() && !quiz().fbLive.failed ? quiz().fbLive : null;
    if (LIVE && LIVE.mode !== 'offline' && !(quiz().fbLive && quiz().fbLive.sig === ansSig())) setTimeout(() => fetchFeedback(fb), 0);
    const pending = LIVE && LIVE.mode !== 'offline' && !(quiz().fbLive && quiz().fbLive.sig === ansSig());
    const whyAlt = (a) => { const w = L && L.altsWhy.find((x) => x.id === a.id); return w ? w.why : a.why; };
    return `<div class="feedback prov-ai"><p>${P.provTag('ai')} <b>Gut-check feedback</b> ${L ? LIVE.poweredBy('E6', true) : ''}</p><p style="font-size:14px"><b>${esc(L ? L.headline : fb.headline)}</b></p>` +
      (pending ? P.aiWorking('E6', 'Putting the gaps into words — honestly, not cheerfully…') : '') +
      (L && L.frictions.length ? `<ul>${L.frictions.map((f) => `<li><b>${esc(f.label)}:</b> ${esc(f.text)}</li>`).join('')}</ul>` : fb.frictions.length ? `<ul>${fb.frictions.map((f) => `<li><b>${esc(f.label)}:</b> ${esc(f.text)}</li>`).join('')}</ul>` : '') +
      (L ? (L.stillWrong ? `<p><b>▼ What this can’t tell you:</b> ${esc(L.stillWrong)}</p>` : '') : fb.type === 'aligned' ? `<p><b>▼ What could still go wrong:</b> ${esc(fb.stillWrong)}.</p>` : '') +
      (fb.inconsistent.length ? `<p class="note">Your answers pulled in two directions on ${esc(fb.inconsistent.join(', '))} — worth sitting with before deciding.</p>` : '') +
      `<p style="margin-top:8px"><b>${fb.type === 'aligned' ? 'Also with a similar texture:' : 'Adjacent roles that may fit your answers better:'}</b></p>` +
      `<ul class="plain-list">${fb.alts.map((a) => `<li style="margin-bottom:4px"><a href="#" data-open-role="${a.id}">${esc(a.title)}</a> <small class="muted">— ${esc(whyAlt(a))}</small> · <a href="${P.url(`index.html?focus=${a.id}`)}" style="font-size:12px">see on map</a></li>`).join('')}</ul>` +
      `<p class="muted" style="font-size:11px">Gaps are computed by code from your answers${Object.keys(userSliders()).length ? ' and your slider settings' : ''}${L ? '; the wording is AI (E6)' + (Object.keys(userSliders()).length ? ', written before your slider changes' : '') : ''}. It reflects patterns, not your future — you decide.</p>` +
      `<button type="button" class="btn sm" data-quiz-reset>Retake the gut-check</button></div>`;
  }

  // ---------- Board view ----------
  const BOARD_W = 1400; const BOARD_H = 900;
  const ZONES = [
    { n: 1, t: 'Day in the life', s: 'Real practitioners on YouTube — including the boring parts', x: 10, y: 10, w: 680, h: 430 },
    { n: 2, t: 'The work itself', s: 'Scenes and the things you’d actually produce', x: 710, y: 10, w: 680, h: 430 },
    { n: 3, t: 'How it feels', s: 'Where this role sits on six dimensions — and where you’d like to be', x: 10, y: 460, w: 680, h: 430 },
    { n: 4, t: 'Gut-check', s: 'Three quick scenarios. Honest feedback, not cheerleading', x: 710, y: 460, w: 680, h: 430 },
  ];
  function cards() {
    const c = [];
    c.push({ id: 'videos', x: 24, y: 64, w: 650, html: () => `<span class="grip" aria-hidden="true">⠿</span>${videosHTML()}` });
    c.push({ id: 'work', x: 724, y: 64, w: 650, html: () => `<span class="grip" aria-hidden="true">⠿</span>${workHTML()}` });
    c.push({ id: 'meters', x: 24, y: 514, w: 650, html: () => `<span class="grip" aria-hidden="true">⠿</span><div id="meters">${metersHTML()}</div>`, big: true });
    c.push({ id: 'quiz', x: 724, y: 514, w: 650, html: () => `<span class="grip" aria-hidden="true">⠿</span><div id="quiz" class="quiz-card">${quizHTML()}</div>`, big: true });
    return c;
  }

  function boardHTML() {
    const pos = (st().board[roleId]) || {};
    return `<div class="board-viewport" id="bvp"><div class="board-ctrl"><button type="button" class="btn sm" data-bzoom="-1">−</button><button type="button" class="btn sm" data-bzoom="1">+</button><button type="button" class="btn sm" data-bfit>Fit board</button><button type="button" class="btn sm" data-bresetcards>Tidy cards</button><span class="board-hint">Drag to pan · scroll to zoom · drag a card by its edge</span></div>` +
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

  // ---------- Guided view (default) ----------
  function guidedHTML() {
    const z = ZONES[guidedStep];
    const body = [videosHTML, workHTML, () => `<div id="meters">${metersHTML()}</div>`, () => `<div id="quiz" class="quiz-card">${quizHTML()}</div>`][guidedStep]();
    return `<div class="guided"><nav class="gtabs" aria-label="Simulation steps">${ZONES.map((x, i) => `<button type="button" class="gtab" data-gto="${i}" aria-current="${i === guidedStep ? 'step' : 'false'}"><span class="gn">${x.n}</span>${esc(x.t)}</button>`).join('')}</nav>` +
      `<section class="zone-g" aria-labelledby="zt"><h2 id="zt">${esc(z.t)}</h2><p class="muted">${esc(z.s)}</p>${body}</section>` +
      `<div class="gnav"><button type="button" class="btn" data-gstep="-1" ${guidedStep === 0 ? 'disabled' : ''}>← Back</button><span class="muted">Step ${guidedStep + 1} of 4</span><button type="button" class="btn" data-gstep="1" ${guidedStep === 3 ? 'disabled' : ''}>Next: ${guidedStep < 3 ? esc(ZONES[guidedStep + 1].t) : ''} →</button></div></div>`;
  }

  // ---------- page ----------
  function render() {
    const done = quiz().answers.length >= 3;
    app.innerHTML = `<div class="sim-top"><a class="crumb" href="${P.url(`pages/market-report.html?role=${roleId}`)}">← Market report</a><h1>A day as ${AI.an(role.title)} ${esc(role.title)}</h1><span class="spacer"></span>` +
      `<div class="seg" role="group" aria-label="View as"><button type="button" data-view="guided" aria-pressed="${view === 'guided'}">Guided</button><button type="button" data-view="board" aria-pressed="${view === 'board'}">Board</button></div></div>` +
      `<div class="sim-banner">${simBanner()}</div>` +
      `<div id="view">${view === 'board' ? boardHTML() : guidedHTML()}</div>` +
      `<div class="decision-bar"><a class="btn" href="${P.url(`index.html?focus=${roleId}`)}">Explore another role</a><span class="spacer"></span>` +
      `<small class="muted">${done ? 'Gut-check done. ' : ''}The direction is your call.</small>` +
      `<button type="button" class="btn-hero" data-confirm>Build my draft roadmap →</button></div>`;
    if (view === 'board') fitBoard();
  }

  function refreshDynamic() {
    const m = document.getElementById('meters'); if (m) m.innerHTML = metersHTML();
    const q = document.getElementById('quiz'); if (q) q.innerHTML = quizHTML();
  }
  function refreshCard(id) {
    if (view !== 'board') { document.getElementById('view').innerHTML = guidedHTML(); return; }
    if (['v0', 'v1', 'v2'].includes(id)) id = 'videos';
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
    if (g) { guidedStep = Math.max(0, Math.min(3, guidedStep + Number(g.dataset.gstep))); document.getElementById('view').innerHTML = guidedHTML(); window.scrollTo({ top: 0 }); return; }
    const gt = t.closest('[data-gto]');
    if (gt) { guidedStep = Number(gt.dataset.gto); document.getElementById('view').innerHTML = guidedHTML(); return; }
    const ir = t.closest('[data-img-retry]');
    if (ir) { retryImage(Number(ir.dataset.imgRetry)); return; }
    const tc = t.closest('[data-toggle-card]');
    if (tc) { const id = tc.dataset.toggleCard; if (openCards.has(id)) openCards.delete(id); else openCards.add(id); refreshCard(id); return; }
    const a = t.closest('[data-answer]');
    if (t.closest('[data-sim-refresh]')) { loadSim(true); return; }
    if (a) {
      const [qid, opt] = a.dataset.answer.split('|');
      const pend = quiz().pending;
      P.update(() => {
        if (pend && pend.id === qid) { const o = pend.opts[Number(opt)]; quiz().answers.push({ qid, opt: Number(opt), p: o.p, text: pend.text, t: o.t }); delete quiz().pending; }
        else quiz().answers.push({ qid, opt: Number(opt) });
      }, { silent: true });
      refreshDynamic();
      if (quiz().answers.length >= 3) document.getElementById('announcer').textContent = 'Gut-check feedback is ready.';
      return;
    }
    if (t.closest('[data-quiz-back]')) { P.update(() => { quiz().answers.pop(); delete quiz().pending; }, { silent: true }); refreshDynamic(); return; }
    if (t.closest('[data-quiz-reset]')) { P.update(() => { quiz().answers = []; delete quiz().pending; delete quiz().fbLive; }, { silent: true }); refreshDynamic(); return; }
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

  async function retryImage(i) {
    const sc = scenes()[i]; if (!sc) return;
    imgs[i] = { status: 'busy' }; paintImage(i);
    const r = await LIVE.attempt('E2', () => LIVE.pipe('image', sc), () => null);
    imgs[i] = r.data && r.data.src ? { status: 'ok', src: r.data.src, generator: r.data.generator, photographer: r.data.photographer, url: r.data.url } : { status: 'err', error: r.error };
    paintImage(i);
  }

  render();
  if (!sim) loadSim(false); else loadImages();
})();
