# GymPal 24/7: visits, session clock and the 24/7 look

| | |
|---|---|
| Project | GymPal 24/7 (repo `keeltekool/gympal`, formerly GymPal) |
| One line | Two taps per gym visit (Start, End); the app turns them into a visit calendar, gym time and membership use |
| Status | SPEC: complete (grilled and approved by the owner on 6 Dec 2026) |
| Owner | egertv@gmail.com |
| URL | https://gym-app-eight-phi.vercel.app |
| Supersedes | The parts of `PRD.md` (03/2026) about the timer, the calendar, the look and the 15-minute rule. Everything else in `PRD.md` that was built stays. |
| Addendum 1 | 7 Dec 2026, at the end of this file: 22 more exercises (19 strength, 3 cardio), cardio by minutes, routines built by hand, a default routine, Custom on Train, sets per exercise in Settings. Where it differs from the sections above, the addendum wins. |

This document is self-contained. Read top to bottom; every decision is captured here. Reference screenshots live in `docs/reference/`.

---

## 1. Why this exists

**The problem.** The owner bought a 6-month 24/7 Fitness membership "about a week ago" as of 6 Dec 2026 (so around 29 Nov 2026; he enters the exact date and the price himself in Settings once Phase 2 is live, and 29 Nov and €120 in this spec are examples only). His previous half-year membership went mostly unused. He wants to see every visit and every minute spent in the gym, per month and across the membership, so the habit stays visible and he knows how much of what he paid for he uses.

**What exists today.**
- The 24/7 Fitness app opens the outer door and the turnstile (once a day). It keeps no visit history.
- GymPal (built 03/2026, live) generates a full-body workout for 30, 45 or 60 minutes and has a calendar. It failed in use: its only real session (5 Dec 2026) never reached the calendar because a session only counted after End plus 15 minutes, and its clock counted up from 00:00 and froze whenever the iPhone screen went off.

**Why this approach works.** The owner already opens GymPal at the gym to get a workout. Starting that session is the check-in, ending it is the check-out. No extra button, nothing to remember beyond the two taps. Every number (visits, minutes, consistency, cost per visit) is computed from those two timestamps.

**The look.** The app is called **GymPal 24/7**. It takes the 24/7 Fitness identity (navy, red, Lato, a logo built from the same slanted 24 and 7 blocks) and drops what makes their app boxy: square full-width bars, outlined white boxes, hard tab cells. It uses calm rounded tiles on a light ground, the way ApplyKit's design system does (`cv-tailor-plus/DESIGN.md`). It should feel like the real club app, only better; that feeling is part of the motivation. The owner also uses it as his own showcase; nothing recruiter-specific is built.

**Why this build matters.** The owner will show this app to 24/7 Fitness in a job interview with their recruiter, about one week after 6 Dec 2026 (around 13 Dec 2026). He sees many improvement chances in their current boxy app and design, and this build is his way to show them. It also has to be a sound base: the owner has many more ideas to build on it later, so the code must be simple and maintainable, not patched. It is his proof of what he can do with their product, so it is held to the bar of a finished app a club would ship to its members: every screen, state, number and edge case works and looks deliberate, at phone and desktop width. Nothing recruiter-specific is built and nothing says demo; the quality has to speak for itself. This raises the bar on every gate (see §7, Review).

**The user.** One person: the owner, signed in with Google, on an iPhone (home-screen app), with a desktop browser as a second screen.

**Why a rebuild of the core, not patches.** The code review on 6 Dec 2026 found the stack sound and the core broken: ticks never saved (the phone never gets the exercise row ids), swaps and shuffles not saved, the running workout kept in tab storage that iOS wipes, two disagreeing clocks, visits tied to the End-plus-15-minutes rule, no ownership check on session, exercise and vault writes, month boundaries in UTC, a Next.js advisory. The rebuild keeps the stack, the 36-exercise catalog with its 72 photos, the workout generator, swap, shuffle, Vault and sign-in, and rewrites the data model, the session screen, Train, the calendar, Settings and every screen's look.

## 2. Design tenets

1. **Two taps per visit.** START SESSION and END SESSION are the only things the gym visit requires. No check-in button, no forms.
2. **The clock is computed, never counted.** Time shown = now minus the saved start. A sleeping screen, a locked phone or iOS closing the app cannot make it wrong.
3. **A day is a visit; minutes are minutes.** Visits count once per calendar day. Time counts every minute between Start and End, summed across sessions.
4. **Mistakes clean themselves up by fixed rules, not settings.** Under 5 minutes is discarded, a session left running 3 hours closes at its planned length, a visit added by hand is 45 minutes.
5. **The calendar shows days; the summary shows numbers. Monthly and overall, never weekly.** Month view answers "which days did I go". Summary answers "how much per month and in total, and what did it cost". Weekly numbers are visual noise and don't exist anywhere in the app.
6. **24/7 colours, not 24/7 boxes.** Navy, red, Lato and a logo cut from their slanted blocks; rounded tiles, round buttons, no borders, no shadows.
7. **Keep what works.** Exercise library, generator, swap, shuffle, Vault and sign-in carry over; only their look changes (plus the fixes listed in §1).
8. **Finished, never a prototype.** This is the owner's showcase for 24/7 Fitness. When a choice is between faster and more polished, polish wins: no rough empty state, no unhandled error, no screen that only works at one width.

## 3. How it works

### The gym visit (the core loop)

1. The owner opens the app. It lands on **Train**.
2. He picks **30, 45 or 60 min** (preselected from Settings) and taps **START SESSION**.
3. The server saves the session with its start time, generates the workout (5, 6 or 7 exercises) and returns it with row ids. The **Session** screen opens. The clock shows `30:00` and counts down.
4. He works through the exercises in any order: tick, swap (dice), shuffle, tap a name for the exercise detail. The phone goes to sleep between sets. When he wakes it, the clock is right at once. If iOS has closed the app, opening it goes straight back to the Session screen with the clock right and every tick and swap still there.
5. After 5 minutes the day counts as a visit.
6. At zero the clock turns red and keeps going as time over: `+00:01`, `+00:02` and on. No sound, no alert. He can train an hour on a 30-minute pick; nothing needs switching.
7. He taps **END SESSION**. A sheet shows the time (`47 min`) and `4 of 5 done`, with **END SESSION** and **Keep going**. He ends it. The session is saved with its real minutes. The app returns to Train.
8. In **Progress**, the day is crossed out in red on the month calendar, and the Summary's visits, time, average and cost per visit include it.

### Fixing the record by hand

- **Forgot the app:** Progress, Month, tap the day, **ADD VISIT**. The day becomes a visit worth 45 minutes.
- **A visit that shouldn't count:** tap the day, **REMOVE VISIT**, confirm. Every session of that day is deleted.

### Primary screen (Session, phone)

```
┌───────────────────────────────────┐
│ Full body · 30 min                │  navy header tile
│                     24:13         │  clock, large; label "left"
│ ███████░░░░░░░░  2 of 5 done      │
├───────────────────────────────────┤
│ Save to Vault           ↻ Shuffle │
│ ┌───────────────────────────────┐ │
│ │ [img] Barbell Squat     ⚄  ○  │ │  next exercise: red edge tint
│ │       3 × 12 · barbell        │ │
│ └───────────────────────────────┘ │
│ ┌───────────────────────────────┐ │
│ │ [img] Romanian Deadlift ⚄  ●  │ │  ticked: faded
│ └───────────────────────────────┘ │
│   …                               │
├───────────────────────────────────┤
│        [   END SESSION   ]        │  red pill, fixed at bottom
└───────────────────────────────────┘
```

After zero the clock reads `+04:12` in red with the label "over".

## 4. Screens

All copy is English. Button labels display in capitals (24/7 style); the copy below is written in sentence case. Numbers use tabular figures so the clock doesn't jitter.

**Navigation.** Phone: bottom tab bar with five tabs: Train, Progress, Exercises, Vault, Settings. Icon plus label, active tab marked with a red pill. While a session runs the tab bar is hidden and the app shows only the Session screen (the exercise detail opens on top of it). Desktop: the same five as a top bar beside the GymPal 24/7 logo.

### 4.1 Sign-in

- **Purpose:** Google sign-in (Clerk).
- **Layout:** light ground, the GymPal 24/7 logo centred, Clerk's sign-in card styled with the app's colours, font and corners.
- **States:** Clerk's own (loading, error). Signed-in users are sent to Train.

### 4.2 Train

- **Purpose:** start a session.
- **Layout (phone, top to bottom):** navy header tile with the GymPal 24/7 logo and the month line `December: 3 visits` (replaces today's weekly bar and week streak, which go); length picker `30 min | 45 min | 60 min`; **START SESSION** (red pill); "Last session" row: `Thu 3 Dec · 47 min · 5 exercises` (a hand-added visit reads `Thu 3 Dec · 45 min · added by hand`), tapping it opens Progress, Month, on that day's sheet. The month is the calendar month in Estonian time.
- **States:**
  - Loading: picker and button shown; the month line and last session appear when loaded.
  - No sessions ever: `December: 0 visits`, no last-session row.
  - A session is running: Train is never shown; the app opens the Session screen.
  - START SESSION pressed: button shows "Starting…" and is disabled until the Session screen opens. On failure the button returns and the error line "Couldn't start. Check your connection." shows under it.
- **Data:** `{ month: "2026-12", monthVisits: 3, lastSession: { day: "2026-12-03", minutes: 47, exercises: 5, source: "workout" } }`

### 4.3 Session

- **Purpose:** the running visit: clock, workout, end.
- **Layout:** see the wireframe in §3.
- **Elements:**
  - Header tile: title `Full body · 30 min` (vault sessions use the vault name), clock, exercise progress bar with `2 of 5 done`.
  - Clock: counts down from the planned length (`MM:SS`, label "left"), then time over (`+MM:SS` in red, label "over"). Past 60 minutes over it shows `+1:04:12`.
  - Toolbar: **Save to Vault** (turns into "Saved" with a tick, once per session), **Shuffle** (new set of exercises for the same length; ticks reset).
  - Exercise cards: alternating start/end photo, name, `sets × reps`, equipment, dice (swap for another exercise of the same movement pattern, keeping this session's sets × reps), tick circle. The first unticked card is tinted as "next". Tapping the name opens the exercise detail (4.8).
  - **END SESSION**: fixed at the bottom, opens the End sheet.
  - Screen stays awake while the screen is visible (wake lock), as today.
- **Interactions:** every tick, swap and shuffle is saved to the server at once and kept on the phone, so a reopened app shows the same state.
- **States:** offline tick or swap: the change shows at once and is retried when the connection returns; the clock never depends on the network.
- **Data:** `{ id: "8f2c…", plannedMinutes: 30, startedAt: "2026-12-07T15:02:11Z", title: "Full body · 30 min", exercises: [{ id: "a1…", name: "Barbell Squat", sets: 3, reps: 12, equipment: "barbell", completed: true }] }`

### 4.4 End sheet

- **Opened by:** END SESSION, or automatically when the last exercise is ticked.
- **Normal (5 min or more):** title "End session?" (or "Workout complete" when all are ticked), time `47 min`, line `4 of 5 done`, buttons **END SESSION** (red) and **Keep going**.
- **Under 5 minutes:** title "End session?", line "Under 5 minutes, so it won't be saved.", buttons **END AND DISCARD** and **Keep going**.
- **After ending:** back to Train. A discarded session leaves nothing behind (no visit, no time, no exercises).

### 4.5 Progress, Month

- **Purpose:** which days he went. Modelled on the owner's sauna app statistics screen (`docs/reference/sauna-app-month-view.png`).
- **Layout:** segmented control `Month | Summary` at the top. Month header: `‹  December 2026  ›` with `Visits: 3` under it. Calendar grid Monday to Sunday. Nothing below the grid.
- **Day cells:**
  - Visit day: the date crossed out with a red X.
  - Today: navy ring.
  - Future days: muted, not tappable.
  - Other past days: plain, tappable.
- **Interactions:** swipe left or right, or the arrows, to change month (only a mostly sideways swipe counts; vertical scrolling is untouched). Range: from the earliest month that has a visit or the membership start, whichever is earlier, to the current month (arrows hide at the ends). Tapping a past day or today opens the Day sheet.
- **States:** a month with no visits shows the grid and `Visits: 0`. Loading keeps the previous month's grid until the new one arrives.
- **Data:** `{ month: "2026-12", visits: 3, days: ["2026-12-01", "2026-12-03", "2026-12-05"] }`

### 4.6 Day sheet

- **Visit with a session:** title `Thu 3 Dec 2026`, `47 min`; per session its length and exercise list with done or not done; **REMOVE VISIT** (red text button). Tapping it turns the sheet into the confirm step: "Remove this visit? Its session and 47 min are deleted." with **REMOVE** and **Cancel**.
- **Visit added by hand:** title, `45 min · added by hand`, **REMOVE VISIT** with the same confirm ("Remove this visit? Its 45 min are deleted.").
- **Past day or today without a visit:** title, "No visit.", **ADD VISIT**, with the line "Counts as 45 min."
- After add or remove the sheet closes and the month redraws.

### 4.7 Progress, Summary

- **Purpose:** the numbers across the membership, at two levels only: per month and overall. How much of it is used, how much time, what each visit cost. Modelled on the sauna app's number cards (`docs/reference/sauna-app-cards.png`).
- **Layout (with a membership):**
  - Navy hero tile: `Day 9 of 181`, a progress bar, `172 days left`, `29 Nov 2026 to 28 May 2027`.
  - **Overall** tiles, two per row:
    - **Visits:** `4`, "in this membership"
    - **Gym time:** `3 h 12 min`, "in total"
    - **Average:** `48 min`, "per visit"
    - **Cost per visit:** `€30.00` (only when a price is set; "No visits yet" at 0 visits). Price ÷ visits in this membership, so it drops with every visit: €120.00 after 1, €30.00 after 4, €3.00 after 40. It is the number the owner wants to push down
    - **Last visit:** `2 days ago` ("Today" when 0)
  - **By month:** one row per calendar month the membership touches (`Nov 2026` … `May 2027`): a bar for visits and the label `9 visits · 7 h 15 min`. Bars scale to the busiest month, but never below 12 visits, so one visit isn't a full bar. The current month is red, past months navy, future months an empty track.
- **No membership:** a tile "Add your membership to see how much of it you use." with **ADD MEMBERSHIP** (opens the membership sheet in Settings), then Visits, Gym time and Average for all time.
- **Membership not started yet:** hero `Starts 1 Jan 2027`; tiles count nothing yet.
- **Membership ended:** hero `Ended 28 May 2027`, bar full; all tiles stay for that period; **ADD MEMBERSHIP** under the hero.
- **Data:** see §5, Summary.

### 4.8 Exercises and exercise detail (restyled, behaviour unchanged)

- **Exercises:** title "Exercises", "36 exercises in the library", tabs `Upper body | Lower body | Core` with counts, list of exercises (thumbnail, name, equipment) sorted A tier first. Tapping opens the detail.
- **Exercise detail:** both photos, numbered instructions, primary and secondary muscles, equipment, level, the effort guidance text. Close returns to where it was opened (Exercises or Session).

### 4.9 Vault (restyled, behaviour unchanged)

- List of saved workouts (name, length, exercise count). Tap to expand the exercise list. **USE THIS WORKOUT** starts a session with those exercises (that start is a check-in like any other). Delete removes it.
- Empty: "No saved workouts. Save one from a session with Save to Vault."

### 4.10 Settings

- **Default length:** `30 min | 45 min | 60 min`, saved on tap ("Saved" shows briefly).
- **Membership tile:** with a membership: `29 Nov 2026 · 6 months · €120.00` and `Ends 28 May 2027`, **EDIT**. Without: "No membership yet." and **ADD MEMBERSHIP**.
- **Membership sheet** (the box): **Start date** (date picker), **Length** (`1` to `24` months, default `6`), **Price** (euros, optional). Under the fields: `Ends 28 May 2027`, updated as the fields change. **SAVE** and **Cancel**. Saving replaces the previous membership; visits are never touched.
  - Validation: start date required; length 1 to 24; price empty or 0 to 9999.99. Errors show under the field ("Pick a start date.", "1 to 24 months.", "Enter an amount like 120.00.").
- **Account:** the signed-in email and **SIGN OUT**.

## 5. Data model

Neon Postgres via Drizzle. Every row belongs to one Clerk user (`clerk_user_id`); every read and write filters on it.

### Tables

**`user_settings`** (one row per user, exists today)

| Field | Type | Notes |
|---|---|---|
| `default_duration` | int | 30, 45 or 60 (exists) |
| `membership_start` | date, null | new |
| `membership_months` | int, null | new, 1 to 24 |
| `membership_price_cents` | int, null | new, optional |

**`workout_sessions`** (exists; becomes the record of every visit's time)

| Field | Type | Notes |
|---|---|---|
| `id` | uuid | |
| `clerk_user_id` | text | |
| `duration` | int | planned minutes: 30, 45, 60, a vault workout's length, or 45 for a hand-added visit |
| `started_at` | timestamp with time zone | Start tap; for a hand-added visit 12:00 Estonian time on that day. Existing values are UTC and are converted as such |
| `completed_at` | timestamp with time zone, null | End tap; null while running |
| `actual_duration` | int, null | counted seconds, set when the session closes |
| `source` | text | new: `workout` (default) or `manual` |
| `title` | text, null | new: vault name for vault sessions |
| `exercise_count`, `completed_count` | int | kept in step with the exercise rows |

**`workout_exercises`** (exists): one row per exercise in a session. Ticks set `completed` and `completed_at`. A swap rewrites the row in place (name, pattern, tier); sets and reps stay the session's. A shuffle replaces the session's rows. Row ids go to the phone with the session.

**`vault_workouts`** (exists, unchanged).

### Rules (derived, never stored as separate rows)

| Rule | Definition |
|---|---|
| Day | The session's `started_at` date in Europe/Tallinn time |
| Counted session | Closed with `actual_duration` ≥ 300 s; or running for ≥ 5 min; or `source = manual` |
| Visit | A day with at least one counted session. One visit per day, however many sessions |
| End under 5 min | The session and its exercises are deleted |
| Counted time | `completed_at − started_at` in seconds |
| Left running | A session still open 3 h after `started_at` is closed at its planned length (`actual_duration = duration × 60`, `completed_at = started_at + duration`) the next time the app reads sessions; never under 5 min, so a routine planned shorter stays the visit it was (Addendum 1 build, finish review R5) |
| Hand-added visit | `source = manual`, 45 min, no exercises; only offered on a day with no visit |
| Remove visit | Deletes every session of that day with its exercises |
| Membership period | From `membership_start` for `membership_months` calendar months (a start on the 31st lands on the target month's last day); last day = that date − 1 day. Days total = last day − start + 1 (29 Nov 2026 + 6 months: 29 Nov to 28 May, 181 days) |
| Day N of total | Today − start + 1, capped at the total. Days left = total − N |
| Visits / time in membership | Visits and counted time on days inside the period |
| Average | Time in the period ÷ visits in the period |
| By month | Visits and counted time per calendar month (Estonian time) the membership touches |
| Cost per visit | Price ÷ visits in the period |
| Last visit | Days between the latest visit day and today |

The one existing session (5 Dec 2026, 30 min, never ended) falls under "Left running" on the first read after the rebuild: it closes at 30 min and 5 Dec becomes a visit.

### JSON examples

Session (running):

```json
{ "id": "8f2c1d0e-…", "duration": 30, "source": "workout", "title": null,
  "startedAt": "2026-12-07T15:02:11Z", "completedAt": null, "actualDuration": null,
  "exercises": [ { "id": "a1b2…", "exerciseName": "Barbell Squat", "movementPattern": "squat",
                   "tier": "A", "sets": 3, "reps": 12, "orderIndex": 0, "completed": true } ] }
```

Settings:

```json
{ "defaultDuration": 45, "membershipStart": "2026-11-29", "membershipMonths": 6, "membershipPriceCents": 12000 }
```

Summary:

```json
{ "membership": { "start": "2026-11-29", "end": "2027-05-28", "dayN": 9, "daysTotal": 181, "daysLeft": 172, "state": "active" },
  "visits": 4, "seconds": 11520, "averageSeconds": 2880, "costPerVisitCents": 3000,
  "daysSinceLastVisit": 2,
  "months": [ { "month": "2026-11", "visits": 0, "seconds": 0 }, { "month": "2026-12", "visits": 4, "seconds": 11520 } ] }
```

## 6. User flows

1. **Gym visit:** Train, START SESSION, Session (screen sleeps and wakes), END SESSION, End sheet, END SESSION, Train. Progress shows the day and the minutes.
2. **Accidental start:** START SESSION on the wrong length, END SESSION within 5 minutes, END AND DISCARD, pick the right length, START SESSION. One session saved.
3. **Mistapped End:** END SESSION, Keep going. Nothing changes.
4. **Plan changes mid-way:** nothing to do; the clock runs into time over and the full time counts.
5. **App closed by iOS:** open the app, the Session screen opens with the clock, ticks and swaps as they were.
6. **Forgot to press End:** opening the app within 3 hours shows the running session; End counts the real time. After 3 hours the session is already closed at its planned length and the app opens on Train.
7. **Forgot the app:** Progress, Month, tap the day, ADD VISIT (45 min).
8. **Wrong visit:** Progress, Month, tap the day, REMOVE VISIT, REMOVE.
9. **First run of a new account:** Train with no week line; Progress Month with an empty grid and `Visits: 0`; Summary with the "Add your membership" tile and zeros.
10. **Membership set up:** Settings, ADD MEMBERSHIP, fill the sheet, SAVE; Summary shows the hero and tiles.
11. **Vault start:** Vault, expand, USE THIS WORKOUT, Session (same rules as flow 1).
12. **Connection drops mid-session:** the clock keeps running; ticks and swaps show at once and are sent when the connection returns. END SESSION without a connection shows "Couldn't end the session. Check your connection." and keeps the sheet open.

## 7. Architecture and stack

- **Framework:** Next.js 16.5.0 (App Router), React 19, TypeScript. Same repo, same Vercel project.
- **Styling:** Tailwind CSS v4 with role-named tokens in one `@theme` file and a small set of shared components (button, tile, sheet, segmented control, tab bar, stat tile). Screens use components and tokens only; a check in `npm test` refuses raw colour values in screen files.
- **Font:** Lato via `next/font` (weights 400 and 700; 900 italic for the wordmark only). Lato has no 500 or 600.
- **Colours:** navy `#1a3b59`, pressed navy `#0e2132`, red `#de1d3d` (main actions, time over, the current month), white tiles on a light slate ground; text and muted tones as tokens with 4.5:1 contrast on their backgrounds.
- **Logo and assets** (built as SVG, cut from the same shapes as the 24/7 Fitness logo, close to it on purpose):
  - **Logo:** built like the 24/7 Fitness logo, in the same order: a slanted red block with a white "24", a slanted block with "7", then the wordmark "GymPal" in Lato Black Italic where theirs says "fitness". On light ground: navy "7" block with a white 7, navy wordmark. On the navy header tile: white "7" block with a navy 7 (as in their app), white wordmark. Nowhere does the app say demo, concept or prototype.
  - **App icon** (iPhone home screen and install): the two slanted blocks "24" and "7" on a white rounded square, as 180 px (`apple-touch-icon`), 192 px and 512 px PNGs.
  - **Browser tab icon** (favicon): the two blocks alone, as SVG plus a 32 px `.ico`.
  - Manifest and page title: name "GymPal 24/7", short name "GymPal", theme colour navy.
- **Icons:** lucide-react.
- **Auth:** Clerk, Google sign-in (current development instance stays).
- **Database:** Neon Postgres (project `lucky-lake-11063794`) with Drizzle; schema changes as SQL migrations.
- **Time zone:** Europe/Tallinn for every day and month boundary, computed on the server.
- **Clock:** the session's `started_at` from the server is the only time source; the screen recomputes it against the phone's clock on every tick and on every return to visibility (iPhone clocks are network-synced, so no offset correction).
- **Running session on the phone:** kept in `localStorage` (survives iOS closing the app) and checked against the server on open.
- **Hosting:** Vercel, auto-deploy from GitHub `main`.
- **Tests:** `scripts/check-ui-flows.mjs` (Playwright) signs in as a separate test user of the Clerk development instance through a sign-in token, so automated runs never add or remove visits in the owner's record. It runs every flow in §6 at 375 and 1440 px: the browser clock is moved forward to stand in for a sleeping screen, and the 3-hour rule is tested with a session inserted 4 hours in the past for the test user. Each run deletes the test user's sessions at the start and the end.
- **External services:** none beyond Clerk, Neon and Vercel. No paid AI.
- **Review:** every phase gate runs the `code-reviewer` agent on **Fable 5.2 at high effort** (owner's order for this build, 6 Dec 2026, because of what the build is for), on top of `/simplify`, the design drift check, the Playwright click-throughs and the production deploy check. The finish adds the independent adversarial review, also on Fable 5.2 (`REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs`; the override was added to the script with the owner's yes on 6 Dec 2026), and a full journey from an empty account at 375 and 1440 px. Every bug found in the 6 Dec code review (Appendix C) gets a regression step that fails on the old code before the fix.

## 8. API routes

All routes require a signed-in user and touch only that user's rows.

| Route | Method | Purpose | Request | Response |
|---|---|---|---|---|
| `/api/session` | GET | The running session, after closing any left running over 3 h | | session or `null` |
| `/api/session` | POST | Start: create the session and its exercises. If a session is already running, returns that one instead of starting a second | `{ minutes }` or `{ vaultId }` | session with exercise ids |
| `/api/session/[id]/end` | POST | End: save or discard | | `{ saved: true, seconds: 2820 }` or `{ saved: false }` |
| `/api/session/[id]/exercise/[exerciseId]` | PATCH | Tick or swap one exercise | `{ completed }` or `{ swap: true }` | the updated exercise |
| `/api/session/[id]/shuffle` | POST | New exercises for the session | | the new exercise list |
| `/api/visits` | GET | Visit days of a month | `?month=2026-12` | `{ month, visits, days }` |
| `/api/visits/[date]` | GET | Day detail | | `{ date, visit, minutes, source, sessions }` |
| `/api/visits/[date]` | POST | Add a visit by hand (45 min) | | `{ ok: true }`; 409 if the day already has a visit |
| `/api/visits/[date]` | DELETE | Remove the day's visit | | `{ ok: true }` |
| `/api/summary` | GET | Summary numbers | | see §5 |
| `/api/train` | GET | This month's visits, last session | | see 4.2 |
| `/api/settings` | GET, PUT | Default length and membership | `{ defaultDuration }` or `{ membershipStart, membershipMonths, membershipPriceCents }` | settings |
| `/api/vault` | GET, POST, DELETE | Saved workouts (unchanged, plus the ownership check on delete) | | |

Today's `/api/workout/*` routes are removed once the screens use the routes above.

## 9. Auth and access

- Clerk, Google sign-in only. One user; no roles.
- Everything except the sign-in page needs a signed-in user.
- Logged out, the only visible page is sign-in.
- Every query filters by the signed-in user's id; ids sent from the phone are never trusted on their own.

## 10. Responsive and devices

| Viewport | Layout |
|---|---|
| Phone, 375 px (primary) | One column, bottom tab bar, safe-area padding, sheets slide up from the bottom |
| Tablet, 768 px | One wider column, same tab bar |
| Desktop, 1440 and 1920 px | Top bar with the mark and the five tabs; content up to about 1200 px wide. Train: start panel left, this week and last session right. Session: exercise cards in two columns, header and End at the top. Progress: Month and Summary side by side (no segmented control). Exercises: three-column grid. Settings: two columns. Sheets become centred dialogs |

## 11. Constraints and exclusions

- ❌ Anything for a recruiter or a demo (demo login, a production Clerk domain), and any "demo", "concept" or "prototype" label anywhere in the app. It looks and reads as a finished member app. The owner handles the recruiter himself.
- ❌ A separate check-in button. Starting a session is the check-in.
- ❌ Day and Week tabs, and any weekly number (week bar, week streak, visits a week). Monthly and overall only; weekly is visual noise (owner, 6 Dec 2026).
- ❌ Time in the Month view. Time lives in the Summary.
- ❌ Editing a session's time. Hand-added visits are always 45 minutes.
- ❌ Sounds, vibration, notifications or reminders.
- ❌ More than one membership at a time, or a membership history. Saving a new one replaces the old.
- ❌ Estonian or Russian text. English only.
- ❌ Opening doors or the turnstile, or any link to 24/7's systems.
- ❌ Dark mode, offline mode beyond the running session, a service worker.
- ❌ The equipment photo scanner from `PRD.md` (never built).
- ❌ Changes to the exercise catalog or the generator's choices (5, 6 or 7 exercises; 3 × 12, 3 × 12, 4 × 10). The catalog part was lifted by the owner on 7 Dec 2026 for the 22 exercises of Addendum 1; the generator's choices stay excluded.
- Constraint: a web app cannot run code while the iPhone sleeps. The clock is therefore computed from the saved start, and time over is shown when the screen is next looked at, not announced.
- Constraint: the app cannot see when he leaves the gym. Time counts until END SESSION.
- Constraint: an iPhone keeps the home-screen icon it saved when the app was added. To get the new GymPal 24/7 icon, the owner removes the app from the home screen and adds it again from Safari once, after the deploy.

## 12. Open decisions

None. The owner answered the review page on 6 Dec 2026 ("yes to all"):

1. **Train month line:** `December: 3 visits` replaces the weekly bar and week streak.
2. **Minimum session:** 5 minutes.
3. **Forgotten End:** closes after 3 hours at the planned length.
4. **Day marker:** a red X across the date, the number readable on top.
5. **Logo order:** red "24" block, "7" block, then "GymPal", like "24/7 fitness".

Also settled by the owner on 6 Dec 2026: monthly and overall numbers only, nothing weekly; English only, no other languages; cost per visit in (price in Settings, average drops with every visit); the name GymPal 24/7 with a logo, app icon and browser icon close to 24/7's; nothing built for a recruiter; a hand-added visit counts 45 minutes; Start and End are both required taps.

---

## Appendix A. Decision log (6 Dec 2026, one session)

Everything the owner said or approved, in order. A later line overrides an earlier one. Quotes are his words (dictated, so some are rough).

1. **Goal.** Track every gym visit, with a month-by-month view and a summed-up view, so he sees how much of the half-year membership he uses. Visit days marked on a calendar, "old-school red dot or crossed through", for motivation. His previous half-year membership went mostly to waste.
2. **Timer.** He did not understand the old counter ("It wasn't ticking from 30 minutes up until the end"). Answer given: a count-up stopwatch with no link to the 30/45/60 pick (the pick only sets 5, 6 or 7 exercises and 3 × 12, 3 × 12 or 4 × 10), which froze whenever iOS paused the page.
3. **Look.** Emulate the 24/7 Fitness app and website closely (colours, fonts, styling), "not copy and steal", so the app feels like the real club app and motivates him.
4. **Showcase.** The app is his way into a job at 24/7 Fitness; recruiter interview about one week out. He wants a very close but modernised, "not boxy" version of their app, like the ApplyKit (CV Tailor) design system update that made a boxy app modern. Look at ApplyKit for inspiration.
5. **Code health.** He asked whether a bigger rewrite beats patching code from one of his first apps. Verdict given and kept: keep the stack, catalog, photos, generator and sign-in; rebuild the data model, session screen, Train, calendar, Settings and every screen's look, in the same repo (Appendix C lists the findings).
6. **First need.** "first, just getting this normal counter, which takes the workout length selected and simply starts counting time without interruptions from start to end", and "it must work when the iPhone goes idle and the screen goes off".
7. **Scope this round.** The timer; the calendar of visits (a big, separate view: visits per month and overall within the membership); a box in Settings for the membership (purchase date and length), so the app shows how much of the membership is left and how often he used it.
8. **Sauna app reference.** The month view must be "very close" to his home sauna app's statistics screen (`docs/reference/sauna-app-month-view.png`): month name, session count, arrows, swipe month by month, marks on visit days. Big-number cards like `docs/reference/sauna-app-cards.png`. Time is computed from the sessions.
9. **Aggregated view.** A summary view tied to the membership (start date and length; 6 months for him but adjustable): how much of it is used and how consistent he has been.
10. **Mistakes.** Simple rules so an accidental pick (30 by mistake, then 45) never counts as two practices; "under 1 or 5 minutes… doesn't count". Agreed: one visit per day; a session ended within 5 minutes is discarded; a day's sessions add up.
11. **Check-in.** Starting the workout is the check-in. No separate check-in button: "it would get tedious and prolong the user flow".
12. **Running past the pick.** The counter keeps running past the planned length ("instead of 30 minutes, I want to work out an hour. I'm not switching or restarting any new sessions"). END SESSION is mandatory: every visit is two taps, Start and End. The time in between, minute by minute, adds up in the summary view, not the calendar view. The earlier "twice the pick" cap was dropped for the 3-hour forgotten-End fallback.
13. **Recruiter.** "We build it without the recruiter. I handle the recruiter myself." No demo login, no concept label.
14. **Backfill.** Marking visits by hand in the calendar is needed (forgot the app, remembered later). Every hand-added session counts as 45 minutes; "there is no other adjustability needed".
15. **Cost per visit.** Price entered in Settings; the summary shows the average cost per visit, which drops with every visit: "motivation to get it as low as possible… This is a really good additional feature."
16. **Language.** "App is only in English, and that's sufficient. No more languages." Repeated: "I want only English to exist. I don't want Estonian."
17. **Name.** "Rename the app GymPal 24/7." His dictation also produced "Chimple 24/7" and "Simple 24/7"; the typed correction is GymPal 24/7, and that is the name.
18. **Logo and assets.** Logo "very, very analog" to 24/7's; design assets: the app logo, the app icon and the browser tab icon; all colours and UI follow the 24/7 gym styling.
19. **Monthly only.** "Weekly will create too much visual noise. Monthly is sufficient for me… monthly and overall, these are the two metrics."
20. **No demo signals.** "nowhere is it shown that it's a demo or something like that." The app must read as a finished product.
21. **Review page.** All five decisions "yes": Train month line replaces the weekly bar and streak; 5-minute floor; 3-hour fallback; red X across the date; logo order "24 7 GymPal".
22. **Review quality.** The code reviewer for this build runs on Fable 5.2 at high effort; the importance of the build is written into this spec (§1, tenet 8, §7).
23. **Approvals.** All approved: the migration on the live Neon database; a Clerk test user for automated runs; the owner's 5 Dec session closing at 30 min under the 3-hour rule; Next.js 16.4.1 to 16.5.0; deleting the replaced code; server functions moved to Frankfurt (fra1); commit and push at every gate with no stop between phases; the finish review on Fable 5.2 through `REVIEW_MODEL`. Membership date and price: the owner enters them himself after Phase 2.
24. **Handover.** Agreed to hand over to a fresh window before Phase 1, with documentation complete enough that nothing agreed is lost.

## Appendix B. 24/7 Fitness style reference (measured 6 Dec 2026)

Sources: the live CSS of https://24-7fitness.ee/ (`cache/css_*.css` and `compucashweb.ektaco.ee/gymleco/ecal/style/247fitnesstest/style.css`), the site at 390 px, the logo PNG `ui/template/24-7fitness/images/logo/24_7_Color_Positine_Logo_updated.png`, and the App Store listing https://apps.apple.com/ee/app/24-7fitness-ee/id1485421958 (screenshots in `docs/reference/`).

| What | Value | Where 24/7 uses it |
|---|---|---|
| Navy | `#1a3b59` | primary buttons, big tiles, links, app background base |
| Dark navy | `#0e2132` | hover and pressed |
| Red | `#de1d3d` | main CTA ("LIITU SIIN"), app action buttons ("ÕUEUKS", "PÖÖRDVÄRAV"), section headings, active tab |
| Error red | `#a40004` | form errors |
| Logo red / indigo | about `#e2001a` / about `#2a2a82` | logo image only (sampled from the PNG) |
| Text | `#222` on white; white on navy | |
| Font | Lato 300, 400, 700, 900 (Google Fonts) | everything; titles 700; buttons and menu in capitals at 400 |
| Corners | 2 px | buttons and tiles |

Their phone app (opens the door and turnstile, once a day; keeps no visit history): the whole screen navy with a low-poly triangle pattern in darker and lighter navy; logo centred at the top (red "24" block, white "7" block, red italic "fitness.ee"); full-width red buttons with white capital labels and barely rounded corners; list items in boxes with a thin white outline; a white bottom bar of four equal cells split by thin grey lines, red outline icons, no labels, the active cell solid red with a white icon.

Their website: white page; logo red "24" block, indigo "7" block, indigo italic "Fitness"; menu in capitals; big square navy and red tiles with thin outline icons and white capital text; red capital section headings of about 25 px.

What GymPal 24/7 keeps: navy, red, Lato, capital button labels, the slanted 24 and 7 blocks, the navy header area, red for the main action. What it replaces (the boxy parts): square full-width bars become round pill buttons; outlined white boxes become white tiles on a light slate ground; hard tab cells become a tab bar with a soft red active state; the triangle pattern gives way to calm tiles.

Borrowed from ApplyKit's design system (`C:\Users\Kasutaja\Claude_Projects\cv-tailor-plus\DESIGN.md`): calm white tiles on a light ground, no borders or shadows, round controls, role-named tokens in one `@theme` file, screens built from shared components only, a script that refuses raw colours, 4.5:1 contrast for every text pair, light only. ApplyKit uses Geist and coral; GymPal 24/7 uses Lato and the 24/7 navy and red instead.

Interview context, not a feature: their app already opens the turnstile once a day, which is a check-in; in their real system the visit calendar could fill itself.

## Appendix C. Code review findings (6 Dec 2026, before the rebuild)

The rebuild fixes each one. Each bug gets a regression step that fails on today's production first (plan Task 1.1).

1. **Clock freezes.** `src/components/workout-header.tsx:12-19` adds one second per `setInterval` tick; iOS pauses the page when the screen goes off, so the clock stops and resumes from where it stopped. Bug.
2. **Two clocks.** `src/app/(app)/workout/page.tsx:30-39` keeps a second clock from `Date.now()` at mount; it feeds the end popup and the saved duration, so the popup and the header disagree. Both reset to 00:00 on a reload. Bug.
3. **Session lost when iOS closes the app.** The running workout lives in `sessionStorage` (`train/page.tsx:60`, `vault/page.tsx:58`, `workout/page.tsx:71`). Bug.
4. **Ticks never saved.** `POST /api/workout/session` (`route.ts:34`) returns only `sessionId`; the phone never gets exercise row ids, so `PUT /api/workout/exercise` never fires. Every past workout shows 0 exercises done. Bug.
5. **Swaps and Shuffle not saved.** History shows the original list. Bug.
6. **Visits lost by the 15-minute rule.** `route.ts:37-53` deletes any session under 900 s, measured with the broken clock; a session never ended stays invisible (history filters `actual_duration >= 900`). The owner's only session (5 Dec) is invisible for this reason. Bug.
7. **No ownership checks.** `PUT /api/workout/session`, `PUT /api/workout/exercise` and `DELETE /api/vault` change rows by id without checking the signed-in user. Security bug.
8. **Months in server time.** History and stats cut months and weeks in UTC on Vercel; Estonia is UTC+2, so a visit before 02:00 on the 1st falls in the previous month. Bug.
9. **Calendar counts sessions, not days**, and opens only the first session of a day. Bug.
10. **Swap is always 3 × 12**, even in a 60-minute (4 × 10) workout (`workout-generator.ts:115-116`). Bug.
11. **End has no way back.** The end popup only has "Done", so a mistapped End Workout ends the session. Fixed by "Keep going".
12. **Next.js 16.4.1** has a moderate advisory (fixed in 16.5.0). `middleware.ts` should be `proxy.ts` in Next 16; `viewport` and `themeColor` belong in a `viewport` export.
13. **Lint:** 3 errors (`vault/page.tsx:128`, a function named `useWorkout` read as a hook; `workout/page.tsx:31`, `Date.now()` during render; `generate/route.ts:25`, `let` for `const`) and 8 warnings (unused imports); a dead duplicate query in `generate/route.ts:28-35`.
14. **Region.** No `vercel.json`, so functions run in US East while Neon is in Frankfurt.
15. **No tests** and no click-through suite.
16. **Old PRD drift:** the Train page had a week streak and a "3 a week" bar although the PRD said no streaks; both go (Appendix A, items 19 and 21).

## Appendix D. Environment and data (6 Dec 2026)

- Repo `C:\Users\Kasutaja\Claude_Projects\gym-app`, GitHub `keeltekool/gympal`, branch `master`; Vercel auto-deploys `master` to https://gym-app-eight-phi.vercel.app.
- Neon project `gympal` (`lucky-lake-11063794`), aws-eu-central-1, PostgreSQL 17.12; 7.6 MB used of the free 0.5 GB. Rows: 1 session (owner, started 2026-12-05 12:12 UTC, 30 min planned, never ended, 0 of 5 ticked), 5 exercise rows, 1 vault workout, 1 settings row. Not Supabase.
- Clerk app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`, development instance keys (`pk_test`, `sk_test`) in production; Google sign-in only. The owner signs in as egertv@gmail.com.
- `.env.local` holds `DATABASE_URL` and the Clerk keys; read it with Grep in count mode only.
- Playwright comes from `~/.claude/scripts/node_modules` (1.61.1) through `createRequire("C:/Users/Kasutaja/.claude/scripts/")`, as in other projects' `check-ui-flows.mjs`.
- Deploy: `node ~/.claude/scripts/ship.mjs [--flows a,b] <routes>` from the repo root; it runs `scripts/check-ui-flows.mjs <url> --only a,b`.
- What the 30/45/60 pick does (unchanged): 5 exercises (squat, hinge, push, pull, core) at 3 × 12; 6 (+ lunge) at 3 × 12; 7 (+ a second push) at 4 × 10. 36 exercises in tiers A, B, C; 72 photos in `public/exercises/`.
- Earlier docs: `PRD.md`, `RESEARCH.md`, `EXERCISE-CATALOG.md` (03/2026). This spec overrides them where they differ.

## Appendix E. Proposed and dropped (do not propose again)

- A separate CHECK IN button (Start is the check-in).
- Day and Week tabs; a weekly consistency metric ("weeks with a visit", "visits a week"); the weekly bar and week streak on Train.
- Counting time up to twice the picked length (replaced by the 3-hour fallback).
- Estonian, Russian, or an EST | ENG switch.
- A demo login, a "Concept by …" line, a production Clerk domain for a recruiter link.
- Time stats in the Month view.
- Navy all over like their app (light ground with a navy header tile was chosen).
- GymPal with its own non-24/7 wordmark (replaced by the 24/7-like logo).
- More than one membership or a membership history; editing a hand-added visit's time.

## Appendix F. What the owner does

- After Phase 1 is live: delete the app from the iPhone home screen and add it again from Safari, to get the new icon.
- At the next gym session after Phase 1: check that the clock is right after the screen wakes, and that ticks are still there after reopening the app.
- After Phase 2 is live: enter the real membership start date, length and price in Settings.

---

# Addendum 1 (7 Dec 2026): more exercises, cardio, routines built by hand

| | |
|---|---|
| Status | Written from the owner's decisions of 7 Dec 2026 (A1.13 holds his words). The owner asked for no review page. Four points he did not state outright are built on the defaults in A1.12 and marked there. |
| Build plan | `docs/plans/2026-12-07-routines-and-cardio.md` |
| Build order | The owner's: the exercises first, then everything else |

This addendum is self-contained on top of the spec above. A builder with no other context reads the spec, then this, and knows what to build. Section numbers `A1.n` mirror the spec's sections.

## A1.1 Why this exists

**The problem.** The app only trains what its generator hands out: a full-body workout from 36 compound exercises, in a fixed three-workout cycle (see "What exists today" below). The owner cannot put together his own workout. And what he does at 24/7 Fitness Keila on almost every visit, the rowing machine, the treadmill and the bike, is not in the app at all, so a real visit and the workout on the screen do not match.

**What exists today (checked in the code on 7 Dec 2026).**
- **The pool:** 36 exercises from free-exercise-db, each hand-labelled with a movement pattern (squat 3, hinge 6, push 13, pull 6, lunge 5, core 3) and a tier (A, B, C). They were picked in March 2026 for one goal, "strength training for fat loss": big compound lifts per pattern, plus equipment variants so the dice has something to swap to. Isolation work (arms, calves, side and rear shoulders, leg extension, leg curl), pull-ups, chin-ups and all cardio were left out.
- **The generator:** 30 min gives squat, hinge, push, pull, core at 3 × 12; 45 min adds lunge at 3 × 12; 60 min adds lunge and a second push at 4 × 10. A slot takes the highest-tier exercise of its pattern that was not in the last two workouts, so each pattern runs a fixed cycle of three and about half the pool only ever appears through the dice.
- **Time:** nothing is allocated per exercise. The 30/45/60 pick sets the number of exercises and the clock's countdown. Implied: 30 min is 5 exercises × 3 sets, about 2 minutes per set with its rest.
- **The Vault:** stores a workout only through Save to Vault inside a running session, under the session's title ("Full body · 30 min"). USE THIS WORKOUT starts it, Delete removes it. No build from scratch, no rename, no edit.
- **Exercises tab:** browse only, three tabs (Upper body, Lower body, Core).
- **Settings:** default length, membership, account. No sets setting.

**Why this approach works.** The Vault already stores a named list of exercises and starts a session from it. A routine built by hand is the same thing made a different way, so the app gains one builder and no new concept. The exercises come from the same public-domain database as the 36, with the same two photos and the same instructions, so they look and read exactly like what is there.

**The user.** Unchanged: the owner, on his iPhone first, desktop second.

## A1.2 Design tenets (added to the spec's eight)

9. **Simplicity stays.** The owner: "I like the current simplicity of our app - this must remain though we add new functionality here." Every existing screen keeps its shape; each gains at most one control. Train gains one choice, Settings one tile, the Vault one button.
10. **A routine is a list, not a programme.** Exercises in the order they were added. No weeks, no days, no supersets, no weights, no per-exercise sets.
11. **Strength counts sets, cardio counts minutes.** A strength exercise is sets × 12; a cardio exercise is minutes, 5 to 45 in steps of 5. Nothing has both.
12. **Time is an estimate with one rule.** A set is 2 minutes, cardio is its own minutes, a routine is the sum. The same rule shows the total in the builder, in the Vault, on Train and on the session clock.
13. **The generator is not touched.** 30, 45 and 60 produce exactly what they produced on 6 Dec 2026, from the same 36 exercises.
14. **New exercises are indistinguishable from old ones.** The owner: "New added exercise have to look and feel exactly the same as existing ones." Same source, same photos, same row, same detail view, the database's own names.

## A1.3 How it works

### Building a routine

1. Vault, **NEW ROUTINE**. The builder opens over the Vault.
2. He types a name: `Row and legs`.
3. **ADD EXERCISES** shows the library with its four tabs. He opens Cardio and taps `Rowing, Stationary`; it is marked as added. He opens Lower and taps `Barbell Squat`, `Leg Extensions`, `Lying Leg Curls`, `Standing Calf Raises`. **DONE** returns to the routine.
4. The routine lists the five in the order he tapped them. The rowing row has a minutes picker showing `10 min`; he sets it to `15 min`. Each strength row reads `3 × 12`.
5. The total at the bottom grew with every step: `10 min · 1 exercise` after rowing, `16 min · 2 exercises` after the squat, `34 min · 5 exercises` after the fifth, `39 min · 5 exercises` after setting rowing to 15.
6. **SAVE**. The Vault lists `Row and legs` with `39 min · 5 exercises`. It is the first workout in the Vault, so it is the default.

### Training a routine

1. Train: he picks **Custom** in the length picker (`30 min | 45 min | 60 min | Custom`). Under the picker the default routine is named: `Row and legs · 39 min`.
2. **START SESSION**. The Session screen opens with the title `Row and legs`, the clock at `39:00`, five rows. The rowing row reads `15 min · machine`, the others `3 × 12 · barbell` and so on.
3. Everything else is the session he knows: tick in any order, the phone may sleep, the clock runs into time over, END SESSION, the day is a visit.

### Choosing the default

Vault, open a routine, **MAKE DEFAULT**. That routine is now marked Default and is what Custom starts. Exactly one workout in the Vault is the default at any time (A1.5).

### Changing sets

Settings, **Sets per exercise**, `1 | 2 | 3`. Every strength exercise in every built routine has that many sets from then on, and every total follows: with `2`, `Row and legs` reads `31 min`.

### Primary new screen (the builder, phone)

```
┌───────────────────────────────────┐
│ ← Back                            │
│ New routine                       │
│ Name                              │
│ [ Row and legs                  ] │
│ ┌───────────────────────────────┐ │
│ │ [img] Rowing, Stationary    ✕ │ │
│ │       [ 15 min ▾ ]            │ │  cardio: minutes picker
│ │ [img] Barbell Squat         ✕ │ │
│ │       3 × 12 · barbell        │ │  strength: sets × 12, not editable
│ │ [img] Leg Extensions        ✕ │ │
│ │       3 × 12 · machine        │ │
│ │   …                           │ │
│ └───────────────────────────────┘ │
│ [ ADD EXERCISES ]                 │
├───────────────────────────────────┤
│ 39 min · 5 exercises     [ SAVE ] │  fixed at the bottom
└───────────────────────────────────┘
```

## A1.4 Screens

All copy English, button labels shown in capitals, numbers in tabular figures, as in the spec. New copy is collected in A1.12 for the owner to reword.

### A1.4.1 Exercises (changes spec 4.8)

- **Count line:** `58 exercises in the library`.
- **Tabs:** `Upper 31 | Lower 18 | Core 6 | Cardio 3` (were `Upper body 19 | Lower body 14 | Core 3`). Four tabs fit a phone only with one-word labels, so "Upper body" and "Lower body" lose "body" at every width.
- **Lists:** each tab lists its exercises in this order: the old ones as today (A tier first), then the new ones in the order of the table in A1.14.
- **Rows:** unchanged (photo, name, equipment). A new exercise's row cannot be told from an old one's.
- **Cardio tab:** `Rowing, Stationary`, `Running, Treadmill`, `Bicycling, Stationary`, each with the equipment line `Machine`.
- **States:** unchanged; the library is bundled with the app, so there is no loading or error state.

### A1.4.2 Exercise detail (changes spec 4.8)

- Unchanged for every strength exercise, old or new: both photos, numbered instructions, primary and secondary muscles, equipment, level, Effort guidance.
- **A cardio exercise** shows the same, except Effort guidance, which is about sets and weight and is not shown.
- **Opened from a session:** a strength exercise shows the fact `Sets × reps` as today. A cardio exercise shows no such fact.

### A1.4.3 Vault (changes spec 4.9)

- **Purpose:** the owner's workouts: the ones he built and the ones he saved from a session. Start one, choose the default, edit, delete, build a new one.
- **Layout (phone):**

```
┌───────────────────────────────────┐
│ Vault              [ NEW ROUTINE ]│
│ ┌───────────────────────────────┐ │
│ │ Row and legs                ˅ │ │
│ │ Default · 39 min · 5 exercises│ │
│ └───────────────────────────────┘ │
│ ┌───────────────────────────────┐ │
│ │ Upper day                   ˄ │ │  open row
│ │ 36 min · 6 exercises          │ │
│ │ Pullups                3 × 12 │ │
│ │ Incline Dumbbell Press 3 × 12 │ │
│ │ …                             │ │
│ │ [     USE THIS WORKOUT      ] │ │
│ │ EDIT   MAKE DEFAULT    Delete │ │
│ └───────────────────────────────┘ │
│ ┌───────────────────────────────┐ │
│ │ Full body · 30 min          ˅ │ │  saved from a session, as today
│ │ 30 min · 5 exercises          │ │
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

- **Elements:**
  - **NEW ROUTINE:** opens the builder empty.
  - **Row:** name; under it `39 min · 5 exercises`. The default's line starts with `Default · `. Order: newest first, as today.
  - **Open row** (phone: under the row; desktop: the panel on the right, as today): the exercises in order, a strength one with `3 × 12`, a cardio one with `15 min`; **USE THIS WORKOUT**; **EDIT** (opens the builder filled with this workout); **MAKE DEFAULT** (not shown on the default); **Delete**.
- **Interactions:**
  - USE THIS WORKOUT: starts a session, as today ("Starting…", "Couldn't start. Check your connection.").
  - MAKE DEFAULT: saved at once; the `Default · ` mark moves; on failure "Couldn't save. Check your connection." and the mark stays where it was.
  - Delete: removes the workout at once, as today (a confirm step is the owner's pending decision from 6 Dec; not part of this addendum). Deleting the default makes another the default by the rule in A1.5.
  - After any change the screen and every screen kept for Back are read again (`router.refresh()`): Train names the default.
- **States:**
  - Empty: "No routines yet. Build one, or save a session with Save to Vault." and NEW ROUTINE.
  - A workout whose every exercise has left the catalog lists no exercises and cannot be started (as today).
- **Data:** see A1.5, Vault list.

### A1.4.4 Routine builder (new)

- **Purpose:** put a routine together or change one.
- **Opened by:** NEW ROUTINE (title "New routine", empty) or EDIT (title "Edit routine", filled). It opens over the Vault the way the exercise detail opens over Exercises: the whole screen on the phone, a centred dialog on desktop.
- **Layout (phone):** the wireframe in A1.3. It has two views: the routine, and Add exercises.
- **The routine view:**
  - **Back:** closes the builder. With unsaved changes the builder first asks "Discard this routine?" (when editing: "Discard your changes?") with **DISCARD** and **Keep editing**. Escape, the phone's Back and a click beside the dialog do the same as Back.
  - **Name:** a text field, label "Name", up to 80 characters. Required.
  - **The list:** one row per exercise, in the order added: photo, name, the remove button (✕, "Remove Barbell Squat" for screen readers), and under the name:
    - strength: `3 × 12 · barbell` (the sets from Settings, 12 reps, the equipment). Not editable here.
    - cardio: a minutes picker with `5 min`, `10 min`, `15 min`, `20 min`, `25 min`, `30 min`, `35 min`, `40 min`, `45 min`. A cardio exercise is added at `10 min`.
  - **ADD EXERCISES:** shows the Add exercises view.
  - **The bottom bar:** the total, `39 min · 5 exercises`, updated with every change, and **SAVE**.
- **The Add exercises view:**
  - The library as on the Exercises tab: the four tabs with their counts, the same rows. A row carries a tick mark when the exercise is in the routine. Tapping a row adds it to the end of the routine; tapping it again removes it. A row does not open the exercise detail here.
  - The bottom bar shows the same total and **DONE**, which returns to the routine view.
- **Rules:**
  - An exercise is in a routine at most once.
  - 1 to 20 exercises.
  - The total may not exceed 180 minutes (the forgotten-End rule closes a session after 3 hours at its planned length). Over it, the line "Keep it under 3 hours." shows above the bottom bar and SAVE is disabled.
  - SAVE is disabled until there is at least one exercise. Without a name, SAVE shows "Give it a name." under the field and keeps the builder open.
- **States:**
  - Empty (new): the name field, the line "No exercises yet.", ADD EXERCISES, the total `0 min · 0 exercises`, SAVE disabled.
  - Saving: SAVE reads "Saving…", everything else is disabled.
  - Save failed: "Couldn't save. Check your connection." above the bottom bar; the builder stays as it was.
  - Saved: the builder closes; the Vault shows the routine (a new one at the top).
- **Desktop:** the routine on the left, the library on the right, both always visible; no ADD EXERCISES and no DONE.
- **Data sent:** `{ "name": "Row and legs", "exercises": [ { "name": "Rowing, Stationary", "minutes": 15 }, { "name": "Barbell Squat" }, { "name": "Leg Extensions" }, { "name": "Lying Leg Curls" }, { "name": "Standing Calf Raises" } ] }`

### A1.4.5 Train (changes spec 4.2)

- **Length picker:** `30 min | 45 min | 60 min | Custom`. It is preselected from Settings' default length as today; Custom is picked by hand.
- **With Custom picked:**
  - A line under the picker names the default workout: `Row and legs · 39 min`.
  - START SESSION starts it ("Starting…", and on failure "Couldn't start. Check your connection." as today).
  - With an empty Vault: the line reads "No routine yet." and the button reads **BUILD A ROUTINE**; it opens the Vault with the builder open (`/vault?open=new`).
- **With 30, 45 or 60 picked:** exactly as today; the line is not shown.
- **Data added to Train's:** `{ "custom": { "id": "5d1e…", "name": "Row and legs", "minutes": 39 } }` or `"custom": null`.

### A1.4.6 Session (changes spec 4.3)

- **Title:** the workout's name (`Row and legs`), as for every session started from the Vault today.
- **Clock:** counts down from the workout's total (`39:00`), then time over, as today. A total of 60 minutes or more counts down as `75:00`.
- **A cardio row:** photo, name, `15 min · machine` where a strength row has `3 × 12 · barbell`, the dice, the tick. It is ticked like any other; the minutes are not counted down per row.
- **The dice:**
  - On one of the 36: as today, another of the same movement pattern.
  - On a cardio exercise: one of the other two cardio exercises; the minutes stay.
  - On any other new exercise: another library exercise with the same first primary muscle (biceps for a curl), old or new; the sets × reps stay.
  - Never an exercise already in the session. With nothing to swap to, the dice is dimmed, as today.
- **Shuffle and Save to Vault:** as today in a session started from the Vault. Shuffle replaces the list with a generated workout for the nearest length (up to 30 → 30, up to 45 → 45, more → 60) and drops the title. Save to Vault saves what is on the screen as a fixed workout; saving a list the Vault already holds under that name adds nothing.
- **End sheet, 5-minute rule, 3-hour rule, offline behaviour:** unchanged.

### A1.4.7 Settings (changes spec 4.10)

- **New tile under Default length: "Sets per exercise"** with `1 | 2 | 3`, saved on tap ("Saved" shows briefly; on failure it goes back and shows "Couldn't save. Check your connection."), exactly like Default length. Default `3`.
- It sets the sets of every strength exercise in every built routine. It does not touch the generator (3 × 12, 3 × 12, 4 × 10) or a workout saved from a session (those keep the sets they were saved with).

### A1.4.8 Day sheet (changes spec 4.6)

- In a session's exercise list a cardio exercise shows `15 min` where a strength one shows `3 × 12`. Nothing else changes.

## A1.5 Data model

Migration `0003` (plain SQL in `drizzle/migrations/`, applied by `node scripts/migrate.mjs`). Every new column keeps existing rows valid.

### Tables

**`user_settings`**

| Field | Type | Notes |
|---|---|---|
| `default_sets` | int, not null, default 3 | new; check 1 to 3 |
| `default_vault_id` | uuid, null | new; the workout the owner made default. No foreign key: a stale id is handled by the default rule below |

**`vault_workouts`**

| Field | Type | Notes |
|---|---|---|
| `custom` | boolean, not null, default false | new. `true`: built or edited in the builder. `false`: saved from a session (every row that exists today) |
| `duration` | int | unchanged column. For `custom = false` it is the saved session's planned minutes and is what the app shows. For `custom = true` it holds the total at the time of saving and is never read; the total is computed |
| `exercises` | json | built: `[{ "name": "Rowing, Stationary", "minutes": 15 }, { "name": "Barbell Squat" }]`. Saved from a session: `[{ "name": "Barbell Squat", "sets": 3, "reps": 12 }, { "name": "Rowing, Stationary", "minutes": 15 }]` |

**`workout_exercises`**

| Field | Type | Notes |
|---|---|---|
| `minutes` | int, null | new; cardio rows only; check 5 to 45 |
| `sets`, `reps` | int, null | become nullable; null on a cardio row. Check: a row has either `minutes`, or `sets` and `reps` |
| `movement_pattern`, `tier` | text, null | become nullable; null for an exercise outside the 36 |

**`workout_sessions`**: no change. `duration` holds the routine's total in minutes for a session started from a built routine.

**The catalog** (`src/lib/exercise-catalog.json`, bundled): 58 entries with the fields the 36 have. In code every exercise has a tab (`upper`, `lower`, `core`, `cardio`); only the 36 have a movement pattern and a tier.

### Rules

| Rule | Definition |
|---|---|
| Cardio exercise | One in the Cardio tab. Carries minutes: 5, 10, 15, 20, 25, 30, 35, 40 or 45. Added at 10 |
| Strength exercise | Every other exercise. Carries sets × reps |
| Sets of a built routine's strength exercise | `user_settings.default_sets` as it is when the routine is shown or started; reps are 12 |
| Sets of a saved workout's exercise | The sets × reps stored in its row (3 × 12 or 4 × 10 from the generator) |
| Minutes of an exercise | Cardio: its minutes. Strength: sets × 2 |
| Total of a built routine | The sum of its exercises' minutes. Computed whenever shown; changes when Sets per exercise changes |
| Length of a saved workout | Its stored `duration` (30, 45, 60, or the total of the routine session it was saved from) |
| Routine limits | 1 to 20 exercises, each at most once, a name of 1 to 80 characters, a total of at most 180 minutes |
| Default workout | The Vault workout whose id is `default_vault_id`, if it is the user's; otherwise the oldest workout in the Vault; none when the Vault is empty. So the first workout ever made is the default, it stays the default when more are added, and deleting it hands the default to the oldest left |
| Editing | Saving from the builder replaces the name and the list and sets `custom = true`. A workout saved from a session becomes a built routine by this: its sets follow Settings and its total is computed |
| Starting a session from the Vault | The session's rows are copied from the workout as shown at that moment; its `duration` is the workout's total or length, at most 180 (a routine saved at 1 set can read past 180 once Sets per exercise goes up; the forgotten-End rule must still close the session 3 hours in; build, Gate 2 review I1); its title is the workout's name. Later edits or a deletion of the workout do not touch a session |
| Dice candidates | A1.4.6 |
| Save to Vault | Stores the session's rows as shown (`custom = false`, the session's `duration`). If a Vault workout with that name would start with exactly these rows and this length, nothing is added and it counts as saved, at any length (a routine's own session never adds a twin, even one under 5 min; build, Gate 2 review m1); a new snapshot is 5 to 180 min |
| Rotation | Unchanged: the generator avoids the exercises of the last two sessions, whichever way they were started |

### JSON examples

Vault list (`GET /api/vault`):

```json
[ { "id": "5d1e…", "name": "Row and legs", "custom": true, "isDefault": true, "minutes": 39,
    "exercises": [ { "name": "Rowing, Stationary", "minutes": 15 },
                   { "name": "Barbell Squat", "sets": 3, "reps": 12 },
                   { "name": "Leg Extensions", "sets": 3, "reps": 12 } ] },
  { "id": "9a40…", "name": "Full body · 30 min", "custom": false, "isDefault": false, "minutes": 30,
    "exercises": [ { "name": "Barbell Squat", "sets": 3, "reps": 12 } ] } ]
```

Session started from a built routine:

```json
{ "id": "8f2c…", "duration": 39, "source": "workout", "title": "Row and legs",
  "startedAt": "2026-12-09T16:02:11Z", "completedAt": null, "actualDuration": null,
  "exercises": [ { "id": "a1…", "exerciseName": "Rowing, Stationary", "movementPattern": null, "tier": null,
                   "sets": null, "reps": null, "minutes": 15, "orderIndex": 0, "completed": false },
                 { "id": "b2…", "exerciseName": "Barbell Squat", "movementPattern": "squat", "tier": "A",
                   "sets": 3, "reps": 12, "minutes": null, "orderIndex": 1, "completed": false } ] }
```

Settings:

```json
{ "defaultDuration": 45, "defaultSets": 3, "defaultVaultId": "5d1e…",
  "membershipStart": "2026-11-29", "membershipMonths": 6, "membershipPriceCents": 12000 }
```

## A1.6 User flows

13. **Build the first routine:** Vault (empty), NEW ROUTINE, name, ADD EXERCISES, tap exercises across tabs, DONE, set the rowing minutes, SAVE. The Vault lists it, marked Default.
14. **Train the default:** Train, Custom (the line names the routine), START SESSION, Session with the routine's rows and its total on the clock, END SESSION. The day is a visit; the Day sheet lists the exercises, rowing with its minutes.
15. **Custom with an empty Vault:** Train, Custom, "No routine yet.", BUILD A ROUTINE, the Vault opens with the builder; after SAVE he taps Train, picks Custom and starts.
16. **A second routine, another default:** NEW ROUTINE, build, SAVE (the first stays the default). Open the new one, MAKE DEFAULT. Train's Custom line names the new one.
17. **Change a routine:** Vault, open it, EDIT, change the rowing from 10 to 20 minutes, remove one exercise, add another, SAVE. The total and the list follow.
18. **Fewer sets:** Settings, Sets per exercise `2`. Vault totals and Train's Custom line drop; the next session from a routine has 2 × 12 rows. A workout saved from a session still reads 3 × 12.
19. **Delete the default:** Vault, open the default, Delete. The oldest remaining workout is the default; with none left, Train's Custom reads "No routine yet.".
20. **Leave the builder by mistake:** Back with changes, "Discard this routine?", Keep editing; nothing is lost.
21. **Swap in a routine session:** the dice on rowing gives the bike or the treadmill with the same minutes; the dice on a curl gives another biceps exercise.
22. **Start a routine straight from the Vault:** Vault, open any workout, USE THIS WORKOUT (as today; it need not be the default).
23. **Save fails:** the builder's SAVE without a connection shows "Couldn't save. Check your connection." and keeps everything on screen.

## A1.7 Architecture and stack

- No new packages, no new services, no paid AI. Same stack as spec §7.
- **Source of the exercises:** free-exercise-db (`github.com/yuhonas/free-exercise-db`, Unlicense, checked 7 Dec 2026: 880 entries; the app takes 58). Entry data is copied into `src/lib/exercise-catalog.json` and the root `exercise-catalog.json` (identical files); the two photos of each go to `public/exercises/<Folder_Name>/0.jpg` and `1.jpg` at their original size (850 px wide), exactly as for the 36. The folder name is the exercise name with every run of non-alphanumerics turned into one underscore (`Rowing_Stationary`, `Hyperextensions_Back_Extensions`).
- **One data correction:** the source files `Hyperextensions (Back Extensions)` under equipment `other`; the app's catalog says `hyperextension bench`, because a row shows the equipment.
- **The time rule** lives in one pure module with unit tests (`2` minutes per set, the cardio steps, the limits), used by the server and the builder alike.
- **The builder** keeps its draft in the page only; nothing is stored until SAVE.
- **Design:** new UI is built from the existing tokens and `src/components/ui` components; the builder follows the exercise detail's dialog. `impeccable`'s craft floor principles only (CLAUDE.md §4).
- **Tests:** `scripts/check-ui-flows.mjs` gains the flows of A1.6, at 375 and 1440; unit tests for the time rule and the default rule.
- **Started work:** branch `phase-1-library-wip` (commit `b41214d`) holds the 22 catalog entries, their 44 photos and the code split of A1.4.1 and A1.4.2. It was typechecked only, never built or tested. Phase 1 of the plan starts from it.

## A1.8 API routes

All routes need a signed-in user and touch only that user's rows, as in spec §8.

| Route | Method | Purpose | Request | Response |
|---|---|---|---|---|
| `/api/vault` | GET | The Vault, newest first | | see A1.5, Vault list |
| `/api/vault` | POST | Save to Vault from a session (as today, now with cardio rows and any length) | `{ name, duration, exercises }`, a row being `{ name, sets, reps }` or `{ name, minutes }` | the workout; 400 for no name, a length outside 5 to 180, or no usable exercise |
| `/api/vault` | POST | Build a routine | `{ custom: true, name, exercises }`, a row being `{ name }` or `{ name, minutes }` | the workout; 400 when a rule of A1.5 "Routine limits" is broken or an exercise is not in the catalog |
| `/api/vault` | PUT | Edit a workout from the builder | `{ id, name, exercises }`, rows as for building | the workout (`custom: true`); 404 when it is not the user's; 400 as above |
| `/api/vault` | DELETE | Delete (unchanged) | `{ id }` | `{ ok: true }` |
| `/api/settings` | PUT | Now also sets per exercise and the default workout | `{ defaultSets }` (1, 2 or 3) or `{ defaultVaultId }` | settings; 400 for a bad value; 404 when the workout is not the user's. One kind of change per request, as today |
| `/api/session` | POST | Start (unchanged shape) | `{ minutes }` or `{ vaultId }` | the session; rows may carry `minutes` |
| `/api/session/[id]/exercise/[exerciseId]` | PATCH | Tick or swap (unchanged shape) | `{ completed }` or `{ swapTo }` | the exercise; a swap is checked against the candidates of A1.4.6 |

Train reads the default workout on the server with the rest of its data, so Custom starts it with `{ vaultId }`. A workout deleted on another device in between answers 404; Train shows "Couldn't start. Check your connection." and reads itself again.

## A1.9 Auth and access

Unchanged. Every Vault and settings statement filters on the signed-in user. A `defaultVaultId` or an edited `id` that belongs to someone else is "not found". What a row stores came from a phone, so it is read through the catalog: only an exercise's name, a cardio row's minutes and a saved row's sets × reps are taken, each checked against its range.

## A1.10 Responsive and devices

| Viewport | Layout |
|---|---|
| Phone, 375 px | Exercises: four tabs in one row. Vault: NEW ROUTINE beside the title; EDIT, MAKE DEFAULT and Delete in one row under USE THIS WORKOUT. Builder: full screen, two views, the total and SAVE fixed at the bottom. Train: four choices in the picker, the Custom line under it |
| Tablet, 768 px | As the phone, one wider column |
| Desktop, 1440 and 1920 px | Vault: list left, the picked workout right with the same four actions, NEW ROUTINE in the header row. Builder: a centred dialog, the routine left and the library right. Train: the Custom line inside the start panel under the picker. Settings: the new tile takes its place in the two-column grid |

## A1.11 Constraints and exclusions

- ❌ More exercises than the 22 of A1.14. The source has 880; the owner on the full strength set: "this is clearly too fucking much".
- ❌ Cardio beyond rowing, treadmill running and the stationary bike. The owner: "These 3 are sufficient for Cardio exercises."
- ❌ Changes to the generator: its 36 exercises, its slots, its sets × reps, its rotation. New exercises never appear in a 30, 45 or 60 workout.
- ❌ Sets per exercise inside a routine, reps other than 12, weights, rest timers. Strength time is not adjustable; only cardio has a time picker.
- ❌ A per-exercise countdown for cardio. The row is ticked when done; the session clock is the only clock.
- ❌ Changing a cardio exercise's minutes during a session (edit the routine instead). Suggested by the builder, not asked for.
- ❌ Custom as a choice of Settings' default length. Suggested by the builder, not asked for.
- ❌ Reordering a routine's exercises by dragging. The order is the order added; a session is ticked in any order anyway. **Superseded 7 Dec 2026 by the owner: see "Spec update 2: drag to reorder" at the end.**
- ❌ The same exercise twice in one routine.
- ❌ Opening the exercise detail from the builder's Add exercises view (the Exercises tab has it).
- ❌ A confirm step before Delete in the Vault: the owner's pending decision from 6 Dec 2026, not decided here.
- ❌ The gym scan (photo or video of the gym, AI lists the equipment, routines from it). The owner, 7 Dec 2026: "this will come in an additional spec and an additional development phase, not here currently."
- ❌ Renaming the database's exercise names (`Rowing, Stationary` stays as the source writes it, like `Barbell Bench Press - Medium Grip`).
- Constraint: the total is an estimate (2 minutes per set). The session records the real time between Start and End, as always.

## A1.12 Decisions

**Stated by the owner (7 Dec 2026):** the three cardio machines; minutes 5 to 45 in steps of 5; several routines mixed and matched by hand; one default, chosen on the routines screen, started by Custom on the main view; a running time total in the builder; sets default 3, changeable to 2 or 1 in Settings; strength time stays as it is implied today (2 minutes per set); the new exercises look and feel exactly like the old; the app stays simple; the build starts with the exercises; no review page.

**Built on a default he did not state outright.** Each is the smallest reading of his words; he overrules any of them with one line.

| # | Default taken | The other reading |
|---|---|---|
| 1 | The routines live in the Vault tab, which keeps its name; built and saved workouts are one list | A separate Routines screen |
| 2 | Sets per exercise is one value in Settings that every built routine follows, also after it was built | The setting only seeds new exercises and each exercise's sets can be changed in the builder |
| 3 | The 19 strength exercises of A1.14 (he ordered "all additional exercises" after seeing that list) | A shorter list |
| 4 | Tab labels `Upper`, `Lower`, `Core`, `Cardio` | Keeping "Upper body" and "Lower body" would not fit four tabs on a phone |

**New copy (his to reword):** `Custom`; `NEW ROUTINE`; `New routine`; `Edit routine`; `Name`; `ADD EXERCISES`; `DONE`; `SAVE`; `Saving…`; `No exercises yet.`; `Give it a name.`; `Keep it under 3 hours.`; `Discard this routine?`; `Discard your changes?`; `DISCARD`; `Keep editing`; `EDIT`; `MAKE DEFAULT`; `Default · `; `No routine yet.`; `BUILD A ROUTINE`; `No routines yet. Build one, or save a session with Save to Vault.`; `Sets per exercise`; `Cardio`; `Upper`; `Lower`; `58 exercises in the library`. Error lines reuse the approved "Couldn't save. Check your connection." and "Couldn't start. Check your connection.".

## A1.13 Decision log (7 Dec 2026, one session)

The owner's words (dictated or typed fast, so some are rough), in order. A later line overrides an earlier one.

1. **The gap.** "we have this pool of different exercises ... I didn't now find a way to combine my own practice routine based on it." "I can myself also put together some kind of new sample workout routine, combining the exercises myself into one bundle. This bundle can be selected as custom."
2. **More exercises.** "when I started going over the current pool of existing exercises, I felt kind of limited." He asked to investigate the source. Found: 880 entries, 584 in the strength category, 18 cardio.
3. **Not all of them.** On adding the 548 remaining strength exercises: "this is clearly too fucking much." Then: "not more than 20 additional exercises, excluding those cardio ones, which I definitely would want separately. Then what would those be, and why?" Answer given: the 19 of A1.14, one per gap.
4. **Gym scan parked.** Photograph or film the gym, AI identifies the equipment, routines from it: "this will come in an additional spec and an additional development phase, not here currently."
5. **Cardio.** "what I do in Gym 24 Kelo almost always is this row machine, also running ... machine and bike." After seeing the source's cardio entries and photos: "These 3 are sufficient for Cardio exercises!!!"
6. **Cardio time.** "for those cardio exercises, I would like to select the time length as well because these are different than those strength sets ... for the row machine, I would really much like to alter and switch it, maybe from 10 minutes to 20 ... Maybe 5-minute intervals would be sufficient. Select the time: 5, 10, 15, 20, going forward up to 45."
7. **Routines.** "I want to be able to create and multiple custom routines by mixing and matching myself."
8. **Default.** "Out of those user created custom routines one is always selected as default, user selects in the custom routines screenes witch one of those is default at the time - and that default is what gets selected under "Custom" in the main view to start the the training!"
9. **Running total.** "I would also like to see when I put custom routine together how much time is occupied growing and displayed when I add exercises. For example is select rowing add time 15 minutes."
10. **Sets.** "Then add exercise (default sets in exercise is 3 - but this must also be changeable to something else like 2 or 1 under settings - do we have settings?)"
11. **Simplicity.** "I like the current simplicity of our app - this must remain though we add new functionality here!!!"
12. **Strength time.** Shown that today nothing is allocated per exercise and a set is about 2 minutes: "Lets keep the same thing, only the cardio will get the time customization steps as i wrote!"
13. **Order.** "Building must first start that you aquire and implement all additional exercices from the database and implement into our app, from there you proceed to next things."
14. **Same look.** "New added exercise have to look and feel exactly the same as existing ones!"
15. **Process.** The builder started coding the exercises before a spec and a plan existed and was stopped: "We have build principles, spec and build plant." The work was moved to branch `phase-1-library-wip`. Then: "I dont want review page but I neeed fulll ... detailed spec as much detailed as possille agreed, bc. we need to clear and refresh contecxt to zero while build ... put together detailed spec and build plan."

## A1.14 The 22 exercises

Names, equipment and level as the source has them (one equipment correction, A1.7). Each has two photos and its instructions in the source, checked on 7 Dec 2026.

| # | Name | Tab | Equipment | Level | Why it is in |
|---|---|---|---|---|---|
| 1 | Pullups | Upper | body only | beginner | Bodyweight vertical pull; the 36 only have pulldowns |
| 2 | Chin-Up | Upper | body only | beginner | Same bar, more biceps |
| 3 | One-Arm Dumbbell Row | Upper | dumbbell | beginner | One side at a time; the current rows are two-handed |
| 4 | Incline Dumbbell Press | Upper | dumbbell | beginner | Upper chest; every current press is flat |
| 5 | Butterfly | Upper | machine | beginner | Chest without the triceps giving out first (pec deck) |
| 6 | Side Lateral Raise | Upper | dumbbell | beginner | Side shoulders; presses barely reach them |
| 7 | Reverse Flyes | Upper | dumbbell | beginner | Rear shoulders; balances the pressing |
| 8 | Dumbbell Shrug | Upper | dumbbell | beginner | Traps |
| 9 | Barbell Curl | Upper | barbell | beginner | Biceps, the basic one |
| 10 | Hammer Curls | Upper | dumbbell | beginner | Biceps plus forearm |
| 11 | Triceps Pushdown | Upper | cable | beginner | Triceps on the cable |
| 12 | Standing Dumbbell Triceps Extension | Upper | dumbbell | beginner | Triceps overhead, the part pushdowns miss |
| 13 | Hyperextensions (Back Extensions) | Lower | hyperextension bench | beginner | Lower back has nothing direct in the 36; sits with the hinge exercises |
| 14 | Leg Extensions | Lower | machine | beginner | Quads alone |
| 15 | Lying Leg Curls | Lower | machine | beginner | Hamstrings alone |
| 16 | Standing Calf Raises | Lower | machine | beginner | Calves have nothing in the 36 |
| 17 | Cable Crunch | Core | cable | beginner | Abs with added weight |
| 18 | Hanging Leg Raise | Core | body only | expert | Lower abs |
| 19 | Air Bike | Core | body only | beginner | Obliques |
| 20 | Rowing, Stationary | Cardio | machine | intermediate | The owner's rowing machine |
| 21 | Running, Treadmill | Cardio | machine | beginner | The owner's treadmill |
| 22 | Bicycling, Stationary | Cardio | machine | beginner | The owner's bike |

Tab counts after the addition: Upper 19 + 12 = 31, Lower 14 + 4 = 18, Core 3 + 3 = 6, Cardio 3; 58 in total.

**Proposed and dropped on 7 Dec 2026 (do not propose again):** the whole strength category (548 more); six cardio machines (elliptical, Stairmaster, walking added to the three); a search field and muscle filters for the library (only needed for hundreds of exercises); giving the new exercises movement patterns and tiers so the generator uses them.


# Spec update 2 (7 Dec 2026): drag to reorder in the routine builder

| | |
|---|---|
| Status | The owner's ask of 7 Dec 2026, after the routines and cardio update shipped. Replaces the exclusion "Reordering a routine's exercises by dragging" in A1.11. No review page, as for the routines and cardio update |
| Build plan | `docs/plans/2026-12-07-routine-drag-reorder.md` |

Sections `U2.n` mirror the spec's sections. Everything not named here stays as the spec and Addendum 1 describe it.

## U2.1 Why this exists

**The owner's words (7 Dec 2026):** "inside the routine building I need functionality of drag and drop to new place the selected exercise. Example I added rowing it was placed at the end of list i need it to be first. This is mobile feature i need to push and drag to new spot in lineup."

**Today:** the builder lists exercises in the order they were tapped (A1.4.4). The only way to put rowing first is to remove the others and add them again after it. The order matters: the Vault lists a routine in this order and a session started from it shows its rows in this order.

## U2.2 Design tenets (added)

15. **One control per row.** The builder gains a grip on each row and nothing else. The Add exercises view, the total, SAVE, the limits and every other screen stay as they are.
16. **The routine's order is its order everywhere.** The builder, the Vault and the session show the same order; SAVE stores it.

## U2.3 How it works (phone)

1. Vault, EDIT on `Row and legs` (or a new routine). The list reads `Barbell Squat`, `Leg Extensions`, `Rowing, Stationary`.
2. He presses the grip at the left of `Rowing, Stationary` and holds it a moment (a quarter of a second). The row lifts: it follows his finger above the others.
3. He drags it up. The other rows slide down to make room. Near the top or the bottom edge the list scrolls by itself.
4. He lets go above `Barbell Squat`. The list reads `Rowing, Stationary`, `Barbell Squat`, `Leg Extensions`. The total does not change.
5. SAVE. The Vault lists rowing first; USE THIS WORKOUT or Custom on Train starts a session whose first row is rowing.

A finger on the name, the photo or the minutes picker scrolls the list as today; only the grip moves a row.

```
Today                                     With the grip
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│ [img] Barbell Squat           ✕ │       │ ⠿ [img] Barbell Squat         ✕ │
│       3 × 12 · Barbell          │       │         3 × 12 · Barbell        │
│ [img] Leg Extensions          ✕ │       │ ⠿ [img] Leg Extensions        ✕ │
│       3 × 12 · Machine          │       │         3 × 12 · Machine        │
│ [img] Rowing, Stationary      ✕ │       │ ⠿ [img] Rowing, Stationary    ✕ │
│       [ 10 min ▾ ]              │       │         [ 10 min ▾ ]            │
└─────────────────────────────────┘       └─────────────────────────────────┘
```

## U2.4 Screens: the routine builder (changes A1.4.4)

- **The grip:** a button at the left of every row of the routine view: the six-dot grip icon (lucide `GripVertical`, the app's icon set), muted, a 44 × 44 px target. No visible label; its name for screen readers is "Move Rowing, Stationary".
- **Touch (phone):** press and hold the grip for about 250 ms, then drag. Moving the finger more than a few pixels before that is a scroll, not a drag.
- **Mouse (desktop):** drag the grip at once.
- **Keyboard:** Tab to a grip, Space picks the row up, the arrow keys move it, Space drops it, Escape puts it back. A screen reader hears where the row is.
- **While dragging:** the dragged row follows the pointer above the others, drawn as a white tile with a navy outline (no shadow, spec tenets); the other rows slide aside; the list scrolls near its edges.
- **Drop:** the list takes the new order. A drag that is cancelled (Escape) leaves the order as it was.
- **A reorder is a change:** Back asks "Discard this routine?" or "Discard your changes?" as for any other change; SAVE's error line clears as for any other change.
- **Saving:** while SAVE runs, the grips are disabled with everything else.
- **Desktop (lg):** the same grip in the routine column of the centred dialog. The library column is unchanged.
- **Unchanged:** the Add exercises view (a tapped exercise goes to the end), ✕, the minutes picker, the total, the limits, the empty state.

## U2.5 Data model

No change. A routine's `exercises` list is stored in its order already; SAVE sends the list in the new order (`POST /api/vault` for a new routine, `PUT /api/vault` for an edited one). A session copies the order (`order_index`). A workout saved from a session becomes a built routine on SAVE, as for any EDIT (A1.5 "Editing").

## U2.6 User flows

24. **Move rowing first:** EDIT a routine listing squat, leg extensions, rowing; hold rowing's grip and drag it above the squat; the list reads rowing, squat, leg extensions and the total is unchanged; SAVE; the Vault lists rowing first; USE THIS WORKOUT opens a session whose first row is rowing.
25. **Scroll, not drag:** a finger on a row's name moves the list, never the row.
26. **Change of mind:** drag, then Back: "Discard your changes?"; Keep editing keeps the new order.
27. **Keyboard (desktop):** Tab to rowing's grip, Space, ArrowUp twice, Space: rowing is first.

## U2.7 Architecture

- **New packages:** `@dnd-kit/react` and `@dnd-kit/helpers`, both exactly `0.5.3` (pinned: pre-1.0). Checked 7 Dec 2026 (npm, Context7 `/websites/dndkit`):
  - `@dnd-kit/react` 0.5.3, published 31 Oct 2026, declares React 18 and 19. `DragDropProvider` around the list; `useSortable({ id, index })` per row returns `ref`, `handleRef` (the grip), `isDragging`; `move(items, event)` from `@dnd-kit/helpers` reorders the array on `onDragEnd` and leaves it on a cancelled drag.
  - Built in by default: the pointer sensor (touch: 250 ms hold, 5 px tolerance; mouse on a handle: at once), the keyboard sensor, auto-scrolling, screen-reader announcements, and a Feedback plugin that lifts the dragged element into the browser's top layer with the Popover API, the layer the builder's modal `<dialog>` lives in.
  - The classic `@dnd-kit/core` 6.3.1 with `@dnd-kit/sortable` 10.0.0 was last published in December 2024; the new line is the maintained one.
  - Context7 served the current documentation, not a 0.5.3 snapshot: the build checks every API it uses against the installed package's types.
- **Code:** only `src/components/vault/RoutineBuilder.tsx` changes (a row component with `useSortable`, the provider around the list). The library loads with the builder only.
- **Tests:** the `routines` flow gains flows 24 to 27: a touch drag at 375 (a held touch on the grip, then moves, sent as real touch events), a scroll on a name that leaves the order, Back asking after a reorder, SAVE and the order in the Vault and the session; a mouse drag and the keyboard path at 1440.

## U2.8 Constraints and exclusions

- ❌ Dragging from anywhere on the row (a long press on the whole row): the row holds the minutes picker and ✕, and the list must keep scrolling under a finger.
- ❌ Reordering in the Vault's list of workouts, in a running session, or in the Add exercises view.
- ❌ Move up / move down buttons beside the grip (the keyboard path covers it without new controls).
- ❌ Haptic feedback, sounds, or an animation beyond the library's own sliding.
