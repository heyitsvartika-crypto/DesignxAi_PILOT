// Composite AI pipelines: several model / data calls chained into one stage capability.
// Every sub-call is cached + logged individually by runner.js, and its meta is returned so the
// browser's AI Inspector can show each step (e.g. report = 5 Adzuna + 3 Tavily + 1 Gemini call).
const { U } = require('./usecases');
const { runLLM, runService, runEmbed } = require('./lib/runner');
const svc = require('./lib/services');
const { get } = require('./lib/env');

// Calibrated on gemini-embedding-001 (6 Dec 2026): correct matches scored 0.86–0.93 but wrong ones still scored
// 0.80–0.87, so a plain cut-off can't separate them. Coverage therefore uses best-match: each of the user's
// capabilities covers the taxonomy item it is closest to (plus any within MARGIN of that), if above the floor.
const THRESH = Number(get('EMBED_THRESHOLD', '0.80'));
const MARGIN = Number(get('EMBED_MARGIN', '0.015'));
const DOMAIN_THRESH = Number(get('EMBED_DOMAIN_THRESHOLD', '0.88'));
// Run async jobs with limited concurrency (Adzuna's free tier returns 429 on bursts).
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }));
  return out;
}

const cos = (a, b) => {
  let d = 0; let na = 0; let nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return d / (Math.sqrt(na) * Math.sqrt(nb) || 1);
};
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, e }; } };

// Collects sub-call metas for the response.
function tracker() {
  const calls = [];
  return {
    calls,
    async llm(id, vars, ctx) { const r = await runLLM(U[id], vars, ctx).catch((e) => { if (e.meta) calls.push(e.meta); e.calls = calls; throw e; }); calls.push(r.meta); return r.data; },
    async svc(o, ctx) { const r = await runService(o, ctx).catch((e) => { if (e.meta) calls.push(e.meta); e.calls = calls; throw e; }); calls.push(r.meta); return r.data; },
    async emb(texts, ctx, id) { const r = await runEmbed(texts, ctx, U[id]).catch((e) => { if (e.meta) calls.push(e.meta); e.calls = calls; throw e; }); calls.push(r.meta); return r.vectors; },
  };
}

// ---------- B3: map labels onto the capability taxonomy with embeddings ----------
async function mapToTaxonomy(labels, taxonomy, ctx, T) {
  const vecs = await T.emb(labels.concat(taxonomy.map((t) => t.label)), ctx, 'B3');
  const L = vecs.slice(0, labels.length); const X = vecs.slice(labels.length);
  return L.map((v, i) => {
    const scored = X.map((x, j) => ({ id: taxonomy[j].id, label: taxonomy[j].label, sim: cos(v, x) })).sort((a, b) => b.sim - a.sim);
    return { label: labels[i], best: scored[0], capId: scored[0].sim >= THRESH ? scored[0].id : null, top3: scored.slice(0, 3).map((s) => ({ id: s.id, sim: Math.round(s.sim * 1000) / 1000 })) };
  });
}

// ---------- Stage 02: B1 extraction (+ B3 for chips the model couldn't place) ----------
async function reflection(body, ctx) {
  const T = tracker();
  const d = await T.llm('B1', { story: body.story, taxonomy: body.taxonomy, background: body.background || 'not shared' }, ctx);
  const unmapped = d.capabilities.filter((c) => !c.capId);
  if (unmapped.length) {
    const r = await settle(mapToTaxonomy(unmapped.map((c) => c.label), body.taxonomy, ctx, T));
    if (r.ok) r.v.forEach((m, i) => { unmapped[i].capId = m.capId; unmapped[i].mapped = m; });
  }
  return { data: d, calls: T.calls };
}

async function mapLabel(body, ctx) {
  const T = tracker();
  const [m, e] = await Promise.all([
    settle(mapToTaxonomy([body.label], body.taxonomy, ctx, T)),
    settle(T.svc({ useCase: 'B4', name: U.B4.name, stage: U.B4.stage, kind: 'data', provider: 'ESCO', request: `skill search: ${body.label}`, fn: () => svc.esco(body.label, 'skill') }, ctx)),
  ]);
  if (!m.ok && !e.ok) { const err = m.e; err.calls = T.calls; throw err; }
  return { data: { mapping: m.ok ? m.v[0] : null, embedError: m.ok ? null : m.e.message, esco: e.ok ? e.v : [] }, calls: T.calls };
}

// ---------- Stage 03: map (C1 → C3 → C2 → C4 → D7) ----------
function marketBucket(n) { return n == null ? null : n < 40 ? 1 : n < 200 ? 2 : n < 800 ? 3 : n < 3000 ? 4 : 5; }

async function map(body, ctx) {
  const T = tracker();
  const caps = body.capabilities; // [{label, capId}]
  const gen = await T.llm('C1', { capabilities: caps, intent: body.intent, priorities: body.priorities, taxonomy: body.taxonomy, constraints: body.constraints }, ctx);

  // group by theme so each theme occupies one sector of the map (spatial memory), then spread evenly
  const order = gen.themes.map((t) => t.id);
  const sorted = gen.roles.slice().sort((a, b) => order.indexOf(a.theme) - order.indexOf(b.theme));
  const roles = sorted.map((r, i) => Object.assign({}, r, { id: `${slug(r.title)}`, angle: Math.round((i * 360) / sorted.length), ai: true }));
  // de-duplicate ids
  const seen = {};
  roles.forEach((r) => { if (seen[r.id]) r.id = `${r.id}-${++seen[r.id]}`; else seen[r.id] = 1; });

  // C3 — live vacancy counts (Adzuna India) → bubble size
  const counts = await pool(roles, 3, (r) => settle(T.svc({
    useCase: 'C3', name: U.C3.name, stage: U.C3.stage, kind: 'data', provider: 'Adzuna (India)', request: `jobs/in/search?what=${r.searchTerm}`,
    fn: async () => { const res = await svc.adzuna('search/1', { what: r.searchTerm, results_per_page: '1' }); return { count: res.count, mean: res.mean }; },
  }, ctx)));
  roles.forEach((r, i) => {
    const c = counts[i];
    if (c.ok) { r.marketCount = c.v.count; r.market = Math.max(1, marketBucket(c.v.count)); r.marketSource = 'adzuna'; r.adzunaMean = c.v.mean; }
    else { r.market = r.marketGuess; r.marketSource = 'model-estimate'; }
  });

  // C2 — embedding coverage: which taxonomy capabilities does the user's own wording cover? (best-match, see THRESH)
  const taxLabel = {};
  body.taxonomy.forEach((t) => { taxLabel[t.id] = t.label; });
  const taxIds = body.taxonomy.map((t) => t.id);
  const domain = Array.from(new Set(roles.flatMap((r) => r.domainSkills.map((d) => d.name))));
  let coverageOK = false;
  const covers = {}; // taxonomy id → { by, sim }
  const cov = await settle((async () => {
    const userTexts = caps.map((c) => c.label);
    const vecs = await T.emb(userTexts.concat(taxIds.map((id) => taxLabel[id]), domain), ctx, 'C2');
    const U1 = vecs.slice(0, userTexts.length);
    const X = vecs.slice(userTexts.length, userTexts.length + taxIds.length);
    const Dm = {}; domain.forEach((d, i) => { Dm[d] = vecs[userTexts.length + taxIds.length + i]; });
    caps.forEach((c, k) => {
      if (c.capId) covers[c.capId] = { by: c.label, sim: 1 };
      const sims = X.map((x, j) => ({ id: taxIds[j], s: cos(U1[k], x) })).sort((a, b) => b.s - a.s);
      sims.filter((x) => x.s >= THRESH && x.s >= sims[0].s - MARGIN).forEach((x) => {
        if (!covers[x.id] || covers[x.id].sim < x.s) covers[x.id] = { by: c.label, sim: Math.round(x.s * 100) / 100 };
      });
    });
    roles.forEach((r) => {
      r.aiCovered = r.needs.filter((id) => covers[id]);
      r.coverEvidence = {};
      r.aiCovered.forEach((id) => { r.coverEvidence[id] = covers[id]; });
      r.domainSkills.forEach((d) => {
        let b = 0; let by = null;
        U1.forEach((u, k) => { const s = cos(u, Dm[d.name]); if (s > b) { b = s; by = caps[k].label; } });
        if (b >= DOMAIN_THRESH) { d.partly = { by, sim: Math.round(b * 100) / 100 }; }
      });
    });
    coverageOK = true;
  })());
  if (!cov.ok) roles.forEach((r) => { r.aiCovered = r.needs.filter((id) => caps.some((c) => c.capId === id)); });

  // C4 — adjacency sentence per role (batched)
  const forC4 = roles.map((r) => ({ id: r.id, title: r.title, covered: r.aiCovered.map((id) => taxLabel[id]), missing: r.needs.filter((id) => !r.aiCovered.includes(id)).map((id) => taxLabel[id]) }));
  const lines = await settle(T.llm('C4', { roles: forC4, userCapabilities: caps.map((c) => c.label) }, ctx));
  if (lines.ok) lines.v.lines.forEach((l) => { const r = roles.find((x) => x.id === l.id); if (r) r.connectedText = l.text; });

  // D7 — similar roles via embeddings of title + upside
  const sim = await settle((async () => {
    const vecs = await T.emb(roles.map((r) => `${r.title}: ${r.upside}`), ctx, 'D7');
    roles.forEach((r, i) => { r.similar = roles.map((o, j) => ({ id: o.id, s: i === j ? -1 : cos(vecs[i], vecs[j]) })).sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.id); });
  })());
  if (!sim.ok) roles.forEach((r) => { r.similar = roles.filter((o) => o.id !== r.id && o.theme === r.theme).slice(0, 4).map((o) => o.id); });

  return { data: { themes: gen.themes, roles, coverage: coverageOK ? 'embeddings' : 'exact-match fallback', threshold: THRESH, covers }, calls: T.calls };
}

// ---------- Stage 04: report (D1 + D2 → D3) ----------
async function report(body, ctx) {
  const T = tracker();
  const role = body.role; const term = role.searchTerm || role.title;
  const ad = (endpoint, params, label) => settle(T.svc({ useCase: 'D1', name: `${U.D1.name} · ${label}`, stage: U.D1.stage, kind: 'data', provider: 'Adzuna (India)', request: `jobs/in/${endpoint}?what=${term}`, fn: () => svc.adzuna(endpoint, Object.assign({ what: term }, params)).then((v) => Object.assign({ _fetched: new Date().toISOString().slice(0, 10) }, v)) }, ctx));
  const q = [
    `${role.title} jobs India demand growth outlook 2026`,
    `${role.title} India salary qualifications skills required career change`,
    `${role.title} future of work AI automation impact challenges`,
  ];
  const [search, hist, top, geo, history, ...web] = await Promise.all([
    ad('search/1', { results_per_page: '20' }, 'vacancies'), ad('histogram', {}, 'salary histogram'), ad('top_companies', {}, 'top employers'),
    ad('geodata', { location0: 'India' }, 'regional split'), ad('history', { months: '12' }, 'salary history'),
    ...q.map((query) => settle(T.svc({ useCase: 'D2', name: U.D2.name, stage: U.D2.stage, kind: 'search', provider: 'Tavily', request: query, fn: () => svc.tavily(query, { max: 4 }) }, ctx))),
  ]);

  // D1 — turn raw Adzuna responses into report numbers
  // the date comes from the (cached) response, so a replay on another day builds the identical prompt
  const market = { source: 'Adzuna India · advertised job listings', date: (search.ok && search.v._fetched) || new Date().toISOString().slice(0, 10), ok: false };
  if (search.ok) {
    market.ok = true; market.count = search.v.count; market.mean = search.v.mean;
    market.sample = (search.v.results || []).slice(0, 6).map((j) => ({ title: j.title, company: j.company && j.company.display_name, location: j.location && j.location.display_name, url: j.redirect_url, created: j.created }));
  }
  // Pay band: Adzuna India's histogram buckets are 10 LPA wide (useless for a band), so use the
  // listings' own advertised ranges instead — midpoint per listing, junk (< 1 LPA or > 2 Cr) dropped,
  // middle 50% reported. Fewer than 4 real salaries → no number (the UI says "too few live salaries").
  if (search.ok) {
    const mids = (search.v.results || []).filter((j) => j.salary_min && String(j.salary_is_predicted) !== '1')
      .map((j) => (Number(j.salary_min) + Number(j.salary_max || j.salary_min)) / 2)
      .filter((v) => v >= 1e5 && v <= 2e7).sort((a, b) => a - b);
    market.paySamples = mids.length;
    if (mids.length >= 4) {
      const q = (p) => mids[Math.min(mids.length - 1, Math.floor(p * (mids.length - 1) + 0.5))];
      const lo = Math.max(1, Math.round(q(0.25) / 1e5)); const hi = Math.max(lo + 1, Math.round(q(0.75) / 1e5));
      market.payLPA = [lo, hi];
    }
  }
  if (hist.ok && hist.v.histogram) market.histogram = hist.v.histogram;
  if (top.ok && top.v.leaderboard) market.employers = top.v.leaderboard.slice(0, 5).map((e) => ({ name: e.canonical_name, count: e.count, avgSalary: e.average_salary }));
  if (geo.ok && geo.v.locations) market.regions = geo.v.locations.map((l) => ({ name: l.location && l.location.display_name, count: l.count })).filter((x) => x.name).sort((a, b) => b.count - a.count).slice(0, 6);
  if (history.ok && history.v.month) market.salaryHistory = Object.entries(history.v.month).sort().map(([m, v]) => ({ month: m, avg: Math.round(v) }));

  // D2 — numbered, de-duplicated sources
  const sources = [];
  const urls = new Set();
  web.forEach((w) => { if (w.ok) w.v.forEach((s) => { if (!urls.has(s.url)) { urls.add(s.url); sources.push(Object.assign({ id: `S${sources.length + 1}` }, s)); } }); });
  if (market.ok) sources.push({ id: `S${sources.length + 1}`, title: `Adzuna India — ${market.count} live listings for "${term}"`, url: `https://www.adzuna.in/search?q=${encodeURIComponent(term)}`, snippet: `Advertised vacancies: ${market.count}. Mean advertised salary: ₹${market.mean ? Math.round(market.mean / 1e5) : '?'} LPA.${market.payLPA ? ` Middle 50% of advertised salaries: ₹${market.payLPA[0]}–${market.payLPA[1]} LPA.` : ''}${market.employers ? ` Top advertisers: ${market.employers.map((e) => e.name).join(', ')}.` : ''}`, date: market.date, adzuna: true });

  if (!sources.length) {
    const err = new Error('No evidence could be retrieved (Tavily and Adzuna both unavailable) — report stays on the offline draft');
    err.calls = T.calls; throw err;
  }

  // D3 — RAG synthesis with per-claim citations
  const d = await T.llm('D3', {
    role: { title: role.title, upside: role.upside, tradeOff: role.tradeOff },
    user: body.user, market: { count: market.count, payLPA: market.payLPA, employers: market.employers, regions: market.regions },
    sources: sources.map((s) => ({ id: s.id, title: s.title, url: s.url, date: s.date, snippet: s.snippet })),
  }, ctx);
  return { data: { synthesis: d, market, sources }, calls: T.calls };
}

// ---------- Stage 04: research-partner chat (D5) ----------
const VERDICT_Q = /should i|is (?:it|this) (?:right|good|a good idea) for me|would i be good|tell me what to do|best (?:choice|option|fit) for me|which (?:one|role) should|am i suited/i;
async function chat(body, ctx) {
  const T = tracker();
  const isVerdict = VERDICT_Q.test(body.question);
  let sources = (body.sources || []).slice();
  if (!isVerdict) {
    const query = `${body.role.title} India: ${body.question}`;
    const r = await settle(T.svc({ useCase: 'D5', name: `${U.D5.name} · retrieval`, stage: U.D5.stage, kind: 'search', provider: 'Tavily', request: query, fn: () => svc.tavily(query, { max: 3 }) }, ctx));
    if (r.ok) {
      const known = new Set(sources.map((s) => s.url));
      r.v.forEach((s) => { if (!known.has(s.url)) sources.push(Object.assign({ id: `S${sources.length + 1}`, fresh: true }, s)); });
    }
  }
  const d = await T.llm('D5', {
    role: body.role.title, question: body.question, isVerdict, report: body.report, history: (body.history || []).slice(-6),
    sources: sources.map((s) => ({ id: s.id, title: s.title, snippet: String(s.snippet || '').slice(0, 500), date: s.date })),
  }, ctx);
  return { data: Object.assign({}, d, { sources }), calls: T.calls };
}

// ---------- Stage 05A: simulation media + reality (E3 → E2, YouTube → E1) ----------
async function simulation(body, ctx) {
  const T = tracker();
  const role = body.role;
  const reality = await T.llm('E3', { role: { title: role.title, upside: role.upside, tradeOff: role.tradeOff }, sources: (body.sources || []).slice(0, 8) }, ctx);
  let videos = [];
  const ytP = settle(T.svc({ useCase: 'E1', name: `${U.E1.name} · search`, stage: U.E1.stage, kind: 'data', provider: 'YouTube Data API', request: reality.videoQuery, fn: () => svc.youtube(reality.videoQuery) }, ctx));
  const yt = await ytP;
  if (yt.ok && yt.v.length) {
    const cur = await settle(T.llm('E1', { role: role.title, videos: yt.v.map((v) => ({ videoId: v.videoId, title: v.title, description: v.description, channel: v.channel })) }, ctx));
    const byId = {}; yt.v.forEach((v) => { byId[v.videoId] = v; });
    if (cur.ok) videos = cur.v.picks.map((p) => Object.assign({}, byId[p.videoId], p));
    else videos = yt.v.slice(0, 3).map((v) => Object.assign({ angle: 'ordinary day', why: 'Top search result (curation unavailable)', paraphrase: [] }, v));
  }
  // E2 images are generated afterwards, one request each (pipeline "image"), so the board appears without waiting.
  return { data: { reality, videos, videoQuery: reality.videoQuery, scenes: reality.photoQueries.map(scenePrompt) }, calls: T.calls };
}

// ---------- Stage 05A: one generated scene image (E2) ----------
const scenePrompt = (q) => `Candid documentary photograph, ${q}, India, realistic workplace, natural light, no text, no logos`;
async function image(body, ctx) {
  const T = tracker();
  const prompt = String(body.prompt || '').slice(0, 400);
  if (!prompt) throw new Error('no prompt');
  const v = svc.keyStatus().pexels && body.query
    ? Object.assign({ prompt }, (await T.svc({ useCase: 'E2', name: U.E2.name, stage: U.E2.stage, kind: 'data', provider: 'Pexels', request: body.query, fn: () => svc.pexels(body.query) }, ctx))[0])
    : await T.svc({ useCase: 'E2', name: U.E2.name, stage: U.E2.stage, kind: 'image', provider: 'Pollinations', request: prompt, fn: () => svc.imagine(prompt) }, ctx);
  return { data: v, calls: T.calls };
}

// ---------- Stage 05B: free resources for a step (F4) ----------
async function resources(body, ctx) {
  const T = tracker();
  const query = `free online course or guide ${body.topic} India beginner`;
  const res = await T.svc({ useCase: 'F4', name: U.F4.name, stage: U.F4.stage, kind: 'search', provider: 'Tavily', request: query, fn: () => svc.tavily(query, { max: 4, country: false }) }, ctx);
  return { data: res.slice(0, 3), calls: T.calls };
}

module.exports = { reflection, mapLabel, map, report, chat, simulation, image, resources, cos };
