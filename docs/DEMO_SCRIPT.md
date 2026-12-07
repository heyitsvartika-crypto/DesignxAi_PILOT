# PIVOT demo script (recorded journey)

`server/demo/` holds one recorded live run: 92 AI answers, job-data calls, searches and embeddings, recorded 7 Dec 2026. In **Cached** mode the server replays them, so the demo works **with no API keys, no internet for the AI, and no free-tier limits**.

Replay is exact. Each answer is found by its exact input, so it only replays if you make the **same clicks in the same order** as below. Anything else, such as different text, other answers or another role, has no recording. That call then goes live if keys are set; otherwise it falls back to the offline rules and is labelled "offline fallback". The AI Inspector marks every replayed call `cached`.

## Before you present

1. Start the server: `node server/ai-proxy.js`, then open http://localhost:5173. Keys in `.env` are optional.
2. Set the mode to **Cached** on the AI map page (`/pages/ai-map.html`). Cached is the default.
3. Choose a path:
   - **Full journey (recommended):** open **Profile & constraints**, then **Reset prototype**, and follow every step below.
   - **Short version:** press **Load demo journey** (AI map page or Profile & constraints). It restores the recorded profile and opens the map, which generates from the recording. Start at step 4. Onboarding and reflection then show as already completed.

To rehearse exactly what a teammate without keys will see, run `node server/ai-proxy.js 5174 --no-keys` and use http://localhost:5174.

## The recorded clicks

| # | Page | Do exactly this | AI that replays |
| :-- | :-- | :-- | :-- |
| 1 | Onboarding, steps 1–2 | **Choice-driven**, then **Exploring openly** (each step moves on by itself). The answer must be *Exploring openly*: the map's recorded call depends on it | – |
| 2 | Onboarding, steps 3–4 | Step 3: **Continue** (the example fills role and years). Step 4: open **Need a hand?** → **Choice-driven**. Accept all 5 suggestions → Continue | A1 reads the user's words (chips quote them) |
| 3 | Onboarding, steps 5–6 | Change nothing → Continue → **Start reflecting** | A4 (no AI, by design) |
| 4 | Reflection | **Start with my own stories** → Story 1: **Use a sample story… → Adi · operations manager**. Confirm all 5 suggestions (**✓ That’s me**). Open **Missing something? Add it yourself**, type `Running workshops` → Add. Then **See roles around my strengths →** | B1 extraction, B2 probes, B3 embeddings, B4 ESCO |
| 5 | Bubble map | Generates on its own: 13 roles, sized by live Adzuna listings | C1 roles, C3 job counts, C2 coverage, C4 positioning, D7 similar roles |
| 6 | Market report | Open **Urban Planner** (from the map, or the "You mentioned…" card) | D1 Adzuna, D2 Tavily, D3 cited report |
| 7 | Report chat | Click the suggested question starting **"How heavily do Indian municipal bodies…"**. Then type `Should I become an urban planner?` → Enter | D5 cited answer; D5 "Not a verdict" |
| 8 | Simulation | **Try a day in this role →**. In the gut-check, pick the **first option** for all 3 questions | E3/E4 board, E1 YouTube clips, E5 questions, E6 feedback |
| 9 | Roadmap | Open Roadmap. Wait for the draft. Then **Lock** step 1 → switch Time to **Part-time · 15** (re-draft; the lock stays) → open step 2 (**Details ▾**) → **✦ New idea** → open step 1 → **free resources** → **Export draft for a mentor →** | F1 draft, F2 re-draft, F3, F4 Tavily, F5 mentor brief |
| 10 | AI map page | Show the cards: every stage reads "replayed". Open the AI Inspector to show prompts, outputs and guardrails | – |

Photos on the simulation board stay placeholders: the recording has no Pexels key.

## Re-recording (needs keys)

1. On the AI map page, set the mode to **Live**, then press **● Start recording**.
2. Open **Profile & constraints**, press **Reset prototype**, and do the steps above.
3. Return to the AI map page and press **■ Save recording**. This replaces `server/demo/` completely.
4. If you changed any clicks, update this file, then commit `server/demo/`.

A prompt change in `server/prompts/` also changes the inputs, so re-record after editing prompts.
