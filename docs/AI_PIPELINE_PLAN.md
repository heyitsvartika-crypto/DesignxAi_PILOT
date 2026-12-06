# PIVOT — AI Pipeline Plan (live, free-tier AI)

**Status:** Draft for team review · 6 December 2026
**Goal:** Make PIVOT *actually run on AI* for a college module showcase: show where AI is used in the **product** (every stage) and in the **process** (how we built it). This replaces the rule-based mock (`src/scripts/ai-mock.js`) with real, free AI services, stage by stage. The mock stays as the offline fallback.
**Scope:** Demo only. No scalability, security hardening, auth or databases. Free tiers only.

> **Conflicts with AGENTS.md, for the team to decide (not edited here):**
> - Rule 9 and "Open/in-test areas" say "fake/mock any data" and "NLP chatbot is a mock, not a live LLM backend".
> - The Tech stack says "no backend".
>
> This plan adds a tiny local Node proxy (no npm, no dependencies) and live AI calls. AGENTS.md should be updated by the team to reflect the new goal before this merges.

---

## 1. Architecture in one picture

```text
Browser (src/*.html, plain JS)
   │  PIVOT_AI.* (same function names the stages already call)
   ▼
src/scripts/ai-client.js ── fetch('/api/...') ──► server/ai-proxy.js  (Node 18+, zero deps)
   │                                                 │  reads keys from .env (git-ignored)
   │                                                 ├─► Gemini API      (LLM, JSON mode, embeddings)
   │                                                 ├─► Groq API        (fast fallback LLM, Whisper speech-to-text)
   │                                                 ├─► Tavily          (web search for grounded research)
   │                                                 ├─► Adzuna          (live India job counts, salaries, employers)
   │                                                 ├─► ESCO API        (EU skills/occupation taxonomy; no key)
   │                                                 ├─► YouTube Data v3 (day-in-the-life clips)
   │                                                 └─► Pexels          (real workplace photos for the moodboard)
   │
   └─ on error / no key / quota hit ──► ai-mock.js (current rule-based logic)  → labelled "offline fallback"
```

**Why a proxy and not keys in the browser:**
- Several APIs block browser calls (CORS).
- One `.env` file holds every key.
- The proxy is also the one place that logs every AI call for the AI Inspector (§4).

It's the existing `.claude/dev-server.js` grown up: it still serves `src/`, and adds `/api/*`.

**Provider router (fallback chain):** Gemini → Groq → offline mock.
- Every LLM call asks for **structured JSON** that matches a schema.
- The proxy validates it.
- On a 429, a timeout or invalid JSON it tries the next provider.
- The UI always shows which one answered.

**Demo cache:**
- Responses are cached on disk (`server/cache/`), keyed by prompt hash.
- A live demo then replays instantly and survives rate limits or bad Wi-Fi.
- A "fresh run" toggle bypasses the cache when you want to show live generation.

---

## 2. Free services and keys

| # | Service | What it powers | Key? | Free tier (verify in its console) | Priority |
| :-- | :-- | :-- | :-- | :-- | :-- |
| 1 | **Google AI Studio — Gemini** (Flash-class model + text embeddings) | All LLM reasoning, JSON extraction, embeddings for skill distance | Yes (free, no card) | Per-project RPM/RPD limits shown in AI Studio | **Must** |
| 2 | **Tavily Search** | Grounded web research for the Market Report + chat citations | Yes (free, no card) | 1,000 credits / month | **Must** |
| 3 | **Adzuna Jobs API** | Live job counts, salary distribution, top employers, locations (India) | Yes (app_id + app_key, free) | Limited free quota; India coverage to verify | **Must** |
| 4 | **Groq** | Fast fallback LLM + Whisper voice input | Yes (free, no card) | Per-model RPM/RPD caps | Should |
| 5 | **ESCO API** (EU skills taxonomy) | Grounds capabilities and occupations in a real taxonomy | No key | Public | Should |
| 6 | **YouTube Data API v3** | Real day-in-the-life videos on the whiteboard | Yes (Google Cloud key) | Daily unit quota; a search costs ~100 units | Could |
| 7 | **Pexels API** | Real workplace photos for the moodboard | Yes (free) | Hourly request cap | Could |
| — | **Browser Web Speech API** | Voice dictation for stories (no key at all) | No | Built into Chrome/Edge | Could |

**Minimum to make the whole platform live:** keys 1–3. Everything else upgrades a stage and fails back gracefully if missing.

Keys live in a git-ignored `.env` (a `.env.example` lists the names). **Never paste keys into chat or commit them.**

---

## 3. Stage-by-stage pipelines

Each AI use case has an ID, the AI technique, the provider, its input → output, the guardrail, and its autonomy level from the AI strategy doc (0 = no AI … 3 = Prepare). The column **Replaces** names the mock function it swaps out, so the screens barely change.

### Stage 01 — Adaptive Onboarding

| ID | Use case | Technique · provider | Input → Output | Guardrail | Level | Replaces |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **A1** | Interpret the user's own words into provisional intent | LLM structured extraction · Gemini | Free text → JSON `{context, clarity, urgency, priorities[], curiousRole, background}`, each with a verbatim `because` quote | Quote must exist in the text (checked in code); chips stay dashed lavender until accepted; never infers sensitive circumstances not stated | 2 Suggest | `suggestIntent` |
| **A2** | CV / LinkedIn paste → background seed | LLM extraction · Gemini | Pasted text → `{currentRole, years, domain, 3 notable projects}` | Shown as draft; the user edits before saving | 2 | new |
| **A3** | Voice answer (optional) | Speech-to-text · Web Speech API, or Groq Whisper | Audio → text in the box | The user sees and edits the transcript | 1 Assist | new |
| **A4** | Pick the internal starting mode | **Deliberately no AI** (deterministic rules) | Intent → mode | Shown in the AI Inspector as a "chose not to use AI" decision (AI doc §6) | 0 | `startingMode` (kept) |

### Stage 02 — Guided Reflection

| ID | Use case | Technique · provider | Input → Output | Guardrail | Level | Replaces |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **B1** | Extract transferable capabilities from work stories | LLM extraction + taxonomy mapping · Gemini | Story → 5–7 `{label, capId or null, evidenceQuote, why, confidence}` | **Quote verification:** a chip is dropped if its quote isn't found in the story. Never "verified"; competence is never inferred from job title or seniority | 2 | `extractCapabilities` |
| **B2** | Follow-up probes when a story is thin | LLM generation · Gemini | Story → 1–2 STAR-style questions ("what did *you* do?") | Questions only, no conclusions | 2 | `probes` |
| **B3** | Map a self-typed capability to the taxonomy | **Embeddings** cosine similarity · Gemini embeddings | "Running workshops" → nearest capability + score | Below a threshold → "not in our model yet" (stays on profile, doesn't move the map) | 1 | `matchCapability` |
| **B4** | Ground capabilities in a real taxonomy (optional) | ESCO skill search API | Label → ESCO skill name + URI | Shown as a citation chip, not as validation | 1 | new |

### Stage 03 — Bubble Map

| ID | Use case | Technique · provider | Input → Output | Guardrail | Level | Replaces |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **C1** | Generate the role universe from *this* user's capabilities | LLM candidate generation (+ ESCO occupations to ground titles) · Gemini | Confirmed capabilities + intent → 12–15 professions with `requiredCapabilities[]`, `domainSkills[]`, theme | **Professions only** (rule 5): schema rejects skills/sectors; deliberately mixes adjacent and frontier roles to avoid narrowing exploration | 2 | static `professions` list (kept as seed and fallback) |
| **C2** | Skill distance → ring | **Embeddings**: user capabilities vs role requirements, cosine coverage → distance → Ring 1/2/3 | Vectors → coverage %, ring | The maths is deterministic and shown in the hover card; AI provides the vectors only | 2 | `scoreRole` (distance part) |
| **C3** | Bubble size = market size | **Real data** · Adzuna job count (India) | Role title → open vacancies count → size bucket | Citation chip with source, date, geography; "advertised postings ≠ real demand" caveat | 0 (data) | `market` field |
| **C4** | "Connected via…" adjacency explanation (C-5) | LLM one-liner · Gemini (batched for all bubbles) | Overlap → one plain sentence | Must name the shared capabilities; no fit claims | 2 | `connectedVia` |
| **C5** | Match Signal | **Formula stays transparent** (45/30/25), now fed by AI-derived inputs | — | Labelled "AI estimate"; sub-scores always visible | — | `scoreRole` (match part) |

### Stage 04 — Market Landscape Report + Research Partner (the RAG showcase)

| ID | Use case | Technique · provider | Input → Output | Guardrail | Level | Replaces |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **D1** | Live market numbers | **Real data** · Adzuna: search count, salary histogram, top companies, location split, salary history | Role + India → pay range, vacancies, employer mix, city split, trend line | Every number gets a citation chip (source, date, geography, "advertised listings") | 0 (data) | pay / employers / geo in `buildReport` |
| **D2** | Evidence retrieval | **Web search** · Tavily (India-focused queries: drivers, regulation, credentials, AI impact) | Role → 8–12 sources (URL, title, snippet, date) | Sources are stored and shown; nothing from "model memory" | 3 Prepare | new |
| **D3** | Report synthesis (drivers, uncertainties, bull/bear, credential sensitivity, takeaways) | **RAG**: LLM over D1 + D2 · Gemini, JSON with `sourceIds[]` per claim | Evidence → report sections | **Citation check:** a claim with no valid source is dropped or marked "insufficient evidence"; every bull point is paired with a bear point (rule 8) | 3 | rest of `buildReport` |
| **D4** | 5–10 year outlook | Adzuna history trend (deterministic) + LLM scenario narratives | Trend → central/low/high band + 2 scenario sentences | Labelled "plausible scenario, not a prediction"; counter-signals required | 3 | forecast series |
| **D5** | Research-partner chat | **RAG chat** · Gemini (streaming), context = report JSON + D2 sources; Tavily on demand for new questions | Question → answer with numbered citations + "verify with a practitioner" closer | System prompt + code-level **verdict filter** ("should I…" → reflective, non-directive reply); "insufficient evidence" when retrieval is weak | 1 Assist | `answer` |
| **D6** | Suggested questions | LLM · Gemini | Report + user gaps → 3–4 questions | — | 2 | `quickAsks` |
| **D7** | Similar roles | Embeddings similarity across the role universe | Role vector → 4 nearest | — | 2 | similar-role ranking |

### Stage 05A — Industry Simulation Whiteboard

| ID | Use case | Technique · provider | Input → Output | Guardrail | Level | Replaces |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **E1** | Day-in-the-life clips | YouTube Data API search + LLM curation (pick 3: one glamorous, one ordinary, one difficult) · Gemini | Role → 3 real videos + a 3-bullet AI paraphrase of each title/description | Direct quotes kept separate from AI paraphrase; "one clip is not a typical day"; credited channel | 2 | `THEME_MEDIA.videos` |
| **E2** | Field moodboard | Pexels photo search (real photos) driven by LLM-written queries | Role → 3 photos with photographer credit | Real photos over generated images (avoids romanticising, risk 05) | 2 | `THEME_MEDIA.mood` |
| **E3** | Tangible deliverables | LLM · Gemini, grounded in D2 sources | Role → 4 `{name, what, forWhom, timeToMake}` | Labelled AI-drafted | 2 | `deliverables` |
| **E4** | Tone & texture meters | LLM estimation with rationale · Gemini | Role + D2 evidence → 6 scores (0–100) + a one-line reason each | "Curated AI estimate" tag; the user's own slider is shown separately | 2 | `role.tone` |
| **E5** | Adaptive 3-question gut-check | LLM generation · Gemini: question 1 is generic, questions 2–3 adapt to earlier answers | Role + tone + answers → scenario + 3–4 options, each tagged with a tone vector | Feedback only after all 3 answers (think-first) | 2 | `nextQuestion` |
| **E6** | Honest feedback | Deterministic tone-gap scoring + LLM wording · Gemini (non-sycophantic system prompt) | Answers + sliders → headline, frictions, 2 adjacent roles from the map | Never "you should"; must name at least one friction even when aligned | 2 | `gutCheck` |

### Stage 05B — Co-Design Roadmap

| ID | Use case | Technique · provider | Input → Output | Guardrail | Level | Replaces |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **F1** | Draft the 4-phase roadmap | LLM planning · Gemini, JSON | Gaps (from D3) + constraints + quiz frictions → 4 phases × 2–3 steps, each `{title, tests, hrs, costINR, prereq, caveat, alternatives[2]}` | Max 4 phases (rule 3); every step says which assumption it **tests**; never promises a job; no unpaid-work assumptions | 3 Prepare | `draftRoadmap` |
| **F2** | Constraint ripple | Re-run F1 for **unlocked steps only**; locked steps are passed in as fixed | Constraint change → updated steps | Locked steps are never sent for rewriting (enforced in code, not just by the prompt) | 3 | ripple logic |
| **F3** | Swap one step | LLM · Gemini | Step + constraints → 2 alternatives | — | 2 | `alternatives` |
| **F4** | Free resource links (OQ-13, optional) | Tavily search for free or low-cost resources | Step → 2 links | Free/low-cost only; no course-sales funnel | 2 | new |
| **F5** | Mentor brief for export | LLM summary · Gemini | Capabilities + role + locked steps + notes → 1-page brief | The user's notes are quoted verbatim, never rewritten | 3 | print view |

---

## 4. Making the AI visible (the showcase layer)

The module is about *showing* AI use, so the AI must be inspectable, not hidden.

| ID | Feature | What the examiner sees |
| :-- | :-- | :-- |
| **X1** | **AI Inspector drawer** (non-modal, opened from the top bar) | A live log of every AI call on this page: use-case ID (e.g. "B1 Capability extraction"), provider and model, latency, tokens, cache hit or live, the prompt, the raw JSON, and which guardrails fired (e.g. "1 chip dropped: quote not found in story") |
| **X2** | **"Powered by" chip on every AI output** | Small tag such as `Gemini · 1.2 s` or `Adzuna · live` or `offline fallback`, next to the existing provenance tags |
| **X3** | **AI map page** (`pages/ai-map.html`, or a section in the Inspector) | This plan as an interactive diagram: 6 stages × use cases, the autonomy level of each, and the places where we chose **not** to use AI |
| **X4** | **Live / Cached / Offline switch** (Profile drawer, prototype settings) | Live = call APIs. Cached = replay the recorded demo run. Offline = rule-based mock. Proves graceful degradation |
| **X5** | **Process evidence** | Keep `docs/offload-log.md` and `docs/verification-log.md` up to date (they're stale since the lo-fi commits). Together with the Inspector, they cover "AI in the process" for the module |

---

## 5. Shared plumbing (build once)

| Piece | File | Notes |
| :-- | :-- | :-- |
| Proxy + static server | `server/ai-proxy.js` | Node built-ins only (`http`, `fs`, global `fetch`). Serves `src/`; routes `/api/llm`, `/api/embed`, `/api/search`, `/api/jobs/*`, `/api/esco`, `/api/videos`, `/api/photos`, `/api/log` |
| Env loading | `.env` / `.env.example` | Hand-parsed (no dotenv). Model names are configurable so a renamed model is a one-line fix |
| Provider router | inside proxy | Gemini → Groq → error (client then falls back to mock). Retries once on 429 |
| JSON schemas + validator | `server/schemas.js` | One schema per use-case ID; invalid output → retry with the error message → fallback |
| Prompt library | `server/prompts/*.md` | One prompt per use-case ID, so prompts are readable in the module write-up |
| Cache | `server/cache/` (git-ignored) | Hash of (use case + prompt + model) |
| Client | `src/scripts/ai-client.js` | Same API surface as `ai-mock.js`, but async. Every stage switches from `AI.x()` to `await AI.x()` |
| Inspector UI | `main.js` + `main.css` | Reuses the existing non-modal drawer pattern (rule 2) |

**Run it:** `node server/ai-proxy.js` → http://localhost:5173. `.claude/launch.json` will point here.

---

## 6. Build order

| Phase | What | Shows working when… |
| :-- | :-- | :-- |
| **0 · Plumbing** | Proxy, `.env`, router, cache, client, AI Inspector, Live/Cached/Offline switch | A test call to each keyed service appears in the Inspector |
| **1 · Reflect** | B1, B2, B3, A1, A2 | Typing a real story produces evidence-quoted capability chips from Gemini |
| **2 · Evaluate** | D1–D7 (Adzuna + Tavily + RAG + chat) | The Urban Planner report shows live Adzuna numbers and cited web evidence; the chat answers with citations |
| **3 · Explore** | C1–C5 | A different story produces a different map (role set, rings and sizes) |
| **4 · Simulate & Plan** | E1–E6, F1–F5 | Real clips and photos on the board; a roadmap generated from the report's gaps; locked steps survive a constraint change |
| **5 · Demo hardening** | Record a cached demo run (Adi persona), offline check, X3 AI map page, refresh the process logs | The whole journey runs with Wi-Fi off |

Phases 1 and 2 are the highest-value showcase pieces. Phase 3 is the most ambitious, because a dynamic role universe means every report is generated on demand.

---

## 7. Risks and honest limits

| Risk | Mitigation |
| :-- | :-- |
| Free-tier rate limits hit mid-demo | Disk cache + recorded demo run + Groq fallback + offline mock |
| Model names and free quotas change (they've changed several times in 2026) | Model names live in `.env`; Phase 0 includes a test call per provider |
| Adzuna India coverage or endpoints thinner than expected | Verified in Phase 0; if thin, fall back to Tavily-sourced figures, clearly labelled |
| LLM hallucinated market facts | Facts only come from Adzuna or Tavily sources; citation check drops unsupported claims (AI doc S04) |
| Over-trust in AI output (cognitive offloading) | Existing provenance system stays: dashed lavender until confirmed; think-first quiz; verdict filter |
| Keys exposed | Accepted for a local demo (keys stay in local `.env`, never committed, never in the browser) |
| Personal stories sent to third-party APIs | Demo personas by default; a one-line notice on Reflection that live mode sends text to Google/Groq |

---

## 8. Open decisions (team)

1. Update AGENTS.md rule 9 / Tech stack / Open areas for live AI + local proxy (the team writes rules; see offload log).
2. Phase 3 scope: dynamic role universe (C1) vs. keep the 15 seeded roles and make only rings and sizes AI-driven.
3. Moodboard: real photos (Pexels, recommended) vs. AI-generated images.
4. Whether voice input (A3) is worth the demo time.

---

## 9. Build status (6 Dec 2026)

| Phase | Status |
| :-- | :-- |
| 0 · Plumbing (proxy, cache, call log, client, AI Inspector, mode switch) | Built · checked without keys |
| 1 · Onboarding + Reflection (A1–A4, B1–B4) | Built · fallback checked · ESCO live-checked |
| 2 · Market Report + chat (D1–D7) | Built · fallback + synthetic render checked |
| 3 · Bubble Map generation (C1–C5) | Built · fallback + synthetic render checked |
| 4 · Simulation + Roadmap (E1–E6, F1–F5) | Built · fallback + synthetic render checked |
| 5 · AI map page (X3), offline check, process logs (X5) | Built · offline sweep passed |
| Live verification with real keys, threshold tuning | Done 6 Dec. Full journey run live; fixes listed in the verification log |
| Recorded demo journey | Done 7 Dec. `server/demo/` (committed, 92 answers) replays the whole journey in Cached mode with **no keys**. Verified on a no-keys server. Clicks and re-recording steps: `docs/DEMO_SCRIPT.md` |
| Pexels key (moodboard photos) | Optional, not set. Photos stay placeholders |

Live notes: the primary LLM is `gemini-3.5-flash-lite` (1–3 s per call). The full flash models were too slow on the free tier. Embedding coverage uses best match ≥ 0.80 (`EMBED_THRESHOLD`, `EMBED_MARGIN` in `.env` to tune). Before a demo, clear old runs with the AI Inspector's clear button so the AI map counts only that session.

How to run: copy `.env.example` to `.env`, paste keys, then `node server/ai-proxy.js` and open http://localhost:5173. The AI map is at `/pages/ai-map.html`.
