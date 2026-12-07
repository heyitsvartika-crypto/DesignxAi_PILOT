/* Stage 04 — Market Landscape Report: sticky header, 4 tabs (Summary · Your fit · Outlook · Hiring & sources), forecast chart,
 * research-partner chat. Detail sits behind "Show details" (docs/SIMPLIFICATION.md). */
(function () {
  'use strict';
  const P = window.PIVOT;
  const AI = P.AI;
  const D = P.D;
  const esc = P.esc;
  const app = document.getElementById('app');

  const roleId = P.currentRole();
  P.markExplored(roleId);
  const LIVE = P.LIVE;
  let live = (P.state.reports && P.state.reports[roleId]) || null; // persisted live report (D1+D2+D3)
  let liveBusy = false;
  let liveErr = '';
  let rep = overlay(AI.buildReport(roleId, P.state));
  let chartMode = 'demand';
  let chartTable = false;
  // OQ-10: collapsed on laptops, docked on wide screens. Hi-fi starts collapsed everywhere (UX audit #12: the open chat made the report read as three columns).
  let chatMin = (window.PIVOT_UI && window.PIVOT_UI.mode === 'hifi') || window.innerWidth < 1280;
  let ctx = {};
  const thread = (P.state.chats && P.state.chats[roleId]) || [];

  const TABS = [['summary', 'Summary'], ['fit', 'Your fit'], ['outlook', 'Outlook'], ['hiring', 'Hiring & sources']];
  // old section anchors still land on the right tab
  const SEC_TAB = { overview: 'summary', tradeoffs: 'summary', skills: 'fit', forecast: 'outlook', geography: 'outlook', employers: 'hiring', similar: 'hiring', sources: 'hiring' };
  const h0 = location.hash.slice(1);
  let tab = TABS.some(([id]) => id === h0) ? h0 : SEC_TAB[h0] || 'summary';

  // ---------- live report overlay ----------
  const plain = (x) => (x && typeof x === 'object' ? x.text : String(x || ''));
  // models sometimes also write "[S3, S5]" inline; the source links are rendered separately, so drop the duplicates
  const noMarks = (t) => String(t || '').replace(/\s*\[(?:S\d+\s*,?\s*)+\]/g, '');
  const lcFirst = (t) => (/^[A-Z][A-Z0-9]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
  function srcLinks(ids, sources) {
    const by = {};
    (sources || []).forEach((s) => { by[s.id] = s; });
    return (ids || []).filter((id) => by[id]).map((id) => `<a class="src-id" href="${esc(by[id].url)}" target="_blank" rel="noopener" title="${esc(by[id].title)}${by[id].date ? ` · ${esc(String(by[id].date).slice(0, 10))}` : ''}">${esc(id)}</a>`).join('');
  }
  // A cited claim → escaped text + source links; plain strings (prototype data) pass through escaped.
  function txt(x) {
    if (!x || typeof x !== 'object') return esc(x);
    if (x.insufficient) return `<span class="insufficient">${esc(x.text)}</span>`;
    return `${esc(noMarks(x.text))} ${srcLinks(x.sourceIds, live && live.sources)}`;
  }
  function citeFor(ids, label) {
    const ss = (live.sources || []).filter((s) => (ids || []).includes(s.id));
    if (!ss.length) return { label: label || 'Insufficient evidence', status: 'No retrieved source supported a figure', source: '—', geo: 'India', date: '—', caveat: 'Shown as "insufficient evidence" on purpose rather than guessed.' };
    return { label: label || `Sources ${ss.map((s) => s.id).join(', ')}`, status: 'Reported · retrieved live (web search)', source: ss.map((s) => `${s.id} ${s.title}`).join(' | '), geo: 'India', date: ss.map((s) => String(s.date || 'undated').slice(0, 10)).join(', '), caveat: 'Summarised by AI from these sources — open them to check the wording.' };
  }
  function overlay(base) {
    if (!live || !live.synthesis) return base;
    const syn = live.synthesis;
    const mk = live.market || {};
    const r = Object.assign({}, base, { live: true });
    const hours = (P.state.constraints && P.state.constraints.hours) || 8;
    const adz = { label: 'Adzuna India · live', status: 'Reported · live job-board API', source: `Adzuna India advertised listings for “${live.term || base.role.title}”`, geo: 'India', date: mk.date, caveat: 'Advertised listings only: not every hire is advertised, and salaries are advertised ranges.' };
    const pay = mk.payLPA || base.role.pay.in;
    const g = syn.growthPct5y;
    r.kpis = [
      { label: 'Advertised pay (India)', value: `₹${pay[0]}–${pay[1]} LPA`, sub: mk.payLPA ? `middle 50% of ${mk.paySamples || 'live'} listings that state a salary` : 'too few live salaries — prototype estimate', cite: mk.payLPA ? adz : base.kpis[0].cite },
      { label: '5-yr demand growth', value: g == null ? 'Insufficient evidence' : `${g >= 0 ? '+' : ''}${g}%`, sub: g == null ? 'no retrieved source gave a figure' : 'sourced estimate, central scenario', cite: citeFor(syn.growthBasis && syn.growthBasis.sourceIds) },
      { label: 'Live demand & AI resilience', value: mk.count != null ? `${Number(mk.count).toLocaleString('en-IN')} listings` : '—', sub: `open roles today · AI resilience ${syn.aiResilience}/5`, cite: mk.count != null ? adz : citeFor(syn.aiNote && syn.aiNote.sourceIds) },
      { label: 'Typical pivot time', value: `${syn.pivotMonths[0]}–${syn.pivotMonths[1]} months`, sub: `AI estimate for your background · ${hours} hrs/wk`, cite: { label: 'AI estimate', status: 'Estimate (no single source)', source: 'Gemini synthesis of the retrieved sources', geo: 'India', date: mk.date, caveat: 'Treat as a rough range — ask a practitioner.' } },
    ];
    // D4 — deterministic curve from the sourced growth figure (no number → flat line, widening band)
    const rate = g == null ? 0 : Math.pow(1 + g / 100, 1 / 5) - 1;
    r.demand = [];
    for (let i = 0; i < 10; i++) {
      const v = 100 * Math.pow(1 + rate, i);
      const spread = g == null ? 0.05 : Math.max(0.02, Math.abs(rate) * 0.5);
      r.demand.push({ x: 2026 + i, v: Math.round(v), lo: Math.round(v * (1 - spread * i)), hi: Math.round(v * (1 + spread * i)) });
    }
    r.comp = [];
    for (let y = 1; y <= 10; y++) {
      const v = pay[0] + (pay[1] * 1.5 - pay[0]) * (1 - Math.exp(-y / 4)) / (1 - Math.exp(-10 / 4));
      r.comp.push({ x: y, v: Math.round(v * 10) / 10 });
    }
    r.cites = Object.assign({}, base.cites, {
      forecast: Object.assign(citeFor(syn.growthBasis && syn.growthBasis.sourceIds, 'Forecast basis'), { status: 'Future scenario (curve drawn by code from the sourced figure)' }),
      geo: mk.regions ? adz : base.cites.geo,
      employers: mk.employers ? adz : citeFor(syn.credentialNote && syn.credentialNote.sourceIds),
    });
    r.drivers = syn.drivers.length ? syn.drivers : [{ text: 'Insufficient evidence in the retrieved sources.', insufficient: true }];
    r.uncertainties = syn.uncertainties.length ? syn.uncertainties : [{ text: 'Insufficient evidence in the retrieved sources.', insufficient: true }];
    r.bull = syn.bull.length ? syn.bull : [{ text: 'Insufficient evidence for upside in the retrieved sources.', insufficient: true }];
    r.bear = syn.bear;
    r.credential = syn.credential;
    r.credentialNote = syn.credentialNote;
    r.remoteNote = syn.remoteNote;
    r.scenarios = syn.scenarios;
    if (mk.regions && mk.regions.length) { r.geo = {}; mk.regions.forEach((x) => { r.geo[x.name] = x.count; }); r.geoUnit = 'listings'; }
    if (mk.employers && mk.employers.length) { r.employers = mk.employers.map((e) => [e.name, e.count]); r.employerUnit = 'listings'; }
    r.listings = mk.sample || [];
    r.takeaways = { overview: syn.overview, forecast: syn.takeaways.forecast, skills: syn.takeaways.skills || base.takeaways.skills, geography: syn.takeaways.geography };
    return r;
  }

  function liveBanner() {
    if (!LIVE) return '';
    if (liveBusy) return P.aiWorking('D3', 'Live report: Adzuna India job data + Tavily web search → Gemini writes a cited report (≈10–25 s)…');
    if (live) {
      const b = live.builtBy || {};
      return `<div class="ai-banner">${P.provTag('ai')} <span><b>Live report</b> · ${live.sources.length} sources retrieved ${new Date(live.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · every claim links to its source.</span>` +
        `<span class="pb">✦ D1 Adzuna India</span><span class="pb">✦ D2 Tavily</span><span class="pb" title="${esc(b.model || '')}">✦ D3 ${esc(b.provider || 'LLM')}${b.cached ? ' · cached' : ''}</span><span class="spacer"></span><button type="button" class="btn sm" data-live-refresh>↻ Rebuild live</button></div>`;
    }
    return `<div class="ai-banner is-off">⚙ <span>Showing <b>prototype data</b>${liveErr ? ` — live report unavailable: ${esc(liveErr)}` : ''}.</span><span class="spacer"></span><button type="button" class="btn sm" data-live-refresh>Build live report with AI</button></div>`;
  }

  async function loadLive(force) {
    if (!LIVE || liveBusy) return;
    if (!force) {
      if (LIVE.mode === 'offline') return;
      const st = await LIVE.statusP;
      // without keys, still try in Cached mode when a demo recording exists (it may hold this report)
      const demo = st && st.demo && st.demo.available && LIVE.mode === 'cached';
      if (st && st.keys && !st.keys.tavily && !st.keys.adzuna && !demo) { liveErr = 'no Tavily or Adzuna key in .env yet'; rerenderReport(); return; }
    }
    liveBusy = true; liveErr = '';
    rerenderReport();
    const role = P.roleById(roleId);
    const it = P.state.intent || {};
    const user = { currentRole: it.currentRole || 'not shared', years: it.years || 'not shared', capabilities: P.state.capabilities.filter((c) => ['confirmed', 'edited', 'self'].includes(c.status)).map((c) => c.label), constraints: P.state.constraints };
    const r = await LIVE.attempt('D3', () => LIVE.pipe('report', { role: { title: role.title, searchTerm: role.searchTerm, upside: role.upside, tradeOff: role.tradeOff }, user }), () => null);
    liveBusy = false;
    if (r.data) {
      const d = r.data;
      d.sources = d.sources.map((s) => Object.assign({}, s, { snippet: String(s.snippet || '').slice(0, 600) }));
      const last = [...LIVE.log].reverse().find((e) => e.useCase === 'D3' && !e.fallback && e.ok);
      d.builtBy = last ? { provider: last.provider, model: last.model, cached: last.cached } : {};
      d.at = Date.now();
      d.term = role.searchTerm || role.title;
      live = d;
      P.update((s) => {
        s.reports = s.reports || {};
        s.reports[roleId] = d;
        const ids = Object.keys(s.reports).sort((a, b) => s.reports[b].at - s.reports[a].at);
        ids.slice(6).forEach((id) => delete s.reports[id]); // keep storage small
      }, { silent: true });
    } else liveErr = r.error;
    rerenderReport();
    rerenderChat();
  }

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
    const maxGeo = Math.max(...Object.values(r.geo), 1);
    const maxEmp = Math.max(...r.employers.map((e) => e[1]), 1);
    const next = (id, label) => `<div class="rp-next"><button type="button" class="link-btn" data-tab="${id}">Next: ${label} →</button></div>`;
    const T = {};

    T.summary = `<section id="overview"><h2>The short version</h2>${liveBanner()}<p class="takeaway">${esc(r.takeaways.overview)}</p>` +
      (r.live ? '' : `<p class="note">A <b>draft prepared by AI</b> from the sources on each figure ${P.provTag('ai')}. Every number is illustrative prototype data.</p>`) + `<div class="kpis">${k}</div></section>` +
      `<section id="tradeoffs"><h2>Trade-offs to weigh</h2><p class="muted">Both sides, side by side. The weighing is yours.</p>${P.tradeOff(r.bull.map(txt), r.bear.map(txt))}` +
      (r.score.energyNotes.length ? `<p class="note" style="margin-top:10px">This role leans on ${esc(r.score.energyNotes.join(', '))}, which you marked as “good at, want less of”.</p>` : '') + `</section>` + next('fit', 'Your fit');

    T.fit = `<section id="skills"><h2>What you bring, what you’d build</h2><p class="takeaway">${esc(r.takeaways.skills)}</p><div class="two-col">` +
      `<div><h4>Already yours</h4>${r.bring.length ? `<ul class="chip-row">${r.bring.map((b) => `<li class="chip prov-user">✓ ${esc(b.label)}</li>`).join('')}</ul>` : '<p class="muted">None of your confirmed capabilities map directly.</p>'}<p class="muted" style="font-size:12px">${P.provTag('user')} from your Reflection</p></div>` +
      `<div><h4>To build</h4><ul class="chip-row">${r.build.map((b) => `<li class="chip prov-ai">${esc(b.name)} <small>· ${b.effort === 'L' ? 'large' : b.effort === 'M' ? 'medium' : 'small'} effort</small></li>`).join('')}</ul><p class="muted" style="font-size:12px">${P.provTag('ai')} gap estimate · <a href="${P.url('pages/reflection.html')}">add a capability</a> if one’s missing</p></div></div></section>` + next('outlook', 'Outlook');

    T.outlook = `<section id="forecast"><h2>Where it’s heading</h2><p class="takeaway">${esc(r.takeaways.forecast)}</p>` +
      `<div class="row" style="margin-bottom:8px"><div class="seg" role="group" aria-label="Chart series"><button type="button" data-chart="demand" aria-pressed="${chartMode === 'demand'}">Demand 2026–2035</button><button type="button" data-chart="comp" aria-pressed="${chartMode === 'comp'}">Pay, year 1→10</button></div>` +
      `<button type="button" class="link-btn" data-charttable>${chartTable ? 'Show chart' : 'Show as table'}</button><span class="spacer"></span>${P.citeChip(r.cites.forecast)}</div>` +
      `<div class="chart">${chartTable ? chartTableHTML() : chartSVG()}</div><p class="muted" style="font-size:12px">${chartMode === 'demand' ? `Shaded band = range across scenarios. Plausible scenarios, not predictions.${r.live ? ` Curve drawn by code (D4, no AI) from ${r.kpis[1].value === 'Insufficient evidence' ? 'no sourced figure — so it stays flat with a wide band' : 'the sourced growth figure'}.` : ''}` : `Typical trajectory for someone entering at the low end of the range.${r.live ? ' Starts from live advertised pay (Adzuna).' : ''}`}</p>` +
      `<details class="ob-help"><summary>Show scenarios, drivers and uncertainties</summary><div class="ob-help-body">` +
      (r.scenarios ? `<p style="font-size:13px"><b>Low:</b> ${esc(r.scenarios.low)}<br><b>Central:</b> ${esc(r.scenarios.central)}<br><b>High:</b> ${esc(r.scenarios.high)}</p>` : '') +
      `<div class="two-col"><div><h4>Drivers</h4><ul>${r.drivers.map((d) => `<li>${txt(d)}</li>`).join('')}</ul></div>` +
      `<div><h4>Uncertainties</h4><ul>${r.uncertainties.map((d) => `<li>${txt(d)}</li>`).join('')}</ul></div></div></div></details></section>` +
      `<section id="geography"><h2>Where the jobs are</h2><p class="takeaway">${esc(r.takeaways.geography)}</p>` +
      (r.geoUnit ? `<p class="muted" style="font-size:12px">Live advertised listings by region (Adzuna India)</p>` : '') +
      `<div class="bars">${Object.entries(r.geo).slice(0, 6).map(([city, v]) => `<div class="bar"><span>${esc(city)}</span><span class="track"><i style="width:${(v / maxGeo) * 100}%"></i></span><span>${Number(v).toLocaleString('en-IN')}</span></div>`).join('')}</div>` +
      `<p style="font-size:13px"><b>Remote / hybrid:</b> ${esc(r.remoteNote)} ${P.citeChip(r.cites.geo)}</p></section>` + next('hiring', 'Hiring & sources');

    T.hiring = `<section id="employers"><h2>Who hires, and what they ask for</h2>` +
      `<p class="takeaway">${{ degree: 'A degree is often required.', mixed: 'Credentials help, but aren’t always required.', portfolio: 'A portfolio can stand in for a degree.' }[r.credential]}</p><p style="font-size:13px">${txt(r.credentialNote)} ${P.citeChip(r.cites.employers)}</p>` +
      (r.employerUnit ? '<p class="muted" style="font-size:12px">Top advertisers right now (Adzuna India · listing count)</p>' : '') +
      `<div class="bars">${r.employers.slice(0, 5).map(([n, v]) => `<div class="bar"><span>${esc(n)}</span><span class="track"><i style="width:${r.employerUnit ? (v / maxEmp) * 100 : v}%"></i></span><span>${r.employerUnit ? v : `${v}%`}</span></div>`).join('')}</div>` +
      (r.listings && r.listings.length ? `<details class="ob-help"><summary>${r.listings.length} live listings (sample)</summary><div class="ob-help-body"><ul class="src-list">${r.listings.map((j) => `<li><a href="${esc(j.url)}" target="_blank" rel="noopener">${esc(j.title)}</a> · ${esc(j.company || '')} · ${esc(j.location || '')} <small class="muted">${esc(String(j.created || '').slice(0, 10))}</small></li>`).join('')}</ul></div></details>` : '') + `</section>` +
      `<section id="similar"><h2>Similar roles</h2><p class="muted">Similar day-to-day texture and theme ${P.provTag('ai')}</p><div class="sim-chips">${r.similar.slice(0, 4).map((s) =>
        `<a class="sim-chip" href="${P.url(`pages/market-report.html?role=${s.role.id}`)}" data-open-role="${s.role.id}"><b>${esc(s.role.title)}</b><br><small>Ring ${s.score.ring} · Match ${P.formatMatch(s.score.match.overall).text} (AI est.) · ${s.score.newSkills} new skills</small></a>`).join('')}</div></section>` +
      `<section id="sources"><details class="ob-help"><summary>Sources (${r.live ? live.sources.length : 0})</summary><div class="ob-help-body">` + (r.live
        ? `<p class="muted" style="font-size:12px">Retrieved live for this report (Tavily web search + Adzuna India API). Claims whose source didn’t check out were dropped by code before you saw them. See the AI Inspector.</p><ul class="src-list">${live.sources.map((s) => `<li id="src-${esc(s.id)}"><span class="src-id">${esc(s.id)}</span><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> <small class="muted">${esc(String(s.date || 'undated').slice(0, 10))}</small><br><small class="muted">${esc(String(s.snippet || '').slice(0, 220))}…</small></li>`).join('')}</ul>`
        : `<p class="muted" style="font-size:13px">Prototype data only. Build the live report to see real, linked sources.</p>`) + `</div></details></section>`;

    return `<div class="rp-tabs" role="tablist" aria-label="Report sections">${TABS.map(([id, l]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${l}</button>`).join('')}</div>` +
      `<div role="tabpanel" aria-label="${TABS.find(([id]) => id === tab)[1]}">${T[tab]}</div>`;
  }

  function msgHTML(m) {
    if (m.who === 'user') return `<div class="msg user"><div class="meta">${P.provTag('user').replace('✓ Confirmed by you', 'You')}</div>${esc(m.text)}</div>`;
    if (m.drafting) return `<div class="msg ai">${P.aiWorking('D5', 'Searching fresh sources + reading the report…')}</div>`;
    const a = m.a;
    return `<div class="msg ai"><div class="meta">${P.provTag('ai')} ${a.kind === 'insufficient' ? '<b>Insufficient evidence</b>' : a.kind === 'reflective' ? '<b>Not a verdict</b>' : 'grounded in sources'} ${a.pb || ''}</div>` +
      a.paras.map((p) => `<p>${p}</p>`).join('') +
      (a.list ? `<ul>${a.list.map((l) => `<li>${l}</li>`).join('')}</ul>` : '') +
      (a.table ? `<table>${a.table.map((row, i) => `<tr>${row.map((c) => (i === 0 ? `<td><b>${esc(c)}</b></td>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</table>` : '') +
      (a.cites.length ? `<div class="meta">Sources: ${a.cites.map((c) => P.citeChip(c)).join(' ')}</div>` : '') +
      (a.srcs && a.srcs.length ? `<ul class="src-list">${a.srcs.map((s) => `<li><span class="src-id">${esc(s.id)}</span><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>${s.fresh ? ' <small class="muted">· found for this question</small>' : ''}</li>`).join('')}</ul>` : '') +
      (a.verify ? `<p class="muted" style="font-size:12px"><b>Check it yourself:</b> ${esc(a.verify)}</p>` : '') +
      (a.showSimulation ? `<p><a class="btn sm" href="${P.url(`pages/simulation.html?role=${roleId}`)}">Open the simulation board</a></p>` : '') +
      (a.compareRole ? `<p><a class="btn sm" href="#" data-open-role="${a.compareRole}">Open ${esc(P.roleById(a.compareRole).title)} report</a></p>` : '') +
      `</div>`;
  }

  function welcome() {
    const s = rep.score;
    return { who: 'ai', a: { kind: 'answer', cites: [], paras: [
      `You’re looking at <b>${esc(rep.role.title)}</b>, Ring ${s.ring} (${D.rings[s.ring].name}) on your map.`,
      s.covered.length ? `You bring ${s.covered.map((c) => esc(c.label)).join(', ')}; the report’s biggest flag is: <i>${esc(lcFirst(plain(rep.bear[0])))}</i>.` : `None of your confirmed capabilities map directly, so treat this as a deep pivot.`,
      `Ask anything. I answer from ${rep.live ? 'this report’s sources plus a fresh web search' : 'this report'}, say when evidence is thin, and won’t tell you what to choose.`] } };
  }

  function chatHTML() {
    if (chatMin) return `<button type="button" class="chat-min-btn" data-chat-toggle>▸ Ask AI about this role</button>`;
    const quick = ctx.followups && ctx.followups.length ? ctx.followups : live && live.synthesis.questions.length ? live.synthesis.questions.slice(0, 4) : AI.quickAsks(roleId, P.state);
    return `<div class="chat"><div class="chat-head"><div class="row"><b>Ask anything about ${esc(rep.role.title)}</b><span class="spacer"></span><button type="button" class="btn sm" data-chat-toggle>Minimise</button></div>` +
      `<small class="muted">AI research partner · cites sources · won’t decide for you${live ? ' · suggested questions by AI' : ''}</small></div>` +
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
      `<a class="btn-hero" href="${P.url(`pages/simulation.html?role=${roleId}`)}">Try a day in this role →</a>`;
  }

  function render() {
    app.innerHTML = `<div class="rp-head" id="rp-head">${headHTML()}</div>` +
      `<div class="rp-body tabbed ${chatMin ? 'chat-min' : ''}" id="rp-body">` +
      `<article class="report" id="report">${reportHTML()}</article><aside id="chat-slot">${chatHTML()}</aside></div>`;
    scrollThread();
  }

  function rerenderReport() {
    rep = overlay(AI.buildReport(roleId, P.state));
    document.getElementById('report').innerHTML = reportHTML();
    document.getElementById('rp-head').innerHTML = headHTML();
  }
  function rerenderChat() {
    document.getElementById('rp-body').classList.toggle('chat-min', chatMin);
    document.getElementById('chat-slot').innerHTML = chatHTML();
    scrollThread();
  }
  function scrollThread() { const t = document.getElementById('thread'); if (t) t.scrollTop = t.scrollHeight; }

  // D5 — research-partner chat: live RAG (report sources + fresh Tavily search → Gemini); curated mock fallback.
  function reportSummary() {
    return {
      overview: plain(rep.takeaways.overview), kpis: rep.kpis.map((k) => `${k.label}: ${k.value} (${k.sub})`),
      bull: rep.bull.map(plain), bear: rep.bear.map(plain), credential: `${rep.credential}: ${plain(rep.credentialNote)}`, remote: rep.remoteNote,
    };
  }
  function liveAnswer(d) {
    const cited = new Set();
    const paras = d.paras.map((p) => { (p.sourceIds || []).forEach((id) => cited.add(id)); return `${esc(noMarks(p.text))} ${srcLinks(p.sourceIds, d.sources)}`; });
    return {
      kind: d.kind, paras, table: d.table || null, cites: [], followups: d.followups || [], verify: d.verify,
      srcs: d.sources.filter((s) => cited.has(s.id)).map((s) => ({ id: s.id, title: s.title, url: s.url, fresh: !!s.fresh })),
      plain: d.paras.map((p) => p.text).join(' '), pb: LIVE.poweredBy('D5', true),
    };
  }
  async function ask(q) {
    q = q.trim();
    if (!q) return;
    thread.push({ who: 'user', text: q });
    const pending = { who: 'ai', drafting: true };
    thread.push(pending);
    rerenderChat();
    const history = thread.filter((m) => !m.drafting).slice(-7, -1).map((m) => ({ who: m.who, text: m.who === 'user' ? m.text : plain(m.a && (m.a.plain || (m.a.paras || []).join(' ').replace(/<[^>]+>/g, ''))) }));
    const fallback = () => AI.drafting().then(() => Object.assign(AI.answer(roleId, q, P.state, ctx), { pb: LIVE ? LIVE.poweredBy('D5', false) : '' }));
    const r = LIVE
      ? await LIVE.attempt('D5', () => LIVE.pipe('chat', { role: { title: rep.role.title }, question: q, report: reportSummary(), sources: live ? live.sources.map((s) => ({ id: s.id, title: s.title, url: s.url, snippet: s.snippet, date: s.date })) : [], history }), fallback)
      : { data: await fallback(), live: false };
    const a = r.live ? liveAnswer(r.data) : r.data;
    ctx = { lastIntent: a.lastIntent || ctx.lastIntent, followups: a.followups };
    thread.splice(thread.indexOf(pending), 1, { who: 'ai', a });
    P.update((s) => { s.chats = s.chats || {}; s.chats[roleId] = thread.slice(-20); }, { silent: true });
    rerenderChat();
    const inp = document.getElementById('chat-in'); if (inp) inp.focus();
  }

  app.addEventListener('click', (e) => {
    const t = e.target;
    const c = t.closest('[data-chart]');
    if (c) { chartMode = c.dataset.chart; rerenderReport(); return; }
    if (t.closest('[data-charttable]')) { chartTable = !chartTable; rerenderReport(); return; }
    if (t.closest('[data-chat-toggle]')) { chatMin = !chatMin; rerenderChat(); return; }
    if (t.closest('[data-live-refresh]')) { loadLive(true); return; }
    const q = t.closest('[data-ask]');
    if (q) { ask(q.dataset.ask); return; }
    const tb = t.closest('[data-tab]');
    if (tb) { tab = tb.dataset.tab; history.replaceState(null, '', `#${tab}`); rerenderReport(); window.scrollTo({ top: 0 }); const f = app.querySelector(`.rp-tabs [data-tab="${tab}"]`); if (f) f.focus(); }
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
  if (!live) loadLive(false);
})();
