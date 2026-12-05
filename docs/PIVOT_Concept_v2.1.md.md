# PIVOT — Master Concept Document
**A calm, evidence-led career exploration and transition platform for mid-career professionals**

* **Version:** 2.1 (Simplicity, Information Architecture & Seamless UX Edition)
* **Date:** 5 December 2026
* **Consolidates:** PIVOT Master Concept Document v1.1, Core 5-Stage Product Vision, Concept Film Prototype Learnings, and Sprint HMWs
* **Status:** Living single source of truth. All market figures used in examples and prototypes are illustrative unless cited.

---

## How to Use This Document

This is the single source of truth for **PIVOT**. It resolves the architectural drift in v1.1 by placing **radical simplicity and effortless navigation** at the center of the entire product. Every screen, data point, and AI behavior in this document must earn its place by making a mid-career professional's decision clearer—never heavier.

### Status System
Every element in this document carries one of five statuses so suggestions are never mistaken for locked decisions:

| Status | Meaning | How to Treat It |
| :--- | :--- | :--- |
| **Team idea** | Core direction established in team ideation. | Build toward it; refine through user feedback. |
| **Proposed** | New structural or UX addition introduced in v2.1. | Review as a team before locking into build. |
| **Open** | Unresolved product or design question. | Tracked in Section 20; do not resolve silently. |
| **In test** | Built into the prototype to gather real user evidence. | Treat as an experiment; update based on findings. |
| **Decided** | Locked by the team and logged in Section 22. | Change only via a new Decision Log entry. |

### What Changed from v1.1 to v2.1
1. **Radical Simplification (9 Layers → 5 Seamless Stages + 2 Quiet Foundations):** Removed the sprawling FigJam/Miro workspace bloat (nested sub-canvases, custom wallpapers, 8 sticky-note types, 7 mixed bubble entity types, and a standalone foresight suite). Replaced it with one fluid, intuitive 5-stage journey where foresight lives directly inside the role's 5–10 year forecast.
2. **Added Full Information Architecture Breakdown (Section 6):** Complete sitemap, screen hierarchy, content inventory, wayfinding/navigation rules, progressive disclosure tiers, and state persistence.
3. **Added UX Simplicity & Seamless Navigation Framework (Section 7):** Directly addresses why early high-density prototype screens failed on navigability and establishes strict layout, chunking, and wayfinding laws.
4. **Resolved v1.1 Contradictions:**
   * Locked the **Bubble Map** to one clean spatial rule: *Origin = current capabilities; Distance = new skills required; Bubble size = market size & viability; Bubbles = professions/domains.*
   * Resolved the "Simulation" naming conflict—explicitly embracing the **Industry Simulation Whiteboard** as an honest, grounded test-drive.
   * Removed leftover interactions from the rejected first HTML prototype (right-click context menus, left-to-right node graphs, 12-field manual research arrows) and removed misplaced roadmap clutter.
5. **Retained the Best of v1.1:** Kept dynamic intent (over static personas), choice-driven vs. necessity-driven transition contexts, the Evidence & Provenance trust system, India-first + Global benchmarks, tiered AI autonomy, and explicit risk/tension tracking.

---

## 1. Executive Summary

### 1.1 The Concept
**PIVOT** is a calm, guided career-transition platform for mid-career professionals navigating a shifting employment landscape. It turns career fog into structured clarity across five intuitive stages: **Adaptive Onboarding**, **Guided Reflection**, an **Origin-Centered Bubble Map**, a **Stock-Style Market Landscape Report (with an NLP Research Partner)**, and an **Industry Simulation Whiteboard** that flows into an **Instant Co-Design Roadmap**.

PIVOT is neither a rigid job-matching algorithm nor an overwhelming research whiteboard. It is a **guided clarity engine**: AI handles the heavy synthesis—translating lived experience into capabilities, mapping live market intelligence, and drafting realistic constraint-aware steps—while the user stays effortlessly in control of every judgment and choice.

### 1.2 Core Proposition
PIVOT connects a mid-career professional's real, transferable capabilities with honest, digestible market intelligence and hands-on industry previews—so they can explore boldly, test-drive realistically, and co-design a transition plan they genuinely own.

### 1.3 The Simplicity Mandate
> **Information accuracy without effortless navigation is still a broken product.**
> Mid-career transitioners are already cognitively exhausted and anxious. PIVOT must feel like *exhaling*—giving them depth on demand without ever burying them in dashboards, jargon, or maze-like navigation.

### 1.4 Product Boundary
PIVOT never claims to know the single "best career" for a person. It uses transparent, grounded language—*"Match Signal"*, *"Trade-offs to Weigh"*, *"Draft for Your Review"*—and always pairs opportunity with honest risks and real-world constraints.

### 1.5 Overarching & Pillar How Might We (HMW) Statements
* **Overarching HMW:** *How might we help mid-career transitioners navigate an uncertain market with clarity and agency, so they can take grounded, future-resilient career steps?*
* **Self-Understanding & Agency:** *How might we enable mid-career transitioners to understand their own capabilities and align personal values, aspirations, and choices with the market landscape so they retain agency over meaningful decisions?*
* **Market Clarity:** *How might we give mid-career professionals a clear, grounded view of how target roles are actually evolving in a rapidly changing market, so they can separate genuine capability gaps from hype?*
* **Early Validation:** *How might we enable experienced workers navigating career uncertainty to test and validate adjacent career directions before committing to costly courses or extended career breaks?*
* **AI Without Offloading:** *How might we use AI to facilitate deeper self-reflection without encouraging cognitive offloading or replacing an individual's own judgment?*

### 1.6 The Seamless Journey in One Line
**Onboard lightly** (capture dynamic intent) → **Reflect clearly** (peel back the noise to reveal transferable capabilities) → **Explore spatially** (glide across an origin-centered bubble map of professions) → **Evaluate honestly** (scan a stock-style market landscape + ask the side AI partner) → **Simulate & Co-Design** (explore a tactile industry whiteboard + gut-check quiz, then shape an instant work-in-progress roadmap).

---

## 2. Problem Context and Intended Value

### 2.1 Core Problem Statement (v1.0)
> Naina, a mid-career professional in a shifting job market, struggles to recognise and connect her transferable capabilities with fragmented, fast-evolving market intelligence—risking career decisions driven by assumptions and short-term trends rather than informed judgment.

### 2.2 Four Connected Breakdowns
| Gap | The Lived Reality for Mid-Career Professionals |
| :--- | :--- |
| **1. Self-Articulation Fog** | Experienced workers describe themselves through past job titles (*"10 years in operations"*) rather than the transferable capabilities embedded in their work (*systems coordination, stakeholder negotiation, process redesign*). |
| **2. Fragmented Market Data** | Credible insight on pay, real demand, regional hiring, and required skills is scattered across job boards, anecdotes, and outdated blogs—requiring hours of exhausting guesswork. |
| **3. Future Blindness** | Today's hiring volume does not guarantee tomorrow's viability. Professionals struggle to see 5–10 year disruption risks, AI impact, and emerging adjacent domains. |
| **4. Romanticised Expectations & High Stakes** | Career content sells glossy titles while hiding day-to-day realities. Meanwhile, mid-career moves carry real financial, family, and time stakes—making costly blind leaps dangerous. |

### 2.3 Why Simplicity + AI Is Essential
Rigid questionnaires and generic job portals fail because every mid-career transitioner arrives with a unique mix of history, constraints, and urgency. **AI** is essential to synthesize non-linear experience and scattered market data dynamically—while **Information Simplicity** is essential so that all this intelligence feels effortless to read, navigate, and act upon.

---

## 3. Scope: Users, Geography, Delivery & Accessibility

### 3.1 Primary Audience
Mid-career professionals (defined by meaningful accumulated work experience, responsibility, and life/financial stakes—not age alone) navigating either:
* **Choice-Driven Transitions:** Seeking growth, renewed purpose, better compensation-to-workload balance, or curiosity about a new domain. *(Needs calm exploration and low-risk testing.)*
* **Necessity-Driven Transitions:** Responding to layoffs, restructuring, automation, or declining sector demand. *(Needs immediate clarity, realistic constraints, and fast bridge pathways.)*

Both contexts use the exact same seamless architecture; AI subtly adapts pacing, urgency, and constraint defaults without stereotyping the user.

### 3.2 Geography
* **Status:** Proposed (In test in prototype)
* **India-First with Global Benchmarks:** Defaults to Indian hiring realities (Bengaluru, Mumbai MMR, Delhi NCR, Tier-2 hubs, INR salary ranges, local policy/market drivers) while showing global benchmarks alongside for remote or international mobility.

### 3.3 Delivery & Business Model
* **Status:** Open (OQ-16)
* Potential channels: Direct-to-professional (freemium/subscription), Career Counsellor & Coach companion workspace, Corporate Outplacement/Internal Mobility, or Alumni/University Networks.

### 3.4 Accessibility & Inclusive Navigation
* **Spatial + List Parity:** Every spatial view (Bubble Map, Simulation Whiteboard) provides a **1-click structured List/Grid View toggle** for keyboard users, screen readers, and anyone who prefers linear scanning over panning/zooming.
* **Never Colour Alone:** Every semantic state pairs colour with explicit text labels, icons, or border styles (e.g., dashed = AI draft, solid = user-confirmed).
* **Zero Dead-Ends:** Users can pause, bookmark, return to any prior stage, and resume without losing context.

---

## 4. Product Principles

Eight clear, non-negotiable principles (distilled from v1.1's 12 rules plus v2.1's UX simplicity mandate) used to settle every design decision:

| # | Principle | What It Means in Practice |
| :--- | :--- | :--- |
| **01** | **Radical Simplicity First** | Every screen has **one clear cognitive job** and **one obvious primary action**. Complexity is hidden until the user asks for it. |
| **02** | **Effortless Wayfinding** | Users always know where they are, where they came from, and how to go back or forward in one click—zero trapped modals or mystery menus. |
| **03** | **User Agency Over Algorithms** | AI illuminates options and drafts plans; the user interprets, confirms, edits, and decides. Never output *"Best Career for You."* |
| **04** | **Exploration Without Penalty** | Stepping away from your current skill set is framed as *curiosity and growth*, never as failure or "wrong direction." |
| **05** | **Honest Evidence & Reality** | Always pair pros with cons, show 5–10 year trade-offs, separate verified signals from AI estimates, and show real day-to-day work without romance. |
| **06** | **Dynamic Intent, Not Fixed Boxes** | Capture evolving motivations, urgency, and constraints rather than trapping users in a static personality label. |
| **07** | **Think-First Metacognition** | Prompt the user's own reaction (reflection, gut-check quiz, lock/swap steps) before letting AI finalize conclusions—preventing cognitive offloading. |
| **08** | **Real-World Grounding** | Time, budget, family obligations, and geography are first-class inputs, not afterthoughts. |

---

## 5. Experience Architecture (The 5-Stage Seamless Flow)

Instead of v1.1's fragmented 9-layer graph, PIVOT v2.1 organizes the entire experience into **5 intuitive, linear-yet-revisitable stages** supported by **2 quiet cross-cutting foundations**:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                       PIVOT — 5-STAGE SEAMLESS FLOW                          │
├──────────────┬──────────────┬──────────────┬──────────────┬──────────────────┤
│  STAGE 01    │  STAGE 02    │  STAGE 03    │  STAGE 04    │    STAGE 05      │
│  Onboard     │  Reflect     │  Explore     │  Evaluate    │ Simulate & Plan  │
│              │              │              │              │                  │
│ Dynamic      │ Peel Back    │ Origin-      │ Stock-Style  │ 5A: Whiteboard   │
│ Intent &     │ Noise ->     │ Centered     │ Market       │     Simulation   │
│ Context      │ Core         │ Infinite     │ Landscape    │     + Gut-Check  │
│              │ Capabilities │ Bubble Map   │ + Side NLP   │ 5B: Instant WIP  │
│              │              │              │   Chatbot    │     Roadmap      │
└──────────────┴──────────────┴──────────────┴──────────────┴──────────────────┘
       ▲              ▲              ▲              ▲                ▲
       └──────────────┴──────────────┴──────────────┴────────────────┘
              (Users can step back or switch domains at any point)

════════════════════════════════════════════════════════════════════════════════
  QUIET FOUNDATION A: Contextual AI Partner (High autonomy for research; low for judgment)
  QUIET FOUNDATION B: Evidence & Provenance Layer (Source tags, freshness, honest caveats)
════════════════════════════════════════════════════════════════════════════════
```

### Stage Summary Table
| Stage | Core Cognitive Job | Key Inputs | Key Outputs | Status |
| :--- | :--- | :--- | :--- | :--- |
| **01. Adaptive Onboarding** | Set context & intent lightly | Role history, transition trigger, priorities, basic constraints | Dynamic Intent Profile (editable anytime) | Team idea |
| **02. Guided Reflection** | Surface real transferable strengths | Concrete work stories, aspirations, energy drains/gains | Confirmed Capability Origin ("Clear Mirror" Profile) | Open (mechanism in design) |
| **03. Infinite Bubble Map** | Discover professions spatially | Capability Origin + Market intelligence + Domain filters | Interactive 360° map of professions by skill distance & viability | In test |
| **04. Market Landscape** | Evaluate a role objectively | Selected profession bubble + User queries | Scannable stock-style report (incl. 5–10 yr forecast) + NLP Q&A | In test |
| **05A. Industry Simulation** | Feel the reality & gut-check fit | Selected role media, outputs, tone metrics, quiz answers | Emotional & practical gut-check + adjacent suggestions if mismatched | In test |
| **05B. Co-Design Roadmap** | Turn choice into realistic steps | Confirmed direction + Time/Budget/Geography toggles | Editable v0.1 WIP Roadmap with user-locked actionable steps | In test |

### Protected Feedback Loops (Without Creating a Maze)
* **Simulation → Bubble Map:** If the 3-question gut-check reveals a mismatch (e.g., user dislikes slow municipal timelines), PIVOT offers 1-click jumps to 2–3 adjacent bubbles with faster feedback loops.
* **Market Landscape → Adjacent Role:** Clicking a similar role chip at the bottom of a report transitions seamlessly into that role's report without forcing the user back to the map.
* **Any Stage → Edit Profile/Constraints:** Changing a capability or constraint updates match signals and roadmaps automatically.

---

## 6. Information Architecture (IA) Breakdown

*Status: Proposed (New in v2.1)*

This section defines the complete structural blueprint of PIVOT—what lives where, how screens connect, how information is layered, and how users navigate effortlessly without ever losing orientation.

### 6.1 Global Sitemap & Screen Hierarchy

```text
PIVOT Application Shell
│
├── [Persistent Global Top Bar] (Height: 56px, minimal, always visible)
│   ├── Brand Mark ("PIVOT") ──► Returns to Stage 03 (Bubble Map Home)
│   ├── Visual Progress Stepper ──► [1. Profile] · [2. Map] · [3. Market Report] · [4. Simulation] · [5. Roadmap]
│   ├── Shortlist Drawer Trigger ──► ("Saved · N" — lightweight slide-over, never blocks screen)
│   └── Profile & Constraints Pill ──► Quick-edit capabilities, goals, or constraints
│
├── 01 / ONBOARDING (First-Time Entry — 2–3 lightweight cards, < 90 seconds)
│   ├── 1.1 Transition Trigger & Clarity Selector (Choice vs. Necessity; Exploring vs. Validating)
│   ├── 1.2 Background Seed (Current role / optional CV paste / 3-line story)
│   └── 1.3 Top Priorities & Hard Constraints (Time, Income floor, Location)
│
├── 02 / REFLECTION STUDIO (Guided Self-Discovery — Mirror Metaphor)
│   ├── 2.1 Concrete Work Moments Prompt (2–3 real projects/wins/challenges)
│   ├── 2.2 AI Capability Extraction Cards (Accept / Rename / Reject pills)
│   └── 2.3 Aspiration & Energy Compass (What I want more of vs. less of)
│       └── CTA: "Generate My Career Landscape →"
│
├── 03 / BUBBLE MAP HOME (Primary Spatial Discovery Hub)
│   ├── 3.1 Top Filter & View Bar (Domain pills + Search input + [Map | List] View Toggle)
│   ├── 3.2 Interactive 360° Origin Canvas
│   │   ├── Center Origin Node (User's Confirmed Capabilities)
│   │   ├── Concentric Skill Rings (Ring 1: Adjacent | Ring 2: Exploratory | Ring 3: Frontier)
│   │   ├── Sized Profession Bubbles (Diameter = Market Size & Viability)
│   │   └── Lightweight Hover Card (Role Title, Match Signal, Skill Gap, Market Size)
│   └── 3.3 Minimal Floating Bottom Bar (Zoom − / 100% / + / Recenter + 1-line Spatial Legend)
│
├── 04 / MARKET LANDSCAPE VIEW (Full-Viewport Dedicated Page — NOT a cramped modal)
│   ├── 4.1 Sticky Role Header
│   │   ├── Back Breadcrumb ("← Back to Map")
│   │   ├── Role Title + Industry Tag + Save/Bookmark Icon
│   │   ├── Transparent Match Signal Pill (e.g., 84/100 — click to expand 3 sub-scores)
│   │   └── Primary CTA: "Visualise This Industry →"
│   ├── 4.2 Left Quick-Jump Anchor Rail (160px, collapses on small screens)
│   │   └── Overview · Forecast · Skills · Geography · Pros & Cons · Employers · Similar Roles
│   ├── 4.3 Center Scrollable Report Stream (Clean single-column rhythm, max-width 780px)
│   │   ├── Section A: Snapshot KPI Strip (4 high-signal metrics only: Pay, 5–10 Yr Growth, Viability, Pivot Time)
│   │   ├── Section B: 5–10 Year Market & Compensation Forecast (Toggleable clean SVG chart)
│   │   ├── Section C: Capability Overlap & Skill Gaps (What You Bring vs. What You'll Build)
│   │   ├── Section D: Geographic Demand & Remote Feasibility
│   │   ├── Section E: Honest Trade-Offs (Bull Case / Pros vs. Bear Case / Cons)
│   │   ├── Section F: Employer Mix & Credential Sensitivity
│   │   └── Section G: Similar & Adjacent Roles (Clickable ticker cards)
│   └── 4.4 Right Collapsible NLP Research Partner (340px, toggleable Open/Minimized)
│       ├── Context-Aware Welcome Summary
│       ├── 3–4 Suggested High-Value Questions
│       ├── Free-Text Chat Thread (with source/verification cues)
│       └── Sticky Footer CTA Repeat: "Visualise This Industry →"
│
├── 05A / INDUSTRY SIMULATION WHITEBOARD (Dedicated Studio View)
│   ├── 5A.1 Studio Top Bar ("← Back to Market Report" | "[Role] Simulation" | [Board | Guided Walkthrough] Toggle)
│   ├── 5A.2 Organized 4-Zone Tactile Whiteboard (Warm studio canvas, pannable/zoomable + clean default fit)
│   │   ├── Zone 1: Day-in-the-Life Videos (2–3 curated YouTube/online clips)
│   │   ├── Zone 2: Visual Moodboard & Real Outputs (Photos + Tangible Deliverable Cards)
│   │   ├── Zone 3: Profession "Tone" & Texture Meters (Creativity, Field vs. Desk, Rigor, Pace, People)
│   │   └── Zone 4: 3-Question Gut-Check Quiz (Interactive scenario card -> Honest Feedback)
│   └── 5A.3 Fixed Bottom Decision Bar ("Explore Another Bubble" | Primary CTA: "Build Draft Roadmap →")
│
└── 05B / CO-DESIGN ROADMAP STUDIO (Instant Work-in-Progress Action Plan)
    ├── 5B.1 Draft Header ("DRAFT v0.1 · Work in Progress — Co-Design With AI" + Confirmed Steps Counter)
    ├── 5B.2 Live Constraint Control Bar (Time/Week | Budget Route | Target Geography)
    ├── 5B.3 4-Phase Actionable Timeline
    │   ├── Phase 1: Low-Risk Validation (Weeks 1–4)
    │   ├── Phase 2: Core Skill Bridging (Months 2–4)
    │   ├── Phase 3: Proof-of-Work Portfolio (Months 5–8)
    │   └── Phase 4: Strategic Entry & Bridge Roles (Months 9–12)
    │   └── Per-Step Controls: [Lock/Confirm] · [Edit] · [Swap Alternative]
    └── 5B.4 Co-Design Scratchpad & Export Bar (Personal notes + Share/Export PDF for mentors)
```

### 6.2 Progressive Disclosure Tiers (Controlling Information Weight)
To prevent overwhelming users while keeping deep research intact, every piece of data follows a strict 4-tier hierarchy:

| Tier | User State | What Is Visible | Example (Urban Planner) |
| :--- | :--- | :--- | :--- |
| **L0 — Glance** | Scanning the Bubble Map | Name, Ring Position, Bubble Size | *"Urban Planner"* in Ring 2, medium-large amber orb |
| **L1 — Preview** | Hovering a bubble / Top of Report | 3–4 core signals only | Match `84%` · `₹8L–22L` · `+14.2% Growth` · `9–14 mo pivot` |
| **L2 — Deep Read** | Scrolling the Market Report / Whiteboard | Structured cards, charts, pros/cons, videos, tone sliders | Full 5–10 yr curve, GIS/policy gaps, Bear Case bureaucracy risks |
| **L3 — On-Demand Query** | Clicking sources or asking the NLP Chatbot | Granular methodology, edge-case Q&A, source citations | *"Can I enter without an M.Plan?"* or source/date popover |

### 6.3 Navigation & Wayfinding Rules
1. **No Nested Modals:** Never open a full-screen popup on top of another full-screen popup. Stages 03, 04, 05A, and 05B operate as **clean full-viewport views** connected by a persistent top stepper and explicit `← Back` breadcrumbs.
2. **Maximum 2 Clicks to Anywhere:** From any screen, a user can return to the Bubble Map in 1 click, jump to any previously viewed stage via the top stepper in 1 click, or switch to a saved role via the Shortlist drawer in 2 clicks.
3. **Predictable Scrolling:** Only **one** primary scroll container exists per view (e.g., the center report column in Stage 04), with native smooth wheel/trackpad scrolling and zero scroll-trapping between sidebars.
4. **Search Always Available on the Map:** Users who already have a profession in mind can type it into the map search bar to smoothly pan and highlight that bubble instantly, rather than hunting visually.

### 6.4 Cross-Stage State & Context Persistence
The following user state persists seamlessly across all screens so the user never repeats themselves:
* `intentProfile` (clarity, urgency, primary motivations)
* `confirmedCapabilities[]` (drives Bubble Map ring placement & Report overlap matrix)
* `constraints` (`hoursPerWeek`, `budgetRoute`, `targetGeo` — dynamically reshapes Roadmap)
* `exploredRoles[]` & `shortlist[]` (visualized subtly on the map as "visited" / "saved" indicators)
* `quizResponses` & `roadmapStepLocks` (preserves every user-authored choice)

---

## 7. UX Simplicity & Seamless Navigation Framework

*Status: Proposed (Critical Addition in v2.1)*

### 7.1 Post-Mortem: Why Earlier Prototype Screens Failed on UX & Navigation
While earlier prototypes contained accurate domain content and attractive dark styling, testing and review exposed five major usability failures that v2.1 explicitly eliminates:

| What Went Wrong Before | Why It Hurt the User | How v2.1 Fixes It |
| :--- | :--- | :--- |
| **1. Information Dumping ("Wall of Bento Boxes")** | Packing 8+ dense report widgets, charts, sub-scores, and an always-open chatbot into a cramped popup made scanning exhausting. | **Single-Column Editorial Rhythm + Left Anchor Rail:** The Market Report reads top-to-bottom like a calm magazine/briefing with generous breathing room (`32px–48px` section gaps) and a collapsible chatbot. |
| **2. Spatial Disorientation** | Infinite panning canvases and scattered floating whiteboard cards made users lose track of where they were or miss off-screen content. | **Smart Initial Fit + Guided Zones + List View Toggle:** Both the Bubble Map and Whiteboard open cleanly framed in the viewport with a 1-click *Recenter* button and a linear *List / Guided Walkthrough* alternative. |
| **3. Hidden & Unclear Interactions** | Relying on right-click context menus, unlabeled canvas gestures, or subtle inline buttons forced users to guess what was clickable. | **100% Explicit Affordances:** Zero right-click-only features. Every interactive element has a clear button label, hover state, and obvious next step. |
| **4. Competing Calls to Action** | Multiple colored buttons per screen created decision paralysis (violating Hick's Law and Von Restorff Effect). | **One Hero CTA Per Screen:** Only ONE action per stage uses the primary high-contrast fill; all secondary actions use quiet ghost styling. |
| **5. Modal-on-Modal Claustrophobia** | Stacking full-screen popups over blurred backgrounds broke spatial mental models and made going "Back" unpredictable. | **True View Transitions + Persistent Stepper:** Moving from Map → Report → Simulation → Roadmap updates a clean top journey bar so users can jump backwards or forwards cleanly. |

### 7.2 The Five Laws of Information Simplicity for PIVOT
1. **The 5-Second Orientation Rule:** Within 5 seconds of landing on any screen, a first-time user must understand: *(a) What am I looking at? (b) Why does it matter to me? (c) What can I click next?*
2. **The 4-Item Chunking Budget (Miller's Law):** Never display more than **4 KPIs** in a top strip, **4 visible clusters** on the whiteboard viewport, or **4 phases** in the roadmap. Hide secondary metrics behind clean expandable accordions or tabs.
3. **Calm Whitespace Ratio:** Maintain at least **35–40% open negative space** across every viewport. Dark-mode obsidian (`#0b0b0d`) and studio whiteboard (`#f6f4ef`) surfaces should feel spacious, never boxed-in.
4. **Plain Human Copy Over Consultant Jargon:** Write *"What you already bring"* instead of *"Transferable Competency Alignment Matrix."* Write *"What could go wrong"* alongside *"Bear Case."*
5. **Graceful Dual-Mode Navigation (Explore vs. Direct):** Support both curious wanderers (panning bubbles, browsing whiteboard cards) and stressed, time-poor switchers (search bar, List View, Anchor Rail jump links, Guided Walkthrough mode).

### 7.3 Stage-by-Stage Seamlessness Checklist
* **Bubble Map:** Show **10–12 well-spaced bubbles** in the initial viewport (never 30 overlapping circles). Reveal deeper frontier bubbles smoothly as the user zooms out or filters. Keep the legend to **6 words max**: `Distance = New skills · Size = Market size`.
* **Market Landscape:** Anchor the user with a sticky top bar containing `← Map`, the role title, and the primary CTA `"Visualise This Industry →"`. Keep the AI Research Partner **minimized to a sleek side tab or slim drawer** by default on smaller viewports (and clean 30% dock on 16:9 screens) so the report never feels squished.
* **Industry Simulation Whiteboard:** Arrange the 4 clusters in a clean **2×2 grid layout by default** that fits inside a 16:9 screen without requiring chaotic zooming to find basic content—while still letting users drag cards, click videos to expand, and pan freely if they want to explore like a studio board.
* **Co-Design Roadmap:** Keep constraint toggles in one compact horizontal strip at the top so changing *Hours/Week* or *Budget* visibly ripples through the 4 phases below without page reloads or hidden settings drawers.

---

## 8. Stage 01 — Adaptive Onboarding & Dynamic Intent

*Status: Team idea (Mechanism proposed)*

### Purpose
Capture just enough context in under 90 seconds to personalize the experience without feeling like a bureaucratic form—replacing static personas with a lightweight, editable **Intent Profile**.

### Inputs
1. **Transition Context:** *Choice-driven* (seeking growth/curiosity/balance) vs. *Necessity-driven* (role changing, layoff, urgency).
2. **Starting Clarity:** *Exploring openly* · *Comparing a few directions* · *Validating one specific role*.
3. **Lightweight Background Seed:** Current role, years of experience, and optional CV/LinkedIn paste or a 2-sentence summary.
4. **Core Priorities & Boundaries:** Top 2 priorities (e.g., *Income, Sustainability, Impact, Creativity, Stability*) + optional geography.

### Mechanisms & Simplicity Rules
* Progressive 3-card conversational flow (1 question cluster per screen—never a 20-field form).
* **"Skip / I'm not sure yet"** is always a valid option.
* Internally maps intent into one of 4 fluid modes (*Explorer, Direction Seeker, Validator, Transition Planner*) to tune pacing—without forcing the user to learn mode jargon.

### Outputs
* An editable **Dynamic Intent Profile** that informs reflection prompts, map centering, and roadmap constraints.

### Open Questions
* How much constraint data (especially salary floor) do users feel comfortable sharing upfront vs. later at the Roadmap stage? (OQ-01)

---

## 9. Stage 02 — Guided Professional Reflection

*Status: Open (High-Priority Design Focus)*

### Purpose
Clear the mental clutter (*the sticky-notes-on-a-mirror moment*) by helping professionals look past their job title to recognise, evidence, and confirm their real transferable capabilities and aspirations.

### Inputs
* 2–3 concrete work stories (*"Tell us about a messy problem you solved or a project you're proud of"*).
* Energy check (*What parts of your week energize you vs. drain you?*).
* Aspirations & curiosity seeds (industries or themes they feel drawn to).

### Mechanisms
* **Story-First Extraction:** Instead of asking *"Rate your leadership 1–5,"* PIVOT prompts concrete examples and uses AI to propose 5–7 transferable capability chips linked directly to the user's own words.
* **User Confirmation Loop:** Every AI-suggested capability appears with a **dashed lavender border** (`AI-suggested`). Clicking **Confirm** turns it **solid teal** (`User-confirmed`); users can rename or dismiss any chip in one click.
* **Visual Clarity Cue:** As capabilities are confirmed, they assemble cleanly into the user's **Origin Core**—giving immediate visual closure before transitioning to the Bubble Map.

### Outputs
* **Confirmed Capability Origin:** The personal anchor at `(0, 0)` of the Bubble Map, powering skill-distance placement and match signals.

### Open Questions
* Which reflection format (guided story prompts vs. quick capability card sorting vs. conversational voice/text) produces the best capability insight with the lowest user drop-off? (OQ-02)

---

## 10. Stage 03 — The Origin-Centered Infinite Bubble Map

*Status: In test*

### Purpose
Replace stressful lists of job titles with a calm, intuitive **360° spatial compass** that lets users discover adjacent and frontier professions at their own pace—without ever feeling penalized for exploring further out.

### Visual & Spatial Encoding (Strict 1-to-1 Rules)
| Visual Element | Exact Meaning | Simplicity & Clarity Guardrail |
| :--- | :--- | :--- |
| **Center Origin `(0, 0)`** | **You** — your confirmed core capabilities. | Always visible via a 1-click *"Recenter"* button. |
| **Distance from Origin** | **New skills required** (3 clear concentric rings):<br>• **Ring 1 (Adjacent):** ~70–85% current skills reused<br>• **Ring 2 (Exploratory):** Moderate upskilling + domain shift<br>• **Ring 3 (Frontier):** Deep pivot, high new skill investment | Soft dashed rings with clean inline labels—no manual needed. |
| **Bubble Size** | **Market size & long-term viability** (larger = larger/more resilient market). | Legend explicitly clarifies size = market, *not* "best for you." |
| **Bubble Identity** | **Professions / Career Domains only** (e.g., *Urban Planner, Service Designer, Transit Strategist*). | Never mix skills, tasks, and sectors on the same map—keeps mental model crystal clear. |
| **Colour / Glow** | Warm amber-gold orb palette; subtle check badge for visited/shortlisted roles. | High figure-ground contrast on `#0b0b0d` dot-grid canvas. |

### Interactions & Navigation Simplicity
* **Filter Bar + Instant Search:** Filter by broad theme (*All · Urban & Civic · Strategy & Systems · Climate & Impact*) or search any role by name.
* **List View Toggle (`[Map | List]`):** Switches smoothly to a clean sortable table grouped by Ring 1 / Ring 2 / Ring 3 for effortless scanning and accessibility.
* **Hover Preview → 1-Click Open:** Hovering displays a clean 3-line preview card (Match Signal, Market Size, New Skills Count). Clicking opens Stage 04 directly.

### Open Questions
* In user testing, do people ever misread a larger market-size bubble as "higher personal fit," and does the hover preview eliminate that confusion? (OQ-05)

---

## 11. Stage 04 — Market Landscape Report & Industry NLP Partner

*Status: In test*

### Purpose
Give the user an objective, scannable, **stock-report-style briefing** on any selected profession—combining current market realities, 5–10 year foresight, honest pros/cons, and an interactive NLP research partner—without walls of text.

### Layout Architecture (Designed for Calm Scanning)
1. **Sticky Top Bar:** `← Back to Map` · Role Title & Industry Tag · Transparent Match Signal Pill (`84/100 · Strong Exploratory Fit`—expandable into *Skill Overlap*, *Aspiration Alignment*, *Risk-Adjusted Viability*) · Primary Amber CTA: **`Visualise This Industry →`**.
2. **Left Anchor Rail:** 7 clean jump-links so users can hop straight to *Pay & Forecast*, *Skill Gaps*, or *Pros & Cons* in one click.
3. **Center Scrollable Report (Single-Column Rhythm):**
   * **A. 4-Metric Snapshot Strip:** Average Income (India + Global benchmark) · 5–10 Yr Growth Forecast · Market Viability & AI Resilience · Typical Pivot Timeline.
   * **B. 5–10 Year Forecast & Foresight Module:** Clean interactive chart toggling *Demand Trajectory (2026–2035)* vs. *Compensation Progression (Yr 1 → Yr 10)*, paired with 3 key macro drivers and 1–2 honest disruption uncertainties *(absorbing v1.1's Foresight layer cleanly right where users actually need it)*.
   * **C. Capability Overlap Matrix:** Two clean columns—**Capabilities You Already Bring** (Teal) vs. **New Capabilities to Build** (Dashed Lavender with realistic effort tags).
   * **D. Geographic Demand Breakdown:** Simple horizontal bars showing top Indian hubs (e.g., Bengaluru, MMR, NCR, Tier-2) + Global hubs, with Remote/Hybrid feasibility.
   * **E. Honest Trade-Offs (Bull Case vs. Bear Case):** Balanced side-by-side **Pros** and **Cons** cards—explicitly surfacing bureaucracy, credential friction, pay dips, or burnout risks.
   * **F. Employer Ecosystem & Credential Sensitivity:** Who actually hires (Consultancies, Public Sector, Startups, NGOs) and whether a formal degree is mandatory or replaceable by a portfolio.
   * **G. Similar & Adjacent Roles:** 4 clickable role chips with match % to pivot reports instantly.
4. **Right Collapsible NLP Research Partner:**
   * Header: `Ask anything about [Role]` · `AI Research Partner · You Decide`.
   * Pre-loaded with 3–4 realistic quick-ask chips (*"Can I enter without a degree?"*, *"What's the biggest hidden risk?"*, *"How will AI affect this by 2032?"*).
   * Free-text Q&A grounded in report evidence, always closing complex claims with a gentle prompt on what to verify with a real practitioner.

### Open Questions
* Does displaying a numeric Match Signal (`84/100`) help users orient quickly, or does it anchor their judgment even when sub-scores are visible? (OQ-09)

---

## 12. Stage 05A — Industry Simulation Whiteboard

*Status: In test*

### Purpose
Let the user **feel what the profession actually looks and feels like** before investing time or money—bridging analytical numbers with lived sensory reality and an honest gut-check.

### Aesthetic & Simplicity Rules
* Framed by the dark `#0e0e10` top navigation bar (`← Back to Market Report`), opening into a **bright, tactile warm studio whiteboard** (`#f6f4ef` with crisp subtle dot-grid).
* **Zero Clutter Default:** Cards open arranged in **4 clean, non-overlapping spatial zones** visible at a glance—users can drag cards or zoom freely like a creative studio board, *or* click **`Guided Walkthrough`** to step through the 4 zones linearly.

### The 4 Whiteboard Zones
| Zone | Contents | User Value |
| :--- | :--- | :--- |
| **1. Day-in-the-Life Video Wall** | 2–3 curated real-world online/YouTube clips showing actual practitioners at work (with resilient offline preview fallbacks during demos). | Replaces abstract job titles with real human voices and environments. |
| **2. Field Moodboard & Tangible Outputs** | Pinned real-world photos (site walks, workshops, workspaces) + 3–4 concrete **Deliverable Cards** (e.g., *Zoning Masterplan, Mobility Blueprint, Policy Deck*). | Shows what you will actually spend your hours *producing*. |
| **3. Profession "Tone" & Texture Board** | Clean visual spectrum meters: *Creativity*, *Fieldwork vs. Desk Work*, *Analytical Rigor*, *Stakeholder Negotiation*, *Feedback Loop Speed*, *Ambiguity Tolerance*. | Helps users immediately spot mismatches with their working temperament. |
| **4. 3-Question Gut-Check Quiz** | 3 crisp, realistic day-in-the-life scenario dilemmas (e.g., handling stalled public approvals or slow feedback cycles). | Returns **honest, non-sycophantic feedback**—affirming alignment or proactively recommending 2 better-fitting adjacent bubbles. |

### Bottom Decision Bar
* Secondary: `Explore Another Bubble` | Primary Hero CTA: **`Confirm Direction & Build Draft Roadmap →`**

---

## 13. Stage 05B — Instant Co-Design Roadmap (Work-in-Progress)

*Status: In test*

### Purpose
Convert clarity into grounded, constraint-aware momentum by generating an **instant draft roadmap** that explicitly invites the user to reshape and own it.

### Explicit "Work-in-Progress" Co-Design Framing
* Returns to the grounded `#0b0b0d` dark studio palette to signal transition from open exploration into structured action.
* Prominent amber dashed badge: **`DRAFT v0.1 · WORK IN PROGRESS — CO-DESIGN WITH AI`**.
* Plain subtitle: *"A starting draft shaped around your real life—toggle your constraints below and lock only the steps that feel right."*

### Interactive Real-World Constraint Strip (Live Recalculation)
| Constraint | Clean Toggle Options | Live Impact on Roadmap |
| :--- | :--- | :--- |
| **Time Commitment** | `Keep Current Job (8 hrs/wk)` · `Part-Time (15 hrs/wk)` · `Full-Time / Sabbatical` | Recalculates phase durations and weekly workload pace. |
| **Budget & Route** | `Low-Cost / Portfolio-Led` · `Targeted Certifications` · `Formal Degree` | Swaps expensive programs for open projects or structured credentials. |
| **Target Market** | `India Metro` · `Global / Remote` | Adjusts policy frameworks, networking channels, and target employers. |

### 4 Actionable Phases (Editable & Lockable)
1. **Phase 1 — Low-Risk Validation (Weeks 1–4):** Practitioner conversations, public forums, micro-audits (cost ≈ ₹0).
2. **Phase 2 — Core Skill Bridging (Months 2–4):** Focused closing of only the *essential* capability gaps identified in Stage 04.
3. **Phase 3 — Proof-of-Work Portfolio (Months 5–8):** Concrete real-world case studies that prove capability beyond past job titles.
4. **Phase 4 — Strategic Entry & Bridge Roles (Months 9–12):** Targeting hybrid bridge roles that leverage existing strengths inside the new industry.

### Co-Design Controls (Keeping Ownership Human)
* Every step starts with a **dashed lavender AI-draft border**.
* Users can **`Lock Step`** (turns solid teal—won't be overwritten when constraints change), **`Edit`** wording directly, or **`Swap`** for an alternative constraint-friendly step.
* Simple header progress indicator: `3 of 8 steps confirmed by you` + optional personal **Co-Design Notes** and **Export/Share** button for mentors or counsellors.

---

## 14. Evidence, Trust, Provenance & Freshness

*Retained & Streamlined from v1.1*

PIVOT earns trust through radical honesty without drowning users in academic footnotes. Every claim is governed by two clean, lightweight visual systems:

### 14.1 Provenance (Who Said It?)
* **User-Provided / User-Confirmed** *(Solid Teal)* — Capabilities, quiz reactions, and locked roadmap steps owned by the user.
* **AI-Suggested Draft** *(Dashed Lavender)* — Extracted skills, match interpretations, and unlocked roadmap steps awaiting user review.
* **Source-Backed** *(Subtle Citation Chip)* — Market figures, compensation benchmarks, and industry growth drivers with click-to-inspect source, date, and geography.

### 14.2 Evidence Strength (How Certain Is It?)
Instead of cluttering cards with 12 metadata fields by default, every market widget displays a compact **Info (`i`) / Freshness Tag** (e.g., `India Metro · 2026 Est.`) that expands on click to show:
* **Evidence Status:** *Observed Data* · *Reported Claim* · *Emerging Signal* · *Future Scenario (Not a Prediction)* · *Illustrative Prototype Data*.
* **Key Caveats:** Distinguishes advertised job postings from real employment demand, notes regional salary variance, and states plainly when reliable local data is unavailable.

---

## 15. The Role of AI & Autonomy Guardrails

*Retained from v1.1*

AI is not a black-box oracle; its autonomy scales strictly by **how close the task is to human judgment**:

| AI Role | Where It Acts | Autonomy Level | What Always Stays Human |
| :--- | :--- | :--- | :--- |
| **Reflection Mirror** | Stage 02 | Medium (Propose only) | Confirming, renaming, or rejecting inferred capabilities. |
| **Spatial Cartographer** | Stage 03 | High (Data synthesis) | Choosing which bubbles, rings, or filters to explore. |
| **Market Analyst & NLP Partner** | Stage 04 | High (Research & Q&A) | Weighing pros/cons, judging acceptable risk, verifying claims. |
| **Simulation Curator** | Stage 05A | Medium (Curation & honest feedback) | Reacting emotionally/practically to the day-in-the-life reality. |
| **Roadmap Co-Designer** | Stage 05B | Low (Drafting only) | Setting constraints, editing, swapping, and locking commitments. |

### Anti-Cognitive-Offloading Guardrails
1. **No Directive Verdicts:** AI never outputs *"You should become X"* or auto-applies to jobs/courses.
2. **Think-First Moments:** The user shares concrete stories (Stage 02), answers scenario dilemmas (Stage 05A), and locks steps (Stage 05B) so they actively build conviction rather than passively accepting generated text.
3. **Honest Pushback:** If a user's gut-check answers contradict a role's reality, AI gently flags the friction instead of agreeing sycophantically.

---

## 16. Conceptual Data Model & Information Flows

### 16.1 Clean Input → Processing → Output Flow
| Stage | Inputs | AI / System Processing | Outputs |
| :--- | :--- | :--- | :--- |
| **01. Onboarding** | Trigger, clarity, priorities, context | Builds dynamic intent profile; sets exploration defaults | Editable Intent Profile |
| **02. Reflection** | Work stories, energy preferences | Extracts candidate transferable capabilities with story links | User-Confirmed Origin Capabilities |
| **03. Bubble Map** | Origin capabilities + Market dataset + Filters | Computes skill-gap distance (Rings 1–3) & market viability sizing | Spatial Bubble Map + List View |
| **04. Market Report** | Selected profession + User NLP questions | Synthesizes KPIs, 5–10 yr forecast, gaps, pros/cons, Q&A | Scannable Report + Grounded Chat |
| **05A. Simulation** | Role media, tone metrics, 3 quiz responses | Scores scenario alignment; surfaces honest trade-offs/adjacencies | Fit Reflection + Next Direction |
| **05B. Roadmap** | Confirmed role + Gaps + Constraint toggles | Generates & recalculates 4-phase actionable steps | Locked User-Owned Transition Plan |

### 16.2 Core Data Objects (Streamlined from 18 → 10)
1. **UserProfile:** Intent dimensions, confirmed capabilities (with evidence snippets), aspirations, and active constraints (`time`, `budget`, `geo`).
2. **ProfessionDomain:** Canonical role/domain entity containing market KPIs, 5–10 yr forecast curves, required capabilities, employer mix, pros/cons, and adjacent role links.
3. **EvidenceCitation:** Source name, geography, date, evidence strength label, and caveats linked to `ProfessionDomain` metrics.
4. **MatchEvaluation:** Dynamic computation of `skillGapRing` (1–3), `matchSignal` (0–100), transparent sub-scores, and overlap/gap arrays for a `(UserProfile, ProfessionDomain)` pair.
5. **SimulationPack:** Curated video links, moodboard/output assets, 6 profession tone scores, and 3 gut-check scenario questions for a `ProfessionDomain`.
6. **ChatThread:** Contextual Q&A history anchored to a specific `ProfessionDomain`.
7. **ShortlistItem:** Saved role reference + optional user reflection note.
8. **RoadmapDraft:** Versioned 4-phase plan tied to active constraints.
9. **RoadmapStep:** Actionable item with `provenance` (`ai_draft` | `user_locked`), editable text, and `alternatives[]` for instant swapping.
10. **AIProposal:** Generic audit wrapper (`suggested` | `confirmed` | `edited` | `rejected`) preserving user wording.

---

## 17. Illustrative User Journeys

### 17.1 Adi — The Mid-Career Explorer (Concept Film Spotlight Persona)
* **Starting State:** Mid-career operations professional, overwhelmed by cluttered career thoughts (*sticky notes on a mirror*).
* **Journey:** Guided reflection clears the fog and highlights his strengths (*systems coordination, stakeholder facilitation, spatial/analytical thinking*). On the Bubble Map, Adi looks beyond his Ring 1 comfort zone into Ring 2 (*exploratory new skills*), drawn toward urban design, and selects **Urban Planner**. He scans the stock-style Market Landscape (India Smart Cities growth, GIS/policy gaps, slow municipal bureaucracy bear case), steps into the **Industry Simulation Whiteboard** (watches real practitioner clips, explores urban outputs, completes the 3-question gut-check), feels genuine resonance, and generates an instant **Co-Design Roadmap** tailored to keeping his current job at 8 hrs/week.

### 17.2 Naina — The Necessity-Driven Pivot (Core Problem Statement Persona)
* **Starting State:** Mid-career professional whose role is shrinking due to industry restructuring; anxious about income stability and fragmented advice.
* **Journey:** Uses the **List View** alongside the Bubble Map to scan **Ring 1 (Adjacent)** roles first—finding high-viability options that reuse 80% of her existing capabilities. Compares two Market Reports side-by-side via her Shortlist, uses the NLP partner to ask candidly about income dips and credential barriers, tests day-to-day reality on the Simulation Whiteboard, and locks a **Low-Cost, Fast-Bridge Roadmap** focused on portfolio proof-of-work and practitioner outreach.

---

## 18. Prototype & Concept Film Alignment

*Status: In test (Day 2 → Day 3 Sprint)*

### 18.1 Concept Film Build Scope
To demonstrate the core value clearly in a 1-minute video projected behind Adi:
* **Launches directly on Stage 03 (Bubble Map)**—since Stages 01–02 are acted physically via the sticky-notes-on-a-mirror metaphor in the video.
* **Seamless Projector Usability:** Clean dark theme (`#0b0b0d`, `Urbanist` + `Inter`, warm amber orbs, lavender AI, teal confirmations), legible camera-ready typography, smooth manual scrolling on the Market Report, and simple view-switching (`1–4` keys) for live filming coordination.
* **Honest Prototype Labelling:** All market statistics and forecasts carry clear illustrative labels.

### 18.2 What Is Still Faked / Simulated (For Day 3 Roadmap)
* **Faked/Simulated Today:** Live labour-market API feeds, real-time LLM backend for the NLP chatbot (currently powered by curated domain intent-matching), and the interactive Stage 01–02 Onboarding/Reflection screens.
* **Day 3 Build & Test Focus:**
  1. Refactor the prototype UI using the **Section 6 IA & Section 7 UX Simplicity rules** (clean top stepper, single-column scannable report, collapsible chatbot, 4-zone default Whiteboard grid, and List View toggle) to fix navigation friction.
  2. Run think-aloud usability tests with 3–5 real mid-career professionals to validate navigability, spatial legibility, and whether the Whiteboard Simulation genuinely shifts their perception of a role.

---

## 19. Risks and Mitigations

| # | Risk | Why It Matters | Mitigation in v2.1 |
| :--- | :--- | :--- | :--- |
| **01** | **Navigation Friction & Clutter** | Accurate data fails if users feel lost or overwhelmed (learned from v1 prototype). | Persistent top stepper, single-column report rhythm, 1 Hero CTA per view, collapsible chat, List View parity. |
| **02** | **Score Anchoring** | Users treat `84/100` Match Signal as an authoritative verdict. | Always label *"Match Signal"*, pair with 3 transparent sub-scores and honest Bear Case cons. |
| **03** | **Misleading Bubble Encoding** | Users mistake a huge bubble (large market) for "best match for me." | Explicit 6-word legend + hover card separating Match Signal, Skill Distance, and Market Size. |
| **04** | **Cognitive Offloading** | Users passively accept AI capability labels or roadmap steps without thinking. | Dashed AI-draft styling, Think-First reflection & gut-check quiz, explicit Lock/Swap actions. |
| **05** | **Romanticised Simulations** | Curated videos make a tough profession look effortless. | Include mundane/difficult work realities, honest Tone meters (e.g., slow pace), and tough scenario quiz questions. |
| **06** | **False Precision / Stale Data** | Unverified estimates look like gospel facts. | Clear freshness dates, geography tags, source popovers, and explicit *"Illustrative / Unverified"* warnings. |
| **07** | **Reflection Drop-Off** | Asking too many deep questions upfront exhausts users before they see value. | Cap onboarding at < 90 seconds; make reflection playful, story-based, and skippable/revisable. |
| **08** | **Privacy Sensitivity** | Income floors and layoff fears are deeply personal. | Keep financial/constraint toggles optional and user-controlled; clear export boundaries. |

---

## 20. Prioritized Open Questions Register

Trimmed from 40 scattered items in v1.1 to **16 focused, high-leverage questions**:

| ID | Area | Question | Priority | Status |
| :--- | :--- | :--- | :--- | :--- |
| **OQ-01** | Onboarding | Which constraints should be captured upfront vs. deferred to the Roadmap stage? | P0 | Open |
| **OQ-02** | Reflection | Which reflection format (story prompts, card sorting, or guided chat) yields the richest capabilities with lowest drop-off? | P0 | Open |
| **OQ-03** | UX / Navigation | Does replacing stacked modals with the persistent top stepper + anchor rail eliminate user confusion in usability tests? | P0 | In test |
| **OQ-04** | Bubble Map | How many bubbles in the initial viewport feel inspiring without feeling cluttered (sweet spot: 10–14)? | P0 | In test |
| **OQ-05** | Bubble Encoding | Do users reliably distinguish Bubble Size (market viability) from Distance (skill gap) without explanation? | P0 | In test |
| **OQ-06** | Map ↔ List | What percentage of mid-career users prefer the List View over the spatial Bubble Map, especially under necessity-driven stress? | P1 | Open |
| **OQ-07** | Data Sources | Which verified India + Global datasets (NASSCOM, NCS, O*NET, LinkedIn, practitioner panels) can reliably power Stage 04? | P1 | Open |
| **OQ-08** | Freshness | What refresh cadence is required per metric (salary vs. demand vs. 5–10 yr drivers)? | P2 | Open |
| **OQ-09** | Match Signal | Does a 0–100 Match Signal with sub-scores aid orientation or create score anchoring vs. qualitative bands (*Strong / Exploratory / Stretch*)? | P1 | In test |
| **OQ-10** | NLP Partner | Should the side chatbot stay collapsed by default on laptops and open by default only on wide/projector screens? | P1 | In test |
| **OQ-11** | Whiteboard Media | How will practitioner videos and field snapshots be sourced, vetted for balance, and kept up to date across 100+ domains? | P1 | Open |
| **OQ-12** | Gut-Check Quiz | How many scenario questions (3 vs. 5) hit the sweet spot between honesty and speed? | P1 | In test |
| **OQ-13** | Roadmap Action | Should locked roadmap steps eventually link to vetted external learning/mentorship resources—and how do we avoid becoming a course-sales funnel? | P1 | Open |
| **OQ-14** | Shortlist Compare | Do users need a lightweight 2-column comparison view inside the Shortlist Drawer before committing to a Roadmap? | P2 | Open |
| **OQ-15** | Human Support | What export format (clean 1-page PDF brief of capabilities + chosen role + WIP roadmap) is most useful when talking to a mentor or counsellor? | P2 | Open |
| **OQ-16** | Delivery Model | Which go-to-market channel (D2C, Counsellor B2B2C, or Corporate Outplacement) best sustains credible data curation? | P2 | Open |

---

## 21. Research, Validation & Success Metrics

PIVOT measures **clarity, navigability, and decision quality**—not time-on-site or vanity clicks:

| Success Dimension | How We Measure It in User Testing |
| :--- | :--- |
| **Effortless Navigation (New)** | First-time users move from Bubble Map → Market Report → Simulation → Roadmap and back without asking *"Where do I click?"* or getting lost (target: ≥ 90% unassisted task completion). |
| **Information Simplicity (New)** | Users can verbally summarize a role's pay, key skill gap, and biggest risk within 60 seconds of opening the Market Report without feeling overwhelmed. |
| **Self-Articulation** | Users recognise, confirm, or correct at least 3 transferable capabilities beyond their past job title. |
| **Realistic Calibration** | After the Whiteboard Simulation & Quiz, users articulate at least one realistic trade-off or day-to-day nuance they hadn't previously considered. |
| **Human Agency & Ownership** | Users actively toggle constraints, edit, or swap/lock steps in the Roadmap rather than blindly accepting the v0.1 draft. |

---

## 22. Decision Log & Assumption Log

### 22.1 Decision Log
| ID | Date | Decision | Status | Owner |
| :--- | :--- | :--- | :--- | :--- |
| **D-01** | 3 Dec 2026 | Concept named **PIVOT**. | Decided | Team |
| **D-02** | 4 Dec 2026 | Bubble Map locked to professions only: Origin = current capabilities, Distance = new skills required (3 rings), Size = market viability. | In test | Team |
| **D-03** | 4 Dec 2026 | Market Landscape uses stock-report structure (incl. 5–10 yr forecast, pros/cons, match signal) + side NLP chatbot. | In test | Team |
| **D-04** | 4 Dec 2026 | "Visualise This Industry" built as a tactile Simulation Whiteboard (videos, photos, outputs, tone board, 3-question gut-check). | In test | Team |
| **D-05** | 4 Dec 2026 | Confirmation generates an instant v0.1 WIP Co-Design Roadmap with live constraint toggles and lock/edit/swap controls. | In test | Team |
| **D-06** | 5 Dec 2026 | Concept film prototype launches directly on Stage 03 (Bubble Map) with smooth manual scrolling and labelled illustrative data. | Decided | Team |
| **D-07** | 5 Dec 2026 | **Simplicity Reset (v2.1):** Consolidated 9 layers into 5 seamless stages; replaced nested popups with persistent top stepper, single-column report rhythm, collapsible chat, 4-zone whiteboard default, and List View parity. | Proposed | Team |

### 22.2 Core Assumptions to Validate
| Assumption | What Would Disprove It | How to Test |
| :--- | :--- | :--- |
| Simplifying the UI into 5 linear-yet-revisitable stages beats an open FigJam workspace. | Users ask for freeform sticky-note walls and custom arrow-building. | Side-by-side think-aloud tests with mid-career professionals. |
| Spatial bubble exploration + List View parity serves both explorers and urgent switchers. | Users ignore the map entirely or feel confused by rings/sizes. | First-click and 5-second comprehension tests on Stage 03. |
| The Whiteboard Simulation & 3-question quiz changes gut conviction before commitment. | Users skip the whiteboard straight to the roadmap or feel it's gimmicky. | Observe navigation choices and post-quiz reaction interviews. |
| Live constraint toggles make the WIP Roadmap feel genuinely owned. | Users accept default steps without toggling constraints or editing. | Measure edit/lock/swap rate and qualitative trust feedback. |

---

## 23. Glossary

| Term | Working Definition |
| :--- | :--- |
| **Dynamic Intent Profile** | A lightweight, editable snapshot of a user's clarity, urgency, motivations, and priorities (replacing fixed personas). |
| **Capability Origin** | The center `(0, 0)` of the Bubble Map holding the user's confirmed transferable strengths. |
| **Skill-Gap Rings** | Three concentric zones (*Adjacent, Exploratory, Frontier*) encoding how many new skills a profession requires. |
| **Market Landscape Report** | The scannable, stock-report-style evaluation view for a selected profession, including 5–10 yr forecast and honest trade-offs. |
| **Match Signal** | A transparent alignment indicator (broken into sub-scores) designed to prompt reflection—never a verdict. |
| **Industry NLP Partner** | The collapsible context-aware AI chat beside the Market Report for natural-language industry Q&A. |
| **Industry Simulation Whiteboard** | The tactile, 4-zone visual workspace (*Videos, Moodboard/Outputs, Profession Tone, Gut-Check Quiz*) for feeling a role's reality. |
| **Co-Design Roadmap (WIP)** | An instant v0.1 phased transition plan reshaped live by real-world constraints where users lock, edit, or swap every step. |
| **Provenance** | Visual distinction between *User-Confirmed* (solid teal), *AI-Suggested Draft* (dashed lavender), and *Source-Backed* data. |
| **List View Parity** | The 1-click linear alternative to spatial canvases ensuring effortless scanning and full accessibility. |