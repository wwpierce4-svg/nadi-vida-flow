# Nadi Vida Flow (pilot)

A cycle-aware companion web app for Nadi Vida. Users check in for about a minute a day,
get a daily NADI lens card, a recipe idea and a fact card, and watch their own Cycle Map
fill in over time. It installs to the phone home screen and works offline.

## Principles

- **Private by design.** Cycle dates, check-ins and notes are stored only on the device
  (IndexedDB, falling back to localStorage). No server ever receives them. Users can export,
  import and delete everything from the "You" tab.
- **Engagement without pressure.** No streaks that reset, no fake urgency, no guilt
  notifications, no infinite feeds. The Rhythm Garden never loses leaves.
- **Health-safe claims.** Content is general wellness education, not treatment. Every recipe
  and fact card in `content.js` needs review by a registered dietitian or clinician, and
  every fact card needs a source, before public launch.
- **Adults only** at launch (18+ confirmation in onboarding).

## Files

| File | What it does |
| --- | --- |
| `index.html` | App shell and tab bar |
| `app.css` | Brand styles (sage, cream, terracotta; Poppins and Lora), light and dark |
| `app.js` | Screens: onboarding, Today, Play (Garden Match, Flow Puzzle), Map, Pantry, Plans, You |
| `content.js` | Draft daily prompts, fact cards, recipes and tier copy |
| `store.js` | On-device storage, export and import validation |
| `cycle.js` | Cycle day, phase lens and Rhythm mode helpers |
| `match.js` | Garden Match engine: swaps, cascades, special tiles, generated levels. Move targets were calibrated with a greedy bot (30 boards per level, 75th percentile plus slack). |
| `game.js` | Flow Puzzle engine: seeded, always-solvable tile-turning puzzles |
| `sw.js`, `manifest.webmanifest` | Offline support and home-screen install |

## Run it locally

No build step. Serve the folder over HTTP:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. The offline worker registers only over HTTPS.

## Not built yet

- Stripe Checkout, the customer portal and the three serverless functions (plan doc,
  "Pilot build spec"). The Plans tab has a "Preview Flow on this device" switch for testers.
- Email sign-in link (only needed once payments exist).
- Daily reminders (on iPhone these work only after "Add to Home Screen").
- Full recipe library, collections and printable pages.

## Together (social) and how to make it live

`social.js` holds the sharing layer. Members share only preset choices: an answer
index for the weekly question, a pre-written kind note, or "I felt this" on the
daily card. Typed text, dates, cycle days and check-ins never leave the phone, and
the phase name is shared only when the member turns it on.

The pilot runs in preview mode with labelled sample numbers. To go live, replace
`NVSocial.api` with an adapter that has the same five methods (`week`, `felt`,
`answer`, `sendNote`, `inbox`) backed by a hosted service, plus rate limits
(3 notes a day) on the server. Choosing and paying for that service is Will's call.
