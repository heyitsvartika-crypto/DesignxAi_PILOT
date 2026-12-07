// Registry of every AI use case in PIVOT (IDs match docs/AI_PIPELINE_PLAN.md §3).
// Each LLM use case = metadata + JSON schema + guardrail post-processor. The guardrails are code,
// not prompt wishes: they verify quotes, citations and constraints and record what they changed.
const { S } = require('./lib/schema');

const DIMS = ['creativity', 'field', 'rigor', 'negotiation', 'speed', 'ambiguity'];
const PRIORITIES = ['Income', 'Sustainability', 'Impact', 'Creativity', 'Stability'];

// ---------- guard helpers ----------
const norm = (s) => String(s || '').toLowerCase().replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9₹%' ]+/g, ' ').replace(/\s+/g, ' ').trim();
function quoteIn(quote, text) {
  const q = norm(quote); const t = norm(text);
  if (!q || q.length < 3) return false;
  if (t.includes(q)) return true;
  // tolerate a trimmed/ellipsised quote: accept if a 5-word window of it appears verbatim
  const w = q.split(' ');
  if (w.length < 5) return false;
  for (let i = 0; i + 5 <= w.length; i++) if (t.includes(w.slice(i, i + 5).join(' '))) return true;
  return false;
}
function sentenceWith(quote, text) {
  const sents = String(text).replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/);
  const q = norm(quote).split(' ').slice(0, 5).join(' ');
  return sents.find((s) => norm(s).includes(q)) || quote;
}
// Which exact phrase in the story the quote corresponds to (for highlighting).
function phraseIn(quote, text) {
  const t = String(text);
  const idx = t.toLowerCase().indexOf(String(quote).toLowerCase().trim());
  if (idx >= 0) return t.slice(idx, idx + String(quote).trim().length);
  const w = String(quote).trim().split(/\s+/).slice(0, 5).join(' ');
  const i2 = t.toLowerCase().indexOf(w.toLowerCase());
  return i2 >= 0 ? t.slice(i2, i2 + w.length) : null;
}
const VERDICT_RE = /\byou should (?:become|be|choose|pick|go for|switch|take|definitely)\b|\b(?:best|right|perfect) (?:choice|fit|career|option|role) for you\b|\bi (?:would )?recommend (?:you|that you) (?:become|choose|pursue)\b|\byou(?:'re| are) (?:perfect|ideal|made) for\b/i;

function citeFilter(items, validIds, label, guards) {
  if (!Array.isArray(items)) return [];
  const kept = [];
  let dropped = 0; let fixed = 0;
  items.forEach((it) => {
    const ids = (it.sourceIds || []).filter((id) => validIds.has(id));
    if (!ids.length) { dropped++; return; }
    if (ids.length !== (it.sourceIds || []).length) fixed++;
    kept.push(Object.assign({}, it, { sourceIds: ids }));
  });
  if (dropped) guards.push(`Citation check (${label}): dropped ${dropped} claim(s) with no valid source`);
  if (fixed) guards.push(`Citation check (${label}): removed invented source IDs from ${fixed} claim(s)`);
  return kept;
}

const cited = S.obj({ text: S.str(), sourceIds: S.arr(S.str()) });

// ---------- registry ----------
const U = {};
const def = (id, o) => { U[id] = Object.assign({ id }, o); };

// Stage 01 — Onboarding
def('A1', {
  name: 'Intent interpretation', stage: '01 Onboarding', technique: 'LLM structured extraction', level: 2, kind: 'llm', temperature: 0.2,
  schema: S.obj({
    chips: S.arr(S.obj({ dim: S.oneOf('context', 'clarity', 'urgency', 'priority', 'curiousRole', 'background'), value: S.str(), label: S.str(), because: S.str() }), 0, 8),
    readBack: S.str(),
  }),
  guard(d, v, guards) {
    const allowed = { context: ['choice', 'necessity'], clarity: ['exploring', 'comparing', 'validating'], urgency: ['high'], priority: PRIORITIES };
    const roleIds = new Set((v.roles || []).map((r) => r.id));
    let noQuote = 0; let badValue = 0;
    const seen = new Set();
    d.chips = (d.chips || []).filter((c) => {
      if (!quoteIn(c.because, v.story)) { noQuote++; return false; }
      if (allowed[c.dim] && !allowed[c.dim].includes(c.value)) { badValue++; return false; }
      if (c.dim === 'curiousRole' && !roleIds.has(c.value)) { badValue++; return false; }
      const k = c.dim === 'priority' ? c.dim + c.value : c.dim;
      if (seen.has(k)) return false;
      seen.add(k);
      c.because = phraseIn(c.because, v.story) || c.because;
      return true;
    });
    if (noQuote) guards.push(`Quote check: dropped ${noQuote} chip(s) whose "because" quote isn't in the user's text`);
    if (badValue) guards.push(`Value check: dropped ${badValue} chip(s) with values outside the allowed set`);
    return d;
  },
});
def('A2', {
  name: 'CV / LinkedIn parsing', stage: '01 Onboarding', technique: 'LLM structured extraction', level: 2, kind: 'llm', temperature: 0.1,
  schema: S.obj({ currentRole: S.str(), years: { type: 'number', min: 0, max: 60, nullable: true }, domain: S.str(), story: S.str(), projects: S.arr(S.obj({ title: S.str(), what: S.str() }), 0, 3) }),
});
def('A3', { name: 'Voice dictation', stage: '01–02', technique: 'Speech-to-text (browser Web Speech API)', level: 1, kind: 'browser' });
def('A4', { name: 'Starting mode', stage: '01 Onboarding', technique: 'Deliberately no AI — deterministic rules', level: 0, kind: 'none' });

// Stage 02 — Reflection
def('B1', {
  name: 'Capability extraction', stage: '02 Reflection', technique: 'LLM extraction + taxonomy mapping', level: 2, kind: 'llm', temperature: 0.2, version: 2,
  schema: S.obj({
    capabilities: S.arr(S.obj({ label: S.str(), capId: { type: 'string', nullable: true }, evidenceQuote: S.str(), why: S.str(), confidence: S.oneOf('Clear signal', 'Tentative') }, ['label', 'evidenceQuote', 'why', 'confidence']), 0, 7),
  }),
  guard(d, v, guards) {
    const ids = new Set((v.taxonomy || []).map((t) => t.id));
    let noQuote = 0; let badId = 0; let dup = 0;
    const seen = new Set();
    d.capabilities = (d.capabilities || []).filter((c) => {
      if (!quoteIn(c.evidenceQuote, v.story)) { noQuote++; return false; }
      if (c.capId && !ids.has(c.capId)) { badId++; c.capId = null; }
      const k = c.capId || norm(c.label);
      if (seen.has(k)) { dup++; return false; }
      seen.add(k);
      c.phrase = phraseIn(c.evidenceQuote, v.story) || c.evidenceQuote;
      c.evidence = sentenceWith(c.evidenceQuote, v.story);
      return true;
    });
    if (noQuote) guards.push(`Evidence check: dropped ${noQuote} capability chip(s) whose quote isn't in the story`);
    if (badId) guards.push(`Taxonomy check: ${badId} invented capability ID(s) reset — sent to embedding mapping (B3)`);
    if (dup) guards.push(`De-duplication: merged ${dup} repeated capability`);
    return d;
  },
});
def('B2', {
  name: 'Follow-up probes', stage: '02 Reflection', technique: 'LLM generation', level: 2, kind: 'llm', temperature: 0.5,
  schema: S.obj({ thin: S.bool(), questions: S.arr(S.str(), 0, 2) }),
});
def('B3', { name: 'Capability ↔ taxonomy mapping', stage: '02 Reflection', technique: 'Embeddings (cosine similarity)', level: 1, kind: 'embed' });
def('B4', { name: 'ESCO skill grounding', stage: '02 Reflection', technique: 'Public taxonomy lookup (ESCO API)', level: 1, kind: 'data' });

// Stage 03 — Bubble map
const toneArr = S.arr(S.num(0, 100), 6, 6);
def('C1', {
  name: 'Role universe generation', stage: '03 Bubble Map', technique: 'LLM candidate generation', level: 2, kind: 'llm', temperature: 0.6, version: 2,
  schema: S.obj({
    themes: S.arr(S.obj({ id: S.str(), label: S.str() }), 3, 3),
    roles: S.arr(S.obj({
      title: S.str(), theme: S.str(), searchTerm: S.str(), needs: S.arr(S.str(), 3, 7),
      domainSkills: S.arr(S.obj({ name: S.str(), effort: S.oneOf('S', 'M', 'L') }), 1, 3),
      tags: S.obj({ Income: S.num(1, 5), Sustainability: S.num(1, 5), Impact: S.num(1, 5), Creativity: S.num(1, 5), Stability: S.num(1, 5) }),
      aiResilience: S.num(1, 5), remote: S.num(0, 2), credential: S.oneOf('degree', 'mixed', 'portfolio'), tone: toneArr,
      upside: S.str(), tradeOff: S.str(), marketGuess: S.num(1, 5), payGuessLPA: S.arr(S.num(1, 300), 2, 2),
    }), 12, 15),
  }),
  guard(d, v, guards) {
    const ids = new Set((v.taxonomy || []).map((t) => t.id));
    const themeIds = new Set(d.themes.map((t) => t.id));
    let badNeed = 0; let notProfession = 0; let badTheme = 0;
    const skillish = /\b(skills?|literacy|management of|ability|knowledge|sector|industry|tasks?)\b/i;
    d.roles = d.roles.filter((r) => {
      if (skillish.test(r.title) && !/manager|analyst|designer|planner|lead|specialist|consultant|officer|strategist|scientist|engineer|director/i.test(r.title)) { notProfession++; return false; }
      return true;
    }).map((r) => {
      const before = r.needs.length;
      r.needs = r.needs.filter((n) => ids.has(n));
      badNeed += before - r.needs.length;
      if (!themeIds.has(r.theme)) { badTheme++; r.theme = d.themes[0].id; }
      return r;
    }).filter((r) => r.needs.length >= 2);
    if (notProfession) guards.push(`Rule 5 check: removed ${notProfession} bubble(s) that were skills/sectors, not professions`);
    if (badNeed) guards.push(`Taxonomy check: removed ${badNeed} invented capability ID(s) from role requirements`);
    if (badTheme) guards.push(`Theme check: re-assigned ${badTheme} role(s) with an unknown theme`);
    return d;
  },
});
def('C2', { name: 'Skill distance (ring placement)', stage: '03 Bubble Map', technique: 'Embeddings coverage → deterministic ring maths', level: 2, kind: 'embed' });
def('C3', { name: 'Market size (bubble size)', stage: '03 Bubble Map', technique: 'Live job-vacancy data (Adzuna India)', level: 0, kind: 'data' });
def('C4', {
  name: '"Connected via" adjacency lines', stage: '03 Bubble Map', technique: 'LLM explanation (batched)', level: 2, kind: 'llm', temperature: 0.3,
  schema: S.obj({ lines: S.arr(S.obj({ id: S.str(), text: S.str() }), 1, 20) }),
  guard(d, v, guards) {
    let fixed = 0;
    const byId = {};
    (v.roles || []).forEach((r) => { byId[r.id] = r; });
    d.lines = d.lines.filter((l) => byId[l.id]).map((l) => {
      const r = byId[l.id];
      const mentions = (r.covered || []).some((c) => norm(l.text).includes(norm(c).split(' ')[0]));
      if (VERDICT_RE.test(l.text) || (r.covered.length && !mentions)) { fixed++; return { id: l.id, text: `Shares ${r.covered.slice(0, 2).join(' and ').toLowerCase()} with what you already do.` }; }
      return l;
    });
    if (fixed) guards.push(`Grounding check: replaced ${fixed} line(s) that didn't name a shared capability or sounded like a verdict`);
    return d;
  },
});
def('C5', { name: 'Match Signal', stage: '03–04', technique: 'Transparent formula (45/30/25) over AI-derived inputs', level: 0, kind: 'none' });

// Stage 04 — Market report
def('D1', { name: 'Live market numbers', stage: '04 Market Report', technique: 'Live job data (Adzuna India: counts, salary histogram, employers, cities)', level: 0, kind: 'data' });
def('D2', { name: 'Evidence retrieval', stage: '04 Market Report', technique: 'Web search (Tavily)', level: 3, kind: 'search' });
def('D3', {
  name: 'Report synthesis (RAG)', stage: '04 Market Report', technique: 'Retrieval-augmented generation with per-claim citations', level: 3, kind: 'llm', temperature: 0.3, version: 2,
  schema: S.obj({
    overview: S.str(),
    drivers: S.arr(cited, 0, 4), uncertainties: S.arr(cited, 0, 3), bull: S.arr(cited, 0, 4), bear: S.arr(cited, 0, 4),
    credential: S.oneOf('degree', 'mixed', 'portfolio'), credentialNote: cited,
    growthPct5y: { type: 'number', min: -60, max: 300, nullable: true }, growthBasis: cited,
    scenarios: S.obj({ low: S.str(), central: S.str(), high: S.str() }),
    aiResilience: S.num(1, 5), aiNote: cited, pivotMonths: S.arr(S.num(1, 72), 2, 2),
    remoteNote: S.str(), questions: S.arr(S.str(), 3, 4),
    takeaways: S.obj({ forecast: S.str(), skills: S.str(), geography: S.str() }),
  }),
  guard(d, v, guards) {
    const ids = new Set((v.sources || []).map((s) => s.id));
    ['drivers', 'uncertainties', 'bull', 'bear'].forEach((k) => { d[k] = citeFilter(d[k], ids, k, guards); });
    ['credentialNote', 'growthBasis', 'aiNote'].forEach((k) => {
      const kept = citeFilter([d[k]], ids, k, guards);
      d[k] = kept[0] || { text: 'Insufficient evidence in the retrieved sources.', sourceIds: [], insufficient: true };
    });
    if (!d.growthBasis.sourceIds.length) { d.growthPct5y = null; guards.push('Forecast guard: no sourced basis for a growth figure → shown as "insufficient evidence", not a number'); }
    if (d.bull.length && !d.bear.length) { d.bear = [{ text: 'Insufficient evidence for the downsides in the retrieved sources — ask a practitioner what goes wrong.', sourceIds: [], insufficient: true }]; guards.push('Rule 8 guard: upside had no sourced downside → added an explicit "insufficient evidence" bear point'); }
    ['overview', 'remoteNote'].forEach((k) => { if (VERDICT_RE.test(d[k])) { d[k] = d[k].replace(VERDICT_RE, '(verdict removed)'); guards.push(`Verdict filter: removed directive language from ${k}`); } });
    return d;
  },
});
def('D4', { name: '5–10 year outlook', stage: '04 Market Report', technique: 'Deterministic curve from D3’s sourced growth figure + Adzuna pay data; scenario text from D3', level: 3, kind: 'none' });
def('D5', {
  name: 'Research-partner chat (RAG)', stage: '04 Market Report', technique: 'RAG chat over report + fresh web search', level: 1, kind: 'llm', temperature: 0.3,
  schema: S.obj({
    kind: S.oneOf('answer', 'insufficient', 'reflective'),
    paras: S.arr(cited, 1, 5),
    table: { type: 'array', items: S.arr(S.str()), nullable: true },
    followups: S.arr(S.str(), 0, 3),
    verify: S.str(),
  }, ['kind', 'paras', 'followups', 'verify']),
  guard(d, v, guards) {
    const ids = new Set((v.sources || []).map((s) => s.id));
    let uncited = 0;
    d.paras = d.paras.map((p) => {
      const sid = (p.sourceIds || []).filter((x) => ids.has(x));
      if ((p.sourceIds || []).length && !sid.length) uncited++;
      return Object.assign({}, p, { sourceIds: sid });
    });
    if (uncited) guards.push(`Citation check: ${uncited} paragraph(s) cited sources that don't exist — citations removed`);
    let verdict = 0;
    d.paras.forEach((p) => { if (VERDICT_RE.test(p.text)) { verdict++; p.text = 'I won’t make that call for you — it depends on what you’re willing to trade off. The report’s Bull and Bear cases are the place to weigh it.'; } });
    if (verdict) { d.kind = 'reflective'; guards.push(`Verdict filter: replaced ${verdict} directive sentence(s) ("you should…")`); }
    if (v.isVerdict && d.kind !== 'reflective') { d.kind = 'reflective'; guards.push('Verdict pre-check: question asked for a decision → answer framed as reflection'); }
    return d;
  },
});
def('D6', { name: 'Suggested questions', stage: '04 Market Report', technique: 'LLM generation (inside the D3 call)', level: 2, kind: 'none' });
def('D7', { name: 'Similar roles', stage: '04 Market Report', technique: 'Embeddings nearest neighbours', level: 2, kind: 'embed' });

// Stage 05A — Simulation
def('E1', {
  name: 'Day-in-the-life clip curation', stage: '05A Simulation', technique: 'YouTube search + LLM curation', level: 2, kind: 'llm', temperature: 0.3,
  schema: S.obj({ picks: S.arr(S.obj({ videoId: S.str(), angle: S.oneOf('highlight', 'ordinary day', 'hard part'), why: S.str(), paraphrase: S.arr(S.str(), 2, 3) }), 0, 3) }),
  guard(d, v, guards) {
    const ids = new Set((v.videos || []).map((x) => x.videoId));
    const n = d.picks.length;
    d.picks = d.picks.filter((p) => ids.has(p.videoId));
    if (d.picks.length < n) guards.push(`Grounding check: dropped ${n - d.picks.length} pick(s) that weren't in the search results`);
    return d;
  },
});
def('E2', { name: 'Scene images', stage: '05A Simulation', technique: 'Image generation (Pollinations · FLUX, free, no key) from AI-written scene descriptions', level: 2, kind: 'image' });
def('E3', {
  name: 'Role reality: deliverables + tone', stage: '05A Simulation', technique: 'LLM grounded in report sources', level: 2, kind: 'llm', temperature: 0.4,
  schema: S.obj({
    deliverables: S.arr(S.obj({ name: S.str(), what: S.str(), forWhom: S.str(), timeToMake: S.str() }), 4, 4),
    tone: S.arr(S.obj({ dim: S.oneOf(...DIMS), score: S.num(0, 100), reason: S.str() }), 6, 6),
    photoQueries: S.arr(S.str(), 3, 3),
    videoQuery: S.str(),
  }),
});
def('E4', { name: 'Tone & texture meters', stage: '05A Simulation', technique: 'LLM estimation (inside the E3 call)', level: 2, kind: 'none' });
def('E5', {
  name: 'Adaptive gut-check question', stage: '05A Simulation', technique: 'LLM scenario generation, adapts to earlier answers', level: 2, kind: 'llm', temperature: 0.7,
  schema: S.obj({
    text: S.str(), reason: { type: 'string', nullable: true },
    options: S.arr(S.obj({ t: S.str(), p: S.arr(S.obj({ dim: S.oneOf(...DIMS), score: S.num(0, 100) }), 1, 3) }), 3, 4),
  }, ['text', 'options']),
});
def('E6', {
  name: 'Honest gut-check feedback', stage: '05A Simulation', technique: 'Deterministic tone-gap scoring + LLM wording (non-sycophantic)', level: 2, kind: 'llm', temperature: 0.4,
  schema: S.obj({ headline: S.str(), frictions: S.arr(S.obj({ label: S.str(), text: S.str() }), 0, 4), stillWrong: S.str(), altsWhy: S.arr(S.obj({ id: S.str(), why: S.str() }), 0, 3) }),
  guard(d, v, guards) {
    if (VERDICT_RE.test(d.headline) || VERDICT_RE.test(d.stillWrong)) { d.headline = d.headline.replace(VERDICT_RE, '…'); guards.push('Verdict filter: removed directive language'); }
    if (!d.frictions.length && !d.stillWrong) { d.stillWrong = 'Even an aligned answer pattern hides trade-offs — ask a practitioner what they find hardest.'; guards.push('Anti-sycophancy guard: feedback had no friction at all → added one'); }
    const alt = new Set((v.alts || []).map((a) => a.id));
    d.altsWhy = d.altsWhy.filter((a) => alt.has(a.id));
    return d;
  },
});

// Stage 05B — Roadmap
const step = S.obj({ title: S.str(), tests: S.str(), hrs: S.num(0, 2000), costINR: S.num(0, 5000000), prereq: S.str(), caveat: S.str() });
def('F1', {
  name: 'Roadmap draft', stage: '05B Roadmap', technique: 'LLM planning (constraint-aware, JSON)', level: 3, kind: 'llm', temperature: 0.4, version: 2,
  schema: S.obj({
    phases: S.arr(S.obj({
      n: S.num(1, 4), title: S.str(), gain: S.str(), risk: S.str(),
      steps: S.arr(S.obj({ key: S.str(), title: S.str(), tests: S.str(), hrs: S.num(0, 2000), costINR: S.num(0, 5000000), prereq: S.str(), caveat: S.str(), alternatives: S.arr(step, 1, 2) }), 2, 3),
    }), 4, 4),
  }),
  guard(d, v, guards) {
    const locked = Array.isArray(v.locked) ? v.locked : [];
    let promise = 0;
    d.phases.forEach((ph, i) => {
      ph.n = i + 1;
      ph.steps.forEach((s, j) => {
        s.key = `p${i + 1}s${j + 1}`;
        if (/guarantee|assured|will get (?:a|the) job|land (?:a|the) job/i.test(`${s.title} ${s.tests}`)) { promise++; s.title = s.title.replace(/guarantee\w*|assured/ig, 'improve your chances of'); }
      });
    });
    if (promise) guards.push(`Outcome guard: removed ${promise} job-guarantee claim(s)`);
    if (locked.length) guards.push(`Lock guard: ${locked.length} locked step(s) were passed as fixed context and are restored from your lock store, never from this output`);
    return d;
  },
});
def('F2', { name: 'Constraint ripple', stage: '05B Roadmap', technique: 'Re-runs F1 for unlocked steps only (locks enforced in code)', level: 3, kind: 'none' });
def('F3', {
  name: 'Swap: new alternative step', stage: '05B Roadmap', technique: 'LLM generation', level: 2, kind: 'llm', temperature: 0.8,
  schema: S.obj({ alternative: step }),
});
def('F4', { name: 'Free resource links', stage: '05B Roadmap', technique: 'Web search (Tavily)', level: 2, kind: 'search' });
def('F5', {
  name: 'Mentor brief', stage: '05B Roadmap', technique: 'LLM summary (user notes quoted verbatim by code)', level: 3, kind: 'llm', temperature: 0.3,
  schema: S.obj({ summary: S.str(), strengths: S.arr(S.str(), 1, 5), openQuestions: S.arr(S.str(), 2, 5), askTheMentor: S.arr(S.str(), 2, 4) }),
});

module.exports = { U, DIMS, PRIORITIES, quoteIn, VERDICT_RE };
