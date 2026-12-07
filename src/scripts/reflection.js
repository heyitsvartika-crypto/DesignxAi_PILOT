/* Stage 02 — Guided Reflection: stories → AI capability chips → confirm / rename / reject → Origin core. */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const D = P.D;
  const esc = P.esc;
  const app = document.getElementById('app');
  app.className = 'page';

  const PROMPTS = [
    { t: 'A messy problem you solved', h: 'What was broken, what did you do, what changed?' },
    { t: 'A project you’re proud of', h: 'Who was involved, and what was your part?' },
    { t: 'Something people keep asking you for help with', h: 'Why do they come to you?' },
  ];
  let highlight = null; // cap id currently hovered
  const draftingIdx = new Set();
  const probes = {};
  const notes = {};
  let lastRejected = null;
  let seq = Date.now();
  const LIVE = P.LIVE;
  const liveBy = {}; // story index → was the last extraction live?
  let addingOwn = false;
  const background = () => { const it = P.state.intent || {}; return [it.currentRole, it.years ? `${it.years} yrs` : '', it.cvDraft && it.cvDraft.domain].filter(Boolean).join(' · ') || 'not shared'; };

  const caps = () => P.state.capabilities;
  const isConfirmed = (c) => ['confirmed', 'edited', 'self'].includes(c.status);

  function storyPreview(i) {
    const text = P.state.stories[i] || '';
    if (!text.trim()) return '';
    const h = caps().find((c) => c.id === highlight && c.storyIdx === i);
    if (!h || !h.phrase) return '';
    const idx = text.toLowerCase().indexOf(h.phrase.toLowerCase());
    if (idx < 0) return '';
    return `<div class="story-preview"><span class="wire-label">Evidence for “${esc(h.label)}”</span><br>${esc(text.slice(0, idx))}<mark>${esc(text.slice(idx, idx + h.phrase.length))}</mark>${esc(text.slice(idx + h.phrase.length))}</div>`;
  }

  function storiesHTML() {
    return PROMPTS.map((p, i) => `<div class="story"><label class="field"><b style="color:var(--ink)">${i + 1}. ${p.t}</b> <small>${p.h}</small>` +
      `<textarea data-story="${i}" placeholder="Write 3–5 sentences in your own words…">${esc(P.state.stories[i] || '')}</textarea></label>` +
      `<div class="row"><button type="button" class="btn sm" data-extract="${i}">Suggest capabilities from this story</button>` +
      `<select data-sample="${i}" style="width:auto;font-size:12px;padding:4px"><option value="">Use a sample story…</option>${D.sampleStories.map((s, k) => `<option value="${k}">${esc(s.persona)}</option>`).join('')}</select></div>` +
      (draftingIdx.has(i) ? P.aiWorking('B1', 'AI is reading your story and quoting the evidence…') : '') +
      (notes[i] ? `<p class="muted" style="font-size:12px;margin-top:6px">${esc(notes[i])} ${LIVE && liveBy[i] != null ? LIVE.poweredBy('B1', liveBy[i]) : ''}</p>` : '') +
      (probes[i] && probes[i].length ? probes[i].map((q) => `<p class="probe prov-ai">${P.provTag('ai')} Follow-up: ${esc(q)}</p>`).join('') : '') +
      `<div data-preview="${i}">${storyPreview(i)}</div></div>`).join('');
  }

  function capCard(c) {
    const ai = c.status === 'suggested';
    const confirmed = isConfirmed(c);
    const tag = c.sample ? P.provTag('sample') : '';
    const prov = ai ? P.provTag('ai') : c.status === 'edited' ? P.provTag('edited') : c.status === 'self' ? P.provTag('self') : c.status === 'confirmed' ? P.provTag('user') : '<span class="prov-tag tag-sample">Rejected</span>';
    const energy = confirmed ? `<span class="energy" role="group" aria-label="Energy">${[['more', 'More of this'], ['', 'Neutral'], ['less', 'Good at it, want less']].map(([v, l]) =>
      `<button type="button" data-energy="${c.id}|${v}" aria-pressed="${(P.state.energy[c.capId] || '') === v}">${l}</button>`).join('')}</span>` : '';
    const name = c.renaming
      ? `<input type="text" data-rename-input="${c.id}" value="${esc(c.label)}"> <button type="button" class="btn sm" data-rename-save="${c.id}">Save</button>`
      : `<span class="cap-name">${esc(c.label)}</span>`;
    return `<div class="cap-card ${ai ? 'prov-ai' : confirmed ? 'prov-user' : 'is-rejected'}" data-cap="${c.id}" tabindex="0">` +
      `<div class="cap-top">${name} ${prov} ${tag} ${c.confidence && ai ? `<small class="muted">${esc(c.confidence)}</small>` : ''}${energy}</div>` +
      (c.status === 'edited' && c.origLabel !== c.label ? `<div class="why">AI originally suggested “${esc(c.origLabel)}” — your wording is kept.</div>` : '') +
      (c.evidence ? `<blockquote>“${esc(c.evidence)}” <small>— your story ${c.storyIdx + 1}</small></blockquote>` : '') +
      (c.why && ai ? `<div class="why">Why suggested: ${esc(String(c.why).replace(/\.$/, ''))}. Not verified — only you can confirm it.</div>` : '') +
      (c.mapped && c.status !== 'self' ? `<div class="why">Placed on “${esc(D.CAPS[c.capId] || c.mapped.best.label)}” by meaning-similarity (B3 · embeddings · ${c.mapped.best.sim.toFixed(2)})${c.capId ? '' : ' — below the match threshold, so it won’t move the map'}.</div>` : '') +
      (c.status === 'self' ? `<div class="why">${c.capId ? `Mapped to “${esc(D.CAPS[c.capId])}” for role matching ${P.provTag('ai')}${c.mapped ? ` <small>(B3 embeddings · similarity ${c.mapped.best.sim.toFixed(2)})</small>` : ''}` : `Not in our role model yet — it stays on your profile but won’t move the map.${c.mapped ? ` <small>(closest: “${esc(c.mapped.best.label)}”, similarity ${c.mapped.best.sim.toFixed(2)} — below threshold)</small>` : ''}`}</div>` +
        (c.esco && c.esco.length ? `<div class="why">ESCO (EU skills taxonomy): ${c.esco.slice(0, 3).map((x) => `<a href="${esc(x.uri)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ')} <small>B4</small></div>` : '') : '') +
      `<div class="row" style="margin-top:6px">` +
      (ai ? `<button type="button" class="btn sm" data-act="confirm|${c.id}">✓ Confirm</button><button type="button" class="btn sm" data-act="rename|${c.id}">✎ Rename</button><button type="button" class="btn sm" data-act="reject|${c.id}">✕ Not me</button>` : '') +
      (confirmed ? `<button type="button" class="link-btn" data-act="rename|${c.id}">rename</button><button type="button" class="link-btn" data-act="unconfirm|${c.id}">move back to drafts</button>` : '') +
      (c.status === 'rejected' ? `<button type="button" class="link-btn" data-act="restore|${c.id}">restore as draft</button>` : '') +
      `</div></div>`;
  }

  function capsHTML() {
    const all = caps();
    const conf = all.filter(isConfirmed);
    const sugg = all.filter((c) => c.status === 'suggested');
    const rej = all.filter((c) => c.status === 'rejected');
    const total = conf.length + sugg.length;
    return `<div class="origin ${conf.length ? 'has' : ''}"><div><span class="wire-label">Origin core</span><b>${conf.length}</b>confirmed capabilit${conf.length === 1 ? 'y' : 'ies'}<br><small>${conf.slice(0, 4).map((c) => esc(c.label)).join(' · ')}${conf.length > 4 ? ' …' : ''}</small></div></div>` +
      `<p style="text-align:center"><b>${conf.length} of ${total} confirmed by you</b></p>` +
      `<div class="legend-prov" style="justify-content:center;margin-bottom:16px">${P.provTag('ai')} suggested from your words ${P.provTag('user')} you confirmed ${P.provTag('self')} you added</div>` +
      (lastRejected ? `<p class="note">Removed “${esc(lastRejected.label)}”. <button type="button" class="link-btn" data-act="undo|${lastRejected.id}">Undo</button></p>` : '') +
      (sugg.length ? `<h3>Draft for your review (${sugg.length})</h3>${sugg.map(capCard).join('')}` : '') +
      (conf.length ? `<h3 style="margin-top:18px">At the centre of your map (${conf.length})</h3><p class="muted" style="font-size:12px">Energy compass: being good at something isn’t the same as wanting more of it. This feeds each Match Signal.</p>${conf.map(capCard).join('')}` : '') +
      `<h3 style="margin-top:18px">Add your own</h3><div class="row"><input type="text" id="own-cap" placeholder="e.g. Running workshops" style="flex:1"><button type="button" class="btn sm" data-add-own ${addingOwn ? 'disabled' : ''}>Add</button></div>` +
      (addingOwn ? P.aiWorking('B3', 'Placing it on the capability model (embeddings) + ESCO lookup…') : '') +
      (rej.length ? `<details style="margin-top:16px"><summary class="muted" style="font-size:13px">Rejected (${rej.length}) — won’t be suggested again</summary>${rej.map(capCard).join('')}</details>` : '');
  }

  function render() {
    const n = caps().filter(isConfirmed).length;
    app.innerHTML = `<div class="stage-head"><span class="stage-num">02</span><div><p class="wire-label">Guided reflection<span class="test-only"> · mechanism in test (OQ-02)</span></p><h1>Look past your job titles</h1><p>Tell a few short work stories. The AI suggests capabilities it hears in them, quoting your words — you decide what’s true.</p></div></div>` +
      (P.state.isSample ? `<p class="note">You’re seeing Adi’s sample story and capabilities. <button type="button" class="btn sm" data-fresh>Start with my own stories</button></p>` : '') +
      `<div class="rf-wrap"><div id="stories">${storiesHTML()}</div><div id="caps">${capsHTML()}</div></div>` +
      `<div class="ob-foot"><a class="btn" href="${P.url('pages/onboarding.html')}">← Back to Onboarding</a><span class="spacer"></span>` +
      `<span class="muted" style="font-size:13px">${n < 3 ? `Confirm at least 3 to build your map (${n}/3)` : 'Ready — you can still change these later'}</span>` +
      `<button type="button" class="btn-hero" data-go ${n < 3 ? 'disabled' : ''}>Generate my career landscape →</button></div>`;
  }

  function refreshCaps() {
    document.getElementById('caps').innerHTML = capsHTML();
    const n = caps().filter(isConfirmed).length;
    const go = app.querySelector('[data-go]');
    go.disabled = n < 3;
    go.previousElementSibling.textContent = n < 3 ? `Confirm at least 3 to build your map (${n}/3)` : 'Ready — you can still change these later';
  }
  function refreshStories() {
    const st = document.getElementById('stories');
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.story : null;
    st.innerHTML = storiesHTML();
    if (focused != null) st.querySelector(`[data-story="${focused}"]`).focus();
  }
  function refreshPreviews() {
    app.querySelectorAll('[data-preview]').forEach((el) => { el.innerHTML = storyPreview(Number(el.dataset.preview)); });
  }
  function announce(msg) { document.getElementById('announcer').textContent = msg; }

  // B1 (+B3 for chips the model couldn't place) via the live 'reflection' pipeline; B2 probes; mock fallback.
  async function extract(i) {
    const text = P.state.stories[i] || '';
    if (text.trim().length < 10) { probes[i] = ['Write a few sentences first — what happened, and what did you do?']; refreshStories(); return; }
    draftingIdx.add(i);
    refreshStories();
    const taxonomy = P.taxonomy();
    const r = LIVE
      ? await LIVE.attempt('B1', () => LIVE.pipe('reflection', { story: text, taxonomy, background: background() }), () => AI.drafting().then(() => ({ capabilities: AI.extractCapabilities(text) })))
      : { data: { capabilities: AI.extractCapabilities(text) }, live: false };
    liveBy[i] = r.live;
    const found = ((r.data && r.data.capabilities) || []).map((f) => Object.assign({ phrase: f.phrase, evidence: f.evidence || f.evidenceQuote }, f));
    // B2 — follow-up probes (live), rule-based when offline
    const pr = LIVE
      ? await LIVE.attempt('B2', () => LIVE.ai('B2', { story: text, capabilities: found.map((f) => f.label) }).then((d) => d.questions || []), () => AI.probes(text))
      : { data: AI.probes(text) };
    draftingIdx.delete(i);
    probes[i] = pr.data || [];
    {
      let skippedRejected = 0;
      let already = 0;
      const key = (c) => c.capId || `label:${String(c.label).toLowerCase().trim()}`;
      P.update((s) => {
        s.isSample = false;
        s.capabilities = s.capabilities.filter((c) => !(c.status === 'suggested' && c.storyIdx === i));
        found.forEach((f) => {
          const existing = s.capabilities.find((c) => key(c) === key(f));
          if (existing && existing.status === 'rejected') { skippedRejected++; return; }
          if (existing) { already++; return; }
          s.capabilities.push({ id: `c${++seq}`, capId: f.capId || null, label: f.label, origLabel: f.label, status: 'suggested', source: r.live ? 'ai-live' : 'ai', evidence: f.evidence, phrase: f.phrase, storyIdx: i, confidence: f.confidence, why: f.why, mapped: f.mapped || null });
        });
      });
      const added = found.length - skippedRejected - already;
      notes[i] = `${added} new suggestion${added === 1 ? '' : 's'}${already ? ` · ${already} already on your list` : ''}${skippedRejected ? ` · ${skippedRejected} you rejected earlier not re-suggested` : ''}.`;
      announce(notes[i]);
      refreshStories();
      refreshCaps();
    }
  }

  // B3 + B4 — a self-typed capability is placed on the taxonomy by embeddings and grounded in ESCO.
  async function addOwn(v) {
    addingOwn = true;
    refreshCaps();
    const r = LIVE
      ? await LIVE.attempt('B3', () => LIVE.pipe('map-label', { label: v, taxonomy: P.taxonomy() }), () => ({ mapping: { capId: AI.matchCapability(v) }, esco: [] }))
      : { data: { mapping: { capId: AI.matchCapability(v) }, esco: [] } };
    addingOwn = false;
    const m = (r.data && r.data.mapping) || { capId: AI.matchCapability(v) }; // embeddings unavailable → keyword fallback
    P.update((s) => { s.isSample = false; s.capabilities.push({ id: `c${++seq}`, capId: m.capId || null, label: v, origLabel: v, status: 'self', source: 'self', storyIdx: -1, mapped: m.best ? m : null, esco: (r.data && r.data.esco) || [] }); });
    refreshCaps();
  }

  function act(kind, id) {
    let msg = '';
    P.update((s) => {
      s.isSample = false;
      const c = s.capabilities.find((x) => x.id === id);
      if (!c) return;
      if (kind === 'confirm') { c.status = c.label !== c.origLabel ? 'edited' : 'confirmed'; msg = `Confirmed ${c.label}`; }
      if (kind === 'reject') { c.prev = c.status; c.status = 'rejected'; lastRejected = { id: c.id, label: c.label }; msg = `Removed ${c.label}`; }
      if (kind === 'undo' || kind === 'restore') { c.status = kind === 'undo' && c.prev ? c.prev : 'suggested'; lastRejected = null; }
      if (kind === 'unconfirm') c.status = 'suggested';
      if (kind === 'rename') c.renaming = true;
      delete c.sample;
    });
    if (kind !== 'reject') lastRejected = kind === 'undo' ? null : lastRejected;
    refreshCaps();
    if (kind === 'rename') { const inp = app.querySelector(`[data-rename-input="${id}"]`); if (inp) { inp.focus(); inp.select(); } }
    if (msg) announce(msg);
  }

  function saveRename(id) {
    const inp = app.querySelector(`[data-rename-input="${id}"]`);
    const v = inp.value.trim();
    P.update((s) => {
      const c = s.capabilities.find((x) => x.id === id);
      delete c.renaming;
      if (!v) return;
      c.label = v;
      if (c.status !== 'self') c.status = v === c.origLabel ? 'confirmed' : 'edited';
    });
    refreshCaps();
  }

  app.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-fresh]')) {
      P.update((s) => { s.isSample = false; s.stories = ['', '', '']; s.capabilities = []; s.energy = {}; });
      render();
      return;
    }
    const ex = t.closest('[data-extract]');
    if (ex) { extract(Number(ex.dataset.extract)); return; }
    const a = t.closest('[data-act]');
    if (a) { const [k, id] = a.dataset.act.split('|'); act(k, id); return; }
    const rs = t.closest('[data-rename-save]');
    if (rs) { saveRename(rs.dataset.renameSave); return; }
    const en = t.closest('[data-energy]');
    if (en) {
      const [id, v] = en.dataset.energy.split('|');
      P.update((s) => { const c = s.capabilities.find((x) => x.id === id); if (c && c.capId) { if (v) s.energy[c.capId] = v; else delete s.energy[c.capId]; } });
      refreshCaps();
      return;
    }
    if (t.closest('[data-add-own]')) {
      const inp = document.getElementById('own-cap');
      const v = inp.value.trim();
      if (!v) return;
      inp.value = '';
      addOwn(v);
      return;
    }
    if (t.closest('[data-go]')) window.location.href = P.url('index.html?generate=1');
  });

  app.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.dataset.renameInput) { e.preventDefault(); saveRename(e.target.dataset.renameInput); }
    if (e.key === 'Enter' && e.target.id === 'own-cap') { e.preventDefault(); app.querySelector('[data-add-own]').click(); }
  });

  app.addEventListener('input', (e) => {
    const i = e.target.dataset.story;
    if (i == null) return;
    P.update((s) => { s.stories[Number(i)] = e.target.value; });
  });

  app.addEventListener('change', (e) => {
    const i = e.target.dataset.sample;
    if (i == null || e.target.value === '') return;
    P.update((s) => { s.stories[Number(i)] = D.sampleStories[Number(e.target.value)].text; s.isSample = false; });
    refreshStories();
    extract(Number(i));
  });

  const hover = (e) => {
    const card = e.target.closest && e.target.closest('[data-cap]');
    const id = card ? card.dataset.cap : null;
    if (id !== highlight) { highlight = id; refreshPreviews(); }
  };
  app.addEventListener('mouseover', hover);
  app.addEventListener('focusin', hover);

  P.update((s) => s.capabilities.forEach((c) => { delete c.renaming; }), { silent: true }); // a half-finished rename never survives a reload
  render();
})();
