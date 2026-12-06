# AI in the process: how PIVOT was built

PIVOT uses AI in two places. **In the product**, AI runs every stage of the journey; the AI map page (`/pages/ai-map.html`) shows all 25 uses live. **In the process**, an AI coding agent did much of the planning, building and testing. This document covers the second: what we handed to AI, what we kept, what went wrong and how we caught it.

It is a summary. The full records are the [offload log](offload-log.md) (every hand-off decision), the [verification log](verification-log.md) (every claim and how it was checked) and the git history.

## How we worked

The team (two students) worked with **Claude Code**, Anthropic's AI coding agent, in a single long conversation. The agent could read the repository, run commands, edit files and drive a browser. Our rules for it lived in `AGENTS.md`, which the team wrote. We gave goals and decisions in chat; the agent proposed plans, built, tested, and reported back with what it had and hadn't verified.

| Date | What happened | Who led |
| :-- | :-- | :-- |
| 5 Dec | Concept doc and the product rules in `AGENTS.md` (`c209b56`). The agent read both PDFs and drafted the project plan, offload log and verification log (`7ca50f0`) | Team: rules and concept. AI: reading, drafting |
| 6 Dec | Lo-fi build of all six screens with rule-based "mock AI" (`bf6ce0e`–`a0a597a`) | AI built; team set the scope |
| 6 Dec | **Goal change.** The team redefined the target: a college prototype that shows AI *running* the platform, using free services only. The agent wrote an end-to-end plan, [AI_PIPELINE_PLAN.md](AI_PIPELINE_PLAN.md), and the team approved it ("I will trust you") | Team: goal. AI: plan |
| 6 Dec | The agent built the live AI layer from the plan. It stopped when it needed API keys; the team created the accounts and added the keys | AI built; team: accounts and keys |
| 6–7 Dec | Live testing with real keys; fixes; the full journey run in a browser | AI tested and fixed |
| 7 Dec | Commit and PR when the team asked (`3e9d124`, PR #1). Then a recorded demo journey that replays without keys (`a5768e4`) | Team: when to commit. AI: build and verify |

## Who decided what

We sorted every task into three categories (the offload log has each one, with reasoning):

- **Never hand off.** A person decides, even if they ask the AI to "just do it". Examples: the product rules in `AGENTS.md`, the project's scope and goal, creating accounts and handling API keys, open research questions (such as how to show the Match Signal), and anything published or merged.
- **Thinking partner.** The AI proposes and flags its own judgement calls; the team decides. Examples: the choice of free AI services, which stages stay deliberately non-AI, and letting AI generate the roles on the map instead of a fixed list of 15.
- **Allowed with disclosure.** The AI does the work, but the output is labelled as AI-made and must be reviewed. Examples: writing the code, prompts and guardrails, and the fixes found in live testing. Every commit carries a `Co-Authored-By: Claude` line.

## What went wrong, and how it was caught

The most useful part of the process was the mistakes. Most were caught by **checking against something outside the AI's own claim**: a live run, a screenshot, a hash, a scan.

| Problem | How it was caught | What changed |
| :-- | :-- | :-- |
| The agent assumed the goal was high-fidelity visual polish | The team corrected it in chat | The goal became working AI pipelines and visible AI use; visual polish was deferred |
| A requested `git add . && commit && push` would have bundled unrelated code under a docs-only message and pushed straight to `main`, skipping review | The agent checked `git status` first and stopped to ask | Branch + PR became the rule in practice. Git commands moved from "allowed" to "never hand off" once they touched the shared remote |
| The first verification report said features "all worked", but four screenshots had never been opened | The agent audited its own report while backfilling the verification log | Those claims were downgraded to "unverified", and an honest audit note was added to the log |
| Skill matching marked every skill as already covered | First live run: the similarity scores were all 0.80–0.93, so the 0.72 threshold meant nothing | Replaced with best-match coverage; roles now show 1–3 of 5 needed skills as covered |
| The best Gemini models took 30–60 s per call on the free tier | Timing every call in the live run | Switched to a lighter model at about 1–3 s per call |
| The job-data service blocked 15 calls fired at once | Live map generation failed | Calls are now limited to 3 at a time and retried |
| Pay showed "₹0–1 LPA" | Reading the report in the browser; the raw data showed salary buckets 10 LPA wide | Pay is now computed from real listing salaries, or labelled as an estimate when there are too few |
| The recorded demo didn't replay on a "fresh" machine | Testing on a second server with all keys switched off; then recomputing cache hashes to find the one differing input (an empty `incomeFloor` field) | Demo loading keeps the recorded fields exactly. The replay is now verified with no keys |
| The Adzuna app ID was about to be committed inside the demo recording, embedded in job-listing links | A scan comparing every recorded file against the key values (without printing them) | The ID is now stripped from links at the source |

**The pattern.** The AI was fast at building and good at explaining, but its first claims were often too confident. What made the work trustworthy was the habit of separating *evidence* from *hypothesis* in the verification log, and testing against the real world: live services, a browser, a machine with no keys.

## Where AI was deliberately not used

**In the product**, 6 of the 31 steps use no AI on purpose, because people must be able to predict and challenge them:

- **Match Signal (C5):** a visible formula (45% skill overlap + 30% aspiration + 25% viability), not a model's opaque score.
- **Starting mode (A4):** a rule anyone can read.
- **Forecast curves (D4):** drawn by code from a sourced number, so they don't invent precision.
- **Constraint ripple (F2):** locked steps are protected by code, not by trusting the model.
- **Tone meters (E4) and suggested questions (D6):** reuse an existing AI call instead of adding another.

No step goes above level 3 of the autonomy ladder: AI drafts and composes, and the person decides. Every AI output is shown as a draft (dashed lavender) until the user confirms it, and every call is logged with its prompt and output in the AI Inspector.

**In the process**, the AI never:
- created accounts or read the API keys (status checks show only "key present: yes/no");
- edited the team's rules in `AGENTS.md`;
- committed, pushed or opened a PR unless asked;
- merged anything;
- answered the open research questions.

Where the new goal conflicted with an existing rule (`AGENTS.md` rule 9 says "mock all data"), the agent flagged the conflict for the team instead of rewriting the rule.

## Honest limits

- **The builder checked its own work.** Almost every "Evidence" row in the verification log was produced by the same AI that wrote the code. No human has reviewed the code yet; PR #1 is waiting for the teammate's review.
- **No user testing yet.** The accessibility features (keyboard, screen reader, touch) are design intent, not test results.
- **Some numbers were invented.** The early mock data (the 15 seeded roles) was made up by the AI and is labelled "illustrative". Live figures come from real job listings and cited web sources, but free-tier data has gaps (some roles have no salaries listed).
- **This log was partly backfilled.** Some entries were written after the fact from the conversation record. Where the record doesn't show the team's reasoning, the logs say so instead of guessing.
- **The demo is one recorded persona.** It replays exactly; anything off-script calls the live services or falls back to the offline rules, and is labelled either way.

## Where to look

| To see… | Open |
| :-- | :-- |
| AI in the product, live | `/pages/ai-map.html` and the AI Inspector (✦ button, top right) |
| The plan the AI wrote and the team approved | [AI_PIPELINE_PLAN.md](AI_PIPELINE_PLAN.md) |
| Every hand-off decision and its category | [offload-log.md](offload-log.md) |
| Every claim and how it was checked | [verification-log.md](verification-log.md) |
| The prompts the product sends | `server/prompts/*.md` (also linked from each card on the AI map page) |
| How to run the recorded demo | [DEMO_SCRIPT.md](DEMO_SCRIPT.md) |
| Who did what, when | `git log` (AI-written commits carry `Co-Authored-By: Claude`) |
