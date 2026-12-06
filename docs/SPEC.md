# GymPal 24/7: visits, session clock and the 24/7 look

| | |
|---|---|
| Project | GymPal 24/7 (repo `keeltekool/gympal`, formerly GymPal) |
| One line | Two taps per gym visit (Start, End); the app turns them into a visit calendar, gym time and membership use |
| Status | SPEC: complete (grilled and approved by the owner on 6 Dec 2026) |
| Owner | egertv@gmail.com |
| URL | https://gym-app-eight-phi.vercel.app |
| Supersedes | The parts of `PRD.md` (03/2026) about the timer, the calendar, the look and the 15-minute rule. Everything else in `PRD.md` that was built stays. |

This document is self-contained. Read top to bottom; every decision is captured here. Reference screenshots live in `docs/reference/`.

---

## 1. Why this exists

**The problem.** The owner bought a 6-month 24/7 Fitness membership around 29 Nov 2026. His previous half-year membership went mostly unused. He wants to see every visit and every minute spent in the gym, per month and across the membership, so the habit stays visible and he knows how much of what he paid for he uses.

**What exists today.**
- The 24/7 Fitness app opens the outer door and the turnstile (once a day). It keeps no visit history.
- GymPal (built 03/2026, live) generates a full-body workout for 30, 45 or 60 minutes and has a calendar. It failed in use: its only real session (5 Dec 2026) never reached the calendar because a session only counted after End plus 15 minutes, and its clock counted up from 00:00 and froze whenever the iPhone screen went off.

**Why this approach works.** The owner already opens GymPal at the gym to get a workout. Starting that session is the check-in, ending it is the check-out. No extra button, nothing to remember beyond the two taps. Every number (visits, minutes, consistency, cost per visit) is computed from those two timestamps.

**The look.** The app is called **GymPal 24/7**. It takes the 24/7 Fitness identity (navy, red, Lato, a logo built from the same slanted 24 and 7 blocks) and drops what makes their app boxy: square full-width bars, outlined white boxes, hard tab cells. It uses calm rounded tiles on a light ground, the way ApplyKit's design system does (`cv-tailor-plus/DESIGN.md`). It should feel like the real club app, only better; that feeling is part of the motivation. The owner also uses it as his own showcase; nothing recruiter-specific is built.

**Why this build matters.** The owner will show this app to 24/7 Fitness in a job interview in December 2026. It is his proof of what he can do with their product, so it is held to the bar of a finished app a club would ship to its members: every screen, state, number and edge case works and looks deliberate, at phone and desktop width. Nothing recruiter-specific is built and nothing says demo; the quality has to speak for itself. This raises the bar on every gate (see §7, Review).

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
| Left running | A session still open 3 h after `started_at` is closed at its planned length (`actual_duration = duration × 60`, `completed_at = started_at + duration`) the next time the app reads sessions |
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
- **Review:** every phase gate runs the `code-reviewer` agent on **Fable 5.2 at high effort** (owner's order for this build, 6 Dec 2026, because of what the build is for), on top of `/simplify`, the design drift check, the Playwright click-throughs and the production deploy check. The finish adds the independent adversarial review (`review.mjs`) and a full journey from an empty account at 375 and 1440 px.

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
- ❌ Changes to the exercise catalog or the generator's choices (5, 6 or 7 exercises; 3 × 12, 3 × 12, 4 × 10).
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
