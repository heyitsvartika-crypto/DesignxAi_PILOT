/* Stage 03 — Bubble Map: pan, zoom, search-to-pan, hover preview, click-to-open, drag-to-save, List View. */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const D = P.D;
  const esc = P.esc;
  const NS = 'http://www.w3.org/2000/svg';

  const stage = document.getElementById('map-stage');
  const svg = document.getElementById('map-svg');
  const world = document.getElementById('world');
  const preview = document.getElementById('preview');
  const tray = document.getElementById('save-tray');
  const statusEl = document.getElementById('search-status');
  const listView = document.getElementById('list-view');
  const search = document.getElementById('role-search');

  const BANDS = { 1: [125, 200], 2: [240, 330], 3: [370, 470] }; // ring boundaries sit in the gaps between bands
  const BOUNDS = [215, 350, 490];
  const DEEP_ZOOM = 0.72;

  let view = { x: 0, y: 0, k: 1 };
  let theme = 'all';
  let mode = 'map';
  let sortKey = 'match';
  let sortDir = -1;
  let pulseId = null;
  let revealed = new Set(); // deep roles revealed via search
  let nodes = [];
  const LIVE = P.LIVE;
  let genBusy = false;
  let genErr = '';
  const capsSig = () => AI.confirmedCaps(P.state).map((c) => `${c.capId || ''}:${String(c.label).toLowerCase()}`).sort().join('|');

  // ---------- layout (recomputed from the user's capabilities every render) ----------
  function layout() {
    const st = P.state;
    AI.assignRings(D.professions, st); // rings relative to this map, so all three fill
    const sorted = D.professions.slice().sort((a, b) => a.angle - b.angle);
    nodes = sorted.map((p, i) => {
      const sc = AI.scoreRole(p, st);
      const [lo, hi] = BANDS[sc.ring];
      const range = sc.ring === 1 ? [4, 8] : sc.ring === 2 ? [8, 11.5] : [11.5, 18];
      const f = sc.ringF != null ? sc.ringF : Math.min(1, Math.max(0, (sc.distance - range[0]) / (range[1] - range[0])));
      const angle = (i * 360) / sorted.length - 78; // offset keeps the top clear for ring labels
      return { p, sc, angle, base: angle, r: lo + f * (hi - lo), size: 12 + p.market * 5, band: [lo, hi] };
    });
    // simple relaxation so bubbles never overlap (keeps them inside their ring band)
    for (let it = 0; it < 30; it++) {
      nodes.forEach((n) => { n.x = n.r * Math.cos((n.angle * Math.PI) / 180); n.y = n.r * Math.sin((n.angle * Math.PI) / 180); });
      let moved = false;
      for (let a = 0; a < nodes.length; a++) {
        for (let b = a + 1; b < nodes.length; b++) {
          const A = nodes[a]; const B = nodes[b];
          const need = A.size + B.size + 44 - Math.hypot(A.x - B.x, A.y - B.y); // + room for labels
          if (need > 0) {
            const mover = A.sc.distance >= B.sc.distance ? A : B;
            const other = mover === A ? B : A;
            if (mover.r < mover.band[1]) mover.r = Math.min(mover.band[1], mover.r + need / 2 + 2);
            else if (other.r > other.band[0]) other.r = Math.max(other.band[0], other.r - need / 2 - 2);
            // also fan the pair apart a little (≤ 9° from home) so labels stop touching
            const dir = (((A.angle - B.angle + 540) % 360) - 180) >= 0 ? 1 : -1;
            if (Math.abs(A.angle + dir * 1.5 - A.base) <= 9) A.angle += dir * 1.5;
            if (Math.abs(B.angle - dir * 1.5 - B.base) <= 9) B.angle -= dir * 1.5;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  }

  function visible(n) {
    if (!n.p.deep) return true;
    return view.k < DEEP_ZOOM || (theme !== 'all' && n.p.theme === theme) || revealed.has(n.p.id);
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }

  function wrap(title) {
    const words = title.split(' ');
    if (title.length <= 16) return [title];
    const lines = ['', ''];
    words.forEach((w) => { const i = (lines[0] + ' ' + w).trim().length <= Math.ceil(title.length / 2) + 2 && !lines[1] ? 0 : 1; lines[i] = (lines[i] + ' ' + w).trim(); });
    return lines.filter(Boolean);
  }

  function draw() {
    world.innerHTML = '';
    const caps = AI.confirmedCaps(P.state);
    // rings as shaded bands (outer first) with a solid edge, so the three distances read at a glance
    BOUNDS.slice().reverse().forEach((r, j) => {
      const i = BOUNDS.length - 1 - j;
      el('circle', { cx: 0, cy: 0, r, class: `ring-band ring-band-${i + 1}` }, world);
      el('circle', { cx: 0, cy: 0, r, class: 'ring-line' }, world);
    });
    BOUNDS.forEach((r, i) => {
      const label = `${i + 1} · ${D.rings[i + 1].name}`;
      const w = label.length * 6.6 + 22;
      const g = el('g', { class: 'ring-tag', transform: `translate(0,${-r})` }, world);
      el('rect', { x: -w / 2, y: -11, width: w, height: 22, rx: 11 }, g);
      const t = el('text', { x: 0, y: 4, class: 'ring-label', 'text-anchor': 'middle' }, g);
      t.textContent = label;
    });
    el('line', { id: 'link', class: 'link-line', x1: 0, y1: 0, x2: 0, y2: 0, visibility: 'hidden' }, world);
    const o = el('g', { class: 'origin-node', tabindex: 0, role: 'button', 'aria-label': `Your ${caps.length} confirmed capabilities. Opens profile.` }, world);
    el('circle', { cx: 0, cy: 0, r: 62 }, o);
    const lines = [`YOU · ${caps.length} confirmed`].concat(caps.slice(0, 3).map((c) => (c.label.length > 22 ? c.label.slice(0, 20) + '…' : c.label)));
    if (caps.length > 3) lines.push(`+${caps.length - 3} more`);
    lines.forEach((l, i) => { const t = el('text', { x: 0, y: -24 + i * 14, 'font-weight': i ? 400 : 700 }, o); t.textContent = l; });

    let hiddenDeep = 0;
    nodes.forEach((n) => {
      if (!visible(n)) { hiddenDeep++; return; }
      const dim = theme !== 'all' && n.p.theme !== theme;
      const ti = Math.max(0, D.themes.filter((x) => x.id !== 'all').findIndex((x) => x.id === n.p.theme)) % 3;
      const g = el('g', { class: `bubble t-${ti}${dim ? ' is-dim' : ''}${pulseId === n.p.id ? ' is-pulse' : ''}`, transform: `translate(${n.x},${n.y})`, tabindex: dim ? -1 : 0, role: 'link',
        'data-id': n.p.id, 'aria-label': `${n.p.title}. Ring ${n.sc.ring} ${D.rings[n.sc.ring].name}. ${n.sc.newSkills} new skills. Market ${D.marketLabels[n.p.market]}. Match Signal ${n.sc.match.overall} AI estimate.` }, world);
      el('circle', { class: 'halo', r: n.size + 8, fill: 'none' }, g);
      el('circle', { class: 'b', r: n.size }, g);
      wrap(n.p.title).forEach((l, i) => { const t = el('text', { y: n.size + 15 + i * 14 }, g); t.textContent = l; });
      const badges = (P.state.exploredRoles.includes(n.p.id) ? '✓' : '') + (P.isSaved(n.p.id) ? '★' : '');
      if (badges) { const b = el('text', { x: n.size * 0.8, y: -n.size * 0.7, class: 'badge' }, g); b.textContent = badges; }
      if (n.p.deep) { const d = el('text', { y: 4, 'font-size': 10, fill: '#888' }, g); d.textContent = 'deep'; }
    });
    document.getElementById('deep-hint').textContent = hiddenDeep ? `· ${hiddenDeep} deeper frontier roles appear when you zoom out` : '';
    applyView();
  }

  function applyView() {
    world.setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
    document.getElementById('zoom-level').textContent = `${Math.round(view.k * 100)}%`;
  }

  function fit() {
    const w = stage.clientWidth; const h = stage.clientHeight;
    const k = Math.max(0.4, Math.min(1.4, Math.min(w / 2 / 520, (h - 70) / 2 / 510))); // whole outer ring + labels in view, above the bottom toolbar
    view = { x: w / 2, y: (h - 60) / 2 + 6, k };
  }

  function setZoom(k, cx, cy) {
    const before = view.k < DEEP_ZOOM;
    k = Math.max(0.35, Math.min(2.5, k));
    if (cx == null) { cx = stage.clientWidth / 2; cy = stage.clientHeight / 2; }
    view.x = cx - ((cx - view.x) * k) / view.k;
    view.y = cy - ((cy - view.y) * k) / view.k;
    view.k = k;
    if (before !== view.k < DEEP_ZOOM) draw(); else applyView();
    hidePreview();
    persistView();
  }

  function persistView() { P.update((s) => { s.map = { x: view.x, y: view.y, k: view.k, w: stage.clientWidth, h: stage.clientHeight }; }, { silent: true }); }

  function panTo(n, then) {
    const tx = stage.clientWidth / 2 - n.x * view.k;
    const ty = stage.clientHeight / 2 - n.y * view.k;
    const sx = view.x; const sy = view.y; const t0 = performance.now();
    const step = (t) => {
      const f = Math.min(1, (t - t0) / 450);
      const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      view.x = sx + (tx - sx) * e; view.y = sy + (ty - sy) * e;
      applyView();
      if (f < 1) requestAnimationFrame(step); else { persistView(); if (then) then(); }
    };
    requestAnimationFrame(step);
  }

  // ---------- preview card ----------
  let hideTimer = null;
  let previewId = null;
  function showPreview(id) {
    clearTimeout(hideTimer);
    const n = nodes.find((x) => x.p.id === id);
    if (!n) return;
    previewId = id;
    const sc = n.sc;
    preview.innerHTML = `<p class="wire-label">Ring ${sc.ring} · ${D.rings[sc.ring].name} ${P.provTag('ai')}</p><h3>${esc(n.p.title)}</h3>` +
      `<dl><dt>Match Signal</dt><dd>${P.matchSignal(sc.match, { compact: true })}</dd>` +
      `<dt>Market size</dt><dd>${D.marketLabels[n.p.market]}${n.p.marketSource === 'adzuna' ? ` · ${Number(n.p.marketCount).toLocaleString('en-IN')} live listings` : ''} ${P.citeChip(marketCite(n.p))}</dd>` +
      `<dt>New skills</dt><dd>${sc.newSkills} · reuses ${sc.reusePct}% of yours</dd>` +
      `<dt>Trade-off</dt><dd>${esc(n.p.tradeOff)}</dd>` +
      `</dl>` +
      (sc.energyNotes.length ? `<p class="note">Relies on ${esc(sc.energyNotes.join(', '))}, which you said you want less of.</p>` : '') +
      `<div class="row"><button type="button" class="btn sm" data-open-role="${n.p.id}">Explore this role →</button><button type="button" class="btn sm" data-save="${n.p.id}">${P.isSaved(n.p.id) ? '★ Saved' : '☆ Save'}</button></div>` +
      `<details class="pv-more"><summary>Why it’s here</summary><p>Connected via ${n.p.connectedText ? esc(n.p.connectedText) : sc.connectedVia.length ? esc(sc.connectedVia.join(', ')) : '<i>no direct overlap — a deep pivot</i>'} <small>(for review)</small></p>` +
      `<p class="foot">Size = market size, not personal fit · ${n.p.ai ? `role & text by AI · size ${n.p.marketSource === 'adzuna' ? 'from live job data' : 'is an AI estimate'}` : 'all figures illustrative'}</p></details>`;
    preview.hidden = false;
    const sx = n.x * view.k + view.x; const sy = n.y * view.k + view.y;
    const W = stage.clientWidth; const H = stage.clientHeight;
    const pw = 290; const ph = preview.offsetHeight;
    let left = sx + n.size * view.k + 14; if (left + pw > W - 8) left = sx - n.size * view.k - 14 - pw;
    let top = sy - ph / 2; top = Math.max(8, Math.min(H - ph - 70, top));
    preview.style.left = `${Math.max(8, left)}px`; preview.style.top = `${top}px`;
    const link = document.getElementById('link');
    link.setAttribute('x2', n.x); link.setAttribute('y2', n.y); link.setAttribute('visibility', 'visible');
    world.querySelectorAll('.bubble').forEach((b) => b.classList.toggle('is-hot', b.dataset.id === id));
  }
  function hidePreview(delay) {
    clearTimeout(hideTimer);
    const go = () => {
      preview.hidden = true; previewId = null;
      const link = document.getElementById('link'); if (link) link.setAttribute('visibility', 'hidden');
      world.querySelectorAll('.bubble.is-hot').forEach((b) => b.classList.remove('is-hot'));
    };
    if (delay) hideTimer = setTimeout(go, delay); else go();
  }
  preview.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  preview.addEventListener('mouseleave', () => hidePreview(250));

  // ---------- pointer: pan background, drag bubble to tray, click to open ----------
  let ptr = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.map-intro, .preview, .map-bottom, .save-tray, #sample-banner')) return;
    const b = e.target.closest('.bubble');
    ptr = { id: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, bubble: b && !b.classList.contains('is-dim') ? b.dataset.id : null, origin: !!e.target.closest('.origin-node'), moved: false, type: e.pointerType };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* pointer already released */ }
  });
  let ghost = null;
  stage.addEventListener('pointermove', (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.sx; const dy = e.clientY - ptr.sy;
    if (!ptr.moved && Math.hypot(dx, dy) > 6) { ptr.moved = true; hidePreview(); }
    if (!ptr.moved) return;
    if (ptr.bubble) {
      if (!ghost) {
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost';
        const r = P.roleById(ptr.bubble);
        ghost.style.width = ghost.style.height = '90px';
        ghost.textContent = `★ ${r.title}`;
        document.body.appendChild(ghost);
      }
      ghost.style.left = `${e.clientX - 45}px`; ghost.style.top = `${e.clientY - 45}px`;
      const tr = tray.getBoundingClientRect();
      tray.classList.toggle('is-over', e.clientX >= tr.left && e.clientX <= tr.right && e.clientY >= tr.top && e.clientY <= tr.bottom);
    } else {
      stage.classList.add('is-panning');
      view.x = ptr.vx + dx; view.y = ptr.vy + dy; applyView();
    }
  });
  stage.addEventListener('pointerup', (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr; ptr = null;
    stage.classList.remove('is-panning');
    if (ghost) {
      ghost.remove(); ghost = null;
      if (tray.classList.contains('is-over')) {
        tray.classList.remove('is-over');
        if (!P.isSaved(p.bubble)) P.toggleShortlist(p.bubble);
        say(`Saved ${P.roleById(p.bubble).title} to your shortlist.`);
      } else say('Dropped outside the tray — bubbles stay where the map puts them (distance carries meaning).');
      return;
    }
    if (p.moved) { persistView(); return; }
    if (p.bubble) {
      if (p.type === 'touch' && previewId !== p.bubble) { showPreview(p.bubble); return; } // first tap previews
      P.openRole(p.bubble);
    } else if (p.origin) P.openDrawer('profile');
    else hidePreview();
  });
  stage.addEventListener('pointercancel', () => { ptr = null; if (ghost) { ghost.remove(); ghost = null; } });

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    setZoom(view.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  world.addEventListener('mouseover', (e) => { const b = e.target.closest('.bubble'); if (b && !b.classList.contains('is-dim') && !ptr) showPreview(b.dataset.id); });
  world.addEventListener('mouseout', (e) => { const b = e.target.closest('.bubble'); if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) hidePreview(250); });
  world.addEventListener('focusin', (e) => { const b = e.target.closest('.bubble'); if (b) showPreview(b.dataset.id); });
  world.addEventListener('keydown', (e) => {
    const b = e.target.closest('.bubble');
    if (b && e.key === 'Enter') { e.preventDefault(); P.openRole(b.dataset.id); }
    if (e.target.closest('.origin-node') && e.key === 'Enter') P.openDrawer('profile');
  });
  stage.addEventListener('keydown', (e) => {
    if (e.target.closest('input, .preview')) return;
    const step = 60;
    if (e.key === 'ArrowLeft') view.x += step; else if (e.key === 'ArrowRight') view.x -= step;
    else if (e.key === 'ArrowUp') view.y += step; else if (e.key === 'ArrowDown') view.y -= step;
    else if (e.key === '+' || e.key === '=') return setZoom(view.k * 1.2);
    else if (e.key === '-') return setZoom(view.k / 1.2);
    else if (e.key === '0') { fit(); draw(); return; }
    else return;
    e.preventDefault(); applyView();
  });

  document.querySelector('.map-bottom').addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (z) setZoom(view.k * (z.dataset.zoom === '1' ? 1.25 : 0.8));
    if (e.target.closest('[data-recenter]')) { fit(); draw(); persistView(); }
  });

  function say(msg) { statusEl.textContent = msg; document.getElementById('announcer').textContent = msg; }

  function marketCite(p) {
    if (p.marketSource === 'adzuna') return { label: 'Adzuna India · live', status: 'Reported · live job-board API', source: `Advertised listings matching “${p.searchTerm}”: ${p.marketCount}`, geo: 'India', date: new Date((P.state.aiMap && P.state.aiMap.at) || Date.now()).toISOString().slice(0, 10), caveat: 'Bubble size buckets: <40, <200, <800, <3000, 3000+ listings. Advertised jobs only.' };
    if (p.marketSource === 'model-estimate') return { label: 'AI estimate', status: 'Model estimate (live job data unavailable)', source: 'Gemini role generation (C1)', geo: 'India', date: '—', caveat: 'Not job data — add an Adzuna key for live sizing.' };
    return { label: 'Illustrative' };
  }

  // ---------- theme filter (dims, never removes — keeps spatial memory) ----------
  const pills = document.getElementById('theme-pills');
  function renderPills() {
    if (!D.themes.some((t) => t.id === theme)) theme = 'all';
    pills.innerHTML = D.themes.map((t) => `<button type="button" class="pill" data-theme="${t.id}" aria-pressed="${t.id === theme}">${t.id === 'all' ? '' : `<i class="tdot t-${D.themes.filter((x) => x.id !== 'all').findIndex((x) => x.id === t.id) % 3}" aria-hidden="true"></i>`}${esc(t.label)}</button>`).join('');
    document.getElementById('role-list').innerHTML = D.professions.map((p) => `<option value="${esc(p.title)}">`).join('');
  }
  renderPills();
  pills.addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    theme = b.dataset.theme;
    pills.querySelectorAll('[data-theme]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const n = nodes.filter((x) => theme === 'all' || x.p.theme === theme).length;
    say(theme === 'all' ? 'Showing all themes.' : `${n} roles in ${b.textContent}; others dimmed, not removed.`);
    render();
  });

  // ---------- search → pan + pulse ----------
  function findRoles(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const exact = D.professions.filter((p) => p.title.toLowerCase() === q);
    if (exact.length) return exact;
    return D.professions.filter((p) => p.title.toLowerCase().includes(q) || p.title.toLowerCase().split(' ').some((w) => w.startsWith(q)));
  }
  function goSearch() {
    const q = search.value;
    const hits = findRoles(q);
    if (!q.trim()) { say(''); return; }
    if (!hits.length) {
      const words = q.toLowerCase().split(/\s+/);
      const near = D.professions.filter((p) => words.some((w) => w.length > 2 && p.title.toLowerCase().includes(w.slice(0, 3)))).slice(0, 3);
      say(`No role matches “${q}”.${near.length ? ` Closest: ${near.map((p) => p.title).join(', ')}.` : ' Try a broader word like “planner” or “climate”.'}`);
      return;
    }
    const role = hits[0];
    if (mode === 'list') { const row = listView.querySelector(`[data-row="${role.id}"]`); if (row) { row.scrollIntoView({ block: 'center' }); row.style.outline = '2px solid #000'; setTimeout(() => { row.style.outline = ''; }, 2000); } }
    revealed.add(role.id);
    if (theme !== 'all' && role.theme !== theme) { theme = 'all'; pills.querySelectorAll('[data-theme]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.theme === 'all'))); }
    pulseId = role.id;
    draw();
    const n = nodes.find((x) => x.p.id === role.id);
    say(`${hits.length > 1 ? `${hits.length} matches — showing ` : 'Found '}${role.title} · Ring ${n.sc.ring} ${D.rings[n.sc.ring].name}${role.deep ? ' (deeper frontier, now revealed)' : ''}.`);
    if (mode === 'map') panTo(n, () => showPreview(role.id));
    setTimeout(() => { pulseId = null; const g = world.querySelector('.is-pulse'); if (g) g.classList.remove('is-pulse'); }, 2600);
  }
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goSearch(); } });
  search.addEventListener('input', () => {
    const hits = findRoles(search.value);
    if (hits.length === 1 && hits[0].title.toLowerCase() === search.value.trim().toLowerCase()) goSearch(); // picked from datalist
    else if (search.value.trim()) say(hits.length ? `${hits.length} match${hits.length > 1 ? 'es' : ''} — press Enter to jump to ${hits[0].title}.` : 'No match yet…');
    else say('');
  });

  // ---------- list view (rule 6) ----------
  function listHTML() {
    const key = { match: (n) => n.sc.match.overall, market: (n) => n.p.market, skills: (n) => -n.sc.newSkills, name: (n) => n.p.title };
    const cols = [['name', 'Role'], ['match', 'Match Signal (AI est.)'], ['market', 'Market size'], ['skills', 'New skills']];
    const head = `<tr>${cols.map(([k, l]) => `<th class="${k === 'name' ? '' : 'num'}"><button type="button" data-sort="${k}">${l}${sortKey === k ? (sortDir < 0 ? ' ▼' : ' ▲') : ''}</button></th>`).join('')}<th>Trade-off</th><th></th></tr>`;
    return `<div class="row" style="margin-bottom:12px"><div><h1>Roles around your strengths — list view</h1><p class="muted">Same data as the map, grouped by ring. Market size reflects the market, not your personal fit. ${P.citeChip({ label: 'Illustrative · India Metro · 2026 Est.' })}</p></div></div>` +
      [1, 2, 3].map((ring) => {
        const rows = nodes.filter((n) => n.sc.ring === ring).sort((a, b) => {
          const va = key[sortKey](a); const vb = key[sortKey](b);
          return (va > vb ? 1 : va < vb ? -1 : 0) * (sortKey === 'name' ? -sortDir : sortDir) * -1;
        });
        return `<h2>Ring ${ring} · ${D.rings[ring].name} <small class="muted">— ${D.rings[ring].blurb}</small></h2>` +
          (rows.length ? `<table><thead>${head}</thead><tbody>${rows.map((n) => `<tr data-row="${n.p.id}" class="${theme !== 'all' && n.p.theme !== theme ? 'is-dim' : ''}">` +
            `<td><b>${esc(n.p.title)}</b>${n.p.deep ? ' <small class="muted">(deep frontier)</small>' : ''}${P.state.exploredRoles.includes(n.p.id) ? ' <small>✓ visited</small>' : ''}</td>` +
            `<td class="num">${P.formatMatch(n.sc.match.overall).text}</td><td class="num">${D.marketLabels[n.p.market]}</td><td class="num">${n.sc.newSkills}</td>` +
            `<td><small>${esc(n.p.tradeOff)}</small></td>` +
            `<td><div class="row"><button type="button" class="btn sm" data-save="${n.p.id}">${P.isSaved(n.p.id) ? '★ Saved' : '☆ Save'}</button><button type="button" class="btn sm" data-open-role="${n.p.id}">Open →</button></div></td></tr>`).join('')}</tbody></table>`
            : `<p class="muted">No roles in this ring for your current capabilities.</p>`);
      }).join('');
  }
  listView.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sort]');
    if (!s) return;
    if (sortKey === s.dataset.sort) sortDir *= -1; else { sortKey = s.dataset.sort; sortDir = -1; }
    listView.innerHTML = listHTML();
  });

  document.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    mode = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    stage.hidden = mode !== 'map';
    listView.hidden = mode !== 'list';
    hidePreview();
    render();
  });

  // ---------- banner + render ----------
  // ---------- AI map generation: C1 roles → C3 Adzuna sizes → C2 embedding coverage → C4 lines → D7 neighbours ----------
  function aiBar() {
    if (!LIVE) return '';
    const m = P.state.aiMap;
    if (genBusy) return P.aiWorking('C1', 'Generating roles for your capabilities (LLM) → sizing each with live Adzuna India listings → placing by meaning (embeddings) → writing connections…');
    if (m && m.roles) {
      const stale = m.sig !== capsSig();
      const live = m.roles.filter((r) => r.marketSource === 'adzuna').length;
      return `<div class="ai-banner${stale ? ' is-off' : ''}">${P.provTag('ai')} <span><b>AI-generated map</b> · ${m.roles.length} professions for your capabilities · ${live ? `${live} sized from live Adzuna listings` : 'sizes are AI estimates'} · placement by ${esc(m.coverage || 'embeddings')}${stale ? ' · <b>your capabilities changed since this was generated</b>' : ''}</span>` +
        `<span class="pb">✦ C1</span><span class="pb">✦ C2</span><span class="pb">✦ C3</span><span class="pb">✦ C4</span><span class="pb pb-off" title="Match Signal is a transparent formula, not AI">⚙ C5 formula</span>` +
        `<span class="spacer"></span><button type="button" class="btn sm" data-gen>↻ Regenerate</button><button type="button" class="link-btn" data-seed>Show the 15 seeded roles</button></div>`;
    }
    return `<div class="ai-banner is-off">⚙ <span>These are <b>15 seeded example roles</b>${genErr ? ` — AI generation unavailable: ${esc(genErr)}` : ''}.</span><span class="spacer"></span><button type="button" class="btn sm" data-gen>✦ Generate my map with AI</button></div>`;
  }
  async function generate() {
    if (!LIVE || genBusy) return;
    const caps = AI.confirmedCaps(P.state);
    if (caps.length < 3) { genErr = 'confirm at least 3 capabilities in Reflection first'; banner(); return; }
    genBusy = true; genErr = '';
    banner();
    const it = P.state.intent || {};
    const cur = it.curiousRole && P.roleById(it.curiousRole);
    const body = {
      capabilities: caps.map((c) => ({ label: c.label, capId: c.capId || null })),
      intent: { context: it.context, clarity: it.clarity, urgency: it.urgency, currentRole: it.currentRole, years: it.years, curiousAbout: cur ? cur.title : null, inTheirWords: String(it.story || '').slice(0, 600) },
      priorities: it.priorities || [], taxonomy: P.taxonomy(), constraints: P.state.constraints,
    };
    const sig = capsSig();
    const r = await LIVE.attempt('C1', () => LIVE.pipe('map', body), () => null);
    genBusy = false;
    if (r.data && r.data.roles && r.data.roles.length) {
      LIVE.noAI('C5', 'Match Signal = 45% skill overlap + 30% aspiration fit + 25% viability. A transparent formula over AI-derived inputs (C2 coverage, C3 market size) so the user can see and question every part.');
      P.update((s) => { s.aiMap = { themes: r.data.themes, roles: r.data.roles, coverage: r.data.coverage, threshold: r.data.threshold, sig, at: Date.now() }; P.applyAIMap(s); });
      renderPills();
      fit(); render(); persistView();
      say(`AI generated ${r.data.roles.length} professions across ${r.data.themes.length} themes for your capabilities.`);
    } else { genErr = r.error || 'no roles returned'; banner(); }
  }
  function useSeeded() {
    P.update((s) => { delete s.aiMap; P.applyAIMap(s); });
    renderPills();
    fit(); render(); persistView();
  }

  function banner() {
    const st = P.state;
    const el2 = document.getElementById('sample-banner');
    let html = aiBar();
    const cur = st.intent && st.intent.curiousRole && P.roleById(st.intent.curiousRole);
    if (!AI.confirmedCaps(st).length) html += `<div class="sample-banner"><span class="prov-tag tag-sample">Example</span> Nothing here is built from you yet — these are example roles. <a href="${P.url('pages/onboarding.html')}">Start with your own story →</a></div>`;
    else if (st.isSample) html += `<div class="sample-banner"><span class="prov-tag tag-sample">Sample</span> This map is built from a sample profile. <a href="${P.url('pages/onboarding.html')}">Start your own →</a></div>`;
    else if (cur && D.professions.includes(cur)) html += `<div class="sample-banner">You mentioned <b>${esc(cur.title)}</b> in onboarding. <button type="button" class="link-btn" data-jump="${cur.id}">Show it on the map</button></div>`;
    el2.innerHTML = html;
  }
  document.getElementById('sample-banner').addEventListener('click', (e) => {
    const j = e.target.closest('[data-jump]');
    if (j) { search.value = P.roleById(j.dataset.jump).title; goSearch(); }
    if (e.target.closest('[data-gen]')) generate();
    if (e.target.closest('[data-seed]')) useSeeded();
  });

  function render() {
    layout();
    document.getElementById('tray-count').textContent = `${P.state.shortlist.length} saved`;
    if (mode === 'map') draw(); else listView.innerHTML = listHTML();
    banner();
  }

  P.on(() => { // state changed elsewhere (save, constraints, match display) → refresh without losing view
    const keepPreview = previewId;
    render();
    if (keepPreview && mode === 'map') showPreview(keepPreview);
  });

  window.addEventListener('resize', () => { if (mode === 'map') applyView(); });

  // A brand-new visitor has no strengths yet, so there is no map of theirs to show: start them at Onboarding.
  // (index.html?example=1 still shows the example map, with an "Example" banner.)
  if (!P.state.onboarded && !AI.confirmedCaps(P.state).length && !P.params.get('example')) {
    location.replace(P.url('pages/onboarding.html'));
    return;
  }

  // initial view: restore, or fit; ?focus=role recentres on that role (return from Report)
  const saved = P.state.map;
  if (saved && saved.w === stage.clientWidth && saved.h === stage.clientHeight) view = { x: saved.x, y: saved.y, k: saved.k }; else fit();
  render();
  // Arriving from Reflection (?generate=1): build the personal map with AI unless one is already current.
  if (P.params.get('generate') && LIVE && LIVE.mode !== 'offline' && !(P.state.aiMap && P.state.aiMap.sig === capsSig())) {
    history.replaceState(null, '', location.pathname);
    generate();
  }
  const focus = P.params.get('focus');
  if (focus && D.professions.some((p) => p.id === focus)) {
    revealed.add(focus); pulseId = focus; draw();
    const n = nodes.find((x) => x.p.id === focus);
    panTo(n, () => showPreview(focus));
    say(`Back from ${n.p.title}.`);
    setTimeout(() => { pulseId = null; draw(); }, 2600);
  }
})();
