/* Stage 02 — Guided Reflection: one story at a time → AI capability suggestions as a review queue → confirm / rename / reject.
 * Evidence and matching detail sit behind "Why?" (docs/SIMPLIFICATION.md). */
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
  let active = Math.max(0, [0, 1, 2].find((i) => !(P.state.stories[i] || '').trim()) ?? 0); // first empty story
  if (!(P.state.stories[0] || '').trim()) active = 0;
  const openWhy = new Set(); // capability ids whose details are expanded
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

  // ---------- Writing coach: always visible, updates as you type ----------
  // Two layers. (1) An instant checklist, rule-based, re-scored on every keystroke (free, no waiting).
  // (2) Follow-up questions from the AI (B2), asked once you pause and have written enough; they refresh
  //     as the story grows. Both only ask questions — they never write the story for you.
  const coachTimer = {};
  const coachBusy = new Set();
  const coachAsked = {}; // story index → text the AI questions were based on
  const wordsIn = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;
  function coachChecks(text) {
    const t = ` ${String(text).toLowerCase()} `;
    const words = wordsIn(text);
    const we = (t.match(/\bwe\b/g) || []).length;
    const me = (t.match(/\b(i|i'm|i’m|i've|i’ve|my|me)\b/g) || []).length;
    return [
      { ok: words >= 40, label: 'Enough detail', ask: words ? `${words} words so far — aim for 3–5 sentences (about 40+ words).` : 'Start with what happened. 3–5 sentences is plenty.' },
      { ok: me > 0 && we <= me + 1, label: 'Your part, not the team’s', ask: we > me + 1 ? 'You mostly wrote “we” — what did you do yourself?' : 'Say what you did, in the first person (“I…”).' },
      { ok: /team|stakeholder|vendor|client|customer|union|boss|manager|colleague|staff|leadership|trustee|patient|parents?|students?|residents?|partners?|finance|board/.test(t), label: 'Who you brought along', ask: 'Who did you have to convince or work with, and how?' },
      { ok: /\d|%|reduced|increased|dropped|grew|saved|cut |improv|faster|fewer|halved|doubled|on time|stopped|started|launched/.test(t), label: 'What changed', ask: 'What was different afterwards? A number, a reaction, anything you noticed.' },
    ];
  }
  function coachHTML(i) {
    const text = P.state.stories[i] || '';
    const checks = coachChecks(text);
    const done = checks.filter((c) => c.ok).length;
    const q = probes[i] || [];
    const enough = wordsIn(text) >= 20;
    return `<div class="coach-head"><b>Writing coach</b><span class="muted">${done}/${checks.length} · updates as you write</span></div>` +
      `<ul class="coach-list">${checks.map((c) => `<li class="${c.ok ? 'is-ok' : ''}"><span class="coach-mark" aria-hidden="true">${c.ok ? '✓' : '○'}</span><span><b>${c.label}</b>${c.ok ? '' : `<br><span class="muted">${esc(c.ask)}</span>`}</span></li>`).join('')}</ul>` +
      `<div class="coach-ai">${P.provTag('ai')} <span class="muted">${coachBusy.has(i) ? 'Reading what you wrote…' : !enough ? 'Questions tailored to your story appear once you’ve written a couple of sentences.' : q.length ? 'Questions about your story:' : 'Pause for a moment and the AI will ask a follow-up.'}</span>` +
      (enough && q.length ? q.map((x) => `<p class="probe prov-ai">${esc(x)}</p>`).join('') : '') + `</div>`;
  }
  function refreshCoach(i) {
    const el = app.querySelector(`[data-coach="${i}"]`);
    if (el) el.innerHTML = coachHTML(i);
  }
  function scheduleCoach(i) {
    clearTimeout(coachTimer[i]);
    refreshCoach(i);
    const text = P.state.stories[i] || '';
    if (wordsIn(text) < 20) return;
    coachTimer[i] = setTimeout(async () => {
      const now = P.state.stories[i] || '';
      const prev = coachAsked[i] || '';
      if (now === prev || Math.abs(wordsIn(now) - wordsIn(prev)) < 6) return; // only re-ask when the story has grown
      coachAsked[i] = now;
      coachBusy.add(i); refreshCoach(i);
      const known = caps().filter((c) => c.storyIdx === i).map((c) => c.label);
      const pr = LIVE
        ? await LIVE.attempt('B2', () => LIVE.ai('B2', { story: now, capabilities: known }).then((d) => d.questions || []), () => AI.probes(now))
        : { data: AI.probes(now) };
      coachBusy.delete(i);
      if (pr.data && pr.data.length) probes[i] = pr.data.slice(0, 3);
      refreshCoach(i);
    }, 1600);
  }

  function storiesHTML() {
    const i = active; const p = PROMPTS[i];
    const done = (k) => (P.state.stories[k] || '').trim().length > 10;
    return `<div class="story-tabs" role="tablist" aria-label="Your stories">${PROMPTS.map((x, k) => `<button type="button" role="tab" class="story-tab" data-story-tab="${k}" aria-selected="${k === i}"><span class="gn">${done(k) ? '✓' : k + 1}</span>Story ${k + 1}</button>`).join('')}</div>` +
      `<div class="story"><h2 class="story-q">${p.t}</h2><p class="muted">${p.h}</p>` +
      `<label class="field"><span class="visually-hidden">${p.t}</span><textarea data-story="${i}" placeholder="Write 3–5 sentences in your own words…">${esc(P.state.stories[i] || '')}</textarea></label>` +
      `<div class="row"><button type="button" class="btn" data-extract="${i}" ${draftingIdx.has(i) ? 'disabled' : ''}>Suggest capabilities from this story</button><span class="spacer"></span>` +
      `<select data-sample="${i}" class="sample-select" aria-label="Use a sample story"><option value="">Use a sample story…</option>${D.sampleStories.map((x, k) => `<option value="${k}">${esc(x.persona)}</option>`).join('')}</select></div>` +
      (draftingIdx.has(i) ? P.aiWorking('B1', 'Reading your story and quoting the evidence…') : '') +
      (notes[i] ? `<p class="muted" style="font-size:13px;margin-top:8px">${esc(notes[i])} ${LIVE && liveBy[i] != null ? LIVE.poweredBy('B1', liveBy[i]) : ''}</p>` : '') +
      `<div class="coach" data-coach="${i}" aria-live="polite">${coachHTML(i)}</div>` +
      `<div data-preview="${i}">${storyPreview(i)}</div>` +
      (i < 2 ? `<div class="row" style="margin-top:16px"><span class="spacer"></span><button type="button" class="link-btn" data-story-tab="${i + 1}">Next story →</button></div>` : '') + `</div>`;
  }

  function capCard(c) {
    const ai = c.status === 'suggested';
    const confirmed = isConfirmed(c);
    const prov = ai ? P.provTag('ai') : c.status === 'edited' ? P.provTag('edited') : c.status === 'self' ? P.provTag('self') : c.status === 'confirmed' ? P.provTag('user') : '<span class="prov-tag tag-sample">Rejected</span>';
    const why = openWhy.has(c.id);
    const name = c.renaming
      ? `<input type="text" data-rename-input="${c.id}" value="${esc(c.label)}"> <button type="button" class="btn sm" data-rename-save="${c.id}">Save</button>`
      : `<span class="cap-name">${esc(c.label)}</span>`;
    const details = `<div class="cap-why">` +
      (c.status === 'edited' && c.origLabel !== c.label ? `<div class="why">AI originally suggested “${esc(c.origLabel)}” — your wording is kept.</div>` : '') +
      (c.why && ai ? `<div class="why">${esc(String(c.why).replace(/\.$/, ''))}. Not verified — only you can confirm it.</div>` : '') +
      (c.mapped && c.status !== 'self' ? `<div class="why">Matched to “${esc(D.CAPS[c.capId] || c.mapped.best.label)}” by meaning (similarity ${c.mapped.best.sim.toFixed(2)})${c.capId ? '' : ' — too weak to move the map'}.</div>` : '') +
      (c.status === 'self' ? `<div class="why">${c.capId ? `Counts as “${esc(D.CAPS[c.capId])}” when matching roles${c.mapped ? ` (similarity ${c.mapped.best.sim.toFixed(2)})` : ''}.` : 'Not in our role model yet — it stays on your profile but won’t move the map.'}</div>` +
        (c.esco && c.esco.length ? `<div class="why">ESCO skills: ${c.esco.slice(0, 3).map((x) => `<a href="${esc(x.uri)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ')}</div>` : '') : '') +
      (confirmed ? `<div class="row" style="margin-top:6px"><button type="button" class="link-btn" data-act="rename|${c.id}">Rename</button><button type="button" class="link-btn" data-act="unconfirm|${c.id}">Move back to suggestions</button></div>` : '') + `</div>`;
    if (confirmed) {
      // compact row: name · energy · Why?
      const energy = `<span class="energy" role="group" aria-label="Do you want more of this?">${[['more', 'More'], ['', 'Neutral'], ['less', 'Less']].map(([v, l]) =>
        `<button type="button" data-energy="${c.id}|${v}" aria-pressed="${(P.state.energy[c.capId] || '') === v}">${l}</button>`).join('')}</span>`;
      return `<div class="cap-row prov-user" data-cap="${c.id}" tabindex="0"><div class="cap-top">${name}<span class="spacer"></span>${energy}<button type="button" class="link-btn" data-why="${c.id}" aria-expanded="${why}">${why ? 'Less' : 'Why?'}</button></div>` +
        (why ? (c.evidence ? `<blockquote>“${esc(c.evidence)}” <small>— story ${c.storyIdx + 1}</small></blockquote>` : '') + details : '') + `</div>`;
    }
    return `<div class="cap-card ${ai ? 'prov-ai' : 'is-rejected'}" data-cap="${c.id}" tabindex="0">` +
      `<div class="cap-top">${name} ${prov}</div>` +
      (c.evidence ? `<blockquote>“${esc(c.evidence)}” <small>— your story ${c.storyIdx + 1}</small></blockquote>` : '') +
      (why ? details : '') +
      `<div class="row" style="margin-top:8px">` +
      (ai ? `<button type="button" class="btn sm btn-yes" data-act="confirm|${c.id}">✓ That’s me</button><button type="button" class="btn sm" data-act="reject|${c.id}">Not me</button><button type="button" class="link-btn" data-act="rename|${c.id}">Rename</button><span class="spacer"></span><button type="button" class="link-btn" data-why="${c.id}" aria-expanded="${why}">${why ? 'Less' : 'Why?'}</button>` : '') +
      (c.status === 'rejected' ? `<button type="button" class="link-btn" data-act="restore|${c.id}">Restore as a suggestion</button>` : '') +
      `</div></div>`;
  }

  function capsHTML() {
    const all = caps();
    const conf = all.filter(isConfirmed);
    const sugg = all.filter((c) => c.status === 'suggested');
    const rej = all.filter((c) => c.status === 'rejected');
    const need = Math.min(conf.length, 3);
    return `<div class="caps-head"><div><h2>Your capabilities</h2><p class="muted">${conf.length} confirmed${conf.length < 3 ? ` · confirm ${3 - conf.length} more to build your map` : ' — these sit at the centre of your map'}</p></div>` +
      `<div class="need-bar" aria-hidden="true">${[0, 1, 2].map((k) => `<span class="${k < need ? 'on' : ''}"></span>`).join('')}</div></div>` +
      (lastRejected ? `<p class="note">Removed “${esc(lastRejected.label)}”. <button type="button" class="link-btn" data-act="undo|${lastRejected.id}">Undo</button></p>` : '') +
      (sugg.length ? `<h3 class="sub">To review (${sugg.length})</h3>${sugg.map(capCard).join('')}` : (conf.length ? '' : `<div class="sim-empty"><p class="muted">Write a story on the left, then press <b>Suggest capabilities</b>. Suggestions appear here for you to confirm.</p></div>`)) +
      (conf.length ? `<h3 class="sub">Confirmed by you (${conf.length})</h3><p class="muted" style="font-size:13px;margin:-6px 0 10px">More / Less: do you want more of this in your next role? Being good at something isn’t the same as wanting it.</p><div class="cap-list">${conf.map(capCard).join('')}</div>` : '') +
      `<details class="ob-help" ${addingOwn ? 'open' : ''}><summary>Missing something? Add it yourself</summary><div class="ob-help-body"><div class="row"><input type="text" id="own-cap" placeholder="e.g. Running workshops" style="flex:1"><button type="button" class="btn sm" data-add-own ${addingOwn ? 'disabled' : ''}>Add</button></div>` +
      (addingOwn ? P.aiWorking('B3', 'Matching it to the capability model…') : '') + `</div></details>` +
      (rej.length ? `<details class="ob-help"><summary>Rejected (${rej.length}) — won’t be suggested again</summary><div class="ob-help-body">${rej.map(capCard).join('')}</div></details>` : '');
  }

  function render() {
    const n = caps().filter(isConfirmed).length;
    app.innerHTML = `<div class="stage-head"><div><p class="wire-label">Reflection<span class="test-only"> · mechanism in test (OQ-02)</span></p><h1>Look past your job titles</h1><p>Tell up to three short work stories. The AI points out capabilities it hears — you decide what’s true.</p></div></div>` +
      (P.state.isSample ? `<p class="note">You’re seeing a sample (Adi). <button type="button" class="link-btn" data-fresh>Start with my own stories</button></p>` : '') +
      `<div class="rf-wrap"><div id="stories">${storiesHTML()}</div><div id="caps">${capsHTML()}</div></div>` +
      `<div class="ob-foot"><a class="btn" href="${P.url('pages/onboarding.html')}">← Back</a><span class="spacer"></span>` +
      `<span class="muted" style="font-size:13px">${n < 3 ? `${n} of 3 confirmed` : 'Ready — you can change these later'}</span>` +
      `<button type="button" class="btn-hero" data-go ${n < 3 ? 'disabled' : ''}>See roles around my strengths →</button></div>`;
  }

  function refreshCaps() {
    document.getElementById('caps').innerHTML = capsHTML();
    const n = caps().filter(isConfirmed).length;
    const go = app.querySelector('[data-go]');
    go.disabled = n < 3;
    go.previousElementSibling.textContent = n < 3 ? `${n} of 3 confirmed` : 'Ready — you can change these later';
  }
  function refreshStories() {
    const st = document.getElementById('stories');
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.story : null;
    st.innerHTML = storiesHTML();
    if (focused != null) { const el = st.querySelector(`[data-story="${focused}"]`); if (el) el.focus(); }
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
      active = 0; highlight = null; openWhy.clear();
      render();
      return;
    }
    const tab = t.closest('[data-story-tab]');
    if (tab) { active = Number(tab.dataset.storyTab); highlight = null; refreshStories(); const ta = app.querySelector('[data-story]'); if (ta) ta.focus(); return; }
    const wy = t.closest('[data-why]');
    if (wy) { const id = wy.dataset.why; if (openWhy.has(id)) openWhy.delete(id); else openWhy.add(id); refreshCaps(); return; }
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
    scheduleCoach(Number(i));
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
