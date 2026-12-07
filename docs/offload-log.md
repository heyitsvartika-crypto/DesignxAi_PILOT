# Offload Log

What we handed to AI (Claude Code), what we kept, and why.

**Categories**
- **Never hand off:** a human makes this call. AI may not decide it, even when asked to "just do it".
- **Allowed with disclosure:** AI may do the work, but the output is labelled as AI-made and a human reviews it before it counts.
- **Thinking partner:** AI proposes options or a draft and flags its own judgement calls; the team decides.

Entries marked *(team to confirm)* were backfilled by Claude on 5 Dec 2026 from the session record and git history. Where the record doesn't show the team's reasoning, the cell says so instead of guessing.

| Date | Decision/Task | Category | Reasoning | Alternative considered |
| :-- | :-- | :-- | :-- | :-- |
| 2026-12-05 | Writing AGENTS.md rules 1–8 (the non-negotiable product rules) | Never hand off *(team to confirm)* | These rules are what the AI must follow, so they need to come from the team. Committed by the team in `c209b56` (18:09, before this session). The record can't show whether AI helped draft the wording. | Not recorded — team to fill in |
| 2026-12-05 | Adding AGENTS.md rule 9 ("prototype only: no auth, backend, database, scalability; mock all data") | Never hand off | Scope is a team decision. Added by the user mid-session, after telling Claude the same thing in chat. Claude didn't edit AGENTS.md. | Leaving scope as a chat-only instruction (it would be lost in the next session) |
| 2026-12-05 | Writing Stage 03 code (`index.html`, `main.css`, `bubble-map.css`, `main.js`, `bubble-map.js`, `data.js`) | Allowed with disclosure | Mechanical build work against a detailed spec. Disclosed as AI-written; it's uncommitted and unreviewed. Any future commit carries a `Co-Authored-By: Claude` line. | Hand-coding it; building only a static mock-up first |
| 2026-12-05 | Mock market data in `data.js` (Match Signals, market sizes, skill counts, trade-off lines for 15 roles) | Allowed with disclosure | Rule 9 says to mock data. Every figure is labelled "Illustrative" in the UI. **None of it is sourced**: Claude invented plausible values. | Leaving placeholders like "XX/100" until real sources exist |
| 2026-12-05 | Stage 03 hero CTA: no filled primary button; the amber bubbles act as the primary action | Thinking partner | The spec says a bubble click opens the report directly, so a filled button would compete. Claude chose this and flagged it for review; the team hasn't decided yet. | A pinned preview card with an "Open Market Report →" hero button (adds a click) |
| 2026-12-05 | Adding a "Trade-off to weigh" line to the bubble hover card (4 items instead of the spec's 3) | Thinking partner | Rule 8 (pair pros with cons) and the 3-line preview in the spec pull in different directions. Claude picked rule 8 and flagged it. | Keeping 3 lines and showing the risk only in the List View |
| 2026-12-05 | Default Match Signal display set to numeric `84/100` | Thinking partner | It's under test (OQ-09), so Claude built a one-line switch (number vs band) and picked numeric to match the spec's example. See the section below. | Qualitative bands (Strong / Exploratory / Stretch) as the default |
| 2026-12-05 | Seeding a sample profile (Adi's 6 capabilities, shown solid teal "confirmed") | Allowed with disclosure | Stages 01–02 don't exist, so the map needs a centre. The Profile panel says "Sample profile — seeded examples". It's a bit of a stretch to show unconfirmed data in the "confirmed" style. | An empty centre node with "Complete Reflection first" |
| 2026-12-05 | Visual layout fixes found during screenshot checks (ring spacing, labels on the outer side, 10px label minimum) | Allowed with disclosure | Low-stakes, checkable by looking at screenshots. | — |
| 2026-12-05 | `git add . / commit "Add AI strategy doc and brand deck" / push` as typed | Never hand off | `git add .` would have bundled Stage 03 code under a docs-only message, and pushing to `main` skips the review rule in AGENTS.md. Claude stopped and asked; the user dismissed the question, so nothing ran. See the section below. | Branch + two accurate commits + PR (offered, not chosen) |
| 2026-12-05 | Reading and summarising the two PDFs | Allowed with disclosure | Reading is low-risk, and summaries can be checked against the files. Claude reported that `brand deck.pdf` is actually Easee's *Impact Report 2023* (confidential, copyrighted), not a PIVOT deck. | Team reads both and writes the summary by hand |
| 2026-12-05 | Treating the Easee report as a mood reference only (no reuse of logo, photos, illustrations or colours) | Thinking partner | It's another company's confidential document. Claude proposed the limit (plan item C-1); the team needs to confirm and say whether a real PIVOT deck exists. | Using it as the actual brand source |
| 2026-12-05 | Mapping the AI strategy's 10 stages onto PIVOT's 5 | Thinking partner | It's an interpretation (e.g. S05 natural-language branching → NLP partner; S08 notes → roadmap scratchpad). Shown as a table in the plan so the team can disagree. | Adding screens for the 5 unmatched stages |
| 2026-12-05 | Structure of `PROJECT_PLAN.md`, the A/B work split, effort sizes (S/M/L) | Thinking partner | Claude drafted it; who owns what is the team's call. The sizes are guesses and nothing has been timed. | Splitting by stage number (01–03 / 04–05) instead of by data ownership |
| 2026-12-05 | Resolving open questions (reflection mechanism OQ-02, Match Signal OQ-09, chat default OQ-10, etc.) | Never hand off | These are product and research decisions that need user testing. The plan lists them as team decisions and doesn't answer them. | Letting the plan pick defaults silently |
| 2026-12-05 | Proposing a "Connected via…" line on the bubble preview (plan item C-5) | Thinking partner | Comes from the AI strategy doc's "explain adjacency" guardrail, and conflicts with the concept doc's preview spec. Flagged, not built. | — |

---

## A placement that moved as stakes rose

**Running git commands: from *Allowed* to *Never hand off*.**

Earlier in the session, git was routine: checking status and branches is read-only and easy to undo, so Claude ran those freely. When the user asked to `git add . && git commit -m "Add AI strategy doc and brand deck" && git push`, the stakes changed in three ways:

1. **Wrong contents:** `git add .` would also have staged six Stage 03 code files, the AGENTS.md rule 9 change and the concept-doc rename. The commit message describes none of those.
2. **Skipped review:** the branch was `main`, and AGENTS.md says "No direct pushes to main — branch + PR, reviewed by the other person before merge." Pushing would have put unreviewed AI-written code in front of the teammate.
3. **Can't easily undo:** a push to a shared remote is hard to take back.

So the decision moved from "AI can do it" to "a human decides". Claude didn't run the commands; it explained the two problems and offered options (branch + two commits + PR; exactly as typed; docs only). The user dismissed the question, and nothing has been committed or pushed. **Status: still unresolved.**

**A second, smaller one to watch:** the Match Signal default. In a solo prototype, numeric vs band is a cosmetic choice an AI can make. Once real participants see it in think-aloud tests, the default can anchor their judgement (concept doc risk 02). Before testing, it should move from *Thinking partner* to *Never hand off*.

---

## 6 Dec 2026 — live AI layer (branch `feat/live-ai`)

Backfilled by Claude from this session. Nothing here is committed or reviewed yet.

| Date | Decision/Task | Category | Reasoning | Alternative considered |
| :-- | :-- | :-- | :-- | :-- |
| 2026-12-06 | Goal change: "show how AI runs the platform, free services only, no security/scalability" | Never hand off | The user set the module goal in chat. It contradicts AGENTS.md rule 9 (mock data, no backend), so Claude flagged it for the team and did **not** edit AGENTS.md. | Keeping the mock-only prototype |
| 2026-12-06 | Choosing the free stack (Gemini + Groq fallback, Tavily, Adzuna India, ESCO, YouTube, Pexels, Web Speech) | Thinking partner | Claude proposed it in `docs/AI_PIPELINE_PLAN.md`; the user said "I will trust you". Free-tier limits and terms can change; the team should re-check before the demo. | Paid APIs; a local model (Ollama) |
| 2026-12-06 | Creating API keys and pasting them into `.env` | Never hand off | Account creation and secrets stay with the user. Claude wrote `.env.example` with signup links and git-ignored `.env`. | Claude creating accounts (not allowed) |
| 2026-12-06 | Writing the proxy, pipelines, prompts (`server/`), client, Inspector and per-stage wiring | Allowed with disclosure | Build work against the plan. Every AI output in the UI carries a "powered by" chip and is logged with its prompt and output in the AI Inspector. | Hand-coding |
| 2026-12-06 | Guardrails written as code (quote checks, citation checks, verdict filter, rule 5 filter, lock guard, anti-sycophancy) | Allowed with disclosure | Prompt instructions alone aren't trustworthy; code checks are visible in the Inspector. The thresholds are guesses until tested with live keys. | Prompt-only guardrails |
| 2026-12-06 | Keeping A4 (starting mode), C5 (Match Signal) and D4 (forecast curve) deliberately non-AI | Thinking partner | Users must be able to predict and challenge these. Shown on the AI map page as design decisions. | Letting the LLM score fit or draw forecasts |
| 2026-12-06 | AI writes the user-visible roles on the Bubble Map (C1) | Thinking partner | It changes the product from 15 curated roles to a personal universe. Bubble size still comes from live job data, not the model. Seeded roles stay one click away. Team to confirm. | Keeping the 15 curated roles and only re-scoring them |
| 2026-12-06 | Live tuning after keys arrived: switching to flash-lite, best-match embedding coverage, Adzuna throttling, pay band from listings | Allowed with disclosure | Claude found each problem in live runs and fixed it (see verification log). The coverage rule and the pay-band rule shape what users see, so the team should review them. | Keeping the slower full model; raising the embedding threshold; hiding pay |
| 2026-12-07 | Recording the demo journey (`server/demo/`) and writing the process summary (`docs/AI_PROCESS.md`) | Allowed with disclosure | Claude recorded and verified the demo, and drafted the summary from these logs and git history. The summary describes the team's own process, so the team should check it says what they would say before submitting it. | Team writing the summary by hand |
