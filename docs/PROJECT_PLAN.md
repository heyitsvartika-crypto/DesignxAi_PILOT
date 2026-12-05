# PIVOT — Project Build Plan

**Status:** Draft for team review · 5 December 2026
**Sources:** `AGENTS.md` (rules 1–9) · `docs/PIVOT_Concept_v2.1.md` (source of truth) · `docs/Career-Navigation-AI-Strategy-and-Research-Plan.pdf` (AI strategy v0.1) · `docs/brand deck.pdf` (visual reference — see note below)
**Scope (AGENTS.md rule 9):** Prototype only. No authentication, backend, database, or scalability work. All data and all AI behaviour is mocked. Focus is UI, interaction, visual design, and the AI-usage concept.

---

## 0. Read this first: source notes and conflicts

These need a team decision before or during the build. Nothing below silently resolves them.

| # | Issue | Where | Proposed handling |
| :-- | :-- | :-- | :-- |
| C-1 | **`brand deck.pdf` is not a PIVOT brand deck.** It is Easee's *Impact Report 2023* (an EV-charging company), marked "Confidential \| Copyright Easee". | docs/ | Use it as a **mood/layout reference only**. Do not reuse its logo, photos, illustrations, copy or exact colours. If the team has a real PIVOT brand deck, swap it in and update §2. |
| C-2 | **The reference is light and warm; AGENTS.md mandates dark studio surfaces** (`#0b0b0d` / `#0e0e10`), with `#f6f4ef` only for the whiteboard. | §2 vs AGENTS.md | AGENTS.md wins. Borrow the deck's *layout, illustration and type rhythm*, not its palette. The deck's light look fits the 05A whiteboard naturally. |
| C-3 | **The reference's accent is orange (approx. `#E25D2F`); PIVOT's warm accent is amber.** Two warm accents would compete. | §2 | Keep amber as PIVOT's single warm accent. Use the deck's orange only as inspiration for line-illustration stroke colour, if at all. |
| C-4 | **The AI strategy doc warns against "one opaque career-fit score"**, while the concept doc shows `84/100` Match Signals. | AI doc S03/S09 vs concept §11 | Already an open question (OQ-09). Build the Match Signal as a shared component with a numeric ↔ qualitative-band switch plus 3 visible sub-scores, so either can be tested. |
| C-5 | **The AI doc wants typed, labelled relationships ("why is this bubble connected?").** The concept doc's hover card has no "why connected" line. | AI doc S03 vs concept §10 | Proposed: add a 1-line "Connected via: [shared capabilities]" to the L1 preview. Flag for review; it uses a slot from the 4-item budget. |
| C-6 | **The AI strategy has 10 stages; PIVOT has 5 (plus 05A/05B).** | AI doc §3–4 | Mapped in §1.2. S05 (NL branching) and S08 (sticky notes) were deliberately cut or shrunk in v2.1, so they appear only as optional/minimal items. |
| C-7 | **The top stepper shows 5 labels (Profile · Map · Market Report · Simulation · Roadmap) but there are 6 pages** (Onboarding and Reflection both sit under "Profile"). | concept §6.1 | Proposed: the "Profile" step covers both 01 and 02; 05A/05B map to "Simulation"/"Roadmap". Confirm. |
| C-8 | **The Reflection mechanism (Stage 02) is undecided** (OQ-02, AGENTS.md "Open/in-test"). | concept §9 | Plan builds story-prompts as the default and keeps the extraction/confirmation UI mechanism-agnostic so card sorting or chat can be swapped in. |
| C-9 | **The existing `src/` Stage 03 build is an early draft/reference only** (per the brief). | src/ | Tasks below are written as if from scratch. Owners can reuse or discard the draft. |

---

## 1. How the pieces fit

### 1.1 Screens and files (per AGENTS.md folder structure)

| Stage | Screen | File | Surface |
| :-- | :-- | :-- | :-- |
| 01 | Adaptive Onboarding | `src/pages/onboarding.html` | Dark |
| 02 | Reflection Studio | `src/pages/reflection.html` | Dark |
| 03 | Bubble Map Home | `src/index.html` (entry point; brand mark returns here) | Dark, dot-grid |
| 04 | Market Landscape Report + NLP Research Partner | `src/pages/market-report.html` | Dark |
| 05A | Industry Simulation Whiteboard | `src/pages/simulation.html` | Dark top bar + warm `#f6f4ef` board |
| 05B | Co-Design Roadmap Studio | `src/pages/roadmap.html` | Dark |

Concept film note (concept §18.1, D-06): the film launches on Stage 03. Stages 01–02 are acted physically, so they are **lower priority for the film** but still needed for usability tests.

### 1.2 AI strategy stages → PIVOT stages

| AI doc stage | PIVOT home | In prototype? |
| :-- | :-- | :-- |
| S01 Entry, intent, adaptive onboarding | 01 Onboarding | Yes |
| S02 Professional reflection & capability discovery | 02 Reflection | Yes |
| S03 Bubble-map generation & adjacency | 03 Bubble Map | Yes |
| S04 Deep-dive research & evidence synthesis | 04 Market Report | Yes |
| S05 Natural-language branching | 04 NLP Research Partner (question → answer); "propose a new bubble" is **optional** | Partial |
| S06 Role reality check & practitioner insight | 05A Whiteboard (videos, moodboard, tone) | Yes |
| S07 Signal monitoring & foresight | 04 Section B (5–10 yr forecast + drivers + uncertainties) | Static only — no monitoring agent |
| S08 Thinking capture / sticky notes | 05B Co-Design Notes scratchpad only (sticky-note walls were cut in v2.1) | Minimal |
| S09 Decision support & comparison | Shortlist drawer compare (OQ-14) + 05A gut-check feedback | Optional / partial |
| S10 Transition experiments & planning | 05B Roadmap (Phase 1 = low-risk validation experiments) | Yes |

### 1.3 The AI autonomy ladder applied (AI doc §5.1)

Start at the lowest level that delivers value. Level 5 "Act" is out of scope everywhere.

| Stage | Highest level used | What that means on screen |
| :-- | :-- | :-- |
| 01 | 2 · Suggest | AI proposes provisional intent chips; user confirms or edits |
| 02 | 2 · Suggest | AI proposes capability chips linked to the user's words; user confirms, renames or rejects |
| 03 | 2 · Suggest | AI places/suggests roles and explains adjacency; **filters, search and sort are 0 · No AI** |
| 04 | 1 · Assist / 3 · Prepare | Report is a prepared draft with citations; chat answers direct questions |
| 05A | 2 · Suggest | Gut-check feedback and 2 adjacent-role suggestions |
| 05B | 3 · Prepare | Drafts a full roadmap; nothing is "locked" until the user locks it |

---

## 2. Visual language reference (from the Easee report — mood only, see C-1 to C-3)

What is worth borrowing, translated into PIVOT's dark system:

| Pattern seen in the reference | How PIVOT could use it |
| :-- | :-- |
| **Oversized section numerals** ("01" + small eyebrow + large title) on section-divider pages | Stage intro headers, onboarding card numbers, roadmap phase headers |
| **Single-stroke, hand-drawn line illustrations** (looping journey line ending in a paper plane, signpost, magnifier, globe, cloud) | Empty states, onboarding, transitions between stages, loading/"AI is drafting" moments. The looping-line-to-destination motif suits a career *journey*. Draw our own. |
| **Thin persistent text navigation row** across the top, current section in bold | Validates the minimal top stepper: small type, current step emphasised, no heavy tabs |
| **Two-column editorial layout:** narrow left column for the section title (~25%), wide right column for content | Market Report sections; Reflection prompts |
| **One large statement sentence per page** with a bold lead-in and lighter continuation | Key takeaway line at the top of a report section or gut-check result |
| **Single key number called out in the accent colour**, sometimes inside a hand-drawn shape | KPI strip values (in amber, or neutral to avoid amber overuse) |
| **Clean ruled tables:** hairline dividers, right-aligned tabular numbers, bold row only for totals | List View, sub-score breakdowns, shortlist comparison |
| **Filled vs outlined tiles to encode two categories** (the minerals "periodic table") | Mirrors PIVOT's provenance logic: solid = confirmed, outlined/dashed = draft. Good model for the 04 capability-overlap matrix |
| **Muted olive panels with chalk-white type and line art** (approx. `#4A5344`) | Possible tone for quiet "reflection" moments (Stage 02 mirror panels, quotes). Needs a contrast check; optional |
| **Full-bleed human photography** with a half-page text column | 05A moodboard / day-in-the-life zones |
| **Icon + short title + 2-line description grids** (focus areas, values) | Whiteboard zone headers, tone-meter labels, roadmap phase cards |
| **Generous whitespace, ≤ 3 columns, tiny footer micro-text** (doc name left, copyright right) | Supports the ≥35–40% negative-space rule; footer can carry "Illustrative prototype data" |

Fixed rules this must never override: provenance colours (dashed lavender / solid teal / citation chip), one hero CTA per screen, amber orbs on the map, Urbanist + Inter, dark studio surfaces.

---

## 3. Suggested work distribution (two people)

Labels **A** and **B** are placeholders; swap names in. Effort is a rough size: **S** ≈ under half a day, **M** ≈ about a day, **L** ≈ 2+ days.

### 3.1 Split

| | **Person A — "Explore & Evaluate" (data-heavy, dark surfaces)** | **Person B — "Reflect, Feel & Plan" (people-centred flows)** |
| :-- | :-- | :-- |
| Owns | Shared shell + state store · Mock data layer · Stage 03 Bubble Map · Stage 04 Market Report + NLP partner | Shared design tokens + base components · Stage 01 Onboarding · Stage 02 Reflection · Stage 05A Whiteboard · Stage 05B Roadmap |
| Rough load | M + M + L + L | M + S + M + L + M |
| Reviews | B's PRs | A's PRs |

Why this split: A owns the role data that 03 and 04 both read, so the data contract has one author. B owns everything that writes user-authored state (intent, capabilities, quiz answers, step locks), so provenance behaviour stays consistent. Each person reviews the other's PRs, per AGENTS.md.

### 3.2 Phases

| Phase | Who | Goal | Exit criteria |
| :-- | :-- | :-- | :-- |
| **0 · Contracts** (together, first) | A + B | Agree on tokens, component list, state keys, data schemas and the mock-AI interface (§4) | `main.css` tokens, `state` key list and sample data files merged; every stage can then build against seeded sample data |
| **1 · Parallel build** | Separately | Build owned stages against mock data | Each screen passes the Definition of Done (§6) on its own |
| **2 · Integration** | Together | Wire stage-to-stage flows and feedback loops (concept §5) | Map → Report → Simulation → Roadmap → back works end to end, and 1–4 film keys work |
| **3 · Test prep** | Together | Concept film run-through + think-aloud test script (concept §18.2, §21) | Film path rehearsed; 3–5 participant script ready |

Because every stage reads seeded sample state (the Adi persona), **no stage is blocked by another stage's UI**, only by the Phase 0 contracts.

---

## 4. Shared components (build once, use everywhere)

Owner suggestion in brackets. All live in `src/styles/main.css` and `src/scripts/main.js` unless noted.

### 4.1 Foundations

- [ ] **[B] Design tokens** — colours (dark surfaces, whiteboard, text tiers, amber, teal, lavender), Urbanist + Inter, type scale, spacing scale (32–48px section gaps), radii, motion easing · S
- [ ] **[B] Base styles** — reset, focus-visible rings, `visually-hidden`, skip link, reduced-motion handling · S
- [ ] **[A] State store** — localStorage wrapper (try/catch; works when storage is blocked) with the concept §6.4 keys: `intentProfile`, `confirmedCapabilities[]`, `constraints`, `exploredRoles[]`, `shortlist[]`, `quizResponses`, `roadmapStepLocks`; plus `visitedStages`, `lastRole`, `isSample` · M
- [ ] **[A] Seeded sample profile** (Adi) so any page opens standalone · S
- [ ] **[A] "Reset prototype" control** (hidden or debug-only) to clear state between test participants · S

### 4.2 Navigation shell

- [ ] **[A] Persistent top bar** (56px): brand mark → Stage 03 · stepper · "Saved · N" · Profile & Constraints pill · M
- [ ] **[A] Progress stepper** — current / visited / locked states; locked steps explain why; compact "2 / 5 · Map" form on narrow screens · M
- [ ] **[A] Back breadcrumb** component ("← Back to Map", "← Back to Market Report") · S
- [ ] **[A] Non-modal slide-over drawer** — one at a time, never stacked; Esc closes; focus returns to trigger · M
- [ ] **[A] Saved (shortlist) drawer** content · S
- [ ] **[B] Profile & Constraints drawer** content — confirmed capabilities (solid teal), constraints summary, link to edit · S
- [ ] **[A] Film keys** — `1` Map · `2` Report · `3` Simulation · `4` Roadmap (ignored while typing) · S

### 4.3 Buttons and controls

- [ ] **[B] Hero CTA button** (the only high-contrast fill; one per screen) · S
- [ ] **[B] Ghost / secondary button**, icon button, small variant · S
- [ ] **[B] Segmented toggle** (used for Map | List, Board | Guided Walkthrough, constraint options, chart toggles) · S
- [ ] **[B] Pill filter group** (pressed = quiet tint, never a fill) · S

### 4.4 Provenance and trust (rule 4, concept §14)

- [ ] **[B] AI-draft chip/card style** — dashed lavender border + "AI suggestion" / "Draft for your review" text label (never colour alone) · S
- [ ] **[B] User-confirmed style** — solid teal + ✓ + "Confirmed by you" · S
- [ ] **[B] Provenance state machine helper** — `suggested → confirmed | edited | rejected` (the concept doc's `AIProposal`), keeping the user's wording · M
- [ ] **[A] Citation chip + inline popover** — source, date, geography, evidence status (Observed / Reported / Emerging / Future scenario / Illustrative), caveat; not a modal · M
- [ ] **[A] Freshness tag** (e.g. `India Metro · 2026 Est.`) · S
- [ ] **[A] "Illustrative prototype data" label** pattern for every market figure (concept §18.1) · S

### 4.5 Evidence and judgement components

- [ ] **[A] Match Signal pill** — config switch numeric (`84/100`) ↔ band (Strong / Exploratory / Stretch) for OQ-09; expands to 3 sub-scores (Skill Overlap, Aspiration Alignment, Risk-Adjusted Viability); always labelled "AI estimate" · M
- [ ] **[B] Trade-off pair** (Bull Case / Bear Case, "What could go wrong") — rule 8 helper so no upside renders alone · S
- [ ] **[A] KPI strip** — hard max of 4 tiles · S
- [ ] **[B] Line-illustration set** (own drawings, single stroke) for empty states and stage intros · M

### 4.6 Mock AI layer (rule 9 — no live LLM)

- [ ] **[A] `scripts/ai-mock.js`** — one interface every stage calls (e.g. `ai.suggestIntent(text)`, `ai.extractCapabilities(story)`, `ai.answer(roleId, question)`, `ai.gutCheck(answers)`, `ai.draftRoadmap(roleId, constraints)`), backed by keyword matching and curated JSON, with a short simulated "drafting…" delay. Keeps the AI concept visible and swappable later · M
- [ ] **[B] "AI is drafting" state** — calm, non-spinner indicator (e.g. a line-drawing motif), respects reduced motion · S
- [ ] **[A] Graceful "insufficient evidence" responses** in the mock (AI doc S04 guardrail) · S

### 4.7 Mock data files (proposed `src/scripts/data/`, flag for review since AGENTS.md doesn't list it)

- [ ] **[A] `professions.js`** — `ProfessionDomain` entries: ring, market size, match + sub-scores, skill gaps, trade-off line, "connected via" capabilities, theme · M
- [ ] **[A] `reports.js`** — per-role Market Report content (4 KPIs, forecast series, drivers, uncertainties, overlap matrix, geography bars, pros/cons, employers, similar roles, citations) for at least the film role (Urban Planner) + 2–3 others · L
- [ ] **[A] `chat-intents.js`** — curated Q&A per role + fallback answers · M
- [ ] **[B] `simulations.js`** — `SimulationPack`: video links + offline fallbacks, moodboard images, deliverable cards, 6 tone scores, 3 quiz scenarios + feedback rules · L
- [ ] **[B] `roadmaps.js`** — 4-phase step templates with `alternatives[]` and constraint variants · M
- [ ] **[B] `reflection.js`** — sample stories, keyword → capability map, evidence snippets · M

---

## 5. Stage-by-stage plan

Each stage follows the same structure: Purpose · Components · Interactions · Visual notes · AI on this screen · Inputs/data · Dependencies · Tasks.

---

### Stage 01 — Adaptive Onboarding (`pages/onboarding.html`)

**Purpose.** Capture just enough context in **under 90 seconds** to personalise the journey, through 2–3 lightweight cards (one question cluster per card). Output: an editable Dynamic Intent Profile. Concept §8 · AI doc S01.

**UI components**
- Top bar (stepper on "Profile")
- Card 1.1: Transition context (Choice-driven / Necessity-driven) + Starting clarity (Exploring openly / Comparing a few / Validating one role)
- Card 1.2: Background seed (current role, years of experience, optional CV/LinkedIn paste or 2–3 line story)
- Card 1.3: Top 2 priorities (Income · Sustainability · Impact · Creativity · Stability) + hard constraints (time, income floor *optional*, location)
- Card progress indicator (1 of 3)
- "Skip / I'm not sure yet" on every card
- Provisional intent summary panel (AI-drafted chips, dashed lavender)
- One hero CTA per card ("Continue →" / final "Start reflecting →")
- Privacy micro-copy next to sensitive fields (income floor, layoff context)

**Interactions and behaviours**
- Single-select and multi-select (max 2) chips; keyboard selectable
- Free-text box → after a pause, AI suggests provisional intent chips the user can accept or dismiss
- Skip advances without penalty and marks the field "not shared"
- Back between cards keeps answers
- Card transitions: gentle horizontal slide/fade (reduced-motion: instant)
- Final step writes `intentProfile` + `constraints` and routes to Reflection
- Profile stays editable later from the Profile & Constraints drawer

**Visual language notes**
- Large stage numeral + eyebrow + title header (reference §2)
- One looping-line illustration per card, ending at a destination marker
- Lots of empty space; one cluster per screen; no 20-field form

**AI on this screen** (Level 2 · Suggest)
- *Task:* interpret the user's own words into provisional intent dimensions (context, clarity, urgency, motivation) and pick a starting mode (Explorer, Direction Seeker, Validator, Transition Planner). The mode stays internal and is never shown as jargon.
- *Mock:* keyword rules in `ai-mock.js` ("laid off", "restructuring" → necessity; "curious", "bored" → choice).
- *Human role:* confirm, edit or remove every inferred chip.
- *Guardrails (AI doc S01):* show inference as provisional, never as identity; don't infer sensitive circumstances unless stated; keep the user's original words visible; urgency ≠ clarity; "I don't know" is valid.

**Inputs / data**
- User answers; `reflection.js` not needed; sample defaults for skip paths

**Dependencies**
- Build: shared tokens, buttons, provenance chip styles, state store, ai-mock interface
- Data: none (first stage)
- Downstream consumers: 02 (prompt tone), 03 (filter defaults), 05B (constraint defaults)

**Tasks**
- [ ] **[B]** Page scaffold, top bar, card container and progress indicator · S
- [ ] **[B]** Card 1.1 context + clarity selectors · S
- [ ] **[B]** Card 1.2 background seed (role, years, optional paste/story) · S
- [ ] **[B]** Card 1.3 priorities (max 2) + constraints with optional income floor · S
- [ ] **[B]** "Skip / I'm not sure yet" on every card + "not shared" state · S
- [ ] **[B]** Mock intent suggestion from free text → dashed-lavender chips with accept/dismiss · M
- [ ] **[B]** Provisional intent summary panel before leaving · S
- [ ] **[B]** Persist `intentProfile` + `constraints`; route to Reflection · S
- [ ] **[B]** Time-to-complete check (< 90 s on a dry run) · S
- [ ] **[B]** Accessibility pass (labels, keyboard, focus order) · S
- [ ] **[Team]** Decide OQ-01: which constraints are asked here vs deferred to 05B

---

### Stage 02 — Guided Reflection Studio (`pages/reflection.html`)

**Purpose.** Help the user look past job titles to find, evidence and **confirm** transferable capabilities (the "sticky notes on a mirror" moment). Output: the Confirmed Capability Origin at the centre of the map. Concept §9 · AI doc S02. **Mechanism is open (OQ-02).**

**UI components**
- 2.1 Work-moments prompt: 2–3 story inputs ("a messy problem you solved", "a project you're proud of")
- 2.2 AI capability extraction cards: chip + evidence snippet quoting the user's story
  - Per-chip actions: **Confirm** · **Rename** · **Reject**
- Optional "Add my own capability" (self-reported, distinct from AI-suggested)
- 2.3 Aspiration & Energy Compass: "more of" vs "less of" (energising vs draining)
- Origin Core visual that fills as capabilities are confirmed
- Confirmed counter ("4 of 6 confirmed by you")
- Hero CTA: "Generate My Career Landscape →"

**Interactions and behaviours**
- Submit a story → "AI is drafting" state → 5–7 chips appear (dashed lavender)
- Confirm → chip turns solid teal and animates into the Origin Core
- Rename → inline edit; keeps "edited by you" provenance
- Reject → chip leaves (undo available)
- Hovering or focusing a chip highlights the matching phrase in the story
- Energy compass: drag or click items between "more of" and "less of"; can mark a capability as "good at, but don't want more of" (AI doc: being good ≠ enjoying)
- CTA enabled after ≥ 3 confirmed (concept §21 success metric), with a gentle note otherwise
- Writes `confirmedCapabilities[]` with evidence snippets

**Visual language notes**
- Mirror metaphor: the Origin Core is the visual payoff
- Two-column editorial layout: prompt left, chips right
- Optional muted olive panel tone for the reflective area (check contrast)
- Chips modelled on the reference's filled vs outlined tiles: outlined/dashed = draft, solid = confirmed

**AI on this screen** (Level 2 · Suggest)
- *Task:* conversational probing + extraction of activities/outcomes → candidate capabilities mapped to a small capability list, each linked to evidence.
- *Mock:* `reflection.js` keyword → capability map; sample stories for the demo.
- *Human role:* give examples; confirm, rename or reject every inference.
- *Guardrails (AI doc S02):* extracted skills are never "verified"; show the supporting example for each chip; separate self-reported, AI-suggested and confirmed; don't infer competence from seniority; don't assume skill = enjoyment; no personality profile.

**Inputs / data**
- `intentProfile` (prompt tone), user stories, `reflection.js`

**Dependencies**
- Build: provenance state machine, AI-draft/confirmed styles, ai-mock interface
- Data: 01 output (optional; seeded fallback)
- Downstream: 03 centre node, 04 overlap matrix, 05B gaps

**Tasks**
- [ ] **[B]** Page scaffold + story prompt inputs (2–3) · S
- [ ] **[B]** Mock extraction → chips with evidence snippets · M
- [ ] **[B]** Confirm / Rename / Reject with undo, using the shared provenance helper · M
- [ ] **[B]** Evidence highlight (chip ↔ phrase in story) · S
- [ ] **[B]** Self-reported capability entry · S
- [ ] **[B]** Energy compass (more of / less of; "good at but not enjoyed") · M
- [ ] **[B]** Origin Core assembly animation + confirmed counter · M
- [ ] **[B]** Persist `confirmedCapabilities[]`; hero CTA → Stage 03 · S
- [ ] **[B]** Accessibility: every chip action reachable by keyboard; status announced · S
- [ ] **[Team]** OQ-02: pick the mechanism to test (story prompts vs card sort vs guided chat)

---

### Stage 03 — Bubble Map Home (`index.html`)

**Purpose.** A calm 360° spatial compass of **professions** around the user's confirmed capabilities, for discovering adjacent and frontier roles without penalty for exploring. Concept §10 · AI doc S03. *(An early draft exists in `src/` — reference only.)*

**UI components**
- 3.1 Filter & view bar: theme pills (All · Urban & Civic · Strategy & Systems · Climate & Impact) · search input · **[Map | List]** toggle (rule 6)
- 3.2 Origin canvas
  - Centre origin node = confirmed capabilities (solid teal)
  - 3 dashed concentric rings with inline labels: Adjacent (~70–85% reused) · Exploratory · Frontier
  - Profession bubbles (amber orbs); **size = market size & viability only** (rule 5)
  - Visited ✓ / saved ★ badges (icon, not colour alone)
- L1 hover/focus preview card (≤ 4 signals): Match Signal (AI estimate) · Market size (illustrative) · New skills count · Trade-off line. Proposed 5th line: "Connected via…" (C-5)
- Footer line in the card: "Size = market size, not personal fit" (OQ-05)
- 3.3 Floating bottom bar: Zoom − / % / + · Recenter · legend `Distance = New skills · Size = Market size`
- List View: table grouped by Ring 1/2/3, sortable, with save + open actions
- Citation chip for market figures
- Hero CTA decision: the spec routes the primary action through bubble clicks; confirm whether the screen needs a filled CTA at all (flag)

**Interactions and behaviours**
- Smart initial fit: 10–12 well-spaced bubbles in view (OQ-04)
- Pan (drag), zoom (wheel, buttons, +/−), Recenter (button, `0`)
- Zooming out or filtering reveals deeper frontier bubbles smoothly
- Hover/focus → preview card; click/Enter → Stage 04 for that role
- Touch: first tap previews, second tap opens
- Search: type → smooth pan + highlight pulse on the match; "no match" message
- Filter dims non-matching bubbles (keeps spatial memory) instead of removing them
- Keyboard: Tab through bubbles in ring order; arrow keys pan
- Map ↔ List switch keeps filter + search state
- Returning from 04 (`?focus=role`) recentres on that role

**Visual language notes**
- `#0b0b0d` dot-grid canvas; warm amber-gold orbs with soft glow; dashed rings
- ≥ 35–40% empty space; never 30 overlapping circles
- Thin, quiet controls; the map is the hero
- Ring labels in small spaced capitals (echoes the reference's thin top navigation row)

**AI on this screen** (Level 2 · Suggest; filters are Level 0)
- *Task:* place professions by skill distance from the user's capabilities, size by market viability, explain adjacency.
- *Mock:* precomputed ring, size, match and "connected via" values in `professions.js`.
- *Human role:* choose what to explore; challenge relevance.
- *No AI:* filtering, search and sort are deterministic (AI doc §6).
- *Guardrails (AI doc S03):* similarity ≠ suitability; no single opaque fit score (C-4); show relationship rationale; avoid surfacing only familiar/popular roles (keep frontier bubbles visible); peripheral discovery stays optional.

**Inputs / data**
- `confirmedCapabilities[]`, `professions.js`, `exploredRoles[]`, `shortlist[]`, theme list

**Dependencies**
- Build: top bar, drawer, Match Signal pill, citation chip, toggle, state store
- Data: 02 output (seeded fallback); `professions.js`
- Downstream: 04 (role id), Saved drawer

**Tasks**
- [ ] **[A]** Finalise `professions.js` schema + 12 visible + 3 deeper frontier roles · M
- [ ] **[A]** Canvas: origin, rings, labels, bubbles with size encoding · M
- [ ] **[A]** Smart fit, pan, zoom, recenter, constant-size labels · M
- [ ] **[A]** L1 preview card (4 signals + "not personal fit" line), smart positioning, mobile docking · M
- [ ] **[A]** "Connected via" line (pending C-5 decision) · S
- [ ] **[A]** Theme filter (dim, not remove) + deeper-frontier reveal · S
- [ ] **[A]** Search → pan + highlight + status message · S
- [ ] **[A]** List View grouped by ring, sortable, save/open actions · M
- [ ] **[A]** Visited/saved badges from state · S
- [ ] **[A]** Keyboard + screen-reader pass (labels include all 4 signals) · M
- [ ] **[A]** `?focus=` return behaviour for "← Back to Map" · S
- [ ] **[Team]** Hero CTA on this screen: bubbles-as-primary vs a filled CTA
- [ ] **[Team]** OQ-04/05: bubble count and size-vs-fit comprehension in tests

---

### Stage 04 — Market Landscape Report + NLP Research Partner (`pages/market-report.html`)

**Purpose.** A scannable, stock-report-style briefing on one profession: current reality, 5–10 year foresight, honest trade-offs, and a side AI research partner. Users should be able to state pay, key skill gap and biggest risk within 60 s (concept §21). Concept §11 · AI doc S04, S05, S07.

**UI components**
- 4.1 Sticky role header: "← Back to Map" · role title + industry tag · Save/bookmark · Match Signal pill (expands to 3 sub-scores) · **hero CTA "Visualise This Industry →"**
- 4.2 Left anchor rail (160px; collapses on small screens): Overview · Forecast · Skills · Geography · Pros & Cons · Employers · Similar Roles
- 4.3 Single-column report (max-width 780px; one scroll container)
  - A. KPI strip (exactly 4): Pay (India + global benchmark) · 5–10 yr growth · Viability & AI resilience · Typical pivot time
  - B. Forecast module: SVG chart toggling Demand trajectory (2026–2035) ↔ Compensation (yr 1 → 10); 3 macro drivers; 1–2 disruption uncertainties
  - C. Capability overlap: "What you already bring" (solid teal) vs "What you'll build" (dashed lavender + effort tags)
  - D. Geographic demand: horizontal bars (Bengaluru, MMR, NCR, Tier-2, global hubs) + remote/hybrid feasibility
  - E. Honest trade-offs: Bull Case / Bear Case side by side ("What could go wrong")
  - F. Employer mix + credential sensitivity (degree required vs portfolio-replaceable)
  - G. 4 similar-role chips with match signals
- Citation chips/freshness tags on every market figure
- 4.4 Right NLP Research Partner (340px; open/minimised)
  - Header "Ask anything about [Role]" · "AI Research Partner · You Decide"
  - Context-aware welcome summary
  - 3–4 quick-ask chips
  - Free-text thread with source cues and "verify with a practitioner" closers
  - Sticky footer repeat of "Visualise This Industry →" (shown only when the header CTA is not visible, to keep one hero CTA in view)

**Interactions and behaviours**
- Anchor rail jump links with scroll-spy highlight
- Match Signal pill expands inline (no modal) to sub-scores
- Forecast toggle animates between series; chart has a table fallback for screen readers
- Citation chip click → inline source popover
- Save toggles shortlist
- Similar-role chip → that role's report directly (feedback loop, concept §5)
- Chat: quick-ask chip or typed question → "drafting" → answer with citations; minimise/restore; collapsed by default on laptops, 30% dock on wide screens (OQ-10)
- No scroll trapping between the rail, report and chat

**Visual language notes**
- Editorial, magazine-like rhythm with 32–48px gaps (concept §7.1)
- Section headers can use the reference's two-column pattern (small title left, content right) on wide screens, collapsing to one column
- One bold takeaway sentence per section
- Ruled tables with tabular numbers for geography/employers
- Key numbers emphasised; amber reserved for the hero CTA and highlights

**AI on this screen** (Level 1 · Assist for chat; Level 3 · Prepare for the report draft)
- *Task:* source-grounded synthesis of the role (RAG pattern), with citations, dates, geography and limitations; Q&A grounded in report evidence.
- *Mock:* `reports.js` + `chat-intents.js` (curated intent matching, per concept §18.2). No live LLM.
- *Human role:* weigh pros/cons, judge acceptable risk, verify claims.
- *Guardrails (AI doc S04, S05, S07):* no market facts from "model memory" (every figure cites a mock source and is labelled illustrative); show date/geography/data type; keep evidence distinct from interpretation; don't flatten disagreement; say "insufficient evidence" when data is thin; forecasts are labelled "plausible scenarios, not predictions"; show counter-signals; never state that AI "eliminates" a role because it automates one task.
- *Optional (AI doc S05):* "Explore a related question as a new bubble" → preview + user approval before anything is added to the map. Flag before building.

**Inputs / data**
- `?role=` id, `reports.js`, `chat-intents.js`, `confirmedCapabilities[]` (for overlap), `shortlist[]`

**Dependencies**
- Build: top bar, breadcrumb, Match Signal pill, citation chip, trade-off pair, KPI strip, hero CTA, ai-mock
- Data: 03 role selection (direct URL also works); 02 capabilities (seeded fallback)
- Downstream: 05A (role id), 05B (skill gaps)

**Tasks**
- [ ] **[A]** `reports.js` content for Urban Planner (film role) + 2–3 more roles · L
- [ ] **[A]** Page layout: sticky header, anchor rail, single-column stream, chat dock · M
- [ ] **[A]** Sticky header + Match Signal sub-score expansion + save · M
- [ ] **[A]** Section A KPI strip (4 max) with citation chips · S
- [ ] **[A]** Section B forecast chart with toggle, drivers, uncertainties, table fallback · L
- [ ] **[A]** Section C capability overlap (teal vs lavender) from user state · M
- [ ] **[A]** Section D geography bars + remote feasibility · S
- [ ] **[A]** Section E Bull/Bear trade-offs · S
- [ ] **[A]** Section F employers + credential sensitivity · S
- [ ] **[A]** Section G similar-role chips → report-to-report navigation · S
- [ ] **[A]** Anchor rail scroll-spy + responsive collapse · S
- [ ] **[A]** NLP partner UI: welcome, quick-asks, thread, minimise; default state by viewport · M
- [ ] **[A]** `chat-intents.js` + mock answer engine with citations + "insufficient evidence" fallback · M
- [ ] **[A]** Accessibility: chart alternative, chat live region, landmark structure · M
- [ ] **[Team]** OQ-09 numeric vs band Match Signal default for testing
- [ ] **[Team]** OQ-10 chat open/closed default
- [ ] **[Team]** Decide whether the optional "new bubble from question" (AI S05) is in scope

---

### Stage 05A — Industry Simulation Whiteboard (`pages/simulation.html`)

**Purpose.** Let the user **feel** what the profession looks and feels like day to day, then gut-check fit honestly before investing time or money. Concept §12 · AI doc S06 (+ S09 for feedback).

**UI components**
- 5A.1 Studio top bar (dark `#0e0e10`): "← Back to Market Report" · "[Role] Simulation" · **[Board | Guided Walkthrough]** toggle (rule 6 list-view equivalent)
- 5A.2 Warm whiteboard (`#f6f4ef` + subtle dot-grid), **2×2 default fit on 16:9** (max 4 visible clusters, rule 3)
  - Zone 1: Day-in-the-life video wall (2–3 clips + offline preview fallbacks)
  - Zone 2: Field moodboard (photos) + 3–4 tangible deliverable cards (e.g. Zoning Masterplan, Mobility Blueprint, Policy Deck)
  - Zone 3: Tone & texture meters (Creativity, Field vs Desk, Analytical Rigor, Stakeholder Negotiation, Feedback Loop Speed, Ambiguity Tolerance)
  - Zone 4: 3-question gut-check quiz (scenario cards) → honest feedback card
- Feedback card: affirmation **or** honest friction + 2–3 adjacent-role jumps
- 5A.3 Fixed bottom decision bar: ghost "Explore Another Bubble" · **hero "Confirm Direction & Build Draft Roadmap →"**
- Recenter / fit-to-board control

**Interactions and behaviours**
- Board opens cleanly fitted; optional pan/zoom; cards draggable (positions persist per session)
- Video card click → expands in place (not a nested modal); offline fallback if the clip can't load
- Deliverable card click → flip/expand to show what it is and who it's for
- Guided Walkthrough steps through the 4 zones linearly (keyboard and screen-reader friendly)
- Quiz: one scenario at a time; user answers before any AI feedback (think-first, principle 07)
- Feedback reveals after the 3rd answer; mismatch → 1-click jumps to adjacent bubbles (feedback loop to 03/04)
- Writes `quizResponses`
- Hero CTA → 05B with the role confirmed as the user's direction (user-authored)

**Visual language notes**
- This is where the reference's light, warm aesthetic fits best: off-white board, black line work, hand-drawn single-stroke annotations, full-bleed photography with short captions
- Zone headers as icon + short title + one line (reference's focus-area grid)
- Tone meters as clean horizontal spectra with labelled ends (never colour alone)
- Keep provenance colours on the light surface (dashed lavender for AI feedback; check contrast)

**AI on this screen** (Level 2 · Suggest)
- *Task:* curate practitioner media and structure role reality (AI S06); score scenario answers against tone metrics and give honest, non-sycophantic feedback + adjacent suggestions.
- *Mock:* `simulations.js` with fixed media, tone scores and rule-based feedback per answer pattern.
- *Human role:* react emotionally and practically; decide whether the role resonates.
- *Guardrails (AI doc S06, S09; concept §15, §19 risk 05):* include mundane and difficult realities, not just glossy clips; never call one clip "a typical day"; keep direct quotes distinct from AI paraphrase; credit sources; if answers contradict the role's reality, say so gently instead of agreeing; never tell the user which role to choose.

**Inputs / data**
- `?role=` id, `simulations.js`, `quizResponses`

**Dependencies**
- Build: top bar, breadcrumb, toggle, hero CTA, trade-off pair, AI-draft style, ai-mock
- Data: 04 (entry point + role id; direct URL works); `professions.js` for adjacent suggestions
- Downstream: 05B (confirmed role), 03/04 (mismatch jumps)

**Tasks**
- [ ] **[B]** `simulations.js` for Urban Planner (film) + 1–2 more roles, incl. offline media fallbacks · L
- [ ] **[B]** Studio top bar + Board/Guided toggle · S
- [ ] **[B]** Whiteboard surface, 2×2 default fit, optional pan/zoom, recenter · M
- [ ] **[B]** Zone 1 video cards with in-place expand + fallback · M
- [ ] **[B]** Zone 2 moodboard + deliverable cards (expand) · M
- [ ] **[B]** Zone 3 tone meters (6, labelled ends) · S
- [ ] **[B]** Zone 4 quiz flow + mock feedback engine + adjacent-role jumps · M
- [ ] **[B]** Draggable cards with session persistence · M
- [ ] **[B]** Guided Walkthrough linear mode · M
- [ ] **[B]** Bottom decision bar; confirm direction → 05B · S
- [ ] **[B]** Accessibility + light-surface contrast check for provenance colours · S
- [ ] **[Team]** OQ-11 media sourcing for the demo; OQ-12 3 vs 5 quiz questions

---

### Stage 05B — Instant Co-Design Roadmap (`pages/roadmap.html`)

**Purpose.** Turn the confirmed direction into an **editable v0.1 draft** plan shaped by real-life constraints, which the user owns by locking, editing or swapping steps. Concept §13 · AI doc S10 (+ S08 for notes).

**UI components**
- 5B.1 Draft header: amber dashed badge "DRAFT v0.1 · WORK IN PROGRESS — CO-DESIGN WITH AI" · subtitle · "N of M steps confirmed by you" counter
- 5B.2 Constraint strip (one compact row):
  - Time: Keep current job (8 hrs/wk) · Part-time (15) · Full-time / sabbatical
  - Budget & route: Low-cost / portfolio-led · Targeted certifications · Formal degree
  - Target market: India Metro · Global / Remote
- 5B.3 Four phase columns/rows (max 4, rule 3)
  - Phase 1 · Low-Risk Validation (weeks 1–4, ≈ ₹0)
  - Phase 2 · Core Skill Bridging (months 2–4)
  - Phase 3 · Proof-of-Work Portfolio (months 5–8)
  - Phase 4 · Strategic Entry & Bridge Roles (months 9–12)
- Step cards: dashed lavender (AI draft) → solid teal when locked; each shows "what this tests", effort, cost, prerequisites
- Per-step controls: Lock/Confirm · Edit · Swap alternative
- 5B.4 Co-Design Notes scratchpad + Export/Share (mock PDF/print view)
- Each phase or step pairs its benefit with a risk/caveat (rule 8)

**Interactions and behaviours**
- Toggling a constraint visibly ripples through the phases (durations, steps swapped) with no reload; **locked steps never change**
- Lock → solid teal + ✓; unlock allowed
- Edit → inline text edit; provenance becomes "edited by you"
- Swap → cycles through `alternatives[]` that fit current constraints
- Counter updates live
- Notes autosave; the user's text is never rewritten
- Export opens a print-friendly view (capabilities + role + roadmap) for a mentor (OQ-15)
- Writes `roadmapStepLocks` + constraints

**Visual language notes**
- Back to the dark `#0b0b0d` studio palette to signal "structured action"
- Phase headers with large numerals (reference pattern)
- Optional looping-line illustration connecting the 4 phases as a journey
- Calm and spacious; constraint strip stays compact at the top

**AI on this screen** (Level 3 · Prepare — drafts, never commits)
- *Task:* constraint-aware sequencing of low-risk experiments and steps; each step says which assumption it tests (AI S10).
- *Mock:* `roadmaps.js` templates + constraint variants + alternatives; skill-gap steps derived from the 04 overlap data.
- *Human role:* set constraints, edit, swap and lock commitments.
- *Guardrails (AI doc S08, S10):* never promise employability or a job; don't assume unpaid work or courses are feasible for everyone; show effort/cost/prerequisites where known; plans are optional and adaptable; never silently rewrite or delete user notes; locked steps are never overwritten.

**Inputs / data**
- Confirmed role, `constraints`, 04 skill gaps, `roadmaps.js`, `roadmapStepLocks`

**Dependencies**
- Build: provenance state machine, AI-draft/confirmed styles, segmented toggles, hero CTA, ai-mock
- Data: 05A confirmed direction (direct URL works with a default role); 04 gaps; 01 constraints
- Downstream: Export view; Profile & Constraints drawer (constraint edits sync)

**Tasks**
- [ ] **[B]** `roadmaps.js`: 4 phases × steps × alternatives × constraint variants for the film role · M
- [ ] **[B]** Draft header + confirmed counter · S
- [ ] **[B]** Constraint strip (3 toggles) wired to state · S
- [ ] **[B]** Mock recalculation: constraints → durations/steps; locked steps preserved · M
- [ ] **[B]** Step card with Lock / Edit / Swap + provenance states · M
- [ ] **[B]** "What this tests" + effort/cost/prerequisites + caveat on each step · S
- [ ] **[B]** Co-Design Notes scratchpad (autosave; never rewritten) · S
- [ ] **[B]** Export/Share print view · M
- [ ] **[B]** Accessibility: lock/edit/swap keyboard flows; change announcements · S
- [ ] **[Team]** OQ-13: whether steps link to external resources (and how to avoid a course-sales funnel)

---

## 6. Definition of Done (every screen)

A screen isn't done until all of these are true:

- [ ] Exactly **one** high-contrast hero CTA; everything else ghost/secondary (rule 1)
- [ ] No nested modals; full-screen view + top stepper + explicit "← Back" (rule 2)
- [ ] ≤ 4 KPIs / ≤ 4 visible clusters / ≤ 4 phases (rule 3)
- [ ] Provenance styling correct: AI = dashed lavender, user = solid teal, data = citation chip; always with a text label (rule 4)
- [ ] Bubble Map encoding untouched, professions only (rule 5)
- [ ] Spatial views have a working List/Guided alternative (rule 6)
- [ ] No directive verdicts; language is "Match Signal", "Trade-offs to Weigh", "Draft for Your Review" (rule 7)
- [ ] Every upside is paired with a risk/Bear Case (rule 8)
- [ ] Mock data only; no auth/backend/database (rule 9); all market figures labelled illustrative
- [ ] ≥ 35–40% negative space; Urbanist + Inter; correct surface colour
- [ ] Passes the 5-second orientation check: what am I looking at, why does it matter, what next (concept §7.2)
- [ ] Keyboard-only and screen-reader walkthrough completed; reduced motion respected
- [ ] Works at 1280×720 (film/projector), 1440×900 and 390px wide
- [ ] Opens standalone with seeded sample state (no dependency on visiting earlier stages)
- [ ] PR reviewed by the other person before merge (AGENTS.md conventions)

---

## 7. Open decisions to track

| ID | Decision | Blocks | Owner |
| :-- | :-- | :-- | :-- |
| C-1 / C-2 / C-3 | Confirm the Easee report is a mood reference only; supply a real PIVOT brand deck if one exists | §2 visual notes | Team |
| C-5 | Add "Connected via…" to the 03 preview card? | 03 preview | Team |
| C-7 | Stepper labels vs 6 pages | Shared stepper | Team |
| OQ-01 | Which constraints to ask in 01 vs 05B | 01, 05B | B |
| OQ-02 | Reflection mechanism | 02 | B + team |
| OQ-04 / OQ-05 | Bubble count; size-vs-fit comprehension | 03 | A |
| OQ-09 | Numeric vs band Match Signal default | Shared pill, 03, 04 | Team |
| OQ-10 | Chat default open/closed | 04 | A |
| OQ-11 / OQ-12 | Media sourcing; quiz length | 05A | B |
| OQ-13 / OQ-15 | External resource links; export format | 05B | B |
| OQ-14 | Shortlist compare view (AI doc S09) — in or out? | Saved drawer | Team |
| — | Hero CTA on Stage 03 (bubbles-as-primary vs filled button) | 03 | Team |
| — | `src/scripts/data/` subfolder (not in AGENTS.md structure) | Data files | Team |
| — | Optional "question → new bubble" branch (AI doc S05) | 04 | Team |
