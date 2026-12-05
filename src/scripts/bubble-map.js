/*
 * Stage 03 — Bubble Map Home.
 * Encoding (fixed): centre = your confirmed capabilities · distance = new skills required (3 rings)
 * · bubble size = market size & viability (never personal fit) · bubbles = professions only.
 * Map and List View render the same roles, filter and search.
 */
(function () {
  'use strict';

  const P = window.PIVOT;
  const DATA = window.PIVOT_DATA;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // World geometry in SVG user units, origin at (0, 0).
  const ORBIT = { 1: 160, 2: 290, 3: 420 };
  const DEEP_ORBIT = 550; // deeper frontier roles, revealed on zoom-out or by a matching filter
  const ORIGIN_R = 64;
  const FIT_RADIUS = 510; // world radius framed at 100%
  const DEEP_REVEAL_ZOOM = 0.8;
  const ZOOM_MIN = 0.5;
  const ZOOM_MAX = 2.5;
  const ZOOM_STEP = 1.25;
  const LABEL_PX = 13; // on-screen label size, held constant while zooming
  const LABEL_MIN_PX = 10; // legibility floor on small screens / far zoom-out

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel) => document.querySelector(sel);

  const els = {
    mapView: $('#map-view'),
    listView: $('#list-view'),
    canvas: $('#map-canvas'),
    svg: $('#map-svg'),
    intro: $('.map-intro'),
    bottom: $('.map-bottom'),
    preview: $('#preview-card'),
    zoomLevel: $('#zoom-level'),
    deepHint: $('#deep-hint'),
    search: $('#role-search'),
    searchStatus: $('#search-status'),
    suggestions: $('#role-suggestions'),
    listGroups: $('#list-groups'),
    announcer: $('#announcer'),
  };

  const roles = DATA.professions.map((p) => {
    const dist = p.deep ? DEEP_ORBIT : ORBIT[p.ring];
    const a = (p.angle * Math.PI) / 180;
    return Object.assign({}, p, { x: dist * Math.cos(a), y: dist * Math.sin(a), r: 18 + p.market * 7 });
  });
  const roleById = Object.fromEntries(roles.map((r) => [r.id, r]));
  const themeLabel = Object.fromEntries(DATA.themes.map((t) => [t.id, t.label]));

  const view = { zoom: 1, panX: 0, panY: 0 }; // pan in screen px from the framed centre
  const ui = {
    mode: 'map',
    filter: 'all',
    query: '',
    sort: 'match',
    previewId: null,
    highlightId: null,
    forceRevealId: null,
    touchArmedId: null,
  };

  let F = null; // cached frame: canvas size, framed centre, base scale
  let world;
  let origin;
  const ringLabels = [];

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const esc = P.esc;

  // ---------- Geometry ----------

  function measureFrame() {
    const w = els.canvas.clientWidth;
    const h = els.canvas.clientHeight;
    const top = w < 900 ? els.intro.offsetTop + els.intro.offsetHeight + 12 : 24;
    const bottom = els.bottom.offsetHeight + 36;
    const availW = Math.max(w - 32, 120);
    const availH = Math.max(h - top - bottom, 120);
    F = { w, h, top, bottom, cx: w / 2, cy: top + availH / 2, base: Math.min(availW, availH) / 2 / FIT_RADIUS };
  }

  const scale = () => F.base * view.zoom;

  function toScreen(x, y) {
    const s = scale();
    return { x: F.cx + view.panX + x * s, y: F.cy + view.panY + y * s };
  }

  // ---------- Build SVG ----------

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(el);
    return el;
  }

  function gradient(defs, id, stops) {
    const g = svgEl('radialGradient', { id, cx: '50%', cy: '50%', r: '50%' }, defs);
    stops.forEach(([offset, color, opacity]) => {
      svgEl('stop', { offset, 'stop-color': color, 'stop-opacity': opacity == null ? 1 : opacity }, g);
    });
    return g;
  }

  function wrapTitle(title) {
    if (title.length <= 16) return [title];
    const words = title.split(' ');
    let best = [title];
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const diff = Math.abs(a.length - b.length);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = [a, b];
      }
    }
    return best;
  }

  function buildMap() {
    const defs = svgEl('defs', {}, els.svg);
    const orb = gradient(defs, 'orb-fill', [['0%', '#ffe4b5'], ['45%', '#f2b65c'], ['100%', '#a5661c']]);
    orb.setAttribute('cx', '38%');
    orb.setAttribute('cy', '32%');
    orb.setAttribute('r', '72%');
    gradient(defs, 'orb-halo', [['55%', '#f0b45a', 0.3], ['100%', '#f0b45a', 0]]);
    gradient(defs, 'origin-halo', [['50%', '#3cc4b0', 0.18], ['100%', '#3cc4b0', 0]]);

    world = svgEl('g', { class: 'world' }, els.svg);

    const rings = svgEl('g', { class: 'rings', 'aria-hidden': 'true' }, world);
    [1, 2, 3].forEach((n) => {
      svgEl('circle', { class: 'orbit', r: ORBIT[n] }, rings);
      const t = svgEl('text', { class: 'ring-label', x: 0, y: -ORBIT[n] }, rings);
      t.textContent = `${n} · ${DATA.rings[n].name}`;
      ringLabels.push(t);
    });

    // Origin — the user's confirmed capabilities
    const g = svgEl('g', { class: 'origin', tabindex: '0', role: 'button' }, world);
    svgEl('circle', { class: 'origin-halo', r: ORIGIN_R + 40 }, g);
    svgEl('circle', { class: 'origin-core', r: ORIGIN_R }, g);
    svgEl('circle', { class: 'focus-ring', r: ORIGIN_R + 7 }, g);
    const title = svgEl('text', { class: 'origin-title' }, g);
    title.textContent = 'You';
    const sub = svgEl('text', { class: 'origin-sub' }, g);
    origin = { el: g, title, sub };
    bindOrigin();

    // Bubbles — DOM order is tab order: ring by ring, deeper frontier last.
    const layer = svgEl('g', { class: 'bubbles' }, world);
    roles
      .slice()
      .sort((a, b) => (a.deep ? 1 : 0) - (b.deep ? 1 : 0) || a.ring - b.ring || a.angle - b.angle)
      .forEach((role) => {
        const b = svgEl('g', { class: 'bubble', transform: `translate(${role.x} ${role.y})`, role: 'link', 'data-id': role.id }, layer);
        svgEl('circle', { class: 'halo', r: role.r + 16 }, b);
        svgEl('circle', { class: 'pulse', r: role.r }, b);
        svgEl('circle', { class: 'orb', r: role.r }, b);
        svgEl('circle', { class: 'focus-ring', r: role.r + 6 }, b);
        const badge = svgEl('g', { class: 'badge', transform: `translate(${role.r * 0.72} ${-role.r * 0.72})` }, b);
        svgEl('circle', { r: 10 }, badge);
        role.badgeText = svgEl('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, badge);
        role.label = svgEl('text', { class: 'label' }, b);
        role.lines = wrapTitle(role.title);
        role.lines.forEach((line, i) => {
          const ts = svgEl('tspan', { x: 0, dy: i ? '1.2em' : '0' }, role.label);
          ts.textContent = line;
        });
        role.el = b;
        role.interactive = null;
        bindBubble(role);
      });
  }

  // ---------- Render ----------

  function applyTransform() {
    const s = scale();
    const tx = F.cx + view.panX;
    const ty = F.cy + view.panY;
    world.setAttribute('transform', `translate(${tx} ${ty}) scale(${s})`);
    els.canvas.style.backgroundPosition = `${tx}px ${ty}px`;

    // Keep text a steady on-screen size; cap it so labels shrink gracefully when zoomed far out.
    const ls = Math.max(Math.min(LABEL_PX / s, 20), LABEL_MIN_PX / s);
    // Labels sit on the outward side of each bubble so they never crowd the origin.
    roles.forEach((role) => {
      const above = role.y < -1;
      const y = above ? -role.r - ls * 0.55 - (role.lines.length - 1) * ls * 1.2 : role.r + ls * 1.35;
      role.label.setAttribute('font-size', ls);
      role.label.setAttribute('y', y);
    });
    ringLabels.forEach((t) => t.setAttribute('font-size', ls * 0.78));
    origin.title.setAttribute('font-size', ls * 1.6);
    origin.title.setAttribute('y', -ls * 0.45);
    origin.sub.setAttribute('font-size', ls * 0.85);
    origin.sub.setAttribute('y', ls * 0.95);

    els.zoomLevel.textContent = `${Math.round(view.zoom * 100)}%`;
    refreshVisibility();
    positionPreview();
  }

  const matchesFilter = (role) => ui.filter === 'all' || role.theme === ui.filter;

  function isRevealed(role) {
    if (!role.deep) return true;
    return (
      role.id === ui.forceRevealId ||
      view.zoom <= DEEP_REVEAL_ZOOM + 0.001 ||
      (ui.filter !== 'all' && role.theme === ui.filter)
    );
  }

  function refreshVisibility() {
    let hiddenDeep = 0;
    roles.forEach((role) => {
      const revealed = isRevealed(role);
      const active = matchesFilter(role);
      if (!revealed && active) hiddenDeep++;
      role.el.classList.toggle('is-hidden', !revealed);
      role.el.classList.toggle('is-dimmed', revealed && !active);
      const interactive = revealed && active;
      if (role.interactive !== interactive) {
        role.interactive = interactive;
        role.el.setAttribute('tabindex', interactive ? '0' : '-1');
        role.el.setAttribute('aria-hidden', String(!interactive));
        if (!interactive && ui.previewId === role.id) hidePreview();
      }
    });
    els.deepHint.textContent = hiddenDeep
      ? `Zoom out to reveal ${hiddenDeep} deeper frontier role${hiddenDeep > 1 ? 's' : ''}`
      : '';
  }

  function ariaFor(role, saved, visited) {
    const m = P.formatMatch(role.match);
    return `${role.title}. Ring ${role.ring}, ${DATA.rings[role.ring].name}. ` +
      `Match Signal ${m.spoken}, AI estimate. ${DATA.marketLabels[role.market]} market, illustrative data. ` +
      `${role.newSkills} new skills to build. Trade-off to weigh: ${role.tradeOff}.` +
      `${saved ? ' Saved.' : ''}${visited ? ' Visited.' : ''} Opens market report.`;
  }

  function refreshMarks() {
    roles.forEach((role) => {
      const saved = P.isSaved(role.id);
      const visited = P.isVisited(role.id);
      role.el.classList.toggle('has-badge', saved || visited);
      role.badgeText.textContent = saved ? '★' : visited ? '✓' : '';
      role.el.setAttribute('aria-label', ariaFor(role, saved, visited));
    });
    const caps = P.state.confirmedCapabilities;
    origin.sub.textContent = `${caps.length} strengths`;
    origin.el.setAttribute('aria-label', `You — your confirmed strengths: ${caps.join(', ')}. Opens your profile.`);
  }

  // ---------- Preview card ----------

  function rolePreviewHTML(role) {
    const m = P.formatMatch(role.match);
    return `<p class="pc-eyebrow">Ring ${role.ring} · ${DATA.rings[role.ring].name} · ${esc(themeLabel[role.theme])}</p>` +
      `<h2 class="pc-title">${esc(role.title)}</h2>` +
      `<dl class="pc-signals">` +
      `<div><dt>Match Signal</dt><dd><span class="chip prov-ai">${m.text}</span><span class="pc-note">AI estimate</span></dd></div>` +
      `<div><dt>Market size</dt><dd>${DATA.marketLabels[role.market]}<span class="pc-note">Illustrative</span></dd></div>` +
      `<div><dt>New skills</dt><dd>${role.newSkills} to build · ~${role.reusePct}% reused</dd></div>` +
      `<div><dt>Trade-off</dt><dd class="pc-risk">${esc(role.tradeOff)}</dd></div>` +
      `</dl>` +
      `<p class="pc-foot">Bubble size shows market size, not personal fit.</p>` +
      `<p class="pc-action">${ui.touchArmedId === role.id ? 'Tap again' : 'Click'} to open market report →</p>`;
  }

  function originPreviewHTML() {
    return `<p class="pc-eyebrow">Centre · Your capability origin</p>` +
      `<h2 class="pc-title">What you already bring</h2>` +
      `<ul class="chip-list">${P.state.confirmedCapabilities.map((c) =>
        `<li class="chip prov-user"><span aria-hidden="true">✓</span> ${esc(c)}</li>`).join('')}</ul>` +
      `<p class="pc-foot">✓ Confirmed by you. Every distance on the map is measured from here.</p>` +
      `<p class="pc-action">Click to review your profile →</p>`;
  }

  function showPreview(id) {
    ui.previewId = id;
    els.preview.innerHTML = id === 'origin' ? originPreviewHTML() : rolePreviewHTML(roleById[id]);
    els.preview.hidden = false;
    positionPreview();
  }

  function hidePreview(id) {
    if (id && ui.previewId !== id) return;
    ui.previewId = null;
    ui.touchArmedId = null;
    els.preview.hidden = true;
  }

  function positionPreview() {
    if (!ui.previewId) return;
    const card = els.preview;
    if (F.w < 560) {
      card.classList.add('is-docked');
      return;
    }
    card.classList.remove('is-docked');
    const target = ui.previewId === 'origin' ? { x: 0, y: 0, r: ORIGIN_R } : roleById[ui.previewId];
    const p = toScreen(target.x, target.y);
    const rr = target.r * scale();
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    let left = p.x + rr + 18;
    if (left + cw > F.w - 16) left = p.x - rr - 18 - cw;
    left = clamp(left, 16, F.w - cw - 16);
    const top = clamp(p.y - ch / 2, 16, F.h - ch - 16);
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  // ---------- View animation ----------

  let animFrame = 0;

  function animateTo(target, done) {
    cancelAnimationFrame(animFrame);
    if (reduceMotion) {
      Object.assign(view, target);
      applyTransform();
      if (done) done();
      return;
    }
    const from = Object.assign({}, view);
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 450);
      const e = 1 - Math.pow(1 - t, 3);
      view.zoom = from.zoom + (target.zoom - from.zoom) * e;
      view.panX = from.panX + (target.panX - from.panX) * e;
      view.panY = from.panY + (target.panY - from.panY) * e;
      applyTransform();
      if (t < 1) animFrame = requestAnimationFrame(step);
      else if (done) done();
    };
    animFrame = requestAnimationFrame(step);
  }

  function zoomAt(z, ax, ay) {
    z = clamp(z, ZOOM_MIN, ZOOM_MAX);
    const s = scale();
    const wx = (ax - F.cx - view.panX) / s;
    const wy = (ay - F.cy - view.panY) / s;
    const s2 = F.base * z;
    return { zoom: z, panX: ax - F.cx - wx * s2, panY: ay - F.cy - wy * s2 };
  }

  const zoomBy = (factor) => animateTo(zoomAt(view.zoom * factor, F.cx, F.cy));
  const recenter = () => animateTo({ zoom: 1, panX: 0, panY: 0 });

  function centreOn(role, done) {
    const z = Math.max(view.zoom, 1);
    const s = F.base * z;
    animateTo({ zoom: z, panX: -role.x * s, panY: -role.y * s }, done);
  }

  function ensureInView(role) {
    const p = toScreen(role.x, role.y);
    const pad = role.r * scale() + 24;
    if (p.x < pad || p.x > F.w - pad || p.y < F.top + pad / 2 || p.y > F.h - F.bottom) centreOn(role);
  }

  // ---------- Interaction ----------

  let drag = null;
  let suppressClick = false;
  let lastPointerType = 'mouse';

  function bindCanvas() {
    const c = els.canvas;

    c.addEventListener('pointerdown', (e) => {
      lastPointerType = e.pointerType;
      if (e.button !== 0) return;
      cancelAnimationFrame(animFrame);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, panX: view.panX, panY: view.panY, moved: false };
    });

    c.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        c.setPointerCapture(e.pointerId);
        c.classList.add('is-dragging');
        hidePreview();
      }
      if (drag.moved) {
        view.panX = drag.panX + dx;
        view.panY = drag.panY + dy;
        applyTransform();
      }
    });

    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        suppressClick = true;
        setTimeout(() => (suppressClick = false), 0);
      }
      drag = null;
      c.classList.remove('is-dragging');
    };
    c.addEventListener('pointerup', endDrag);
    c.addEventListener('pointercancel', endDrag);

    c.addEventListener('click', (e) => {
      if (!e.target.closest('.bubble, .origin')) hidePreview();
    });

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      cancelAnimationFrame(animFrame);
      const rect = c.getBoundingClientRect();
      Object.assign(view, zoomAt(view.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top));
      applyTransform();
    }, { passive: false });

    c.addEventListener('keydown', (e) => {
      const PAN = 80;
      const moves = { ArrowLeft: [PAN, 0], ArrowRight: [-PAN, 0], ArrowUp: [0, PAN], ArrowDown: [0, -PAN] };
      if (moves[e.key]) {
        animateTo({ zoom: view.zoom, panX: view.panX + moves[e.key][0], panY: view.panY + moves[e.key][1] });
      } else if (e.key === '+' || e.key === '=') {
        zoomBy(ZOOM_STEP);
      } else if (e.key === '-' || e.key === '_') {
        zoomBy(1 / ZOOM_STEP);
      } else if (e.key === '0') {
        recenter();
      } else {
        return;
      }
      e.preventDefault();
    });

    document.querySelector('[data-zoom="in"]').addEventListener('click', () => zoomBy(ZOOM_STEP));
    document.querySelector('[data-zoom="out"]').addEventListener('click', () => zoomBy(1 / ZOOM_STEP));
    document.querySelector('[data-recenter]').addEventListener('click', recenter);
  }

  function isKeyboardFocus(el) {
    try {
      return el.matches(':focus-visible');
    } catch (err) {
      return false;
    }
  }

  function bindBubble(role) {
    const g = role.el;
    g.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && !(drag && drag.moved)) showPreview(role.id);
    });
    g.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && document.activeElement !== g) hidePreview(role.id);
    });
    g.addEventListener('focus', () => {
      showPreview(role.id);
      if (isKeyboardFocus(g)) ensureInView(role);
    });
    g.addEventListener('blur', () => hidePreview(role.id));
    g.addEventListener('click', () => {
      if (suppressClick) return;
      // Touch has no hover: first tap previews, second tap opens.
      if (lastPointerType === 'touch' && ui.touchArmedId !== role.id) {
        ui.touchArmedId = role.id;
        showPreview(role.id);
        return;
      }
      P.openRole(role.id);
    });
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        P.openRole(role.id);
      }
    });
  }

  function bindOrigin() {
    const g = origin.el;
    const open = () => P.openDrawer('profile', g);
    g.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && !(drag && drag.moved)) showPreview('origin');
    });
    g.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && document.activeElement !== g) hidePreview('origin');
    });
    g.addEventListener('focus', () => showPreview('origin'));
    g.addEventListener('blur', () => hidePreview('origin'));
    g.addEventListener('click', () => {
      if (!suppressClick) open();
    });
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  }

  // ---------- Filter, search, view mode ----------

  function announce(msg) {
    els.announcer.textContent = msg;
  }

  function setFilter(id, quiet) {
    ui.filter = id;
    document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === id)));
    refreshVisibility();
    renderList();
    if (!quiet) announce(id === 'all' ? 'Showing all themes.' : `Showing ${themeLabel[id]} roles. Others are dimmed.`);
  }

  function findRole(q) {
    const t = (r) => r.title.toLowerCase();
    return (
      roles.find((r) => t(r).startsWith(q)) ||
      roles.find((r) => t(r).split(/\s+/).some((w) => w.startsWith(q))) ||
      roles.find((r) => t(r).includes(q))
    );
  }

  function clearHighlight() {
    if (!ui.highlightId) return;
    roleById[ui.highlightId].el.classList.remove('is-highlight');
    ui.highlightId = null;
  }

  function highlight(role) {
    clearHighlight();
    ui.highlightId = role.id;
    void role.el.getBoundingClientRect(); // restart the pulse animation
    role.el.classList.add('is-highlight');
  }

  function runSearch() {
    ui.query = els.search.value.trim();
    const q = ui.query.toLowerCase();
    clearHighlight();

    if (!q) {
      els.searchStatus.textContent = '';
      ui.forceRevealId = null;
      refreshVisibility();
      renderList();
      return null;
    }

    if (ui.mode === 'list') {
      renderList();
      const n = listRoles().length;
      els.searchStatus.textContent = n
        ? `${n} role${n > 1 ? 's' : ''} match “${ui.query}”`
        : `No role matches “${ui.query}” yet — try a broader word.`;
      return null;
    }

    if (q.length < 2) return null;
    const role = findRole(q);
    if (!role) {
      els.searchStatus.textContent = `No role matches “${ui.query}” yet — try a broader word or the List View.`;
      return null;
    }
    if (!matchesFilter(role)) setFilter('all', true);
    ui.forceRevealId = role.deep ? role.id : null;
    refreshVisibility();
    highlight(role);
    centreOn(role, () => showPreview(role.id));
    els.searchStatus.textContent = `Showing ${role.title} · Ring ${role.ring}, ${DATA.rings[role.ring].name}`;
    return role;
  }

  function setMode(mode) {
    ui.mode = mode;
    els.mapView.hidden = mode !== 'map';
    els.listView.hidden = mode !== 'list';
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
    if (mode === 'map') {
      measureFrame();
      applyTransform();
    } else {
      hidePreview();
      renderList();
    }
    if (ui.query) runSearch();
  }

  function bindControls() {
    document.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.filter)));

    document.querySelectorAll('[data-view]').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.view === ui.mode) return;
        P.update((s) => (s.ui.bubbleView = b.dataset.view));
        setMode(b.dataset.view);
      })
    );

    document.querySelectorAll('[data-sort]').forEach((b) =>
      b.addEventListener('click', () => {
        ui.sort = b.dataset.sort;
        document.querySelectorAll('[data-sort]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        renderList();
      })
    );

    els.suggestions.innerHTML = roles
      .slice()
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((r) => `<option value="${esc(r.title)}"></option>`)
      .join('');

    let timer = 0;
    els.search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(runSearch, 220);
    });
    els.search.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      clearTimeout(timer);
      const role = runSearch();
      if (role) role.el.focus({ preventScroll: true });
    });
  }

  // ---------- List View ----------

  const SORTS = {
    match: (a, b) => b.match - a.match,
    market: (a, b) => b.market - a.market || b.match - a.match,
    skills: (a, b) => a.newSkills - b.newSkills || b.match - a.match,
    name: (a, b) => a.title.localeCompare(b.title),
  };

  function listRoles() {
    const q = ui.query.toLowerCase();
    return roles.filter((r) => matchesFilter(r) && (!q || r.title.toLowerCase().includes(q)));
  }

  function sizeDots(n) {
    let out = '';
    for (let i = 1; i <= 5; i++) out += `<i class="${i <= n ? 'on' : ''}"></i>`;
    return `<span class="size-dots" aria-hidden="true">${out}</span>`;
  }

  function rowHTML(r) {
    const m = P.formatMatch(r.match);
    const saved = P.isSaved(r.id);
    const visited = P.isVisited(r.id);
    return `<tr>` +
      `<th scope="row"><span class="role-name">${esc(r.title)}</span>` +
      `<span class="role-meta">${esc(themeLabel[r.theme])}${visited ? ' · <span class="visited-mark">✓ Visited</span>' : ''}</span></th>` +
      `<td data-label="Match Signal"><span class="chip prov-ai">${m.text}</span></td>` +
      `<td data-label="Market size">${sizeDots(r.market)}${DATA.marketLabels[r.market]}</td>` +
      `<td data-label="New skills">${r.newSkills} <span class="muted">· ~${r.reusePct}% reused</span></td>` +
      `<td data-label="Trade-off" class="tradeoff">${esc(r.tradeOff)}</td>` +
      `<td class="row-actions">` +
      `<button type="button" class="btn-ghost sm" data-save="${r.id}" aria-pressed="${saved}">` +
      `${saved ? '★ Saved' : '☆ Save'}<span class="visually-hidden"> ${esc(r.title)}</span></button>` +
      `<a class="btn-ghost sm" href="${P.url(`pages/market-report.html?role=${r.id}`)}" data-open-role="${r.id}">` +
      `Open report →<span class="visually-hidden"> for ${esc(r.title)}</span></a>` +
      `</td></tr>`;
  }

  function renderList() {
    if (ui.mode !== 'list') return;
    const list = listRoles().sort(SORTS[ui.sort]);
    els.listGroups.innerHTML = [1, 2, 3].map((n) => {
      const ring = DATA.rings[n];
      const rows = list.filter((r) => r.ring === n);
      const body = rows.length
        ? `<table class="role-table"><thead><tr>` +
          `<th scope="col">Role</th>` +
          `<th scope="col">Match Signal<span class="th-note">AI estimate</span></th>` +
          `<th scope="col">Market size<span class="th-note">Illustrative</span></th>` +
          `<th scope="col">New skills</th>` +
          `<th scope="col">Trade-off to weigh</th>` +
          `<th scope="col"><span class="visually-hidden">Actions</span></th>` +
          `</tr></thead><tbody>${rows.map(rowHTML).join('')}</tbody></table>`
        : `<p class="ring-empty">No ${ring.name.toLowerCase()} roles match the current filter or search.</p>`;
      return `<section class="ring-group" aria-labelledby="ring-h-${n}">` +
        `<header class="ring-group-head"><h2 id="ring-h-${n}"><span class="ring-num" aria-hidden="true">${n}</span>` +
        `Ring ${n} · ${ring.name}</h2><p>${ring.blurb}</p></header>${body}</section>`;
    }).join('');
  }

  // ---------- Init ----------

  function init() {
    $('#map-source').innerHTML = P.citeChip();
    $('#list-source').innerHTML = P.citeChip();

    buildMap();
    bindCanvas();
    bindControls();
    refreshMarks();

    P.on(() => {
      refreshMarks();
      renderList();
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        if (ui.mode !== 'map' || !els.canvas.clientWidth) return;
        measureFrame();
        applyTransform();
      }).observe(els.canvas);
    } else {
      window.addEventListener('resize', () => {
        if (ui.mode !== 'map') return;
        measureFrame();
        applyTransform();
      });
    }

    setMode(P.state.ui.bubbleView === 'list' ? 'list' : 'map');

    // Returning from a report (index.html?focus=<role>) re-centres on that role.
    const focusId = new URLSearchParams(window.location.search).get('focus');
    if (focusId && roleById[focusId] && ui.mode === 'map') {
      const role = roleById[focusId];
      ui.forceRevealId = role.deep ? role.id : null;
      highlight(role);
      centreOn(role);
    }
  }

  init();
})();
