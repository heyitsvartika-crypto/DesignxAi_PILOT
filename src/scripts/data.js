/*
 * PIVOT — illustrative prototype dataset (shared across stages).
 * Every figure here is placeholder data for testing the experience, not a live labour-market feed.
 * Spatial fields: `ring` (1 Adjacent · 2 Exploratory · 3 Frontier) and `angle` (degrees, 0 = right, clockwise)
 * place each profession on the Bubble Map. `market` (1–5) drives bubble size = market size & viability only.
 */
window.PIVOT_DATA = {
  meta: {
    short: 'Illustrative · India Metro · 2026 Est.',
    status: 'Illustrative prototype data',
    source: 'Curated prototype dataset — not a live labour-market feed',
    geography: 'India Metro (Bengaluru, Mumbai MMR, Delhi NCR)',
    date: '2026 estimate',
    caveat: 'Placeholder figures for testing the experience. Verify with real sources and practitioners before acting on them.',
  },

  rings: {
    1: { name: 'Adjacent', blurb: '~70–85% of your current skills reused' },
    2: { name: 'Exploratory', blurb: 'Moderate upskilling plus a domain shift' },
    3: { name: 'Frontier', blurb: 'Deep pivot with substantial new skills' },
  },

  themes: [
    { id: 'all', label: 'All' },
    { id: 'urban', label: 'Urban & Civic' },
    { id: 'strategy', label: 'Strategy & Systems' },
    { id: 'climate', label: 'Climate & Impact' },
  ],

  marketLabels: ['', 'Niche', 'Small', 'Medium', 'Large', 'Very large'],

  professions: [
    // Ring 1 — Adjacent
    { id: 'ops-strategy', title: 'Operations Strategy Consultant', theme: 'strategy', ring: 1, angle: 200,
      market: 4, match: 82, newSkills: 2, reusePct: 80,
      tradeOff: 'Long hours and frequent client travel at most consultancies' },
    { id: 'process-excellence', title: 'Process Excellence Lead', theme: 'strategy', ring: 1, angle: 340,
      market: 3, match: 79, newSkills: 2, reusePct: 82,
      tradeOff: 'Openings cluster in large firms; fewer in Tier-2 cities' },
    { id: 'smart-city-pm', title: 'Smart Cities Programme Manager', theme: 'urban', ring: 1, angle: 20,
      market: 3, match: 76, newSkills: 3, reusePct: 74,
      tradeOff: 'Public contracts can stall between budget cycles' },
    { id: 'supply-sustainability', title: 'Sustainable Supply Chain Lead', theme: 'climate', ring: 1, angle: 160,
      market: 4, match: 74, newSkills: 3, reusePct: 72,
      tradeOff: 'A newer title; scope varies widely between employers' },

    // Ring 2 — Exploratory
    { id: 'urban-planner', title: 'Urban Planner', theme: 'urban', ring: 2, angle: 230,
      market: 4, match: 84, newSkills: 5, reusePct: 58,
      tradeOff: 'Slow municipal approvals; many posts expect an M.Plan' },
    { id: 'service-designer', title: 'Service Designer', theme: 'strategy', ring: 2, angle: 0,
      market: 3, match: 71, newSkills: 5, reusePct: 55,
      tradeOff: 'Portfolio expected; entry pay can dip below ops roles' },
    { id: 'esg-analyst', title: 'ESG Analyst', theme: 'climate', ring: 2, angle: 90,
      market: 4, match: 64, newSkills: 6, reusePct: 50,
      tradeOff: 'Disclosure rules shift fast; routine reporting is automating' },
    { id: 'transit-strategist', title: 'Transit Strategist', theme: 'urban', ring: 2, angle: 180,
      market: 2, match: 68, newSkills: 6, reusePct: 52,
      tradeOff: 'Small, specialised market concentrated in metro authorities' },

    // Ring 3 — Frontier
    { id: 'climate-risk', title: 'Climate Risk Analyst', theme: 'climate', ring: 3, angle: 45,
      market: 3, match: 52, newSkills: 8, reusePct: 35,
      tradeOff: 'Quantitative modelling must usually be built from scratch' },
    { id: 'civic-tech-pm', title: 'Civic Tech Product Manager', theme: 'urban', ring: 3, angle: 135,
      market: 3, match: 58, newSkills: 7, reusePct: 40,
      tradeOff: 'Civic-tech funding is volatile; teams are small' },
    { id: 'urban-policy-researcher', title: 'Urban Policy Researcher', theme: 'urban', ring: 3, angle: 210,
      market: 2, match: 49, newSkills: 8, reusePct: 32,
      tradeOff: 'Often needs a postgraduate degree; modest pay' },
    { id: 'circular-economy', title: 'Circular Economy Specialist', theme: 'climate', ring: 3, angle: 300,
      market: 2, match: 55, newSkills: 7, reusePct: 38,
      tradeOff: 'Emerging field with few established career ladders' },

    // Ring 3 — deeper frontier (revealed on zoom-out or when a matching theme filter is active)
    { id: 'urban-data-scientist', title: 'Urban Data Scientist', theme: 'urban', ring: 3, angle: 15, deep: true,
      market: 3, match: 42, newSkills: 10, reusePct: 25,
      tradeOff: 'Steep technical learning curve; competes with CS graduates' },
    { id: 'behavioural-policy', title: 'Behavioural Policy Designer', theme: 'strategy', ring: 3, angle: 165, deep: true,
      market: 2, match: 40, newSkills: 10, reusePct: 24,
      tradeOff: 'Few dedicated roles in India; mostly global or remote' },
    { id: 'energy-transition', title: 'Energy Transition Planner', theme: 'climate', ring: 3, angle: 255, deep: true,
      market: 4, match: 45, newSkills: 9, reusePct: 28,
      tradeOff: 'An engineering background is often expected' },
  ],
};
