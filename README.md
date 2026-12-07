# A Morning as a Lending Manager

A short, untimed game for the UMD HCI Wall-Walk showcase (Agricultural Lending Loan Tracker study, client: Horizon Farm Credit).

The player is Jordan, an agricultural lending manager at Horizon Farm Credit, reviewing the team's loans before a check-in with a loan officer, Sam. Each level is one stage of our journey map:

| Level | What the player does | Journey map stage |
|---|---|---|
| 1 Prepare | Sees the calendar and opens the dashboard | Check-in preparation |
| 2 Find team | Filters the dashboard like the real one: ticks their name under Lending manager, then Sam under Lender (or scrolls the full list of 120) | Team loan identification |
| 3 Pick loans | Chooses which of Sam's loans (green, yellow, red) to look into | Priority loan identification |
| 4 Investigate | Flips open 4 red case files and decides: Sam's problem, or a good reason? | Delay analysis |
| 5 Check-in | Chats with Sam; choices change his replies | Review and follow-up |
| Reflect | Picks how each level felt, then sees real managers' feelings from the journey map. Shares their experience. | All |

After each level, a card shows one real manager quote and where to find that stage on the wall. Everything in the game is made up: people, farms, numbers and conversations. It takes about 3 minutes.

## Motion and 3D

- The title screen shows Jordan at a desk in the same CSS 3D style as the office. Jordan waves when the screen opens and again every 8 seconds; clicking, tapping or pressing Enter/Space on Jordan replays the wave. With "reduce motion" on, there is no automatic wave and the hand is raised without animation.
- Each level opens with a short title card. It never blocks clicks.
- Level 1 opens with a 3D office: a (fictional) lending manager walks in through the door, sits at the desk, starts typing, and the laptop lights up. There's a "Skip intro" button. When you open the dashboard, the camera flies into the laptop screen. It's built with CSS 3D in `js/office3d.js`, with no library.
- In Level 3 the loan lights switch on one by one, and the cards tilt toward the mouse.
- In Level 4 the case files tilt and flip open, and the final count animates.
- In Level 5 Sam blinks, talks, and changes expression with your choices.

Everything is plain CSS and JavaScript and works offline. If the computer's "reduce motion" setting is on, all animation is skipped.

## Files

```
index.html        page shell and dialogs
css/styles.css    look and animation (palette approximated from horizonfc.com)
js/data.js        ALL text, loans, quotes, feelings: edit wording here
js/app.js         game logic, saving, export, facilitator panel
.nojekyll         tells GitHub Pages to serve files as they are
```

No libraries, no build step, no internet calls.

## Put it on GitHub Pages

1. Create a new **public** repository on GitHub, for example `morning-manager`.
2. Click **Add file → Upload files** and drag in everything *inside* this folder. Keep the `css` and `js` folders as they are, then commit.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After a minute the game is live at `https://<your-username>.github.io/morning-manager/`.

Players' answers are **never** sent to GitHub. They stay in the browser on the showcase laptop.

## On the day

- Open the link in **Chrome or Edge, in a normal (not private) window**. Press F11 for full screen.
- Keep the same browser and the same link all day.
- When a player finishes, they press **Next player**. If someone walks away mid-game, press **Start over** (top right). Their answers so far are kept and marked unfinished.
- Starting a new player never deletes earlier answers.
- Players can click any level they have already reached in the top bar to go back to it.
- **For testing:** add `?level=3` to the link (1–5, or 6 for Reflect) to open that level directly. Test runs are never saved.

### Facilitator panel (hidden from players)

Press **Shift + Alt + F** (Mac: **Shift + Option + F**), or add `#facilitator` to the end of the link. It shows:

- counts only (players, finished, unfinished, comments, by role), never individual answers
- **Download CSV**: one row per answer
- **Download JSON**: a full backup
- **Delete all**: only after typing `DELETE`

**Download a CSV midway through the showcase and again at the end.**

### What's in the CSV

Columns: `session_id, started_at, last_updated, completed, perspective, level, journey_stage, item, response_kind, response, comment`

| response_kind | Meaning |
|---|---|
| `game_choice` | Loans picked, case-file verdicts, what they said to Sam |
| `game_behaviour` | How finding their team went (wrong clicks, hint used) |
| `feeling` | How a level felt; `comment` shows the journey map's feeling for comparison |
| `reaction_or_idea` | Comments the player marked as a reaction or idea |
| `firsthand_example` | Comments the player marked as coming from their own lending work |
| `question` | Comments the player marked as a question for the team |
| `unspecified` | Comments with no type chosen |

Sort by `journey_stage` to place feedback on the journey map. Filter by `perspective` to keep Horizon lending staff apart from students, professors and others. Showcase feedback is not validation from lending managers.

## Editing

All wording is in `js/data.js`. Keep quotes word-for-word from the transcripts. If you change questions after the showcase has started, change `storageKey` so the old and new answers stay separate.

## Accessibility

- The whole game works with the keyboard: Tab, Enter or Space, and Esc closes dialogs.
- Focus is always visible, and it moves to each new screen's heading.
- Lights always show text as well as colour ("Late", "Close to late", "On time").
- Animations are short, and they switch off when the computer's "reduce motion" setting is on.
- There are no timers anywhere.

## Limitations

- Answers live in one browser on one laptop. Clearing browser data before exporting loses them.
- Every GitHub Pages site under your `username.github.io` address shares browser storage. The storage key is unique to this game, so other sites won't clash with it.
- The dashboard in the game is a big simplification of the real Power BI report.
- We did not interview loan officers, so Sam is imagined.
- Brand colours were sampled from horizonfc.com, not taken from official brand guidelines.
