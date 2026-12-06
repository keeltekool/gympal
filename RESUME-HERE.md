# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 6 Dec 2026 (after Gate 1).

## State

- Prod: https://gym-app-eight-phi.vercel.app now runs **Phase 1 of GymPal 24/7** (new Train, Session, design system, logo, icons). Deployment `dpl_7ywFFHpxBVSLZHPunnrJjDkHgbro`, commit `ffee885`; `668ef3b` (plan record) pushed after it.
- Repo: `C:\Users\Kasutaja\Claude_Projects\gym-app`, GitHub `keeltekool/gympal`, branch `master`, pushed, tree clean.
- **Gate 1 closed 6 Dec 2026**: lint 0 errors, `npm test` clean, `next build` + `next start`, suite 149/149 at 375 and 1440 locally and on production through `ship.mjs` (verify-deploy 14/14). Full record with every review finding and its response: the plan, "Gate 1 record".
- Where we stopped: handed over at the Gate 1 close because context passed 500k (CLAUDE.md §10). **Next: Phase 2, Task 2.1.**

## What this project is (30 seconds)

GymPal was the owner's first gym app (03/2026): it generates a full-body workout for 30, 45 or 60 minutes from 36 exercises. It is being rebuilt as **GymPal 24/7**: the owner restarted the gym on a 6-month 24/7 Fitness membership and wants every visit and every minute tracked (month calendar with crossed-out days, membership summary with cost per visit), with a session clock that survives a sleeping iPhone, in a modernised 24/7 Fitness look. He will show the app to 24/7 Fitness at a recruiter interview around 13 Dec 2026, so it must look and work like a finished product. Single user, Google sign-in, iPhone home-screen app first, desktop second.

## Current state: done / undone

Done (6 Dec 2026, all on production):
- Phase 1, Tasks 1.1-1.8 ticked in the plan; Gate 1 closed (see State).
- Suite `scripts/check-ui-flows.mjs` with flows `api, regression, train, session, resilience, calendar, exercises, vault, settings`; signs in as the Clerk test user (`scripts/test-user.mjs`, STACK.md "Test user"). About 2 min for both widths locally.
- Migrations `0001_gympal_24_7.sql` and `0002_exercise_session_index.sql` applied to the live Neon DB through `node scripts/migrate.mjs` (tracked in table `schema_migrations`).
- The owner's 5 Dec session is closed at 30 min (3-hour rule, approval 3, applied by hand 6 Dec because the old production app could not START while it was open). 5 Dec is a visit.
- Vercel production and preview hold `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in` and `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up` (set 6 Dec; before that, logged-out visits went to Clerk's Account Portal).
- Project and global STACK.md updated (stack-sync), MEMORY.md pointer renamed "GymPal 24/7".

Undone, in order:
- **Phase 2** (Tasks 2.1-2.5, Gate 2): visit routes, Progress Month, membership in Settings, Summary, delete the old calendar and `/api/workout/*`.
- **Phase 3** (Tasks 3.1-3.4, Gate 3): Exercises and detail, Vault, sign-in (with the two Clerk items added at Gate 1), desktop compositions.
- **Finish**: full journey from an empty test user at 375 and 1440 headed, `REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs` with a response to every finding, `/simplify`, `ship.mjs` full, stack-sync, `/wrap-up`.

## Read next (in this order)

1. `docs/plans/2026-12-06-gympal-24-7.md`: approvals (all granted), global constraints, Phase 1 deviations and the **Gate 1 record**, then Phase 2 and 3 tasks. Tick tasks as they land; commit the ticks with the code.
2. `docs/SPEC.md`: §4.5-4.7 and 4.10 (Phase 2 screens), §5 rules and JSON, §8 routes, Appendix A (decision log), Appendix E (do not propose again).
3. `STACK.md` (project: commands, test user, gotchas) and `C:\Users\Kasutaja\Claude_Projects\STACK.md` Global Gotchas (Clerk `protect()` 404, Clerk token identification, 42P10, Playwright bfcache, Git Bash path rewriting).
4. The Phase 1 code Phase 2 builds on: `src/lib/visits.ts` (`COUNTED`, `DAY`, `inMonth`, `closeStale`, `monthVisitDays`, `trainSummary`), `src/lib/sessions.ts`, `src/lib/settings.ts`, `src/lib/time.ts`, `src/components/ui/*` (Button incl. `danger`, Tile/HeroTile, Sheet, Segmented, Stat), `src/components/shell/{AppNav,Screen}.tsx`, `src/lib/api-client.ts`, `src/app/tokens.css`.
5. `docs/reference/sauna-app-month-view.png` and `sauna-app-cards.png` before Tasks 2.2 and 2.4.

## Critical context that must not be lost

**Why it matters.** This build is the owner's showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). Polish wins over speed (spec tenet 8). It is also the base for later ideas, so the code stays simple and maintainable.

**Owner's orders for this build (overrides of global defaults):**
- `code-reviewer` at every gate runs with `model: "fable"`, `effort: "high"`. Brief: inputs only (project path, `docs/SPEC.md`, the plan, the phase's diff range), never pre-rated.
- Finish review: `REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs`.
- All approvals in the plan's "Approvals" section are granted: migrations on the live Neon DB, the Clerk test user, Next 16.5.0, deleting replaced code, `fra1`, commit and push at every gate with no "go" stop between phases. Work through Phase 2, Phase 3 and the Finish without asking; ask only for new scope.

**Settled product decisions (detail in spec Appendix A):**
- Name **GymPal 24/7**; manifest short name "GymPal". English only. Nothing says demo, concept or prototype. Nothing is built for the recruiter.
- START SESSION is the check-in; END SESSION is mandatory; time between them counts.
- Clock counts down from the pick, then time over in red (`+04:12`); no sounds.
- Rules: one visit per Tallinn day; a session ended under 5 min is deleted; a day's sessions add up; a session open 3 h closes at its planned length; a hand-added visit is 45 min at 12:00 Tallinn, no editing; remove visit deletes every session that day.
- Progress: `Month | Summary` on the phone, side by side from `lg`. Month like the sauna app: red X across the date (number readable), today navy ring, swipe and arrows, no time in it. Summary: membership hero (Day N of total, days left, dates), Overall tiles (Visits, Gym time, Average, Cost per visit, Last visit), By month rows. **Nothing weekly anywhere.** (Spec §10 says "Train: … this week" for desktop: read it as "this month"; nothing weekly.)
- Settings: default length; membership tile + sheet (start date, 1-24 months default 6, optional price); one membership at a time.
- Look: light slate ground, white rounded tiles, no borders or shadows, round pill buttons with capital labels, navy `#1a3b59`, red `#de1d3d`, Lato 400/700; logo red "24" block, "7" block, "GymPal".

**Settled technical decisions, including those made in Phase 1 (plan deviations are recorded there):**
- Visit and month math in SQL with `AT TIME ZONE`; the zone is inlined (`ZONE = sql.raw(...)` in `visits.ts`), never a bound parameter, so the same expression can sit in SELECT DISTINCT / GROUP BY / ORDER BY. `MIN_SECONDS` (300) lives in `src/lib/session-clock.ts` and is shared by SQL and the End sheet. `closeStale()` returns a statement; it runs first in `getRunning()` and `endSession()` batches; Train calls `getRunning()` before `trainSummary()`.
- Every DB call path is one or two Neon round trips (`db.batch` for dependent statements). Keep it that way.
- The proxy does **not** `protect()` `/api`: routes answer 401 themselves (`requireUser()` in `src/lib/api.ts`). Client calls go through `api()` in `src/lib/api-client.ts`, which refreshes Clerk's token on 401 and repeats once. Use it for every new client fetch.
- Ids from the phone are never trusted alone; routes 404 anything not the user's (`isId`, user filter in every statement).
- Swap: the phone picks with `pickSwapExercise` and sends `{ swapTo }`; the server checks it against `swapCandidates`. No `/api/train`: Train is a server component. Session lives in its own route group `src/app/(session)/workout` (no nav by structure).
- Design system: tokens in `src/app/tokens.css`, components in `src/components/ui/`. A control's fill follows its surface through `--inset` (`Tile`, `Sheet` carry `on-surface`); no `onGround` props. `cn()` does not merge classes: never pass a `className` that fights a component's own display or colour; wrap instead. Screens use `Screen` from `src/components/shell/Screen.tsx`. New pattern → component first, then the screen. `npm test` refuses colour literals, palette classes, shadows, arbitrary type/radius, `dark:` (hex in comments too, e.g. "#418").
- The logo and icons are generated: `node scripts/make-icons.mjs` (opentype.js dev dependency; the font comes from Google Fonts at run time). Lato 900 is not loaded anywhere.
- Tests: bug fixes get a step that runs red on the old build first. Each flow cleans the test user's rows; the vault flow clears vault rows first. Ownership tests use the made-up user `user_check_other`, never the owner.

**Phase 2 notes worked out already (so they are not rediscovered):**
- `src/app/api/settings/route.ts` PUT is old code that only **updates** an existing row; `getSettings()` no longer creates rows. Task 2.3's PUT must upsert (`onConflictDoUpdate` on `clerk_user_id`).
- Nav: `src/components/shell/AppNav.tsx` TABS has Progress → `/calendar`; switch to `/progress` in 2.5 when the old calendar goes. Train's last-session link (`TrainScreen.tsx`) points at `/calendar?day=…`; switch to `/progress?day=…` in 2.2.
- Old code to delete in 2.5: `src/app/(app)/calendar/`, `src/app/api/workout/history`, `src/app/api/workout/session/[id]`, and the legacy token aliases at the end of `@theme` in `tokens.css` once no screen uses them (Exercises, Vault, Settings still do until Phase 3; Settings is rebuilt in 2.3).
- The suite's `calendar` and `settings` flows test the old screens: rewrite them for Progress and the new Settings. Gate 2 ship: `ship.mjs --flows progress,settings,summary` plus the flows the phase touches (`train` for the month line and link, `api` for the visit routes) and routes `/progress /settings /train`.
- The plan's review focus 1 (Tallinn month edge) already has a `train` step; Task 2.1's `/api/visits` steps should reuse the same edge rows. Focus 4 (31st and leap years) is a unit check in 2.3. Focus 5 (remove visit cascades exercises) is a step in 2.1.
- `Stat`, Button `variant="danger"` (REMOVE VISIT) and `formatMonth`/`formatDay` exist for Phase 2.

**Data facts:** Neon `gympal` (`lucky-lake-11063794`), PG 17. Owner `user_3B213EClIPPgveIzQsbifvj1HrL`: one session (5 Dec, 30 min, closed), 1 vault row, 1 settings row (no membership yet). Test user `user_3N6JPStxCwQcQqfbhpS6Bfhc6Uj` (rows deleted after every run). Clerk app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`, development keys in production (stays, spec §7).

**Owner interaction:** dictates in English, messages pack several asks; answer every one. Short question rounds, yes/no with a default. No time estimates. Status lines say what each step serves. Independent progress: no "reply go" stops inside the approved plan.

## Gotchas from this session

- **ship.mjs exit code hidden by a pipe:** `ship.mjs … | tail` always exits 0. Redirect to a file and print `$?`, or read the "SHIP PASS/FAIL" line.
- **Git Bash rewrites `/…` arguments** (`vercel env add … --value "/sign-in"` stored `C:/Program Files/Git/sign-in`): prefix `MSYS_NO_PATHCONV=1`, read values back with `vercel env pull` (then delete the pulled file; read only the needed lines).
- **Shell edits of TS/TSX with backticks or `${}`** break inside `node -e "…"` and heredocs (a template URL vanished). Use Edit/Write for those lines.
- **CRLF files:** old repo files have CRLF; string replaces with `\n` silently miss. Check the result (grep) after every scripted edit.
- **Auto-mode classifier** blocked running a library downloaded from a CDN inside Node. Install packages through npm instead.
- **Clerk test user:** email is off in this instance, so tokens need the one-time email trick (STACK.md "Test user"). `clearCookies({ name: /^__session/ })` simulates a lapsed token in tests.
- **Old Train race** (gone now): the old page overwrote a clicked length when settings loaded late. Server-rendered presets avoid that class of race; keep presets server-side.
- **This PC's clock trails the DB by about 0.2 s:** time-based assertions allow a second of slack (`+00:59` passes as "+01:00").
- **`node scripts/check-ui-flows.mjs` prints a MODULE_TYPELESS warning** because it imports `src/lib/time.ts`: harmless.
- **Local server:** `npx next start -p 3000` in the background; before every rebuild, kill whatever listens on :3000 (`netstat -ano | grep ":3000 .*LISTENING"` → `taskkill //F //T //PID`).

## Pending owner items

- [ ] Phase 1 is live: delete the app from the iPhone home screen and add it again from Safari (new icon).
- [ ] At the next gym session: check the clock after the screen wakes, and that ticks survive reopening the app.
- [ ] Say if the two new error lines are not wanted: "Couldn't shuffle. Check your connection." and "Couldn't save. Check your connection." (added at Gate 1 as error handling, same wording as the approved START error).
- [ ] After Phase 2 is live: enter the real membership start date, length and price in Settings.

## The continuation prompt (paste into the fresh window)

```
Continue the GymPal 24/7 build. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.
Mission: Phase 1 is shipped and Gate 1 is closed. Run Phase 2 of C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-06-gympal-24-7.md from Task 2.1 (visit routes) through Gate 2, then Phase 3 and the Finish without stopping. Tick tasks in the plan as they land; record deviations in the plan before the code.
Sources: docs/SPEC.md (§4.5-4.7, 4.10, §5, §8; appendices A, E), docs/reference/sauna-app-month-view.png and sauna-app-cards.png, project STACK.md and C:\Users\Kasutaja\Claude_Projects\STACK.md (Global Gotchas), C:\Users\Kasutaja\Claude_Projects\cv-tailor-plus\DESIGN.md (shape only).
Gates: as written in the plan. Lint and build on next start, flows in scripts/check-ui-flows.mjs at 375 (bug fixes red first), npm test, /simplify, code-reviewer with model "fable" and effort "high" at every gate (owner's order for this build). Gate 2 tier feature: ship.mjs --flows progress,settings,summary,train,api with routes /progress /settings /train. Phase 3 and Finish tier full; Finish review REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs.
Standing rules: every approval in the plan's Approvals section is granted; ask only for new scope. English only; nothing says demo; nothing weekly. Go.
```
