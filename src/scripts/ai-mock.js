/*
 * PIVOT — mock AI layer (AGENTS.md rule 9: no live LLM).
 * One interface every stage calls. Everything is deterministic keyword / rule logic over
 * data.js plus the user's own state, so outputs really change with what the user does.
 *
 *   PIVOT_AI.suggestIntent(text)                → provisional intent chips (Stage 01)
 *   PIVOT_AI.extractCapabilities(story)         → capability chips + evidence (Stage 02)
 *   PIVOT_AI.probes(story)                      → follow-up questions when a story is thin
 *   PIVOT_AI.matchCapability(label)             → canonical capability for a user-typed label
 *   PIVOT_AI.scoreRole(role, state)             → ring, distance, gaps, Match Signal (Stage 03/04)
 *   PIVOT_AI.buildReport(roleId, state)         → full market report draft (Stage 04)
 *   PIVOT_AI.answer(roleId, question, state, ctx) → research-partner reply (Stage 04)
 *   PIVOT_AI.nextQuestion(roleId, answers)      → adaptive gut-check question (Stage 05A)
 *   PIVOT_AI.gutCheck(roleId, answers, sliders) → honest feedback + adjacent roles (Stage 05A)
 *   PIVOT_AI.draftRoadmap(roleId, state)        → constraint-aware 4-phase draft (Stage 05B)
 *   PIVOT_AI.drafting(ms)                       → simulated "AI is drafting" delay
 */
(function () {
  'use strict';
  const D = window.PIVOT_DATA;
  const CAPS = D.CAPS;

  // AI-generated roles replace D.professions; seeded roles stay reachable (old links, shortlist).
  const roleById = (id) => D.professions.find((p) => p.id === id) || (D.seedProfessions || []).find((p) => p.id === id);
  const firstRole = () => roleById('urban-planner') || D.professions[0];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const drafting = (ms) => new Promise((r) => setTimeout(r, ms || 700 + Math.random() * 600));

  // ------------------------------------------------------------------
  // Capability lexicon: keyword patterns → canonical capability + rationale
  // ------------------------------------------------------------------
  const LEX = {
    coord: { why: 'You described keeping several moving parts in sync', kw: ['coordinat\\w*', 'hand-?offs?', 'across (?:the )?(?:three |two |all )?(?:sites|departments|teams)', 'orchestrat\\w*', 'timetable', 'rosters?', 'logistics', 'set up the \\w+', 'end-to-end'] },
    facil: { why: 'You brought people with different interests to agreement', kw: ['get [^.]{0,60}? to agree', 'facilitat\\w*', 'workshops?', 'convinced', 'stakeholders?', 'site heads', 'trustees', 'union rep', 'consensus', 'weekly calls', 'brought (?:\\w+ )?together'] },
    process: { why: 'You changed how the work itself gets done', kw: ['redesign\\w*', 'streamlin\\w*', 'process(?:es)?', 'workflows?', 'bottlenecks?', 're-?plann\\w*', 'routing', 'changing processes', 'sops?'] },
    data: { why: 'You used numbers to understand or prove something', kw: ['analys\\w*', 'spreadsheet', 'dashboard', 'data', 'metrics?', 'a/b tests?', 'surveyed', 'kpis?', '\\d+\\s?%', 'measured'] },
    spatial: { why: 'You reasoned about places, layouts or movement through space', kw: ['floor plan', 'mapped', 'layout', 'crossing the city', 'routes?', 'routing', 'sites?', 'neighbourhoods?', 'geograph\\w*', 'beds'] },
    negot: { why: 'You bargained for terms that worked for both sides', kw: ['negotiat\\w*', 'contract terms', 'contracts?', 'vendors?', 'suppliers?', 'bargain\\w*'] },
    lead: { why: 'You took responsibility for other people’s work', kw: ['\\bled\\b', 'managed (?:a |the )?team', 'my team', 'the team', 'team of \\d+', 'shift leads', 'supervis\\w*', 'hired'] },
    research: { why: 'You investigated before deciding', kw: ['interview\\w*', 'research\\w*', 'synthesi\\w*', 'patterns', 'insights?', 'found that', 'root cause', 'wrote up what we learned', 'understand why'] },
    comms: { why: 'You shaped a message so others would act on it', kw: ['pitch\\w*', 'story', 'wrote', 'presented', 'guides?', 'positioning', 'explain\\w*', 'newsletter'] },
    empathy: { why: 'You paid close attention to how others experience something', kw: ['listen\\w*', 'worries', 'anxious', 'shoppers', 'customers?', 'patients?', 'parents', 'families', 'users?', 'understand why'] },
    budget: { why: 'You were accountable for money', kw: ['budget', '₹\\s?\\d+', 'crore', 'lakh', 'costs?', 'fund(?:ing)?', 'p&l', 'savings'] },
    pressure: { why: 'You kept going well when things went wrong', kw: ['pressure', 'surge', 'crisis', 'floods?', 'fire', 'urgent', 'in a week', '48 hours', 'overnight', 'calm', 'emergency', 'on the fly'] },
    policy: { why: 'You worked within rules, audits or regulation', kw: ['complian\\w*', 'audits?', 'regulat\\w*', 'nabh', 'polic(?:y|ies)', 'legal', 'permits?', 'approvals?'] },
    sustain: { why: 'You took environmental impact into account', kw: ['waste', 'sustainab\\w*', 'carbon', 'emissions?', 'climate', 'recycl\\w*', 'green'] },
    tools: { why: 'You built or used a tool to make work repeatable', kw: ['excel', 'built a', 'dashboard', 'sql', 'python', 'automat\\w*', 'software', 'gis', 'power bi', 'tableau'] },
    mentor: { why: 'You helped others get better at their work', kw: ['mentor\\w*', 'trained', 'coached', 'taught', 'teach\\w*', 'onboard\\w*'] },
  };
  Object.values(LEX).forEach((e) => { e.re = e.kw.map((k) => new RegExp(k, 'i')); });

  function sentences(text) {
    return String(text).replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean);
  }

  function extractCapabilities(story) {
    const sents = sentences(story);
    const found = [];
    Object.keys(LEX).forEach((capId) => {
      let hits = 0;
      let first = null;
      sents.forEach((s, si) => {
        LEX[capId].re.forEach((re) => {
          const m = s.match(re);
          if (m) {
            hits++;
            if (!first) first = { sentence: s, phrase: m[0], si };
          }
        });
      });
      if (hits) found.push({ capId, hits, first });
    });
    found.sort((a, b) => b.hits - a.hits || a.first.si - b.first.si);
    return found.slice(0, 7).map((f) => ({
      capId: f.capId,
      label: CAPS[f.capId],
      confidence: f.hits >= 2 ? 'Clear signal' : 'Tentative',
      evidence: f.first.sentence.length > 180 ? f.first.sentence.slice(0, 177) + '…' : f.first.sentence,
      phrase: f.first.phrase,
      why: LEX[f.capId].why,
    }));
  }

  function probes(story) {
    const t = ` ${String(story).toLowerCase()} `;
    const words = t.trim().split(/\s+/).filter(Boolean).length;
    const out = [];
    if (words < 25) out.push('Could you say a little more — what did you personally do, step by step?');
    if (!/\d|%|reduced|increased|dropped|grew|saved|cut |improv|faster|fewer/.test(t)) out.push('What changed because of what you did? A number, a reaction, anything you noticed.');
    if (!/team|stakeholder|vendor|client|parent|customer|union|boss|colleague|staff|leadership|trustee|patient/.test(t)) out.push('Who did you have to bring along, and how did you do it?');
    const we = (t.match(/\bwe\b/g) || []).length;
    const i = (t.match(/\bi\b/g) || []).length;
    if (we > i + 1) out.push('You mostly wrote "we" — what was your part specifically?');
    if (/\b(manager|head of|senior|director)\b/.test(t) && words < 40) out.push('We don’t infer skills from job titles — tell us about something you actually did in that role.');
    return out.slice(0, 2);
  }

  function matchCapability(label) {
    const l = String(label).toLowerCase();
    const direct = Object.keys(CAPS).find((k) => CAPS[k].toLowerCase() === l);
    if (direct) return direct;
    let best = null;
    let bestHits = 0;
    Object.keys(LEX).forEach((capId) => {
      const hits = LEX[capId].re.filter((re) => re.test(l)).length + (CAPS[capId].toLowerCase().split(/\W+/).some((w) => w.length > 4 && l.includes(w)) ? 1 : 0);
      if (hits > bestHits) { best = capId; bestHits = hits; }
    });
    return best;
  }

  // ------------------------------------------------------------------
  // Stage 01 — intent suggestions from free text
  // ------------------------------------------------------------------
  const INTENT_RULES = [
    { dim: 'context', value: 'necessity', label: 'Necessity-driven change', re: /laid off|layoffs?|let go|redundan\w*|restructur\w*|contract (?:ended|ending)|shrinking|downsiz\w*|closing down|automated away|lost my job/i },
    { dim: 'context', value: 'choice', label: 'Choice-driven change', re: /curious|bored|stuck|want (?:to|more)|explore|meaning|passion|always wanted|restless|itch/i },
    { dim: 'urgency', value: 'high', label: 'Time-sensitive', re: /asap|urgent|soon|within \d+ (?:months|weeks)|savings|notice period|bills|emi|quickly/i },
    { dim: 'clarity', value: 'exploring', label: 'Exploring openly', re: /no idea|not sure|don'?t know|lost|confused|anything/i },
    { dim: 'clarity', value: 'comparing', label: 'Comparing a few options', re: /between|a few options|torn|either .+ or|vs\.?|versus/i },
    { dim: 'priority', value: 'Income', label: 'Motivated by income', re: /salary|money|pay|earn|income|financial/i },
    { dim: 'priority', value: 'Sustainability', label: 'Motivated by sustainability', re: /climate|sustainab|environment|green|planet/i },
    { dim: 'priority', value: 'Impact', label: 'Motivated by impact', re: /impact|purpose|society|community|civic|cities|city|public good|meaning/i },
    { dim: 'priority', value: 'Creativity', label: 'Motivated by creativity', re: /creativ|design|make things|build things|invent/i },
    { dim: 'priority', value: 'Stability', label: 'Motivated by stability', re: /stabl|security|secure|predictable|family|steady/i },
  ];
  const DOMAINS = [
    { re: /operations|logistics|supply chain|warehouse|plant/i, label: 'Operations' },
    { re: /teach|school|education|students/i, label: 'Education' },
    { re: /marketing|brand|advertis/i, label: 'Marketing' },
    { re: /hospital|patient|nurs|clinic|health/i, label: 'Healthcare' },
    { re: /finance|bank|account|audit/i, label: 'Finance' },
    { re: /software|engineer|developer|\bit\b|tech/i, label: 'Technology' },
    { re: /\bhr\b|recruit|talent|people team/i, label: 'People / HR' },
  ];
  const ROLE_ALIASES = {
    'urban-planner': /urban plann|city plann|town plann|urban design/i,
    'service-designer': /service design|ux|user experience/i,
    'esg-analyst': /\besg\b|sustainability report/i,
    'ops-strategy': /consult/i,
    'climate-risk': /climate risk/i,
    'civic-tech-pm': /civic tech|product manag|govtech/i,
    'transit-strategist': /transit|transport|mobility/i,
    'circular-economy': /circular|recycl/i,
    'energy-transition': /energy|renewable|solar/i,
    'smart-city-pm': /smart cit/i,
    'urban-data-scientist': /data scien/i,
  };

  function suggestIntent(text) {
    const t = String(text || '');
    if (t.trim().length < 8) return [];
    const chips = [];
    INTENT_RULES.forEach((r) => {
      const m = t.match(r.re);
      if (m && !chips.some((c) => c.dim === r.dim && c.dim !== 'priority')) chips.push({ dim: r.dim, value: r.value, label: r.label, because: m[0] });
    });
    Object.keys(ROLE_ALIASES).forEach((id) => {
      const m = t.match(ROLE_ALIASES[id]);
      if (m) {
        chips.push({ dim: 'curiousRole', value: id, label: `Already curious about: ${roleById(id).title}`, because: m[0] });
        if (!chips.some((c) => c.dim === 'clarity')) chips.push({ dim: 'clarity', value: 'validating', label: 'Validating one role', because: m[0] });
      }
    });
    const dom = DOMAINS.find((d) => d.re.test(t));
    if (dom) chips.push({ dim: 'background', value: dom.label, label: `Background: ${dom.label}`, because: t.match(dom.re)[0] });
    return chips.slice(0, 7);
  }

  // Internal starting mode — never shown to the user as a label.
  function startingMode(intent) {
    if (intent.context === 'necessity' && intent.urgency === 'high') return 'transition-planner';
    if (intent.clarity === 'validating') return 'validator';
    if (intent.clarity === 'comparing') return 'direction-seeker';
    return 'explorer';
  }

  // ------------------------------------------------------------------
  // Stage 03/04 — role scoring against the user's confirmed capabilities
  // ------------------------------------------------------------------
  const EFFORT = { S: 1, M: 2, L: 3 };
  // distance = 1.5 × uncovered core capabilities + effort of domain skills. Ring cut-offs tuned on the 4 sample personas.
  const RING_MAX = { 1: 8, 2: 11.5, 3: 18 };
  const an = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');
  // lower-case only the first letter of a sentence fragment, and never an acronym (AMRUT, SEBI, EU…)
  const lc = (t) => (/^[A-Z][A-Z0-9]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

  function confirmedCaps(state) {
    return (state.capabilities || []).filter((c) => ['confirmed', 'edited', 'self'].includes(c.status));
  }

  function scoreRole(role, state) {
    const mine = confirmedCaps(state);
    const ids = new Set(mine.map((c) => c.capId).filter(Boolean));
    // C2: live maps carry embedding coverage (the user's own wording matched by meaning); exact ids still count.
    const aiCov = role.aiCovered ? new Set(role.aiCovered) : null;
    const has = (c) => ids.has(c) || (aiCov && aiCov.has(c));
    const covered = role.needs.filter(has);
    const missing = role.needs.filter((c) => !has(c));
    const domainEffort = role.domainSkills.reduce((s, d) => s + Math.max(0.5, EFFORT[d.effort] - (d.partly ? 1 : 0)), 0);
    const distance = missing.length * 1.5 + domainEffort;
    // assignRings() (below) sets a ring relative to the rest of this map; fixed cut-offs are only the fallback
    const ring = role._ring || (distance <= RING_MAX[1] ? 1 : distance <= RING_MAX[2] ? 2 : 3);

    const skill = Math.round(40 + 45 * (covered.length / role.needs.length) + 15 * (1 - Math.min(domainEffort, 9) / 9));
    const pri = (state.intent && state.intent.priorities && state.intent.priorities.length) ? state.intent.priorities : ['Impact', 'Income'];
    let asp = ((avg(pri.map((p) => role.tags[p] || 3)) - 1) / 4) * 100;
    const energy = state.energy || {};
    role.needs.forEach((c) => {
      if (energy[c] === 'more') asp += 6;
      if (energy[c] === 'less') asp -= 10;
    });
    asp = Math.round(clamp(asp, 5, 98));
    const geo = state.constraints && state.constraints.geo === 'global' ? [0.3, 0.7, 1][role.remote] : 1;
    const viab = Math.round((role.market / 5) * 40 + (role.aiResilience / 5) * 40 + geo * 20);
    const overall = Math.round(0.45 * skill + 0.3 * asp + 0.25 * viab);

    const labelFor = (capId) => {
      const own = mine.find((c) => c.capId === capId);
      if (own) return own.label;
      const ev = role.coverEvidence && role.coverEvidence[capId];
      return ev ? `${ev.by} (≈ ${CAPS[capId]})` : CAPS[capId];
    };
    return {
      ring, distance, ringF: role._ringF,
      newSkills: missing.length + role.domainSkills.length,
      covered: covered.map((c) => ({ capId: c, label: labelFor(c) })),
      missing: missing.map((c) => ({ capId: c, label: CAPS[c] })),
      reusePct: Math.round((100 * covered.length) / (role.needs.length + role.domainSkills.length)),
      match: { overall, skill, asp, viab },
      connectedVia: covered.map(labelFor),
      energyNotes: role.needs.filter((c) => energy[c] === 'less').map((c) => labelFor(c)),
    };
  }

  function band(n) {
    return n >= 72 ? 'Strong signal' : n >= 58 ? 'Moderate signal' : 'Stretch';
  }

  // ------------------------------------------------------------------
  // Stage 04 — report draft
  // ------------------------------------------------------------------
  function cite(label, extra) {
    return Object.assign({ label, source: D.meta.source, geo: D.meta.geography, date: D.meta.date, status: 'Illustrative', caveat: D.meta.caveat }, extra || {});
  }

  function paceFactor(hours) {
    return hours >= 40 ? 0.5 : hours >= 15 ? 0.75 : 1;
  }

  function buildReport(roleId, state) {
    const role = roleById(roleId) || firstRole();
    const s = scoreRole(role, state);
    const theme = D.themeContext[role.theme] || { drivers: ['No sourced drivers offline'], uncertainties: ['Market context needs the live report'], geo: { Bengaluru: 60, 'Mumbai MMR': 60, 'Delhi NCR': 60, 'Tier-2 cities': 30 } };
    const hours = (state.constraints && state.constraints.hours) || 8;
    const pf = paceFactor(hours);
    const pivot = [Math.max(2, Math.round(role.pivot[0] * pf)), Math.max(3, Math.round(role.pivot[1] * pf))];
    const viabN = s.match.viab;

    const kpis = [
      { label: 'Typical pay (India)', value: `₹${role.pay.in[0]}–${role.pay.in[1]} LPA`, sub: role.ai ? 'AI estimate — build the live report for real listings' : `Global benchmark $${role.pay.global[0]}–${role.pay.global[1]}k`,
        cite: role.ai ? cite('Pay · AI estimate', { status: 'Model estimate (C1)', source: 'Gemini role generation — not job data' }) : cite('Pay · mock job-board sample', { status: 'Reported', source: 'Mock sample of 400 job listings (prototype)' }) },
      { label: '5-yr demand growth', value: role.ai ? 'Needs live data' : `+${role.growth}%`, sub: role.ai ? 'no sourced figure offline' : 'openings 2026→2031, central scenario',
        cite: cite('Forecast · scenario', { status: 'Future scenario', caveat: 'A plausible scenario, not a prediction.' }) },
      { label: 'Viability & AI resilience', value: viabN >= 75 ? 'High' : viabN >= 60 ? 'Medium' : 'Low', sub: `AI resilience ${role.aiResilience}/5 · market ${D.marketLabels[role.market].toLowerCase()}`,
        cite: cite('Viability · composite') },
      { label: 'Typical pivot time', value: `${pivot[0]}–${pivot[1]} months`, sub: `at your ${hours} hrs/wk setting`,
        cite: cite('Pivot time · practitioner estimates', { status: 'Emerging' }) },
    ];

    const r = Math.pow(1 + role.growth / 100, 1 / 5) - 1;
    const demand = [];
    for (let i = 0; i < 10; i++) {
      const v = 100 * Math.pow(1 + r, i);
      demand.push({ x: 2026 + i, v: Math.round(v), lo: Math.round(v * (1 - 0.025 * i)), hi: Math.round(v * (1 + 0.03 * i)) });
    }
    const comp = [];
    for (let y = 1; y <= 10; y++) {
      const v = role.pay.in[0] + (role.pay.in[1] * 1.5 - role.pay.in[0]) * (1 - Math.exp(-y / 4)) / (1 - Math.exp(-10 / 4));
      comp.push({ x: y, v: Math.round(v * 10) / 10 });
    }

    const build = s.missing.map((m) => ({ name: m.label, effort: 'M', kind: 'capability' }))
      .concat(role.domainSkills.map((d) => ({ name: d.name, effort: d.effort, kind: 'domain' })));

    const geo = Object.assign({}, theme.geo);
    geo['Global / remote'] = [15, 45, 75][role.remote];

    const bull = [role.upside, role.ai ? (role.marketCount != null ? `${role.marketCount.toLocaleString('en-IN')} live listings in India right now (Adzuna)` : 'Market size is an AI estimate until the live report runs') : `+${role.growth}% projected openings over 5 years (scenario)`];
    if (role.credential === 'portfolio') bull.push('A portfolio can replace a formal degree here');
    else if (s.covered.length >= 3) bull.push(`You already bring ${s.covered.length} of the ${role.needs.length} core capabilities`);
    else bull.push(`${role.employers[0][0]} hire steadily`);
    const bear = [role.tradeOff];
    if (role.aiResilience <= 2) bear.push('Routine parts of the work are automating quickly');
    else bear.push((role.drivers ? role.uncertainties : theme.uncertainties)[0]);
    if (role.pay.in[0] < 14) bear.push('Entry pay may sit below a mid-career operations salary for 1–3 years');
    else if (role.credential === 'degree') bear.push('Degree expectations can slow entry for career-changers');
    else bear.push(`${s.newSkills} new skills to build before you’re competitive`);

    // D7: live maps carry embedding nearest-neighbours; seeded roles use tone distance.
    const similar = role.similar && role.similar.length ? role.similar.map(roleById).filter(Boolean).map((p) => ({ role: p, score: scoreRole(p, state) })) : D.professions.filter((p) => p.id !== role.id).map((p) => ({
      p, d: Math.sqrt(p.tone.reduce((acc, v, i) => acc + Math.pow(v - role.tone[i], 2), 0)) - (p.theme === role.theme ? 25 : 0),
    })).sort((a, b) => a.d - b.d).slice(0, 4).map((x) => ({ role: x.p, score: scoreRole(x.p, state) }));

    return {
      role, score: s, kpis, demand, comp,
      drivers: role.drivers || theme.drivers,
      uncertainties: role.uncertainties || theme.uncertainties,
      bring: s.covered, build, geo,
      remoteNote: ['Mostly on-site: field visits and in-person meetings', 'Hybrid is common: 2–3 office days', 'Remote-friendly: many fully remote roles'][role.remote],
      bull, bear, employers: role.employers,
      credential: role.credential, credentialNote: role.credentialNote,
      similar, pivot,
      takeaways: {
        overview: `${role.title} reuses about ${s.reusePct}% of what you bring, with ${s.newSkills} new skills to build.`,
        forecast: `Demand grows in the central scenario, but ${lc((role.uncertainties || theme.uncertainties)[0])}.`,
        skills: s.covered.length ? `Your strongest bridge is ${s.covered[0].label.toLowerCase()}.` : 'Few of your confirmed capabilities map directly — this is a deep pivot.',
        geography: `Demand is concentrated in ${Object.entries(geo).sort((a, b) => b[1] - a[1])[0][0]}.`,
      },
      cites: {
        geo: cite('Geography · listing share', { status: 'Reported' }),
        employers: cite('Employer mix · mock sample', { status: 'Reported' }),
        forecast: cite('Forecast · scenario model', { status: 'Future scenario', caveat: 'A plausible scenario, not a prediction. Shaded band shows the range.' }),
      },
    };
  }

  // ------------------------------------------------------------------
  // Stage 04 — research partner (curated intent matching)
  // ------------------------------------------------------------------
  const INTENTS = [
    { id: 'verdict', re: /should i|is (?:it|this) (?:right|good|a good idea) for me|would i be good|tell me what to do|best (?:choice|option|fit) for me|which (?:one|role) should|am i suited/i },
    { id: 'pay', re: /pay|salar|earn|money|ctc|lpa|income|compensat|package/i },
    { id: 'growth', re: /future|growth|demand|outlook|next (?:5|10|five|ten)|forecast|trend|grow|jobs available|openings/i },
    { id: 'ai', re: /\bai\b|automat|chatgpt|replace|robots?|genai/i },
    { id: 'skills', re: /skill|learn|gap|study|course|need to know|what do i need/i },
    { id: 'time', re: /how long|how much time|months|years|quick|fast|timeline/i },
    { id: 'credential', re: /degree|m\.?\s?plan|master|certif|qualif|credential|mba|phd|diploma/i },
    { id: 'location', re: /where|which cit|cities|bengaluru|bangalore|mumbai|delhi|ncr|remote|relocat|tier|abroad|global/i },
    { id: 'day', re: /typical day|day[- ]to[- ]day|daily|what do (?:they|you) (?:actually )?do|routine|actually do|a day/i },
    { id: 'risk', re: /risk|downside|worst|go wrong|bad|hard|challeng|bear case|cons\b/i },
    { id: 'start', re: /start|first step|begin|entry|break in|get in|how do i|where do i/i },
    { id: 'age', re: /\bage\b|too old|too late|\b4\d\b|mid-?career|at my stage/i },
    { id: 'balance', re: /hours|work.?life|stress|travel|balance|weekends?|burnout/i },
    { id: 'employers', re: /compan|employers?|who hires|hiring|firms|organisations|organizations/i },
  ];

  function detectOtherRole(q, currentId) {
    const ql = q.toLowerCase();
    let hit = null;
    D.professions.forEach((p) => {
      if (p.id === currentId) return;
      const alias = ROLE_ALIASES[p.id];
      if (ql.includes(p.title.toLowerCase()) || (alias && alias.test(q))) hit = hit || p;
    });
    return hit;
  }

  function answer(roleId, question, state, ctx) {
    ctx = ctx || {};
    const rep = buildReport(roleId, state);
    const role = rep.role;
    const q = String(question || '').trim();
    const c = state.constraints || { hours: 8, budget: 'low-cost', geo: 'india-metro' };
    const caps = rep.bring.map((b) => b.label);
    const verify = 'Worth checking with a practitioner before you rely on it.';
    const out = { paras: [], cites: [], followups: [], kind: 'answer' };

    const other = detectOtherRole(q, role.id);
    let intents = INTENTS.filter((i) => i.re.test(q)).map((i) => i.id);
    if (intents.includes('verdict')) intents = ['verdict'];
    // Short follow-ups ("what about globally?", "and in Mumbai?") continue the previous topic with a new modifier.
    const followUp = /^(?:what|how) about\b|^and\b|^in\b|^for\b|^what if\b/i.test(q) && q.split(/\s+/).length <= 7;
    if (followUp && ctx.lastIntent && ctx.lastIntent !== 'compare' && !other) {
      intents = [ctx.lastIntent];
      out.paras.push(`Following on from your last question:`);
    }

    if (other) {
      const o = buildReport(other.id, state);
      out.paras.push(`<strong>${role.title} vs ${other.title}</strong> — side by side, from the two report drafts:`);
      out.table = [
        ['', role.title, other.title],
        ['Pay (India)', rep.kpis[0].value, o.kpis[0].value],
        ['5-yr growth', rep.kpis[1].value, o.kpis[1].value],
        ['New skills for you', String(rep.score.newSkills), String(o.score.newSkills)],
        ['Match Signal (AI est.)', String(rep.score.match.overall), String(o.score.match.overall)],
        ['Main trade-off', role.tradeOff, other.tradeOff],
      ];
      out.paras.push(`Neither column is a recommendation — the question is which trade-off you'd rather live with. ${verify}`);
      out.cites.push(rep.kpis[0].cite, o.kpis[0].cite);
      out.followups = [`What does a day look like as a ${other.title}?`, `How long would ${other.title} take me?`];
      out.lastIntent = 'compare';
      out.compareRole = other.id;
      return out;
    }

    if (!intents.length) {
      out.kind = 'insufficient';
      out.paras.push(`I don't have enough evidence in this report to answer that reliably, and I'd rather not guess.`);
      out.paras.push(`Here's what I can speak to with sources: pay, growth outlook, AI exposure, skill gaps, time to pivot, credentials, locations, risks and how to start.`);
      out.followups = ['What does it pay?', 'What could go wrong?', 'How do I start?'];
      return out;
    }

    intents.slice(0, 2).forEach((id) => {
      switch (id) {
        case 'verdict':
          out.kind = 'reflective';
          out.paras.push(`I can't tell you whether to become ${an(role.title)} ${role.title} — that's your call, and it should be. What I can do is lay out the trade-offs to weigh:`);
          out.list = [`<strong>For:</strong> ${rep.bull[0]}.`, `<strong>Against:</strong> ${rep.bear[0]}.`, `<strong>Your bridge:</strong> ${caps.length ? caps.slice(0, 2).join(' and ') : 'few direct overlaps yet'}.`, `<strong>The gap:</strong> ${rep.score.newSkills} new skills, roughly ${rep.pivot[0]}–${rep.pivot[1]} months at ${c.hours} hrs/wk.`];
          out.paras.push(`Two questions that might help more than a verdict: which of the risks above would you regret <em>not</em> testing? And what's the cheapest way to test it in the next 4 weeks?`);
          out.followups = ['What could go wrong?', 'How do I start?'];
          break;
        case 'pay': {
          const wantsGlobal = /global|abroad|remote|us\b|usa|europe|uk\b|dollar/i.test(q) || c.geo === 'global';
          if (wantsGlobal) out.paras.push(`Globally, ${role.title}s are typically benchmarked at <strong>$${role.pay.global[0]}–${role.pay.global[1]}k</strong> a year. Remote access is ${['limited — most posts are on-site', 'partial — hybrid is more common than fully remote', 'realistic — many posts are remote-friendly'][role.remote]}.`);
          out.paras.push(`In India Metro, typical pay is <strong>₹${role.pay.in[0]}–${role.pay.in[1]} LPA</strong>; the low end is what career-changers usually enter at.`);
          if (/dip|drop|cut|less|lower|current|lose/i.test(q) || role.pay.in[0] < 14) out.paras.push(`Honest caveat: if you currently earn above ₹${role.pay.in[0] + 4} LPA, expect a 1–3 year dip before you catch up. A bridge role (Phase 4 of the roadmap) can soften that.`);
          out.cites.push(rep.kpis[0].cite);
          out.followups.push('Does it pay more in some cities?');
          break;
        }
        case 'growth':
          out.paras.push(`The central scenario shows <strong>+${role.growth}%</strong> more openings by 2031, driven mainly by ${lc(rep.drivers[0])}.`);
          out.paras.push(`Counter-signal: ${lc(rep.uncertainties[0])}. Treat this as a plausible scenario, not a prediction.`);
          out.cites.push(rep.kpis[1].cite);
          out.followups.push('Is AI a threat to this role?');
          break;
        case 'ai':
          out.paras.push(`AI resilience is rated <strong>${role.aiResilience}/5</strong> in this draft. ${role.aiResilience >= 4 ? 'The judgement-heavy core — negotiating, site context, accountability — is hard to automate.' : role.aiResilience === 3 ? 'Analysis and drafting are being sped up by AI, while client and stakeholder work stays human.' : 'The routine reporting part of this role is automating quickly; the defensible part is interpretation and advice.'}`);
          out.paras.push(`Automating a task isn't the same as eliminating a role — but the entry-level mix of work is likely to change.`);
          out.cites.push(cite('AI exposure · task-level estimate', { status: 'Emerging' }));
          break;
        case 'skills':
          out.paras.push(`From your confirmed profile you already bring <strong>${caps.length ? caps.join(', ') : 'none of the core capabilities yet'}</strong>.`);
          out.paras.push(`To build: ${rep.build.slice(0, 4).map((b) => `${b.name} (${b.effort === 'L' ? 'large' : b.effort === 'M' ? 'medium' : 'small'} effort)`).join(', ')}${rep.build.length > 4 ? `, plus ${rep.build.length - 4} more` : ''}.`);
          out.followups.push('How long would that take me?');
          break;
        case 'time':
          out.paras.push(`At your current setting of <strong>${c.hours} hrs/week</strong>, a typical pivot takes about <strong>${rep.pivot[0]}–${rep.pivot[1]} months</strong>.`);
          out.paras.push(c.hours < 15 ? `Moving to 15 hrs/week would bring that to roughly ${Math.round(role.pivot[0] * 0.75)}–${Math.round(role.pivot[1] * 0.75)} months. You can try this live on the Roadmap.` : `That assumes steady weekly time; most people lose a few weeks to work peaks.`);
          out.cites.push(rep.kpis[3].cite);
          break;
        case 'credential':
          out.paras.push(`Credential sensitivity: <strong>${{ degree: 'degree often required', mixed: 'mixed — helps but not always required', portfolio: 'portfolio can replace a degree' }[role.credential]}</strong>. ${role.credentialNote}`);
          if (c.budget === 'low-cost' && role.credential === 'degree') out.paras.push(`With your low-cost route selected, the roadmap leans on bridge roles and portfolio work — but some public posts will stay closed without the degree.`);
          out.cites.push(cite('Credential · listing requirements', { status: 'Reported' }));
          break;
        case 'location': {
          const top = Object.entries(rep.geo).sort((a, b) => b[1] - a[1]);
          out.paras.push(`Demand is highest in <strong>${top[0][0]}</strong> and <strong>${top[1][0]}</strong>; ${top[top.length - 1][0]} is thinnest.`);
          out.paras.push(rep.remoteNote + '.');
          out.cites.push(rep.cites.geo);
          break;
        }
        case 'day':
          out.paras.push(`A typical week mixes ${role.tone[1] > 50 ? 'site visits and in-person meetings' : 'desk-based analysis and calls'}, ${role.tone[3] > 65 ? 'a lot of negotiation between groups who want different things' : 'some stakeholder updates'}, and ${role.tone[4] < 35 ? 'long waits before you see results' : 'fairly quick feedback on your work'}.`);
          out.paras.push(`The Simulation board shows this more honestly than I can — including the mundane parts.`);
          out.followups.push('What could go wrong?');
          out.showSimulation = true;
          break;
        case 'risk':
          out.paras.push(`The bear case, in short:`);
          out.list = rep.bear.slice();
          out.paras.push(`On the other side: ${lc(rep.bull[0])}. ${verify}`);
          break;
        case 'start':
          out.paras.push(`A low-risk first step: talk to 3 practising ${role.title}s in the next 4 weeks and ask what they wish they'd known. It costs ≈ ₹0 and tests whether the reality matches your picture.`);
          out.paras.push(`After that, the draft roadmap sequences the ${rep.score.newSkills} skill gaps around your ${c.hours} hrs/week.`);
          out.followups.push('What skills would I need?');
          break;
        case 'age':
          out.paras.push(`Mid-career entrants are common in ${role.title} work, especially where ${caps[0] ? caps[0].toLowerCase() : 'delivery experience'} matters. Your track record is an asset for senior-facing parts of the job.`);
          out.paras.push(`The honest friction is usually pay and title reset, not age itself. ${verify}`);
          break;
        case 'balance':
          out.paras.push(`Workload texture: ${lc(role.tradeOff)}. ${role.tone[1] > 50 ? 'Fieldwork means some long or irregular days.' : 'Mostly regular office hours, with peaks around deadlines.'}`);
          break;
        case 'employers':
          out.paras.push(`Hiring mix in this draft: ${role.employers.map((e) => `${e[0]} (~${e[1]}%)`).join(', ')}.`);
          out.cites.push(rep.cites.employers);
          break;
        default:
      }
      out.lastIntent = id;
    });
    if (out.kind === 'answer' && !out.paras.some((p) => p.includes('practitioner'))) out.paras.push(verify);
    out.followups = Array.from(new Set(out.followups)).slice(0, 3);
    return out;
  }

  function quickAsks(roleId, state) {
    const role = roleById(roleId);
    const qs = ['What does it pay?', 'What could go wrong?'];
    const c = state.constraints || {};
    if (role.credential === 'degree') qs.push('Do I need a degree?');
    else qs.push('What skills would I need?');
    if (c.hours <= 8) qs.push('How long at 8 hrs a week?');
    else if (role.aiResilience <= 3) qs.push('Is AI a threat to this role?');
    else qs.push('Where are the jobs?');
    return qs;
  }

  // ------------------------------------------------------------------
  // Stage 05A — gut-check quiz (adaptive third question) + honest feedback
  // ------------------------------------------------------------------
  const DIMS = D.toneDims.map((d) => d.id);
  const THEME_Q = {
    urban: [
      { id: 'u1', text: 'A ward-level plan you spent 4 months on is stuck: the approval committee has postponed it twice. What do you do this week?', opts: [
        { t: 'Request a meeting with the committee secretary and map who is blocking it', p: { negotiation: 85, ambiguity: 70 } },
        { t: 'Park it and move on — approvals are out of my hands', p: { negotiation: 25, speed: 65 } },
        { t: 'Use the wait to strengthen the evidence with new survey data', p: { rigor: 80, speed: 25 } }] },
      { id: 'u2', text: 'Your week has two days of site walks in 36°C heat and resident meetings in the evenings. How does that land?', opts: [
        { t: 'Energising — I’d rather be out in the city than at a desk', p: { field: 85, negotiation: 65 } },
        { t: 'Fine now and then, but most weeks I’d want to be at a desk', p: { field: 35 } },
        { t: 'Draining — I’d look for a desk-based version of this role', p: { field: 10 } }] },
    ],
    strategy: [
      { id: 's1', text: 'A client changes the brief two days before the steering committee. What’s your move?', opts: [
        { t: 'Re-scope fast and reframe the story for the meeting', p: { speed: 80, ambiguity: 80, creativity: 65 } },
        { t: 'Hold the original scope until the change is formally agreed', p: { ambiguity: 25, negotiation: 70 } },
        { t: 'Ask for a week to rebuild the analysis properly', p: { rigor: 80, speed: 30 } }] },
      { id: 's2', text: 'Most of your week is workshops with people who disagree. You…', opts: [
        { t: 'Enjoy steering the room to a decision', p: { negotiation: 85, field: 45 } },
        { t: 'Prefer to prepare the analysis and let someone else facilitate', p: { negotiation: 30, rigor: 75 } },
        { t: 'Like it in small doses, then need deep-work time', p: { negotiation: 55 } }] },
    ],
    climate: [
      { id: 'c1', text: 'A supplier’s emissions data is incomplete and the disclosure deadline is in 10 days.', opts: [
        { t: 'Use a documented estimate and flag the gap clearly', p: { rigor: 65, ambiguity: 70, speed: 70 } },
        { t: 'Escalate and refuse to file until the data is real', p: { rigor: 90, ambiguity: 20 } },
        { t: 'Visit the supplier and work through the data with them', p: { field: 75, negotiation: 75 } }] },
      { id: 'c2', text: 'Your results show up as a slow decline in emissions over 3–5 years. How does that feel?', opts: [
        { t: 'Motivating — long horizons are worth it', p: { speed: 15 } },
        { t: 'OK, as long as there are visible wins each quarter', p: { speed: 55 } },
        { t: 'Frustrating — I like to see the effect of my work within weeks', p: { speed: 90 } }] },
    ],
  };
  const PROBES = {
    creativity: { id: 'p-creativity', text: 'Your manager hands you a proven template that works “well enough”. You…', opts: [
      { t: 'Use it — it’s proven', p: { creativity: 20 } }, { t: 'Use it, but improve one part', p: { creativity: 55 } }, { t: 'Propose a fresh approach', p: { creativity: 90 } }] },
    field: { id: 'p-field', text: 'You can choose how to spend next month. You pick…', opts: [
      { t: 'Mostly visiting sites and people', p: { field: 85 } }, { t: 'A mix of both', p: { field: 50 } }, { t: 'Desk research and modelling', p: { field: 15 } }] },
    rigor: { id: 'p-rigor', text: 'A senior colleague’s gut call contradicts your data. You…', opts: [
      { t: 'Go with the data and show your working', p: { rigor: 90 } }, { t: 'Combine both and test cheaply', p: { rigor: 60, ambiguity: 60 } }, { t: 'Trust their experience', p: { rigor: 25 } }] },
    negotiation: { id: 'p-negotiation', text: 'Two departments want opposite outcomes from your project. You…', opts: [
      { t: 'Bring both into one room and broker a deal', p: { negotiation: 90 } }, { t: 'Escalate to leadership to decide', p: { negotiation: 30 } }, { t: 'Draft a compromise on paper, then share it', p: { negotiation: 55, rigor: 65 } }] },
    speed: { id: 'p-speed', text: 'Your best work this year won’t show results until 2029. How do you feel?', opts: [
      { t: 'Fine — I play the long game', p: { speed: 15 } }, { t: 'OK if there are milestones on the way', p: { speed: 50 } }, { t: 'I’d find that really hard', p: { speed: 90 } }] },
    ambiguity: { id: 'p-ambiguity', text: 'Your whole brief is one line: “make the district more liveable”. You…', opts: [
      { t: 'Love it — I’ll define the problem myself', p: { ambiguity: 90, creativity: 75 } }, { t: 'Ask for clearer goals before starting', p: { ambiguity: 25 } }, { t: 'Start with research to narrow it down', p: { ambiguity: 60, rigor: 70 } }] },
  };
  const ALL_Q = {};
  Object.values(THEME_Q).forEach((qs) => qs.forEach((q) => { ALL_Q[q.id] = q; }));
  Object.values(PROBES).forEach((q) => { ALL_Q[q.id] = q; });

  function prefsFromAnswers(answers) {
    const acc = {};
    (answers || []).forEach((a) => {
      // live (E5) answers carry their own tone vector; curated answers look theirs up
      const q = ALL_Q[a.qid];
      const p = a.p || (q && q.opts[a.opt] && q.opts[a.opt].p);
      if (!p) return;
      Object.keys(p).forEach((d) => { (acc[d] = acc[d] || []).push(p[d]); });
    });
    const out = {};
    Object.keys(acc).forEach((d) => { out[d] = Math.round(avg(acc[d])); });
    return { prefs: out, raw: acc };
  }

  function nextQuestion(roleId, answers) {
    const role = roleById(roleId);
    const base = THEME_Q[role.theme] || THEME_Q.strategy;
    if (answers.length < 2) return { q: base[answers.length], reason: null };
    const { prefs } = prefsFromAnswers(answers);
    let best = null;
    let bestScore = -1;
    DIMS.forEach((d, i) => {
      const known = prefs[d] != null;
      const score = known ? Math.abs(role.tone[i] - prefs[d]) : Math.abs(role.tone[i] - 50) + 20;
      if (score > bestScore) { bestScore = score; best = { d, i, known }; }
    });
    const label = D.toneDims[best.i].label;
    return {
      q: PROBES[best.d],
      reason: best.known
        ? `Asked because your answers so far suggest a gap on “${label}” — this checks it before we draw conclusions.`
        : `Asked because this role is unusually ${role.tone[best.i] >= 50 ? 'high' : 'low'} on “${label}” and you haven’t told us about it yet.`,
    };
  }

  const FRICTION = {
    creativity: ['The work asks for more invention than you said you enjoy.', 'You may find the work more methodical than you’d like.'],
    field: ['There’s more time on-site and outdoors than you’d like.', 'It’s more desk-bound than you seem to want.'],
    rigor: ['The work is more model- and evidence-heavy than you prefer.', 'Decisions are more judgement-led than data-led.'],
    negotiation: ['You’d spend more of your time negotiating than you said suits you.', 'There’s less people-wrangling than you seem to enjoy.'],
    speed: ['The pace and feedback loop are faster than you prefer.', 'Results take far longer to show than you’d like — often years.'],
    ambiguity: ['Briefs are vaguer and shift more than you’re comfortable with.', 'The work is more structured than you seem to want.'],
  };

  function gutCheck(roleId, answers, sliders) {
    const role = roleById(roleId);
    const { prefs, raw } = prefsFromAnswers(answers);
    const merged = Object.assign({}, prefs);
    Object.keys(sliders || {}).forEach((d) => { merged[d] = sliders[d]; });
    const gaps = [];
    DIMS.forEach((d, i) => {
      if (merged[d] == null) return;
      const g = role.tone[i] - merged[d];
      gaps.push({ d, i, g, label: D.toneDims[i].label });
    });
    const frictions = gaps.filter((x) => Math.abs(x.g) >= 30).sort((a, b) => Math.abs(b.g) - Math.abs(a.g))
      .map((x) => ({ dim: x.d, label: x.label, text: FRICTION[x.d][x.g > 0 ? 0 : 1], size: Math.abs(x.g) }));
    const inconsistent = Object.keys(raw).filter((d) => raw[d].length > 1 && Math.max(...raw[d]) - Math.min(...raw[d]) >= 50)
      .map((d) => D.toneDims[DIMS.indexOf(d)].label);

    const knownDims = DIMS.filter((d) => merged[d] != null);
    const alts = D.professions.filter((p) => p.id !== role.id).map((p) => {
      const dist = Math.sqrt(avg(knownDims.map((d) => Math.pow(p.tone[DIMS.indexOf(d)] - merged[d], 2))));
      const better = knownDims.filter((d) => {
        const i = DIMS.indexOf(d);
        return Math.abs(p.tone[i] - merged[d]) + 15 < Math.abs(role.tone[i] - merged[d]);
      }).map((d) => D.toneDims[DIMS.indexOf(d)].label.toLowerCase());
      return { role: p, dist, better };
    }).sort((a, b) => a.dist - b.dist).slice(0, 3);

    let type;
    let headline;
    if (!frictions.length) { type = 'aligned'; headline = 'Your answers line up with the day-to-day texture of this role.'; }
    else if (frictions.length === 1) { type = 'mixed'; headline = 'Mostly aligned, with one friction point worth weighing.'; }
    else { type = 'friction'; headline = `Honest friction: ${frictions.length} parts of this role’s daily reality pull against your answers.`; }

    return {
      type, headline, frictions, inconsistent, prefs: merged,
      stillWrong: role.tradeOff,
      alts: (type === 'aligned' ? alts.slice(0, 2) : alts).map((a) => ({
        id: a.role.id, title: a.role.title,
        why: a.better.length ? `closer on ${a.better.slice(0, 2).join(' and ')}` : 'similar overall texture',
      })),
    };
  }

  // ------------------------------------------------------------------
  // Stage 05B — constraint-aware roadmap draft
  // ------------------------------------------------------------------
  const THEME_TASK = {
    urban: { audit: 'a walkability audit of one street near you', project: 'a ward-level improvement proposal (map, problem, 3 options)', community: 'a city chapter of a planning association', hearing: 'one public hearing or ward-committee meeting' },
    strategy: { audit: 'a process map of one service you use every week', project: 'an end-to-end redesign case study of a real service', community: 'a local strategy / service-design meetup', hearing: 'one open steering or design review session' },
    climate: { audit: 'a carbon estimate for one product or process at your company', project: 'a supplier-emissions baseline for a small business', community: 'a climate professionals’ meetup', hearing: 'one public consultation on a climate rule' },
  };
  const HRS = { S: 30, M: 60, L: 120 }; // learning hours to working level (prototype estimate)
  // Calendar floor per phase: replies, intakes and hiring rounds take time however many hours you have.
  const MIN_WEEKS = { 1: 3, 2: 6, 3: 8, 4: 8 };
  const CERT_COST = { S: 6000, M: 15000, L: 30000 };

  function draftRoadmap(roleId, state) {
    const role = roleById(roleId) || firstRole();
    const c = Object.assign({ hours: 8, budget: 'low-cost', geo: 'india-metro' }, state.constraints || {});
    const s = scoreRole(role, state);
    const T = THEME_TASK[role.theme] || { audit: `a small self-run version of one core ${role.title} task`, project: `a portfolio case study of a real ${role.title} problem`, community: `a ${role.title} community or meetup`, hearing: `one open meeting where ${role.title}s make decisions` };
    const india = c.geo !== 'global';
    const geoTag = india ? 'india' : 'global';
    // Keep alternatives that fit the constraints; the one whose budget route matches best comes first.
    const fit = (alts) => {
      const ok = alts.filter((a) => (!a.geo || a.geo === geoTag) && (!a.budgets || a.budgets.includes(c.budget)));
      const rank = (a) => (a.budgets ? a.budgets.indexOf(c.budget) : 0.5);
      return (ok.length ? ok : alts).map((a, i) => ({ a, i })).sort((x, y) => rank(x.a) - rank(y.a) || x.i - y.i).map((x) => x.a);
    };

    const phases = [];

    // Phase 1 — Low-risk validation
    phases.push({ n: 1, minWeeks: MIN_WEEKS[1], title: 'Low-Risk Validation', gain: 'Tests the role against reality before you spend money.', risk: 'Practitioners can be slow to reply — plan for some silence.', slots: [
      { key: 'talk', alts: fit([
        { title: `Have 3 conversations with practising ${role.title}s`, tests: 'Does the day-to-day match what you imagine?', hrs: 6, cost: 0, geo: 'india', prereq: 'None', caveat: 'Ask about the boring parts, not just the highlights.' },
        { title: `Join ${T.community} and talk to 2 practitioners`, tests: 'Would you enjoy the people in this field?', hrs: 8, cost: 0, geo: 'india', prereq: 'None', caveat: 'Meetups skew towards enthusiasts.' },
        { title: `Message 6 ${role.title}s in 3 countries; aim for 2 video calls`, tests: 'Is the remote market real for career-changers?', hrs: 6, cost: 0, geo: 'global', prereq: 'Updated LinkedIn profile', caveat: 'Time zones limit who you can reach.' },
        { title: 'Join an online practitioner community and ask 3 specific questions', tests: 'Do practitioners describe the same pains you saw in the report?', hrs: 5, cost: 0, geo: 'global', prereq: 'None', caveat: 'Online answers can be unrepresentative.' }]) },
      { key: 'observe', alts: fit([
        { title: `Attend ${T.hearing}`, tests: 'Can you sit with the pace of real decisions?', hrs: 4, cost: 0, geo: 'india', prereq: 'None', caveat: 'One session is a snapshot, not the norm.' },
        { title: 'Shadow a practitioner for half a day', tests: 'How does the work feel in person?', hrs: 5, cost: 0, prereq: 'A warm contact from step 1', caveat: 'Depends on someone saying yes.' },
        { title: 'Watch 3 recorded sessions and note every decision made', tests: 'What does decision-making look like in this field?', hrs: 4, cost: 0, geo: 'global', prereq: 'None', caveat: 'Recordings hide the informal negotiation.' }]) },
      { key: 'experiment', alts: fit([
        { title: `Do ${T.audit}`, tests: 'Do you enjoy the core method when nobody is paying you?', hrs: 8, cost: 0, prereq: 'None', caveat: 'A micro-version — real projects are messier.' },
        { title: 'Finish one exercise from a free introductory course', tests: 'Can you learn the vocabulary quickly?', hrs: 6, cost: 0, prereq: 'None', caveat: 'Courses are cleaner than practice.' }]) },
    ] });

    // Phase 2 — skill bridging, driven by the actual gaps for this user
    const gaps = role.domainSkills.slice().sort((a, b) => EFFORT[b.effort] - EFFORT[a.effort]).map((d) => ({ name: d.name, effort: d.effort }))
      .concat(s.missing.map((m) => ({ name: m.label, effort: 'M' })));
    const top = gaps.slice(0, 3);
    const p2 = { n: 2, minWeeks: MIN_WEEKS[2], title: 'Core Skill Bridging', gain: `Closes only the essential gaps (${top.length} of ${gaps.length}).`, risk: 'Learning without applying fades fast — pair every course with a task.', slots: [] };
    if (c.budget === 'degree') {
      const weeks = c.hours >= 40 ? 48 : c.hours >= 15 ? 78 : 130;
      p2.slots.push({ key: 'degree', alts: [
        { title: india ? `Enrol in a ${c.hours >= 40 ? 'full-time' : 'part-time'} PG programme covering ${top.map((g) => g.name).join(', ')}` : `Enrol in an online Master’s covering ${top.map((g) => g.name).join(', ')}`,
          tests: 'Is the formal route worth the time and cost for the roles you want?', hrs: weeks * c.hours, fixedWeeks: weeks, cost: india ? 250000 : 900000, prereq: 'Application + entrance where required',
          caveat: c.hours < 15 ? `At ${c.hours} hrs/wk most programmes run ~${Math.round(weeks / 52 * 10) / 10} years — check whether they allow this pace.` : 'Fees and intake dates vary; check them early.' },
        { title: 'Executive diploma (12 months, weekends)', tests: 'Is a lighter credential enough for your target employers?', hrs: 300, cost: india ? 120000 : 400000, prereq: 'Employer letter for some programmes', caveat: 'Less recognised than a full degree.' }] });
    }
    top.forEach((g, i) => {
      const hrs = HRS[g.effort];
      p2.slots.push({ key: `gap${i}`, gap: g.name, alts: fit([
        { title: `Self-study ${g.name}: free course + one applied exercise`, tests: `Can you reach working level in ${g.name}?`, hrs, cost: 0, budgets: ['low-cost', 'certifications'], prereq: 'None', caveat: 'No external signal for employers — the portfolio has to carry it.' },
        { title: `Learn ${g.name} by volunteering on a live project`, tests: `Can you apply ${g.name} under real constraints?`, hrs: Math.round(hrs * 1.2), cost: 0, budgets: ['low-cost'], prereq: 'A host organisation', caveat: 'Unpaid work isn’t feasible for everyone — keep it time-boxed.' },
        { title: `Targeted certificate in ${g.name} (${india ? 'Indian institute / NPTEL' : 'international online provider'})`, tests: 'Does a credential open doors faster than a portfolio?', hrs: Math.round(hrs * 1.3), cost: india ? CERT_COST[g.effort] : CERT_COST[g.effort] * 3, budgets: ['certifications', 'degree'], prereq: 'Basic familiarity', caveat: 'Check that employers actually ask for it first.' },
        { title: `Covered by the programme: ${g.name} module`, tests: 'Does the programme teach this well?', hrs: 0, cost: 0, budgets: ['degree'], prereq: 'Programme enrolment', caveat: 'Supplement with practice.' }]) });
    });
    phases.push(p2);

    // Phase 3 — proof of work
    phases.push({ n: 3, minWeeks: MIN_WEEKS[3], title: 'Proof-of-Work Portfolio', gain: 'Proves capability beyond your past job titles.', risk: 'Portfolio work takes longer than planned; keep scope small.', slots: [
      { key: 'project', alts: fit([
        { title: `Build ${T.project}`, tests: 'Can you produce the deliverable employers expect?', hrs: 40, cost: 0, prereq: 'Phase 2 basics', caveat: 'Self-initiated projects lack a real client’s pushback.' },
        { title: `Re-frame one past ${s.covered[0] ? s.covered[0].label.toLowerCase() : 'work'} project as a ${role.title} case study`, tests: 'Does your existing work already count?', hrs: 16, cost: 0, prereq: 'Permission to share details', caveat: 'Needs honest framing — don’t overclaim.' }]) },
      { key: 'publish', alts: fit([
        { title: 'Publish the case study and ask 2 practitioners for critique', tests: 'Does the field recognise your work as credible?', hrs: 8, cost: 0, prereq: 'A finished case study', caveat: 'Public critique can sting — choose reviewers you trust.' },
        { title: 'Present the case study at a meetup or online session', tests: 'Can you talk about the work like an insider?', hrs: 10, cost: 0, prereq: 'A finished case study', caveat: 'Speaking slots can take months to get.' }]) },
      { key: 'probono', alts: fit([
        { title: 'Pro-bono project with a local NGO or resident group', tests: 'Can you deliver for a real client?', hrs: 30, cost: 0, geo: 'india', prereq: 'Portfolio draft', caveat: 'Unpaid — set a clear end date.' },
        { title: 'Remote volunteer project via an international platform', tests: 'Can you deliver for a remote client?', hrs: 30, cost: 0, geo: 'global', prereq: 'Portfolio draft', caveat: 'Competitive; may need several applications.' },
        { title: 'Paid micro-freelance brief (small scope)', tests: 'Will someone pay for this work?', hrs: 25, cost: 0, budgets: ['certifications', 'degree'], prereq: 'Portfolio + credential', caveat: 'Rates for newcomers are low.' }]) },
    ] });

    // Phase 4 — strategic entry
    const myTop = s.covered[0] ? s.covered[0].label : 'delivery';
    const themeLabel = ((D.themes || []).find((t) => t.id === role.theme) || (D.seedThemes || []).find((t) => t.id === role.theme) || { label: 'Related' }).label;
    const employerText = role.ai || !role.employers || !role.employers.length ? `organisations hiring ${role.title}s` : role.employers.slice(0, 2).map((e) => lc(e[0])).join(' and ');
    phases.push({ n: 4, minWeeks: MIN_WEEKS[4], title: 'Strategic Entry & Bridge Roles', gain: `Uses your ${myTop.toLowerCase()} strength as the way in.`, risk: 'No plan guarantees a job offer; expect several rounds.', slots: [
      { key: 'bridge', alts: fit([
        { title: `Target a bridge role: ${myTop} inside ${an(themeLabel)} ${themeLabel.toLowerCase()} organisation`, tests: 'Can you enter the industry without a full title reset?', hrs: 12, cost: 0, prereq: 'Portfolio', caveat: 'Bridge roles can become a comfortable trap — set a review date.' },
        { title: `Internal move: ${role.theme === 'climate' ? 'join your company’s sustainability' : role.theme === 'urban' ? 'join a public-sector or infra project at your company' : 'join your company’s strategy / transformation'} team`, tests: 'Is there a lower-risk path inside your current employer?', hrs: 10, cost: 0, geo: 'india', prereq: 'A sponsor internally', caveat: 'Depends on what your employer has.' }]) },
      { key: 'apply', alts: fit([
        { title: `Apply to 10 targeted roles at ${employerText}`, tests: 'Which kind of employer responds to your profile?', hrs: 20, cost: 0, geo: 'india', prereq: 'Portfolio + 2 references', caveat: 'Response rates for career-changers are often under 10%.' },
        { title: 'Apply to 10 remote-first organisations; plan for time-zone overlap', tests: 'Is the global market open to you?', hrs: 20, cost: 0, geo: 'global', prereq: 'Portfolio + 2 references', caveat: 'Remote roles attract global competition.' }]) },
      { key: 'network', alts: fit([
        { title: 'Ask 2 people from Phase 1 for referrals or introductions', tests: 'Has your network in the field grown enough?', hrs: 4, cost: 0, prereq: 'Kept in touch since Phase 1', caveat: 'Referrals depend on relationships, not asks.' }]) },
    ] });

    return { role, constraints: c, phases, gaps, score: s };
  }

  // Rings are relative to the map you're looking at. Fixed distance cut-offs put every live AI role in ring 1
  // (embedding coverage marks most needs as already covered), leaving rings 2–3 empty. So: rank all roles by
  // new-skills distance and split closest ~30% / middle ~40% / furthest ~30%. Ordering by distance is preserved —
  // a role never sits in a nearer ring than a role that needs fewer new skills. _ringF = position inside its ring (0–1).
  function assignRings(roles, state) {
    roles.forEach((r) => { delete r._ring; delete r._ringF; });
    const scored = roles.map((r) => ({ r, d: scoreRole(r, state).distance })).sort((a, b) => a.d - b.d);
    const n = scored.length;
    if (n < 3) return;
    const c1 = Math.max(1, Math.round(n * 0.3)); const c2 = Math.max(c1 + 1, Math.round(n * 0.7));
    // ties at a cut-off stay together, in the nearer ring
    const ringAt = (i) => (i < c1 ? 1 : i < c2 ? 2 : 3);
    scored.forEach((x, i) => { x.ring = ringAt(i); if (i > 0 && x.d === scored[i - 1].d) x.ring = scored[i - 1].ring; });
    [1, 2, 3].forEach((k) => {
      const g = scored.filter((x) => x.ring === k);
      const lo = g.length ? g[0].d : 0; const hi = g.length ? g[g.length - 1].d : 0;
      g.forEach((x, j) => { x.r._ring = k; x.r._ringF = hi > lo ? (x.d - lo) / (hi - lo) : (g.length > 1 ? j / (g.length - 1) : 0.5); });
    });
  }

  window.PIVOT_AI = {
    assignRings,
    drafting, extractCapabilities, probes, matchCapability, suggestIntent, startingMode,
    an, scoreRole, band, buildReport, answer, quickAsks, nextQuestion, gutCheck, draftRoadmap, confirmedCaps,
  };
})();
