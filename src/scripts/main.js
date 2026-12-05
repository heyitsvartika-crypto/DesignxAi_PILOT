/*
 * PIVOT — shared shell for every stage.
 * State persistence, persistent top bar + stepper, non-modal slide-over drawers (Saved, Profile),
 * provenance helpers (Match Signal, citation chips) and the 1–4 view-switch keys used in the concept film.
 * Each page sets <body data-stage="…" data-root="…"> (root = '' for index.html, '../' for /pages).
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'pivot.state.v1';
  const DATA = window.PIVOT_DATA;
  const DEFAULT_ROLE = 'urban-planner';

  const STAGES = [
    { id: 'profile', label: 'Profile', path: 'pages/reflection.html' },
    { id: 'map', label: 'Map', path: 'index.html' },
    { id: 'report', label: 'Market Report', path: 'pages/market-report.html' },
    { id: 'simulation', label: 'Simulation', path: 'pages/simulation.html' },
    { id: 'roadmap', label: 'Roadmap', path: 'pages/roadmap.html' },
  ];

  const config = {
    // OQ-09 is still in test: 'numeric' shows "84/100", 'band' shows Strong / Exploratory / Stretch.
    matchSignalDisplay: 'numeric',
  };

  const CONSTRAINT_LABELS = {
    hoursPerWeek: { 8: 'Keep current job · 8 hrs/wk', 15: 'Part-time · 15 hrs/wk', 40: 'Full-time / sabbatical' },
    budgetRoute: { 'low-cost': 'Low-cost / portfolio-led', certifications: 'Targeted certifications', degree: 'Formal degree' },
    targetGeo: { 'india-metro': 'India Metro', global: 'Global / remote' },
  };

  // ---------- State ----------

  function defaults() {
    return {
      // Stages 01–02 aren't built yet, so the prototype seeds a sample profile (Adi, concept-film persona).
      isSample: true,
      intentProfile: { context: 'choice', clarity: 'exploring', priorities: ['Impact', 'Income'] },
      confirmedCapabilities: [
        'Systems coordination',
        'Stakeholder facilitation',
        'Process redesign',
        'Spatial & analytical thinking',
        'Vendor negotiation',
        'Team leadership',
      ],
      constraints: { hoursPerWeek: 8, budgetRoute: 'low-cost', targetGeo: 'india-metro' },
      exploredRoles: [],
      shortlist: [],
      lastRole: null,
      visitedStages: ['profile'],
      quizResponses: {},
      roadmapStepLocks: {},
      ui: {},
    };
  }

  function loadState() {
    const base = defaults();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      return Object.assign(base, saved, { ui: Object.assign(base.ui, saved.ui) });
    } catch (e) {
      return base;
    }
  }

  let state = loadState();
  const listeners = [];

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* storage unavailable (private mode etc.) — state lives for this page only */
    }
  }

  function update(mutator) {
    mutator(state);
    save();
    listeners.forEach((fn) => fn(state));
  }

  // ---------- Helpers ----------

  const root = document.body.dataset.root || '';
  const currentStage = document.body.dataset.stage;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function url(path) {
    return root + path;
  }

  function roleById(id) {
    return DATA.professions.find((p) => p.id === id);
  }

  function stageHref(id) {
    const stage = STAGES.find((s) => s.id === id);
    if (id === 'report') return url(`${stage.path}?role=${encodeURIComponent(state.lastRole || DEFAULT_ROLE)}`);
    return url(stage.path);
  }

  function stageReachable(id) {
    if (id === 'profile' || id === 'map') return true;
    if (id === 'report') return state.exploredRoles.length > 0;
    return state.visitedStages.includes(id);
  }

  function lockedHint(id) {
    if (id === 'report') return 'Open a role on the map first';
    if (id === 'simulation') return 'Open from a Market Report';
    return 'Available after the Simulation';
  }

  function markExplored(id) {
    update((s) => {
      if (!s.exploredRoles.includes(id)) s.exploredRoles.push(id);
      if (!s.visitedStages.includes('report')) s.visitedStages.push('report');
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
      if (i === -1) s.shortlist.push(id);
      else s.shortlist.splice(i, 1);
    });
  }

  function formatMatch(n) {
    const band = n >= 75 ? 'Strong' : n >= 55 ? 'Exploratory' : 'Stretch';
    if (config.matchSignalDisplay === 'band') return { text: band, band, spoken: `${band} signal` };
    return { text: `${n}/100`, band, spoken: `${n} out of 100` };
  }

  // Source-backed data: a subtle chip that expands inline to show source, date and geography.
  let citeSeq = 0;
  function citeChip(label) {
    const meta = DATA.meta;
    const id = `cite-${++citeSeq}`;
    return `<span class="cite">` +
      `<button type="button" class="cite-chip" aria-expanded="false" aria-controls="${id}">` +
      `<span class="cite-i" aria-hidden="true">i</span>${esc(label || meta.short)}</button>` +
      `<span class="cite-pop" id="${id}" role="note" hidden><dl>` +
      `<div><dt>Evidence</dt><dd>${esc(meta.status)}</dd></div>` +
      `<div><dt>Source</dt><dd>${esc(meta.source)}</dd></div>` +
      `<div><dt>Geography</dt><dd>${esc(meta.geography)}</dd></div>` +
      `<div><dt>Date</dt><dd>${esc(meta.date)}</dd></div>` +
      `</dl><p>${esc(meta.caveat)}</p></span></span>`;
  }

  function closeCitations(except) {
    document.querySelectorAll('.cite-chip[aria-expanded="true"]').forEach((btn) => {
      if (btn === except) return;
      btn.setAttribute('aria-expanded', 'false');
      document.getElementById(btn.getAttribute('aria-controls')).hidden = true;
    });
  }

  // ---------- Top bar ----------

  function stepperHTML() {
    return STAGES.map((s, i) => {
      const isCurrent = s.id === currentStage;
      const reachable = isCurrent || stageReachable(s.id);
      const cls = `step${isCurrent ? ' is-current' : ''}${reachable ? '' : ' is-locked'}`;
      const inner = `<span class="step-num" aria-hidden="true">${i + 1}</span><span class="step-label">${s.label}</span>`;
      if (isCurrent) return `<li><span class="${cls}" aria-current="step">${inner}</span></li>`;
      if (!reachable) {
        return `<li><span class="${cls}" aria-disabled="true" title="${lockedHint(s.id)}">${inner}` +
          `<span class="visually-hidden"> — ${lockedHint(s.id)}</span></span></li>`;
      }
      return `<li><a class="${cls}" href="${stageHref(s.id)}">${inner}</a></li>`;
    }).join('');
  }

  function renderTopbar() {
    const bar = document.getElementById('pivot-topbar');
    if (!bar) return;
    const idx = STAGES.findIndex((s) => s.id === currentStage);
    bar.innerHTML =
      `<a class="brand" href="${url('index.html')}" aria-label="PIVOT — back to your map">PIVOT</a>` +
      `<nav class="stepper" aria-label="Journey progress"><ol>${stepperHTML()}</ol></nav>` +
      `<p class="stepper-compact"><span class="visually-hidden">Step </span>${idx + 1}<span aria-hidden="true"> / </span>` +
      `<span class="visually-hidden"> of </span>${STAGES.length} · ${STAGES[idx].label}</p>` +
      `<div class="topbar-actions">` +
      `<button type="button" class="pill" data-drawer-open="shortlist" aria-expanded="false" aria-controls="pivot-drawer">` +
      `Saved · <span data-saved-count>${state.shortlist.length}</span></button>` +
      `<button type="button" class="pill pill-profile" data-drawer-open="profile" aria-expanded="false" aria-controls="pivot-drawer">` +
      `<span class="pill-dot" aria-hidden="true"></span><span class="pill-long">Profile &amp; constraints</span><span class="pill-short">Profile</span></button>` +
      `</div>`;
  }

  function refreshTopbar() {
    const ol = document.querySelector('#pivot-topbar .stepper ol');
    if (ol) ol.innerHTML = stepperHTML();
    const count = document.querySelector('[data-saved-count]');
    if (count) count.textContent = state.shortlist.length;
  }

  // ---------- Drawers (non-modal slide-overs; only one open at a time, never stacked) ----------

  let drawer = null;
  let drawerTrigger = null;

  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.id = 'pivot-drawer';
    drawer.hidden = true;
    drawer.setAttribute('aria-labelledby', 'drawer-title');
    drawer.innerHTML =
      `<header class="drawer-head"><h2 id="drawer-title"></h2>` +
      `<button type="button" class="btn-ghost icon-btn" data-drawer-close aria-label="Close panel">×</button></header>` +
      `<div class="drawer-body"></div>`;
    document.body.appendChild(drawer);
    return drawer;
  }

  function shortlistBody() {
    const items = state.shortlist.map(roleById).filter(Boolean);
    if (!items.length) {
      return `<p class="drawer-empty">Nothing saved yet.</p>` +
        `<p class="drawer-note">Use <strong>Save</strong> in the List View or on a Market Report to keep roles here for later comparison.</p>`;
    }
    return `<ul class="saved-list">${items.map((r) =>
      `<li class="saved-item"><div><p class="saved-title">${esc(r.title)}</p>` +
      `<p class="saved-meta">Ring ${r.ring} · ${DATA.rings[r.ring].name}</p></div>` +
      `<div class="saved-actions"><a class="btn-ghost sm" href="${url(`pages/market-report.html?role=${r.id}`)}" data-open-role="${r.id}">Open report →</a>` +
      `<button type="button" class="btn-ghost sm" data-unsave="${r.id}">Remove<span class="visually-hidden"> ${esc(r.title)}</span></button></div></li>`
    ).join('')}</ul>`;
  }

  function profileBody() {
    const c = state.constraints;
    return (state.isSample
      ? `<p class="drawer-note">Sample profile — Onboarding and Reflection aren't built yet, so these strengths are seeded examples.</p>`
      : '') +
      `<h3 class="drawer-h">Strengths you confirmed</h3>` +
      `<ul class="chip-list">${state.confirmedCapabilities.map((cap) =>
        `<li class="chip prov-user"><span aria-hidden="true">✓</span> ${esc(cap)}</li>`).join('')}</ul>` +
      `<p class="prov-caption">Solid teal = confirmed by you. These sit at the centre of your map.</p>` +
      `<h3 class="drawer-h">Constraints</h3>` +
      `<dl class="kv">` +
      `<div><dt>Time</dt><dd>${esc(CONSTRAINT_LABELS.hoursPerWeek[c.hoursPerWeek] || `${c.hoursPerWeek} hrs/wk`)}</dd></div>` +
      `<div><dt>Budget route</dt><dd>${esc(CONSTRAINT_LABELS.budgetRoute[c.budgetRoute] || c.budgetRoute)}</dd></div>` +
      `<div><dt>Target market</dt><dd>${esc(CONSTRAINT_LABELS.targetGeo[c.targetGeo] || c.targetGeo)}</dd></div>` +
      `</dl>` +
      `<a class="btn-ghost" href="${url('pages/reflection.html')}">Edit in Reflection →</a>`;
  }

  const PANELS = {
    shortlist: { title: 'Saved roles', body: shortlistBody },
    profile: { title: 'Your profile & constraints', body: profileBody },
  };

  function renderDrawerBody() {
    if (!drawer || drawer.hidden) return;
    drawer.querySelector('.drawer-body').innerHTML = PANELS[drawer.dataset.panel].body();
  }

  function setTriggersExpanded(name) {
    document.querySelectorAll('[data-drawer-open]').forEach((btn) => {
      btn.setAttribute('aria-expanded', String(btn.dataset.drawerOpen === name));
    });
  }

  function openDrawer(name, trigger) {
    ensureDrawer();
    drawer.dataset.panel = name;
    drawer.querySelector('#drawer-title').textContent = PANELS[name].title;
    drawer.hidden = false;
    renderDrawerBody();
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    setTriggersExpanded(name);
    drawerTrigger = trigger || null;
    drawer.querySelector('[data-drawer-close]').focus();
  }

  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('is-open');
    setTriggersExpanded(null);
    const panel = drawer.dataset.panel;
    setTimeout(() => {
      if (drawer.dataset.panel === panel && !drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 220);
    if (drawerTrigger && document.contains(drawerTrigger)) drawerTrigger.focus();
    drawerTrigger = null;
  }

  // ---------- Global events ----------

  document.addEventListener('click', (e) => {
    const t = e.target;

    const cite = t.closest('.cite-chip');
    if (cite) {
      const open = cite.getAttribute('aria-expanded') === 'true';
      closeCitations(cite);
      cite.setAttribute('aria-expanded', String(!open));
      document.getElementById(cite.getAttribute('aria-controls')).hidden = open;
      return;
    }
    if (!t.closest('.cite-pop')) closeCitations();

    const opener = t.closest('[data-drawer-open]');
    if (opener) {
      const name = opener.dataset.drawerOpen;
      if (drawer && !drawer.hidden && drawer.dataset.panel === name && drawer.classList.contains('is-open')) closeDrawer();
      else openDrawer(name, opener);
      return;
    }
    if (t.closest('[data-drawer-close]')) {
      closeDrawer();
      return;
    }

    const roleLink = t.closest('[data-open-role]');
    if (roleLink) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) {
        markExplored(roleLink.dataset.openRole);
        return;
      }
      e.preventDefault();
      openRole(roleLink.dataset.openRole);
      return;
    }

    const saveBtn = t.closest('[data-save]');
    if (saveBtn) {
      const id = saveBtn.dataset.save;
      toggleShortlist(id);
      // Lists re-render on change; keep keyboard focus on the same control.
      const again = document.querySelector(`[data-save="${id}"]`);
      if (again) again.focus();
      return;
    }

    const unsave = t.closest('[data-unsave]');
    if (unsave) {
      toggleShortlist(unsave.dataset.unsave);
      const first = drawer && drawer.querySelector('[data-unsave], [data-drawer-close]');
      if (first) first.focus();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.querySelector('.cite-chip[aria-expanded="true"]')) closeCitations();
      else closeDrawer();
      return;
    }
    // Concept-film view switching: 1 Map · 2 Market Report · 3 Simulation · 4 Roadmap.
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const target = { 1: 'map', 2: 'report', 3: 'simulation', 4: 'roadmap' }[e.key];
    if (target && target !== currentStage) window.location.href = stageHref(target);
  });

  listeners.push(() => {
    refreshTopbar();
    renderDrawerBody();
  });

  if (currentStage && !state.visitedStages.includes(currentStage)) {
    update((s) => s.visitedStages.push(currentStage));
  }
  renderTopbar();

  window.PIVOT = {
    config,
    get state() {
      return state;
    },
    update,
    on: (fn) => listeners.push(fn),
    esc,
    url,
    roleById,
    stageHref,
    openRole,
    markExplored,
    toggleShortlist,
    isSaved: (id) => state.shortlist.includes(id),
    isVisited: (id) => state.exploredRoles.includes(id),
    formatMatch,
    citeChip,
    openDrawer,
    closeDrawer,
  };
})();
