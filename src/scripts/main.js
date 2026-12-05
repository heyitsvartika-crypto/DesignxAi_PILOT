/*
 * PIVOT — shared shell for every stage (lo-fi wireframe build).
 * State store (localStorage, try/catch), top bar + 6-step stepper, non-modal drawers
 * (Saved, Profile & constraints), provenance helpers (AI draft / confirmed / citation chip),
 * Match Signal component, and film keys 1–4.
 * Each page sets <body data-stage="…" data-root="…"> (root '' for index.html, '../' for /pages).
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'pivot.lofi.v2';
  const D = window.PIVOT_DATA;
  const AI = window.PIVOT_AI;
  const DEFAULT_ROLE = 'urban-planner';

  const STAGES = [
    { id: 'onboarding', label: 'Onboarding', path: 'pages/onboarding.html' },
    { id: 'reflection', label: 'Reflection', path: 'pages/reflection.html' },
    { id: 'map', label: 'Bubble Map', path: 'index.html' },
    { id: 'report', label: 'Market Report', path: 'pages/market-report.html', role: true },
    { id: 'simulation', label: 'Simulation', path: 'pages/simulation.html', role: true },
    { id: 'roadmap', label: 'Roadmap', path: 'pages/roadmap.html', role: true },
  ];

  const config = {
    // OQ-09 still in test: 'numeric' → "73/100", 'band' → "Strong signal". Toggle lives in the Profile drawer.
    matchSignalDisplay: 'numeric',
  };

  const CONSTRAINT_LABELS = {
    hours: { 8: 'Keep current job · 8 hrs/wk', 15: 'Part-time · 15 hrs/wk', 40: 'Full-time / sabbatical' },
    budget: { 'low-cost': 'Low-cost / portfolio-led', certifications: 'Targeted certifications', degree: 'Formal degree' },
    geo: { 'india-metro': 'India Metro', global: 'Global / remote' },
  };

  // ---------- State ----------

  function sampleCaps() {
    const story = D.sampleStories[0].text;
    return AI.extractCapabilities(story).slice(0, 6).map((c, i) => ({
      id: `sample-${i}`, capId: c.capId, label: c.label, origLabel: c.label,
      status: 'confirmed', source: 'ai', evidence: c.evidence, phrase: c.phrase, storyIdx: 0, sample: true,
    }));
  }

  function defaults() {
    return {
      isSample: true, // Adi, concept-film persona, until the user completes Onboarding/Reflection
      onboarded: false,
      intent: { context: null, clarity: null, urgency: null, currentRole: '', years: '', story: '', priorities: ['Impact', 'Income'], chips: [], skipped: {}, curiousRole: null, mode: 'explorer' },
      constraints: { hours: 8, budget: 'low-cost', geo: 'india-metro' },
      stories: [D.sampleStories[0].text, '', ''],
      capabilities: sampleCaps(),
      energy: {},
      exploredRoles: [], shortlist: [], lastRole: null, directionRole: null,
      quiz: {}, tonePrefs: {}, roadmap: {}, notes: '', visited: [], board: {}, map: null,
      matchDisplay: 'numeric',
    };
  }

  function load() {
    const base = defaults();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      return Object.assign(base, JSON.parse(raw));
    } catch (e) {
      return base;
    }
  }

  let state = load();
  config.matchSignalDisplay = state.matchDisplay || 'numeric';
  const listeners = [];

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage blocked: state lives for this page */ }
  }

  function update(mutator, opts) {
    mutator(state);
    save();
    if (!(opts && opts.silent)) listeners.forEach((fn) => fn(state));
  }

  function reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    window.location.href = url('pages/onboarding.html');
  }

  // ---------- Helpers ----------

  const root = document.body.dataset.root || '';
  const currentStage = document.body.dataset.stage;
  const params = new URLSearchParams(window.location.search);

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const url = (path) => root + path;
  const roleById = (id) => D.professions.find((p) => p.id === id);

  function currentRole() {
    const id = params.get('role') || (currentStage === 'roadmap' && state.directionRole) || state.lastRole || DEFAULT_ROLE;
    return roleById(id) ? id : DEFAULT_ROLE;
  }

  function stageHref(id) {
    const st = STAGES.find((s) => s.id === id);
    if (st.role) return url(`${st.path}?role=${encodeURIComponent(currentStage && STAGES.find((s) => s.id === currentStage).role ? currentRole() : (state.lastRole || DEFAULT_ROLE))}`);
    return url(st.path);
  }

  function markExplored(id) {
    update((s) => {
      if (!s.exploredRoles.includes(id)) s.exploredRoles.push(id);
      s.lastRole = id;
    });
  }

  function openRole(id) {
    markExplored(id);
    window.location.href = url(`pages/market-report.html?role=${encodeURIComponent(id)}`);
  }

  function toggleShortlist(id) {
    update((s) => {
      const i = s.shortlist.indexOf(id);
      if (i === -1) s.shortlist.push(id); else s.shortlist.splice(i, 1);
    });
  }

  // ---------- Provenance components (rule 4) ----------

  // Source-backed data: subtle citation chip that expands inline (never a modal).
  let citeSeq = 0;
  function citeChip(c) {
    c = c || {};
    const m = D.meta;
    const id = `cite-${++citeSeq}`;
    return `<span class="cite"><button type="button" class="cite-chip" aria-expanded="false" aria-controls="${id}" title="Source-backed data — click for source">` +
      `ⓘ ${esc(c.label || m.short)}</button>` +
      `<span class="cite-pop" id="${id}" hidden><dl>` +
      `<dt>Evidence</dt><dd>${esc(c.status || m.status)}</dd>` +
      `<dt>Source</dt><dd>${esc(c.source || m.source)}</dd>` +
      `<dt>Geography</dt><dd>${esc(c.geo || m.geography)}</dd>` +
      `<dt>Date</dt><dd>${esc(c.date || m.date)}</dd>` +
      `</dl><small>${esc(c.caveat || m.caveat)}</small></span></span>`;
  }

  function provTag(kind) {
    return {
      ai: '<span class="prov-tag tag-ai">AI draft</span>',
      user: '<span class="prov-tag tag-user">✓ Confirmed by you</span>',
      edited: '<span class="prov-tag tag-user">✎ Edited by you</span>',
      self: '<span class="prov-tag tag-user">＋ Added by you</span>',
      sample: '<span class="prov-tag tag-sample">Sample</span>',
    }[kind] || '';
  }

  function formatMatch(n) {
    const band = AI.band(n);
    if (config.matchSignalDisplay === 'band') return { text: band, band };
    return { text: `${n}/100`, band };
  }

  // Match Signal pill: always labelled AI estimate; expands inline to the 3 sub-scores (C-4 / OQ-09).
  let msSeq = 0;
  function matchSignal(match, opts) {
    opts = opts || {};
    const id = `ms-${++msSeq}`;
    const f = formatMatch(match.overall);
    const bar = (label, v, note) => `<div class="ms-row"><span>${label}</span><span class="ms-bar"><i style="width:${v}%"></i></span><b>${v}</b><small>${note}</small></div>`;
    return `<span class="ms ${opts.compact ? 'ms-compact' : ''}"><button type="button" class="ms-pill prov-ai" aria-expanded="false" aria-controls="${id}">` +
      `Match Signal <b>${esc(f.text)}</b> <span class="prov-tag tag-ai">AI estimate</span> ▾</button>` +
      `<span class="ms-detail prov-ai" id="${id}" hidden>` +
      bar('Skill overlap', match.skill, 'your confirmed capabilities vs. what the role needs') +
      bar('Aspiration alignment', match.asp, 'your onboarding priorities + energy compass') +
      bar('Risk-adjusted viability', match.viab, 'market size, AI resilience, target market') +
      `<small class="ms-foot">A signal, not a verdict. Weights: 45 / 30 / 25. Change your capabilities or priorities and this moves.</small></span></span>`;
  }

  // Rule 8 helper — upside never renders without a downside next to it.
  function tradeOff(pros, cons, titles) {
    titles = titles || ['Bull case', 'Bear case · what could go wrong'];
    const li = (a) => a.map((x) => `<li>${x}</li>`).join('');
    return `<div class="tradeoff"><div class="box"><h4>▲ ${titles[0]}</h4><ul>${li(pros)}</ul></div>` +
      `<div class="box"><h4>▼ ${titles[1]}</h4><ul>${li(cons)}</ul></div></div>`;
  }

  // ---------- Top bar + stepper ----------

  function stepperHTML() {
    return STAGES.map((s, i) => {
      const cur = s.id === currentStage;
      const visited = state.visited.includes(s.id);
      const cls = `step${cur ? ' is-current' : ''}${visited && !cur ? ' is-visited' : ''}`;
      const mark = visited && !cur ? '✓' : i + 1;
      const inner = `<span class="step-num">${mark}</span>${s.label}`;
      return cur ? `<li><span class="${cls}" aria-current="step">${inner}</span></li>` : `<li><a class="${cls}" href="${stageHref(s.id)}">${inner}</a></li>`;
    }).join('<li class="step-sep" aria-hidden="true">—</li>');
  }

  function renderTopbar() {
    const bar = document.getElementById('pivot-topbar');
    if (!bar) return;
    bar.innerHTML =
      `<a class="brand" href="${url('index.html')}" title="Back to your Bubble Map">PIVOT</a>` +
      `<nav class="stepper" aria-label="Journey progress"><ol>${stepperHTML()}</ol></nav>` +
      `<div class="topbar-actions">` +
      (state.isSample ? `<span class="prov-tag tag-sample" title="Seeded sample profile (Adi) — complete Onboarding + Reflection to replace it">Sample profile</span>` : '') +
      `<button type="button" class="btn sm" data-drawer-open="shortlist">★ Saved · <span data-saved-count>${state.shortlist.length}</span></button>` +
      `<button type="button" class="btn sm" data-drawer-open="profile">Profile &amp; constraints</button></div>`;
  }

  // ---------- Drawers (non-modal slide-over; one at a time, never stacked) ----------

  let drawer = null;
  let drawerTrigger = null;

  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.hidden = true;
    drawer.innerHTML = `<header class="drawer-head"><h2 id="drawer-title"></h2><button type="button" class="btn sm" data-drawer-close>Close ×</button></header><div class="drawer-body"></div>`;
    document.body.appendChild(drawer);
    return drawer;
  }

  function shortlistBody() {
    const items = state.shortlist.map(roleById).filter(Boolean);
    if (!items.length) return `<p class="muted">Nothing saved yet. Drag a bubble onto the Saved tray on the map, or use ☆ Save on a report.</p>`;
    return `<ul class="plain-list">${items.map((r) => {
      const sc = AI.scoreRole(r, state);
      return `<li class="saved-item"><div><b>${esc(r.title)}</b><br><small class="muted">Ring ${sc.ring} · ${D.rings[sc.ring].name} · Match ${formatMatch(sc.match.overall).text}</small></div>` +
        `<div class="row"><a class="btn sm" href="${url(`pages/market-report.html?role=${r.id}`)}" data-open-role="${r.id}">Open →</a>` +
        `<button type="button" class="btn sm" data-unsave="${r.id}">Remove</button></div></li>`;
    }).join('')}</ul>`;
  }

  function profileBody() {
    const c = state.constraints;
    const caps = AI.confirmedCaps(state);
    const sel = (k, opts) => `<select data-constraint="${k}">${Object.keys(opts).map((v) => `<option value="${v}" ${String(c[k]) === v ? 'selected' : ''}>${esc(opts[v])}</option>`).join('')}</select>`;
    return (state.isSample ? `<p class="note">Sample profile (Adi). Complete Onboarding and Reflection to replace it with yours.</p>` : '') +
      `<h3>Capabilities at the centre of your map</h3>` +
      (caps.length ? `<ul class="chip-row">${caps.map((cap) => `<li class="chip prov-user">${esc(cap.label)}</li>`).join('')}</ul>` : `<p class="muted">None confirmed yet.</p>`) +
      `<p><a class="btn sm" href="${url('pages/reflection.html')}">Edit in Reflection →</a></p>` +
      `<h3>Priorities</h3><p>${esc((state.intent.priorities || []).join(' · ') || 'Not shared')}</p>` +
      `<h3>Constraints <small class="muted">(changes ripple to Report + Roadmap)</small></h3>` +
      `<label class="field">Time ${sel('hours', CONSTRAINT_LABELS.hours)}</label>` +
      `<label class="field">Budget &amp; route ${sel('budget', CONSTRAINT_LABELS.budget)}</label>` +
      `<label class="field">Target market ${sel('geo', CONSTRAINT_LABELS.geo)}</label>` +
      `<h3>Prototype settings</h3>` +
      `<label class="field">Match Signal display (OQ-09) <select data-matchdisplay><option value="numeric" ${config.matchSignalDisplay === 'numeric' ? 'selected' : ''}>Numeric (73/100)</option><option value="band" ${config.matchSignalDisplay === 'band' ? 'selected' : ''}>Qualitative band</option></select></label>` +
      `<p><button type="button" class="btn sm" data-reset>Reset prototype (clear all answers)</button></p>`;
  }

  const PANELS = { shortlist: { title: 'Saved roles', body: shortlistBody }, profile: { title: 'Profile & constraints', body: profileBody } };

  function renderDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.querySelector('.drawer-body').innerHTML = PANELS[drawer.dataset.panel].body();
  }

  function openDrawer(name, trigger) {
    ensureDrawer();
    drawer.dataset.panel = name;
    drawer.querySelector('#drawer-title').textContent = PANELS[name].title;
    drawer.hidden = false;
    renderDrawer();
    drawerTrigger = trigger || null;
  }

  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    if (drawerTrigger && document.contains(drawerTrigger)) drawerTrigger.focus();
  }

  // ---------- Global events ----------

  document.addEventListener('click', (e) => {
    const t = e.target;
    const cite = t.closest('.cite-chip');
    if (cite) {
      const pop = document.getElementById(cite.getAttribute('aria-controls'));
      const open = cite.getAttribute('aria-expanded') === 'true';
      cite.setAttribute('aria-expanded', String(!open));
      pop.hidden = open;
      return;
    }
    const ms = t.closest('.ms-pill');
    if (ms) {
      const det = document.getElementById(ms.getAttribute('aria-controls'));
      const open = ms.getAttribute('aria-expanded') === 'true';
      ms.setAttribute('aria-expanded', String(!open));
      det.hidden = open;
      return;
    }
    const opener = t.closest('[data-drawer-open]');
    if (opener) {
      const name = opener.dataset.drawerOpen;
      if (drawer && !drawer.hidden && drawer.dataset.panel === name) closeDrawer(); else openDrawer(name, opener);
      return;
    }
    if (t.closest('[data-drawer-close]')) { closeDrawer(); return; }
    if (t.closest('[data-reset]')) {
      if (window.confirm('Clear every answer in this prototype and start again from Onboarding?')) reset();
      return;
    }
    const roleLink = t.closest('[data-open-role]');
    if (roleLink) { e.preventDefault(); openRole(roleLink.dataset.openRole); return; }
    const saveBtn = t.closest('[data-save]');
    if (saveBtn) { toggleShortlist(saveBtn.dataset.save); return; }
    const unsave = t.closest('[data-unsave]');
    if (unsave) toggleShortlist(unsave.dataset.unsave);
  });

  document.addEventListener('change', (e) => {
    const k = e.target.dataset && e.target.dataset.constraint;
    if (k) {
      const v = k === 'hours' ? Number(e.target.value) : e.target.value;
      update((s) => { s.constraints[k] = v; });
      return;
    }
    if (e.target.matches && e.target.matches('[data-matchdisplay]')) {
      config.matchSignalDisplay = e.target.value;
      update((s) => { s.matchDisplay = e.target.value; });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeDrawer(); return; }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const target = { 1: 'map', 2: 'report', 3: 'simulation', 4: 'roadmap' }[e.key];
    if (target && target !== currentStage) window.location.href = stageHref(target);
  });

  listeners.push(() => {
    renderTopbar();
    renderDrawer();
  });

  if (currentStage && !state.visited.includes(currentStage)) update((s) => s.visited.push(currentStage));
  renderTopbar();

  window.PIVOT = {
    D, AI, config, STAGES, CONSTRAINT_LABELS, params,
    get state() { return state; },
    update, on: (fn) => listeners.push(fn),
    esc, url, roleById, currentRole, stageHref, openRole, markExplored, toggleShortlist,
    isSaved: (id) => state.shortlist.includes(id),
    citeChip, provTag, formatMatch, matchSignal, tradeOff, openDrawer, closeDrawer,
  };
})();
