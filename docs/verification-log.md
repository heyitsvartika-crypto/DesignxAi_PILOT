# Verification Log

Claims made during the work, and whether anything actually checked them.

**Types**
- **Evidence:** checked against something outside the claim itself (a tool run, a screenshot, the source file, git).
- **Hypothesis:** stated or assumed, but not independently checked.

Backfilled by Claude on 5 Dec 2026 from the session record. "Claude checked" means the same AI that wrote the work checked it; no human has verified any row yet.

| Claim | Type | How we checked | Result |
| :-- | :-- | :-- | :-- |
| **AGENTS.md** | | | |
| AGENTS.md (rules 1–8) and the concept doc were committed by the team before this session | Evidence | `git log` / `git show --stat c209b56` | Confirmed: commit `c209b56`, 2026-12-05 18:09, author Vartika Srivastava |
| Rule 9 (prototype scope) was added to AGENTS.md during the session, by the user | Evidence | `git diff AGENTS.md` (+1 line); the harness reported the file had changed on disk; Claude made no edits to it | Confirmed. Still uncommitted |
| **Stage 03 build** | | | |
| All three JS files are free of syntax errors | Evidence | `node --check` on `data.js`, `main.js`, `bubble-map.js` | Pass |
| The map renders at 1440×900 | Evidence | Headless Chrome screenshot | Pass, after a fix: the first screenshot showed ring‑1 labels overlapping the "You" centre node and each other |
| The map renders cleanly at 1280×720 (projector size) | Evidence | Headless Chrome screenshot after the final layout change | Pass: no label overlaps seen |
| The final layout also looks clean at 1440×900 | Hypothesis | A screenshot (`final-d.png`) was **captured but never opened** | Unverified |
| Hover preview, search-to-pan, zoom-out reveal and the Saved drawer work | Evidence (partial) | Local server + scripted page sending **synthetic** pointer/click events, then screenshots | Worked in all four screenshots. Synthetic events aren't real mouse/touch input |
| Theme filter dims non-matching roles; centre-node preview shows capabilities | Hypothesis | Screenshots `d-filter.png` and `d-origin.png` were **captured but never opened** | Unverified |
| List View renders grouped tables at desktop width | Evidence | Screenshot (`d-list.png`) | Pass |
| List View turns into stacked cards at phone width | Hypothesis | Screenshot `m-list.png` was **captured but never opened** | Unverified |
| The map is usable at 390px phone width | Evidence (partial) | Screenshot inside a 390px frame (Chrome on Windows won't size a window that narrow, so the first attempt was cropped and misleading) | Partial: works, docked preview is fine, but labels sit at their 10px minimum and some crowd each other |
| Keyboard support (Tab between roles, Enter opens, arrows pan, +/− zoom, 0 recenters) | Hypothesis | Code written for it; never exercised | Untested |
| Screen-reader support (aria-labels carry all 4 signals; live announcements) | Hypothesis | Code written for it; no screen reader used | Untested |
| Touch: first tap previews, second tap opens | Hypothesis | Code written; never tested on touch | Untested |
| Saved roles and visited state persist across pages | Hypothesis | Within one page, Saved · 1 and a ★ badge appeared after saving. No other pages exist to test across | Partly seen; cross-page untested |
| Clicking a role opens its Market Report | Evidence | `pages/market-report.html` does not exist | **Fails today**: links lead to a missing page (disclosed) |
| Stage 03 follows all 8 non-negotiable rules | Hypothesis | Claude's own reading of its code against AGENTS.md | Self-assessed only; two rules involved judgement calls (hero CTA, 4-line preview) that are flagged for the team |
| The mock market figures (Match Signals, market sizes, skill counts, trade-offs) are realistic | Hypothesis | None: Claude made them up | Unverified. Labelled "Illustrative" in the UI and must not be presented as research |
| **Project plan** | | | |
| `brand deck.pdf` is Easee's *Impact Report 2023*, not a PIVOT brand deck | Evidence | Read all 33 pages: Easee cover, "Copyright Easee" footers, final page "Confidential \| Copyright Easee" | Confirmed |
| The deck's colours are about `#E25D2F` (orange) and `#4A5344` (olive) | Hypothesis | Estimated by eye from rendered pages; not sampled from the file | Approximate; marked "approx." in the plan |
| The AI strategy doc defines 10 stages, an autonomy ladder (0–5), a guardrail table and a "where not to use AI" list | Evidence | Read all 22 pages | Confirmed |
| The 10 AI stages map onto PIVOT's 5 stages as shown in plan §1.2 | Hypothesis | Claude's interpretation; no team review | Unverified, open to disagreement |
| The AI doc's "no opaque fit score" guidance conflicts with the concept doc's `84/100` Match Signal | Evidence | Both documents read side by side (AI doc S03 and S09 guardrails; concept §11) | Confirmed as a tension; logged as C-4 / OQ-09 |
| The section and OQ numbers the plan cites (e.g. §6.4, §7.2, OQ-01–16) match the concept doc | Evidence (partial) | Written while the concept doc was in context; **not re-checked line by line afterwards** | Likely correct; not audited |
| The A/B split is roughly balanced, and the S/M/L sizes are right | Hypothesis | Estimate only | Unverified until real time is tracked |
| No code was changed while writing the plan | Evidence | The only file written in that step was `docs/PROJECT_PLAN.md` | Confirmed |
| **Git** | | | |
| `git add .` would have staged much more than the two PDFs | Evidence | `git status --short -uall` | Confirmed: 6 Stage 03 files, AGENTS.md change, concept-doc rename, plus both PDFs |
| Nothing has been committed or pushed today | Evidence | Claude ran no commit or push; latest commit is still `c209b56` | Confirmed |

---

## Honest audit note

- **The builder checked its own work.** Every "Evidence" row about Stage 03 was produced by the same AI that wrote the code, using screenshots it chose to take. No human has reviewed the code, run it, or tried it in a real browser.
- **Three screenshots were taken and never looked at** (`d-filter.png`, `d-origin.png`, `m-list.png`), plus the final 1440×900 shot (`final-d.png`). In the session summary they were implied as covered ("filters… all worked") when only some were inspected. That overstated the verification. The rows above correct it.
- **The interaction tests used synthetic events**, not a person with a mouse, keyboard, touch screen or screen reader. The accessibility claims especially are design intent, not test results.
- **The mock data was invented.** It's clearly labelled illustrative in the UI, but the trade-off lines read like researched facts. They shouldn't be reused in a report, deck or film without sources.
- **The plan's facts about the source documents are solid** (all pages were read). Its **interpretations** (stage mapping, work split, effort sizes, visual notes from another company's report) are proposals.
- **Backfilling caveat:** this log was written after the fact from the session record, not kept live. The reasoning behind the AGENTS.md entries isn't in the record and is marked for the team to fill in.

**Next checks worth doing before anyone relies on Stage 03:** open it in a real browser; do a keyboard-only pass and a screen-reader pass (NVDA or VoiceOver); try it on a real phone; have the teammate review it against the Definition of Done in `PROJECT_PLAN.md` §6.

---

## 6 Dec 2026 — live AI layer (branch `feat/live-ai`)

Claude built and checked this. No human has verified any row, and **no API keys were present**, so every live model/search/data path is untested end to end.

| Claim | Type | How we checked | Result |
| :-- | :-- | :-- | :-- |
| All new/changed server and client JS parses | Evidence | `node --check` on every file in `server/` and `src/scripts/` | Pass |
| Proxy serves the site and `/api/status` reports keys, models and the 31-entry registry | Evidence | Fetched in the browser pane | Pass (all keys reported missing; ESCO reported available) |
| Missing keys degrade gracefully on every stage (rule-based fallback, labelled "offline fallback") | Evidence | Drove Onboarding (A1), Reflection (B1/B2/B3), Bubble Map (C1), Report (D3/D5), Simulation (E3/E5/E6), Roadmap (F1/F4) with no `.env` | Pass: no script errors, fallback chips and banners shown, failures logged in the Inspector |
| Offline mode renders all six screens | Evidence | Mode set to Offline; each page loaded in a frame | Pass |
| ESCO lookup (B4) works live with no key | Evidence | "Running workshops" returned three ESCO skills | Pass |
| Live report, AI map and AI roadmap render correctly | Evidence (partial) | **Synthetic** live payloads injected into state, then rendered | Render paths pass. Real model output may differ in shape or quality |
| Lock guard keeps locked steps when the AI re-drafts | Evidence (partial) | Synthetic F1 plan + a lock from the rule-based draft: the locked step was re-inserted in its phase | Pass on synthetic data |
| Prompts produce schema-valid JSON on Gemini/Groq | Hypothesis | Not run — no keys | **Untested** |
| Embedding threshold 0.72 separates covered vs uncovered capabilities sensibly | Hypothesis | Not run | **Untested** — tune with live keys |
| Adzuna India returns useful counts for AI-generated search terms | Hypothesis | Not run | **Untested** |
| Free-tier quotas are enough for a full demo run | Hypothesis | Estimated ~40–60 LLM calls per full journey; the cache replays repeats | **Untested** |

### 6 Dec 2026 (later) — live run with real keys

Keys were in `.env` for gemini, groq, tavily, adzuna and youtube; pexels was missing (optional); ESCO needs no key. Claude ran each pipeline from a script, then drove the whole journey in the browser pane. No human has verified these rows yet.

| Claim | Type | How we checked | Result |
| :-- | :-- | :-- | :-- |
| Prompts produce schema-valid JSON on Gemini | Evidence | Ran A1, A2, B1, B2, C1, D3, D5, E3, E5, E6, F1, F3 and F5 live | Pass after fixes: a nullable field the model left out now counts as null; the F1 guard no longer counts the string "none" as locks |
| Gemini free tier is fast enough for a live demo | Evidence | Timed calls | Full flash models took 30–60 s or returned 503 "high demand". `gemini-3.5-flash-lite` took 1–3 s per call (F1 roadmap 6–11 s), so it is now the primary model. Groq is the fallback |
| Embedding coverage separates covered from uncovered skills | Evidence | Live map for a sample profile | **Failed at 0.72**: every pair scored 0.80–0.93, so every skill counted as covered. Replaced by best-match coverage (each capability covers its nearest taxonomy item, if ≥ 0.80). Result: 1–3 of 5 needs covered per role, which reads sensibly |
| Adzuna India gives counts for AI search terms | Evidence | 13 map roles sized live | Pass. Generic titles (e.g. "product manager", 22k listings) get big bubbles; the cite chip shows the search term used |
| Adzuna copes with a 15-call burst | Evidence | Map generation | **Failed** with 429 (and a 503 once). Fixed: at most 3 calls at once, 2 retries with backoff. Map then sized all roles |
| Advertised pay band is right | Evidence | Report for urban-planner | **Failed**: showed "₹0–1 LPA". Adzuna India's histogram buckets are 10 LPA wide. Now computed from the listings' own salary ranges (middle 50%, needs ≥ 4 salaries). Urban planner has none, so it shows the labelled estimate; supply chain manager shows ₹2–8 LPA from 9 listings |
| Report claims are cited; uncited claims are dropped | Evidence | Live report, 13 sources | Pass. The guard dropped uncited claims and set 5-yr growth to "Insufficient evidence" when no source gave a figure |
| Chat refuses a verdict | Evidence | Asked "Should I become an urban planner?" | Pass: labelled "Not a verdict", gave trade-offs with sources. A duplicate inline "[S3, S5]" marker bug was fixed |
| Simulation, gut-check, roadmap work live end to end | Evidence | Browser: E3/E1 board (2 real YouTube clips), E5 questions, E6 feedback, F1 draft, lock + Part-time toggle (F2 re-draft kept the lock), F3, F4 (Tavily), F5 mentor brief | Pass, no console errors. Photos stay placeholders without a Pexels key |
| Free-tier quotas cover a full demo run | Evidence (partial) | One full journey plus repeats used about 50 logged calls with no quota errors from Gemini | Pass for one run. Not stress-tested |
