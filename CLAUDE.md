# Project context: A Morning as a Lending Manager

An untimed, browser-based research game for a UMD HCI class "Wall-Walk" showcase.
Client: Horizon Farm Credit. Research topic: how agricultural lending managers use an internal
loan dashboard (Power BI "Loan Tracker") to review their team's loans, find delays,
investigate causes and prepare coaching check-ins with loan officers.

Visitors (classmates, professors, Horizon staff) play it for about 3 minutes on a laptop
beside the team's four research models on the wall (persona, affinity diagram, journey map,
sequence model). Hosted on GitHub Pages. No build step, no libraries, must work offline.

## Files
- `index.html`: shell, top bar, dialogs (About, Start over confirm, Facilitator panel).
- `css/styles.css`: all styles. It's long and has grown by appending: **later rules override
  earlier ones**, so check the end of the file before editing a selector.
- `js/data.js`: ALL visible wording, loans, quotes, feelings, wall pointers. Edit wording here.
- `js/app.js`: scenes (`SCENES.x`), `go(scene)`, state `S` saved to localStorage, export, facilitator.
- `js/office3d.js`: CSS-3D figure of Jordan (cuboids, no 3D library). `mount()` = Level 1 office
  (walk in, sit on stool, laptop lights, camera dives into screen); `mountGreeter()` = seated Jordan
  for the home page (waves) and the thanks page (`bow: true`).
- `research/` (git-ignored, private): transcripts spreadsheet, journey map PDF, sequence model PDF,
  survey, photos of the wall models. Use it to check quotes; never publish it.

## Flow (each level = one journey-map stage)
Home (greeter Jordan waves) →
1. Prepare (Check-in preparation): 3D office; camera starts at wide angle, glides close at ~6 s
   once Jordan is seated; "Open dashboard" dives into the laptop.
2. Find team (Team loan identification): filter Lending manager (Jordan) then Lender (Sam);
   then a "Next check-in · simulated" card (same steps every time) with Filter again / Skip.
3. Pick loans (Priority loan identification): table styled like the real Loan Tracker
   (stage columns with day counts + ✓/!/✕, Elapsed, Rush flag; no "Late" words, no colour key).
4. Investigate (Delay analysis): 4 red case files flip to a loan-history timeline; decide
   "Sam needs to act" vs "There's a good reason". End: tags ✓ Good reason / ✕ On Sam on each card,
   green "3" with dashed arrows to the 3 good-reason cards.
5. Check-in (Review and follow-up): chat with animated Sam (imagined; loan officers weren't interviewed).
After each level a summary card (`showReal`): "Getting ready…, I felt…" feeling chips (optional)
→ "What real managers told us" quote → one-line finding → "See it on our wall" sketch pointer → Next.
Reflect: table of your feelings per level (optional); "Compare with real managers" slides in the
journey-map emotions (Focused, Frustrated, Overwhelmed, Mixed, Not yet known) → Finish.
Thanks: Jordan bows ("Thanks for helping me get ready for my check-in with Sam!"), four cards
telling visitors exactly what to find on each wall model, "Back to the start".

## Key UI conventions (decided with the user; keep them)
- Level tag: one pill "Journey map level N of 5: <stage>". Top bar: logo (click = home, asks
  first mid-game), title + "Team 1 · Research brought to life" on all pages except home, step circles.
- Level pages use `fit-screen`: must fit a laptop screen with no page scroll (test at ~1460×800
  and check `document.documentElement.scrollHeight <= innerHeight`). Same for Reflect and Thanks.
- Summary cards: white, green 8px left edge; the month-later card matches this style.
- Buttons: normal size (not `btn-big`) on Reflect; Next/Finish buttons sit on the right.
- Focus ring shows only for keyboard users (`.using-pointer` class hides it for mouse/touch).
- Colour words in quotes are coloured (e.g. "red boxes" in red via `red:` field in quotes).
- Wall pointers: small CSS sketches of each model with the exact spot circled + dashed red arrow
  (`THUMB`, `jmThumb`, `arrowSVG` in app.js; data in `wallLinks`/`wallSections` in data.js).
- Home disclaimer: "All names and data are fictional. To protect privacy, the dashboard shown is
  a simplified representation, not the actual system."

## User preferences (how to work on this project)
- Very little text. One clear sentence beats two. No bold in the middle of sentences.
- Plain language; explain jargon (e.g. "skew") or avoid it.
- Professional but playful; no timers, speed scores or childish rewards.
- Verify every visual change in the browser before reporting it done (don't say "not checked yet").
  Dev server: VS Code Live Server at http://127.0.0.1:5500/index.html. `?level=1..6` opens a level
  (6 = Reflect), `?level=7` opens Thanks; these test runs are never saved.
- Edits to app.js/data.js/css are usually done with small Python replace scripts (assert the
  old text occurs once) then `node --check js/app.js`.

## Research rules (must follow)
- All people, farms, loans, numbers and conversations are FICTIONAL. Never use real customer
  names or real timeline standards (no 7/20/30/45 days, no 80% goal, no 34%→53%).
- Quotes must be verbatim from the de-identified transcripts (P1–P3, in research/). Don't invent
  quotes or findings. Cite as (P#-line), e.g. P3-40 = "That has absolutely been a huge time savings for us."
- Keep findings, team interpretation and design ideas separate.
- A red indicator doesn't prove poor performance (rushes, trends-only requests, outside waits).
- Include positives (colours and rush flags rated clear; one-click link to loan history saves time).
- Loan officers were NOT interviewed; Sam is imagined. Showcase feedback isn't validation.

## Data
- localStorage key `hfc-wallwalk-morning-manager-v1` (in data.js) stores each visitor's feelings
  and level choices. Facilitator panel: Shift+Alt+F or `#facilitator`; counts only; CSV/JSON export;
  Delete all needs typing DELETE. The feedback/"share" page and visitor-role question were removed
  at the user's request (`SCENES.share` code is unreachable and could be deleted).

## Testing before publishing
Play the whole flow: all 5 levels, Reflect (Compare → Finish), Thanks → Back to the start,
Start over, logo → home, reload. Check the console for errors.
