# PIVOT — Agent Instructions
Full spec: `docs/PIVOT_Concept_v2.1.md` (source of truth — read before building new screens)

## What this is
A calm, evidence-led career-transition platform for mid-career professionals.
5 stages: Onboarding → Reflection → Bubble Map → Market Landscape → Simulation + Roadmap.

## Non-negotiable rules (do not improvise around these)
1. **One hero CTA per screen.** Only one high-contrast primary button; everything else is ghost/secondary style.
2. **No nested modals.** Full-screen views connected by a persistent top stepper + explicit "← Back" breadcrumbs only.
3. **Chunking limit:** max 4 KPIs in a strip, max 4 visible clusters, max 4 roadmap phases.
4. **Provenance color coding is fixed:**
   - AI-suggested/draft → dashed lavender border
   - User-confirmed/locked → solid teal
   - Source-backed data → subtle citation chip (click to expand source/date/geography)
5. **Bubble Map encoding is fixed:** center = user's capabilities, distance = new skills required (3 rings: Adjacent/Exploratory/Frontier), bubble size = market viability (never personal fit). Never mix skills/tasks/sectors as bubbles — professions only.
6. **Every spatial view (Bubble Map, Whiteboard) needs a List View toggle** for accessibility — not optional.
7. **Never output a directive verdict** (no "You should become X"). Language stays: "Match Signal," "Trade-offs to Weigh," "Draft for Your Review."
8. **Always pair pros with cons** — no feature shows upside without an honest Bear Case/risk alongside it.
9. **This is a prototype, not production.** Do NOT build authentication, user databases, backend security, scalability, or data persistence beyond what's needed to demo the flow. Focus entirely on UI, interaction, visual design, and the AI-usage concept. Fake/mock any data needed (e.g. hardcoded sample profiles) rather than building real infrastructure.

## Visual system
- Dark studio surface: `#0b0b0d` / `#0e0e10` | Warm whiteboard surface: `#f6f4ef`
- Fonts: Urbanist + Inter
- Maintain ≥35–40% open negative space on every screen — do not add density to "fill" a layout.

## Tech stack
Plain HTML / CSS / JavaScript. No framework, no build tools, no npm required.
Each stage/screen is its own HTML file, linking shared CSS/JS.

## Folder structure
- /docs — concept documents (this spec)
- /src
  - index.html       — entry point / Stage 03 (Bubble Map Home)
  - /pages            — one HTML file per stage (onboarding.html, reflection.html, market-report.html, simulation.html, roadmap.html)
  - /styles
    - main.css        — shared design system (colors, type, spacing)
  - /scripts
    - main.js         — shared logic (navigation, state persistence)
    - [stage].js       — per-stage interaction logic as needed
  - /assets           — images, icons

## Conventions
- Small, descriptive commits
- No direct pushes to main — branch + PR, reviewed by the other person before merge
- If a screen isn't explicitly specified in the doc, propose it against the 8 rules above and flag it for team review rather than guessing silently

## Open/in-test areas (don't treat as finalized — check before hard-coding)
- Reflection mechanism (Stage 02) — format still undecided
- Match Signal display (numeric vs. qualitative bands) — still being tested
- NLP chatbot — currently a mock/curated system, not a live LLM backend