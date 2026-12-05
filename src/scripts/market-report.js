/* Stage 04 — Market Landscape Report: sticky header, anchor rail + scroll-spy, sections A–G, forecast chart, research-partner chat. */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const D = P.D;
  const esc = P.esc;
  const app = document.getElementById('app');

  const roleId = P.currentRole();
  P.markExplored(roleId);
  let rep = AI.buildReport(roleId, P.state);
  let chartMode = 'demand';
  let chartTable = false;
  let chatMin = window.innerWidth < 1280; // OQ-10: collapsed on laptops, docked on wide screens
  let ctx = {};
  const thread = (P.state.chats && P.state.chats[roleId]) || [];

  const SECTIONS = [['overview', 'Overview'], ['forecast', 'Forecast'], ['skills', 'Skills'], ['geography', 'Geography'], ['tradeoffs', 'Pros & cons'], ['employers', 'Employers'], ['similar', 'Similar roles']];

  function chartSVG() {
    const W = 720; const H = 260; const L = 46; const R = 16; const T = 16; const B = 34;
    const series = chartMode === 'demand' ? rep.demand : rep.comp;
    const vals = series.flatMap((d) => [d.v, d.lo || d.v, d.hi || d.v]);
    const min = Math.floor(Math.min(...vals) * 0.9); const max = Math.ceil(Math.max(...vals) * 1.05);
    const x = (i) => L + (i / (series.length - 1)) * (W - L - R);
    const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = min + ((max - min) * i) / 4; g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${chartMode === 'demand' ? Math.round(v) : '₹' + Math.round(v)}</text>`; }
    series.forEach((d, i) => { g += `<text x="${x(i)}" y="${H - 12}" text-anchor="middle">${chartMode === 'demand' ? d.x : 'Yr ' + d.x}</text>`; });
    if (chartMode === 'demand') {
      const top = series.map((d, i) => `${x(i)},${y(d.hi)}`).join(' ');
      const bot = series.slice().reverse().map((d, i) => `${x(series.length - 1 - i)},${y(d.lo)}`).join(' ');
      g += `<polygon class="band" points="${top} ${bot}"/>`;
    }
    g += `<polyline class="line" points="${series.map((d, i) => `${x(i)},${y(d.v)}`).join(' ')}"/>`;
    series.forEach((d, i) => { g += `<circle class="dot" cx="${x(i)}" cy="${y(d.v)}" r="3"><title>${d.x}: ${d.v}</title></circle>`; });
    g += `<line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${chartMode === 'demand' ? 'Demand index 2026 to 2035' : 'Compensation in LPA, years 1 to 10'}">${g}</svg>`;
  }

  function chartTableHTML() {
    const s = chartMode === 'demand' ? rep.demand : rep.comp;
    return `<table class="plain" style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="text-align:left">${chartMode === 'demand' ? 'Year' : 'Year in role'}</th>${s.map((d) => `<td>${d.x}</td>`).join('')}</tr>` +
      `<tr><th style="text-align:left">${chartMode === 'demand' ? 'Demand index (2026 = 100)' : 'Pay, ₹ LPA'}</th>${s.map((d) => `<td>${d.v}</td>`).join('')}</tr>` +
      (chartMode === 'demand' ? `<tr><th style="text-align:left">Range</th>${s.map((d) => `<td><small>${d.lo}–${d.hi}</small></td>`).join('')}</tr>` : '') + `</table>`;
  }

  function reportHTML() {
    const r = rep;
    const k = r.kpis.map((x) => `<div class="kpi"><div class="l">${esc(x.label)}</div><div class="v">${esc(x.value)}</div><small>${esc(x.sub)}</small>${P.citeChip(x.cite)}</div>`).join('');
    const maxGeo = Math.max(...Object.values(r.geo));
    return `<section id="overview"><h2><span class="sec">A</span> Overview</h2><p class="takeaway">${esc(r.takeaways.overview)}</p>` +
      `<p class="note">Report is a <b>draft prepared by AI</b> from the sources cited on each figure ${P.provTag('ai')} — every number is illustrative prototype data.</p><div class="kpis">${k}</div></section>` +

      `<section id="forecast"><h2><span class="sec">B</span> 5–10 year forecast</h2><p class="takeaway">${esc(r.takeaways.forecast)}</p>` +
      `<div class="row" style="margin-bottom:8px"><div class="seg" role="group" aria-label="Chart series"><button type="button" data-chart="demand" aria-pressed="${chartMode === 'demand'}">Demand 2026–2035</button><button type="button" data-chart="comp" aria-pressed="${chartMode === 'comp'}">Compensation yr 1→10</button></div>` +
      `<button type="button" class="link-btn" data-charttable>${chartTable ? 'Show chart' : 'Show as table'}</button><span class="spacer"></span>${P.citeChip(r.cites.forecast)}</div>` +
      `<div class="chart">${chartTable ? chartTableHTML() : chartSVG()}</div><p class="muted" style="font-size:12px">${chartMode === 'demand' ? 'Shaded band = range across scenarios. Plausible scenarios, not predictions.' : 'Typical trajectory for someone entering at the low end of the range.'}</p>` +
      `<div class="two-col" style="margin-top:12px"><div class="panel"><h4>3 macro drivers</h4><ul>${r.drivers.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>` +
      `<div class="panel"><h4>Disruption uncertainties</h4><ul>${r.uncertainties.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div></div></section>` +

      `<section id="skills"><h2><span class="sec">C</span> Capability overlap</h2><p class="takeaway">${esc(r.takeaways.skills)}</p><div class="two-col">` +
      `<div><h4>What you already bring</h4>${r.bring.length ? `<ul class="chip-row">${r.bring.map((b) => `<li class="chip prov-user">✓ ${esc(b.label)}</li>`).join('')}</ul>` : '<p class="muted">None of your confirmed capabilities map directly.</p>'}<p class="muted" style="font-size:12px">${P.provTag('user')} from your Reflection</p></div>` +
      `<div><h4>What you’d build</h4><ul class="chip-row">${r.build.map((b) => `<li class="chip prov-ai">${esc(b.name)} <small>· ${b.effort === 'L' ? 'large' : b.effort === 'M' ? 'medium' : 'small'} effort</small></li>`).join('')}</ul><p class="muted" style="font-size:12px">${P.provTag('ai')} gap estimate — <a href="${P.url('pages/reflection.html')}">add a capability</a> if one’s missing</p></div></div></section>` +

      `<section id="geography"><h2><span class="sec">D</span> Geographic demand</h2><p class="takeaway">${esc(r.takeaways.geography)}</p>` +
      `<div class="bars">${Object.entries(r.geo).map(([city, v]) => `<div class="bar"><span>${esc(city)}</span><span class="track"><i style="width:${(v / maxGeo) * 100}%"></i></span><span>${v}</span></div>`).join('')}</div>` +
      `<p style="font-size:13px"><b>Remote / hybrid:</b> ${esc(r.remoteNote)} ${P.citeChip(r.cites.geo)}</p></section>` +

      `<section id="tradeoffs"><h2><span class="sec">E</span> Trade-offs to weigh</h2><p class="takeaway">Both sides, side by side — the weighing is yours.</p>${P.tradeOff(r.bull.map(esc), r.bear.map(esc))}` +
      (r.score.energyNotes.length ? `<p class="note" style="margin-top:10px">This role leans on ${esc(r.score.energyNotes.join(', '))}, which you marked as “good at, want less of”.</p>` : '') + `</section>` +

      `<section id="employers"><h2><span class="sec">F</span> Employer mix &amp; credentials</h2><div class="bars">${r.employers.map(([n, v]) => `<div class="bar"><span>${esc(n)}</span><span class="track"><i style="width:${v}%"></i></span><span>${v}%</span></div>`).join('')}</div>` +
      `<p style="font-size:13px"><b>Credential sensitivity:</b> ${{ degree: 'Degree often required', mixed: 'Mixed — helps but not always required', portfolio: 'Portfolio can replace a degree' }[r.credential]}. ${esc(r.credentialNote)} ${P.citeChip(r.cites.employers)}</p></section>` +

      `<section id="similar"><h2><span class="sec">G</span> Similar roles</h2><p class="muted">Picked by similar day-to-day texture and theme ${P.provTag('ai')}</p><div class="sim-chips">${r.similar.map((s) =>
        `<a class="sim-chip" href="${P.url(`pages/market-report.html?role=${s.role.id}`)}" data-open-role="${s.role.id}"><b>${esc(s.role.title)}</b><br><small>Ring ${s.score.ring} · Match ${P.formatMatch(s.score.match.overall).text} (AI est.) · ${s.score.newSkills} new skills</small></a>`).join('')}</div></section>`;
  }

  function msgHTML(m) {
    if (m.who === 'user') return `<div class="msg user"><div class="meta">${P.provTag('user').replace('✓ Confirmed by you', 'You')}</div>${esc(m.text)}</div>`;
    if (m.drafting) return `<div class="msg ai"><p class="drafting">Checking the report’s sources…</p></div>`;
    const a = m.a;
    return `<div class="msg ai"><div class="meta">${P.provTag('ai')} ${a.kind === 'insufficient' ? '<b>Insufficient evidence</b>' : a.kind === 'reflective' ? '<b>Not a verdict</b>' : 'grounded in report sources'}</div>` +
      a.paras.map((p) => `<p>${p}</p>`).join('') +
      (a.list ? `<ul>${a.list.map((l) => `<li>${l}</li>`).join('')}</ul>` : '') +
      (a.table ? `<table>${a.table.map((row, i) => `<tr>${row.map((c) => (i === 0 ? `<td><b>${esc(c)}</b></td>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</table>` : '') +
      (a.cites.length ? `<div class="meta">Sources: ${a.cites.map((c) => P.citeChip(c)).join(' ')}</div>` : '') +
      (a.showSimulation ? `<p><a class="btn sm" href="${P.url(`pages/simulation.html?role=${roleId}`)}">Open the simulation board</a></p>` : '') +
      (a.compareRole ? `<p><a class="btn sm" href="#" data-open-role="${a.compareRole}">Open ${esc(P.roleById(a.compareRole).title)} report</a></p>` : '') +
      `</div>`;
  }

  function welcome() {
    const s = rep.score;
    return { who: 'ai', a: { kind: 'answer', cites: [], paras: [
      `You’re looking at <b>${esc(rep.role.title)}</b>, Ring ${s.ring} (${D.rings[s.ring].name}) on your map.`,
      s.covered.length ? `You bring ${s.covered.map((c) => esc(c.label)).join(', ')}; the report’s biggest flag is: <i>${esc(/^[A-Z][A-Z0-9]/.test(rep.bear[0]) ? rep.bear[0] : rep.bear[0].charAt(0).toLowerCase() + rep.bear[0].slice(1))}</i>.` : `None of your confirmed capabilities map directly, so treat this as a deep pivot.`,
      `Ask anything. I answer from this report’s sources, say when evidence is thin, and won’t tell you what to choose.`] } };
  }

  function chatHTML() {
    if (chatMin) return `<button type="button" class="chat-min-btn" data-chat-toggle>▸ Ask AI about this role</button>`;
    const quick = ctx.followups && ctx.followups.length ? ctx.followups : AI.quickAsks(roleId, P.state);
    return `<div class="chat"><div class="chat-head"><div class="row"><b>Ask anything about ${esc(rep.role.title)}</b><span class="spacer"></span><button type="button" class="btn sm" data-chat-toggle>Minimise</button></div>` +
      `<small class="muted">AI research partner · you decide · curated mock, not a live model</small></div>` +
      `<div class="chat-thread" id="thread" aria-live="polite">${[welcome()].concat(thread).map(msgHTML).join('')}</div>` +
      `<div class="chat-quick">${quick.map((q) => `<button type="button" class="pill" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>` +
      `<form class="chat-form" id="chat-form"><input type="text" id="chat-in" placeholder="e.g. How does pay compare to ESG Analyst?" autocomplete="off"><button type="submit" class="btn sm">Ask</button></form></div>`;
  }

  function headHTML() {
    const s = rep.score;
    return `<a class="btn sm" href="${P.url(`index.html?focus=${roleId}`)}">← Back to Map</a>` +
      `<div><h1>${esc(rep.role.title)}</h1><small class="muted">${esc(D.themes.find((t) => t.id === rep.role.theme).label)} · Ring ${s.ring} ${D.rings[s.ring].name}</small></div>` +
      `<button type="button" class="btn sm" data-save="${roleId}">${P.isSaved(roleId) ? '★ Saved' : '☆ Save'}</button>` +
      `<span id="ms-slot">${P.matchSignal(s.match)}</span><span class="spacer"></span>` +
      `<a class="btn-hero" href="${P.url(`pages/simulation.html?role=${roleId}`)}">Visualise this industry →</a>`;
  }

  function render() {
    app.innerHTML = `<div class="rp-head" id="rp-head">${headHTML()}</div>` +
      `<div class="rp-body ${chatMin ? 'chat-min' : ''}" id="rp-body"><nav class="rail" aria-label="Report sections">${SECTIONS.map(([id, l]) => `<a href="#${id}" data-sec="${id}">${l}</a>`).join('')}</nav>` +
      `<article class="report" id="report">${reportHTML()}</article><aside id="chat-slot">${chatHTML()}</aside></div>`;
    spy();
    scrollThread();
  }

  function rerenderReport() {
    rep = AI.buildReport(roleId, P.state);
    document.getElementById('report').innerHTML = reportHTML();
    document.getElementById('rp-head').innerHTML = headHTML();
    spy();
  }
  function rerenderChat() {
    document.getElementById('rp-body').classList.toggle('chat-min', chatMin);
    document.getElementById('chat-slot').innerHTML = chatHTML();
    scrollThread();
  }
  function scrollThread() { const t = document.getElementById('thread'); if (t) t.scrollTop = t.scrollHeight; }

  let observer = null;
  function spy() {
    if (observer) observer.disconnect();
    const links = app.querySelectorAll('.rail a');
    observer = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) links.forEach((a) => a.classList.toggle('is-active', a.dataset.sec === en.target.id));
      });
    }, { rootMargin: '-140px 0px -60% 0px' });
    app.querySelectorAll('.report section').forEach((s) => observer.observe(s));
  }

  function ask(q) {
    q = q.trim();
    if (!q) return;
    thread.push({ who: 'user', text: q });
    const pending = { who: 'ai', drafting: true };
    thread.push(pending);
    rerenderChat();
    AI.drafting().then(() => {
      const a = AI.answer(roleId, q, P.state, ctx);
      ctx = { lastIntent: a.lastIntent || ctx.lastIntent, followups: a.followups };
      thread.splice(thread.indexOf(pending), 1, { who: 'ai', a });
      P.update((s) => { s.chats = s.chats || {}; s.chats[roleId] = thread.slice(-20); }, { silent: true });
      rerenderChat();
      const inp = document.getElementById('chat-in'); if (inp) inp.focus();
    });
  }

  app.addEventListener('click', (e) => {
    const t = e.target;
    const c = t.closest('[data-chart]');
    if (c) { chartMode = c.dataset.chart; rerenderReport(); return; }
    if (t.closest('[data-charttable]')) { chartTable = !chartTable; rerenderReport(); return; }
    if (t.closest('[data-chat-toggle]')) { chatMin = !chatMin; rerenderChat(); return; }
    const q = t.closest('[data-ask]');
    if (q) { ask(q.dataset.ask); return; }
    const a = t.closest('.rail a');
    if (a) { e.preventDefault(); document.getElementById(a.dataset.sec).scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', `#${a.dataset.sec}`); app.querySelectorAll('.rail a').forEach((x) => x.classList.toggle('is-active', x === a)); }
  });
  app.addEventListener('submit', (e) => {
    if (e.target.id !== 'chat-form') return;
    e.preventDefault();
    const inp = document.getElementById('chat-in');
    const v = inp.value; inp.value = '';
    ask(v);
  });

  P.on(() => {
    const open = Array.from(app.querySelectorAll('.ms-pill[aria-expanded="true"]')).length;
    rerenderReport();
    if (open) { const pill = app.querySelector('#ms-slot .ms-pill'); if (pill) pill.click(); }
  });

  render();
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView(), 50); }
})();
