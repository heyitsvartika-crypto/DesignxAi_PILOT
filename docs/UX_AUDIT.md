# PIVOT hi-fi: UX audit (7 Dec 2026)

**Method.** I walked through the whole recorded demo journey twice:
- first on the server with no API keys (port 5174), which replays the recording;
- then live with keys.

The journey covered Onboarding → Reflection → Bubble Map → Market Report → Simulation → Roadmap → AI map. Along the way I clicked every control, opened every drawer and popover, and took 1440×900 screenshots of each screen.

**How findings are rated.**
- **P1:** broken, or blocks the user.
- **P2:** confusing, or likely to make people drop off.
- **P3:** polish.

Each finding names the fix that was made on `feat/hifi-ui`.

## P1: broken

| # | Where | Finding | Fix |
|---|---|---|---|
| 1 | Every screen | **Drawers never close.** Profile, Saved, AI Inspector and citation popovers all fail. `Close ×` sets `hidden`, but the CSS `display:flex` wins, so the panel stays on screen. Esc fails the same way. | A global `[hidden]{display:none!important}` rule; drawers now also close on outside click. |
| 2 | Bubble Map | **Only the inner ring gets bubbles.** Ring cut-offs are fixed distances that were tuned on the hand-made personas. With live AI, embedding coverage marks most needs as already covered, so every role lands in ring 1. Rings 2–3 are empty, and the map stops meaning anything. | Rings are now **relative to this map**: roles are ranked by new-skills distance, and the closest ~30% / middle ~40% / furthest ~30% become Adjacent / Exploratory / Frontier. Distance still orders everything, so no role jumps over a closer one. |
| 3 | Bubble Map | The rings are hard to tell apart: faint dashed hairlines, with labels in 10px grey caps. | Each ring is now a shaded band with a solid edge and a labelled pill ("1 · Adjacent: few new skills"). |
| 4 | Simulation | **Hardcoded content appears as if it were real.** The moodboard always showed fixed captions ("Hand-annotated ward map…") because the photo step needed a Pexels key that doesn't exist. Videos and deliverables fell back to a fixed set of three themes. | All hardcoded media is removed. Everything comes from the AI pipeline. If it hasn't run yet, there's a loading state; if it can't run, the empty state says so honestly. |
| 5 | Simulation | **Image generation doesn't work.** E2 was a stock-photo *search* that needed a Pexels key. | E2 now **generates** images with Pollinations from the scenes E3 describes. Each image is labelled "AI-generated · not a real photo". Images come back inline, so they also work on Vercel and in replay. Without a key, the free tier allows about 1 image every 45 s, so the three scenes fill in one by one over about 1.5 minutes. An optional free `POLLINATIONS_API_KEY` makes it take seconds. Gemini's image models were tested too: this key has no free-tier quota for them. |

## P2: confusing

| # | Where | Finding | Fix |
|---|---|---|---|
| 6 | All | **Buttons don't look clickable.** Buttons, filter pills, tags, source chips and status badges all share the same outlined pill. People can't tell what's interactive. | One clear hierarchy, described after this table. |
| 7 | All | Internal jargon is shown to consumers: use-case codes ("✦ E3/E4", "D1 Adzuna", "C1"), "OQ-02 mechanism in test", "Dry-run timer · target < 90 s", "05A", "Ring 2". | Codes are hidden on product screens. They stay in the AI Inspector and on the AI-map showcase page, where they're the point. Test labels and timers are removed. |
| 8 | Top bar | Six controls compete: the switch, the Sample pill, AI Inspector with a mode badge, Saved, and Profile. Steps collapse to bare numbers, so "1 2 ✓ ✓" doesn't say where you are. | The Sample pill is moved out (the map banner already says it). Steps keep their names, and the bar is shorter. |
| 9 | Simulation | The Board (pan/zoom canvas) is the default. At "fit", card text is about 8px and the cards are draggable, so first-time users zoom and drag instead of reading. | **Guided walkthrough is the default**, as 4 tabbed steps with Next/Back. The board stays one click away. |
| 10 | Simulation | It is the only light screen in a dark product. | Fully dark, like the other stages. |
| 11 | Report | The hero action "Visualise this industry" doesn't say what happens next. | Renamed **"Try a day in this role →"**. ⚑ This differs from the concept doc's CTA wording (§4, D-04), so it is flagged for team review. |
| 12 | Report | The chat panel opens by default and takes a third of the width, so the report reads as three columns. | The chat starts collapsed as an "Ask AI about this role" button and opens on demand. |
| 13 | Report / Map | Big decorative outlined numbers ("01", "05B") and amber uppercase eyebrows add noise without information. | Removed. Headings and spacing carry the structure instead. |
| 14 | Map | Every bubble is the same amber, so the three themes can't be told apart without the filter. | Each theme gets its own muted colour, and the filter pills show the same colour as a dot. Size still means market only (rule 5). |
| 15 | Map | The Saved tray only works by drag-and-drop, which nobody discovers. | Every role preview has a ☆ Save button. The tray copy says "or use ☆ Save". |

The new button hierarchy (#6):
- **Primary:** solid blue, one per screen.
- **Secondary:** filled grey with a hover state.
- **Tertiary:** text link.
- **Tags:** flat and borderless, clearly not buttons.
- **Source chips:** "ⓘ source" link style.

## P3: polish

| # | Where | Finding | Fix |
|---|---|---|---|
| 16 | All | Two display fonts plus heavy glow effects make the product feel busy. | Inter throughout, with no glow, a small shadow scale and Notion/Apple-style neutrals. |
| 17 | Roadmap | Constraint toggles wrapped mid-label. | Labels no longer wrap; the groups wrap as a whole. |
| 18 | Simulation | Deliverable cards showed a grey "sample page" box. | Cards show what the item is, who it's for and the time to make it. |

## Palette: "Calm dark", inspired by Notion's dark mode and Apple's system colours

| Token | Value | Use |
|---|---|---|
| `--bg` | `#191919` | page |
| `--bg-2` | `#1f1f1f` | top bar, toolbars |
| `--paper` | `#232323` | cards |
| `--raised` | `#2c2c2c` | secondary buttons, popovers |
| `--ink` / `--ink-2` / `--ink-3` | `#ececec` / `#a5a5a5` / `#7d7d7d` | text |
| `--accent` | `#2383e2` | the one primary action, focus, links |
| `--ai` | `#a598f7` | AI draft (dashed): rule 4 |
| `--user` | `#4dab9a` | user-confirmed (solid): rule 4 |
| themes | `#5b9bd5` · `#d9a55b` · `#d9798b` | Bubble Map clusters |

## Also found and fixed during the audit

- **Adzuna app ID scrub was a no-op.** `split()` had no argument, so new listing links would have carried the app ID. It is fixed, and the local cache has been re-scrubbed. The committed recording was already clean.

## Not fixed: for team review

- **Rule 9** (AGENTS.md) still conflicts with the live-AI build goal. It is unchanged.
- **The Lo-fi/Hi-fi switch** stays in the top bar for the module demo. Remove it before any real user test.
