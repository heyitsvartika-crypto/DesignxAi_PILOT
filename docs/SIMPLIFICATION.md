# PIVOT hi-fi: making the information digestible (7 Dec 2026)

**The problem.** After the UX audit the visuals worked, but every screen still showed everything at once. The content itself is right; the presentation was the problem. Nothing has been removed. It has been **re-sequenced and folded** so each view asks for one decision.

## Principles

1. **One decision per view.** If a screen asks two questions, split it into two steps.
2. **Summary first, details on demand.** Show the headline, then let people open the evidence. Use tabs, expanders and "Show details" instead of long scrolls.
3. **At most 4 things side by side.** This extends rule 3: 4 KPIs, 4 tabs, 4 phases.
4. **One clear next step.** Every view ends with the single primary action (rule 1), and nothing else competes with it.
5. **The AI stays visible but quiet.** Provenance tags stay on every AI item (rule 4). The process detail (sources, similarity scores, model names) sits one click away.

## Screen by screen

| Stage | Before | After |
|---|---|---|
| 01 Onboarding | 3 dense cards (up to 5 questions each) plus a 10-row "intent profile" sidebar | **6 one-question steps** in a single calm column. CV paste, voice and examples are tucked under "Need a hand?". The income floor is folded under "Optional". The sidebar is gone: answers stay editable in Profile. |
| 02 Reflection | 3 story boxes, a capability list with quotes, similarity scores and a legend, plus Origin core, all at once | **One story at a time** (Story 1 · 2 · 3 tabs). The right column is a **review queue**: AI suggestions first, each with Confirm / Not me. Confirmed capabilities collapse to compact rows (name, More/Neutral/Less, "Why?"); the evidence quote and matching detail sit behind "Why?". Adding your own and the rejected list are tucked into expanders. A 3-segment bar and "n of 3 confirmed" show progress. |
| 03 Bubble Map | Large intro card, a sample banner, a legend toolbar and a drag-only Saved tray competed with the map | The intro shrinks to a one-line title with a **"How to read this map"** toggle. The legend moves into that toggle. The role preview shows **4 facts** (Match Signal, market, new skills, trade-off) plus Explore / Save. "Connected via" and the provenance note sit behind "Why it’s here". |
| 04 Market Report | 8 sections on one long scroll, with a side rail and a chat | **4 tabs**: *Summary* (takeaway, 4 KPIs, trade-offs) · *Your fit* (what you bring and what you'd build) · *Outlook* (forecast and where the jobs are) · *Hiring & sources* (credentials, employers, similar roles, sources). Scenarios, drivers, listings and the source list sit behind expanders. Each tab ends with "Next: …". Old section links (`#forecast`, `#sources`…) open the right tab. |
| 05A Simulation | Already 4 guided steps after the audit | The banner is one line; its counts moved into an ⓘ tooltip. Each step keeps one idea. |
| 05B Roadmap | 8 step cards, each with 4 facts, a caveat and up to 6 buttons, plus legend, totals, notes and export, all open | **Compact step rows**: tag, Lock, title and one meta line (hours · cost). "Details ▾" opens tests, needs, the caveat and the secondary actions (edit, swap, new idea, free resources). Each phase's gain/risk is clamped to two lines each (both always visible, rule 8) and expands on click. The legend is gone (tags are on the cards). Four totals, including "Locked by you". Notes and export stay at the end. |

## What deliberately did not change

- No AI inputs changed, so the recorded demo still replays (see `DEMO_SCRIPT.md`; only the click path's step labels moved).
- Lo-fi uses the same markup, so the wireframe follows the new structure on this branch. The deployed lo-fi on `feat/live-ai` is untouched.
