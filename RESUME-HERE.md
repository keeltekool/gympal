# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 7 Dec 2026 (evening, after Gate 2).

## State

- Live: https://gym-app-eight-phi.vercel.app. Repo `keeltekool/gympal`, branch `master`.
- Addendum 1 build: **Phase 1 and Phase 2 are shipped and their gates closed.** Last ship `e55b4b7`: SHIP PASS, deployment `dpl_6CPV3tQyiKDdjPQfqQmb7EVz9Nrs`, verify-deploy PASS on `/vault /settings /train /exercises /progress` at 375 and 1440, every flow 599 passed, 0 failed on production. The handoff commit after it is docs only.
- Migration `0003_routines.sql` is applied on the live database (`schema_migrations` lists 0001, 0002, 0003).
- Where we stopped: Gate 2 closed and recorded in the plan; the window reached 515k tokens, so by CLAUDE.md §10.5 Phase 3 starts in a fresh window. **Next is Phase 3, Task 3.1 (Custom on Train).**
- Branch `phase-1-library-wip` (`b41214d`) is merged by squash into `cc8cead`; it still exists locally and on GitHub. Delete it at the Finish (plan Gate 3).

## What this project is (30 seconds)

The owner's gym PWA and his showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). START SESSION is the check-in, END SESSION is mandatory, the clock is computed from the saved start; Progress has a month calendar with crossed-out visit days and a membership Summary with cost per visit; plus Exercises, Vault, Settings, sign-in. Single user, Google sign-in, iPhone home-screen app first, desktop second. English only, nothing weekly, nothing says demo, polish over speed. Addendum 1 (7 Dec) adds 22 exercises (3 cardio by minutes), routines built by hand in the Vault, one default routine started by Custom on Train, and Sets per exercise in Settings.

## Current state: done and undone

Done (records under each gate in `docs/plans/2026-12-07-routines-and-cardio.md`):
- **Phase 1** (Gate 1 closed, ship `cc8cead`): 58 exercises, tabs `Upper 31 | Lower 18 | Core 6 | Cardio 3`, cardio detail without Effort guidance; generator still draws from the 36 only.
- **Phase 2** (Gate 2 closed, ships `b68174a` then `e55b4b7`): migration 0003; `src/lib/routine.ts` (the time rule, `toRows`, `rowLabel`, `defaultId`); `vault.ts` (`readVault`, `listVault`, `getVaultWorkout`, `getDefaultWorkout`, `isMine`, `writeRoutine` for build and edit, `saveToVault` with in-code dedupe); settings `defaultSets` and `defaultVaultId`; sessions hold cardio rows (`minutes`) and library exercises (pattern and tier null); the new swap rule; a session from the Vault runs at the workout's total, at most 180 min; Session and Day sheet rows read `15 min`; Settings tile Sets per exercise; the Vault with NEW ROUTINE, `Default · ` mark, EDIT, MAKE DEFAULT, Delete; the routine builder (`src/components/vault/RoutineBuilder.tsx`) and the shared `src/components/exercises/ExerciseList.tsx`; suite flow `routines` plus steps in `api`, `vault`, `settings`, `session`, `resilience`, `desktop`.
- Gate 2 `code-reviewer` (Opus 5.5) findings: I1, m1, m3, m4, m5, m6 fixed with red-first steps; m2 left for the owner (see Pending).

Undone:
- **Phase 3, Task 3.1: Custom on Train.** Files `src/app/(main)/(app)/train/page.tsx` (add `getDefaultWorkout` from `vault.ts`, already written and unused so far), `src/components/train/TrainScreen.tsx`. `TrainScreen` gains `custom: { id, name, minutes } | null`; the picker's value is `Duration | 'custom'` (options `30 min | 45 min | 60 min | Custom`; `DURATION_OPTIONS` stays three for Settings); under the picker, only while Custom is picked: `Row and legs · 39 min`; START SESSION posts `{ vaultId }`; empty Vault: the line reads "No routine yet." and the button reads BUILD A ROUTINE and goes to `/vault?open=new` (the Vault page already opens the builder on `?open=new`); a 404 on start shows "Couldn't start. Check your connection." and calls `router.refresh()`. Desktop: the Custom line sits inside the start panel under the picker. Proof steps in the plan (`train` flow), including "four choices fit one row at 375".
- **Task 3.2:** `journey` gains build a routine, make it default, train it through Custom, the Day sheet; `STACK.md` (58 exercises and their source, how an exercise is added, migration 0003, the `routines` flow, `backOnline`); `docs/SPEC.md` only where a deviation changed it.
- **Gate 3 and Finish** (plan): lint, `npm test`, build; every flow at 375 and 1440, `--width 768` and `--width 1920`; `/simplify`; one headed journey from an empty test account at 375 and 1440; `node ~/.claude/scripts/review.mjs` with a response to every finding; `ship.mjs` tier full, every flow, all six routes; Lighthouse signed in on `/train /progress /exercises /vault /settings`; global `STACK.md` and the memory note through `stack-sync`; `/wrap-up`; delete branch `phase-1-library-wip` (local and remote).

## Read next (in this order)

1. `STACK.md`: stack, commands, the test user, gotchas, smoke tests (not yet updated for Addendum 1; that is Task 3.2).
2. `docs/SPEC.md`: Addendum 1 in full, especially A1.4.5 (Train), A1.6 flows 14, 15, 16, 19, A1.12 copy.
3. `docs/plans/2026-12-07-routines-and-cardio.md`: "Global constraints", the "Deviations in Phase 2" paragraph, the Gate 1 and Gate 2 records, then Phase 3.
4. `src/components/train/TrainScreen.tsx`, `src/app/(main)/(app)/train/page.tsx`, `src/lib/vault.ts` (`getDefaultWorkout`), `src/components/ui/Segmented.tsx` before editing Train.
5. `C:\Users\Kasutaja\Claude_Projects\STACK.md`: the Global Gotchas that name GymPal 24/7.

## Critical context that must not be lost

Settled by the owner on 7 Dec 2026 (his words are in spec A1.13), unchanged:
- Cardio is exactly three: `Rowing, Stationary`, `Running, Treadmill`, `Bicycling, Stationary`, by minutes 5 to 45 in steps of 5, added at 10.
- Strength additions: the 19 of table A1.14; cap 20.
- He builds several routines; exactly one is the default; he chooses it on the routines screen (the Vault); Custom on Train starts it.
- The builder shows a running total; a set counts 2 minutes; only cardio has a time picker.
- Sets default 3, changeable to 2 or 1 in Settings.
- New exercises look and feel exactly like the old ones. The app's simplicity stays.
- No review page. The spec and the plan are the record.
- The gym scan is a later spec of its own. Do not build or propose it here.

Defaults he did not state outright (spec A1.12), standing until he overrules one: routines live in the Vault; Sets per exercise is one live value for every built routine; the 19 strength exercises as listed; tab labels `Upper`, `Lower`, `Core`, `Cardio`.

The owner's go: pasting the continuation prompt is his go on the plan and its approvals (migration 0003 is done; commit and push to master at every gate; no stop between phases). Build to the end without stopping for permission; he reads repeated "reply go" questions as stalling. A question from him gets its answer first and alone. Anything not in the addendum is new scope: name it as a suggestion, do not build it.

Decided during the build (recorded in the plan's deviations and gate records; do not reopen):
- A session started from the Vault runs at most 180 min (Gate 2 review I1): a routine saved at 1 set can read past 180 once Sets per exercise goes up; the forgotten-End rule must still close the session 3 hours in. The Vault and Train show the routine's own total.
- Save to Vault: a workout of that name that would start with exactly these rows and length counts as saved at any length (so a routine's own session never adds a twin); a new snapshot is 5 to 180 min.
- `defaultVaultId` that is not an id → 400; not the user's → 404.
- NEW ROUTINE is the brand (red) button on an empty Vault and secondary beside a workout's USE THIS WORKOUT.
- `Button` has size `sm` (44 px tall, less side room) for EDIT, MAKE DEFAULT, Delete in one row at 375.
- Vault rows carry `{ name, sets, reps }` or `{ name, minutes }`; a session row takes pattern and tier from `patternOf(name)`.
- `defaultId(newestFirstIds, chosen)`: the Vault's own order, the oldest is the last.

Standing rules of this repo (details in the plan's "Global constraints"):
- Design system first: tokens in `src/app/tokens.css`, `src/components/ui`, then the screen. `cn()` does not merge classes (one class per property; a variant class like `max-lg:hidden` beside the base is fine). `npm test` refuses colour literals, shadows, arbitrary type sizes.
- Two root layouts, `app/(main)` and `app/(auth)`; no Clerk components in `(main)`.
- `router.refresh()` after any change another screen shows; query parameters always carry a value (`/vault?open=new`).
- Tests sign in as the Clerk test user only, never the owner.
- No next-phase code while a gate is open (CLAUDE.md §10.5).
- Every bug fix gets a suite step run red on the old build first.
- Deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs`. Gate 3 is tier full: every flow, all six routes.
- Review at the Finish follows CLAUDE.md (`review.mjs`, default model; the Fable 5.2 order was for the 6 Dec build only).

## Gotchas from this session

- **Clerk token lapse after the suite goes offline.** Clerk's one-minute session token can lapse while a test context is offline; a page load within a second of reconnecting meets the lapsed token, Clerk's handshake redirects three times and lands on `/sign-in`, and the suite's raw `call()` then gets a 401. Evidence from Vercel's request log on 7 Dec 18:58 UTC (`GET /vault 307` ×3, `GET /sign-in 200`, `POST /api/vault 401`). Fixed in the suite: `backOnline(ctx, page)` reconnects and renews the token (`Clerk.session.getToken({ skipCache: true })`); use it for every new offline step. The resilience "auth lapse" step deliberately keeps the plain reconnect.
- **Request logs answer flaky-suite questions:** `vercel logs requests --deployment <dpl> --since <ISO> --until <ISO> --query 'httpStatus >= 400' --json -n 500`; records are JSON lines with the fields under `data` (`requestPath`, `requestMethod`, `httpStatus`, `timestamp`).
- **Playwright strict mode and the desktop panel:** the Vault's hidden desktop panel repeats a row's meta line, so `getByText('Default · 39 min …')` matches two elements and `waitFor` refuses. Read a row through `vaultMeta(page, name)` (the row button's last line; on failure it reports the URL and page text).
- **Unexplained once:** `summary` at 1440 in one local full run, an added visit not reaching the Summary; it did not recur in four full runs. Its step now reports whether ADD VISIT closed its sheet. If it recurs, read that detail and the request log first.
- **Suite length:** 599 steps, 332 s on production at 375 and 1440 (ship's cap is 10 min). Phase 3 adds steps to `train` and `journey`; if a full production run nears 9 minutes, ship with `--no-flows` and run the suite right after (CLAUDE.md §2).
- **Shell:** a heredoc holding backslashes or backticks gets mangled; write edit scripts with the Write tool and run them with node (scratchpad).
- Suite helpers worth knowing before writing steps: `ROW_AND_LEGS` (the A1.3 routine), `LEGS`, `CARDIO`, `NEW22`, `STRENGTH` (every strength name from the catalog), `vaultCount()`, `vaultMeta(page, name)`, `cardLine(page, i)`, `backOnline(ctx, page)`, `call(page, method, path, body)`.

## Pending owner items

- [ ] Overrule any of the four defaults in spec A1.12, if he wants to.
- [ ] Suggestion, not built (Gate 2 review m2): the builder shows "Couldn't save. Check your connection." also when the routine was deleted on another device (404) or Sets changed elsewhere pushed the total past 180 (400). Telling them apart needs new copy, which is his to approve.
- [ ] On the iPhone: the builder with the system swipe Back (Escape, Android's Back and the dialog's Back ask before dropping changes; iOS swipe Back is unchecked, same pattern as the exercise detail).
- [ ] From the rebuild, unchanged: the iPhone checks (new icon, Google sign-in from the home-screen app, membership sheet inputs), entering his real membership, the confirm step before Delete in the Vault, the wording of "Try again", "Page not found", "Go to Train". Do not re-ask these.

## The continuation prompt (paste into the fresh window)

```
Continue the GymPal 24/7 Addendum 1 build. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.

Mission: Phases 1 and 2 are shipped and their gates closed. Build Phase 3 of docs/plans/2026-12-07-routines-and-cardio.md to the Finish: Task 3.1 Custom on Train (the fourth choice, the default's line, BUILD A ROUTINE, the 404 path), Task 3.2 (the journey, STACK.md, spec deviations), then Gate 3 and the Finish (review.mjs with a response to every finding, ship.mjs tier full on all six routes, Lighthouse signed in, stack-sync, /wrap-up, delete branch phase-1-library-wip). Tick tasks in the plan file and write the Gate 3 and Finish records under them.

Sources: C:\Users\Kasutaja\Claude_Projects\gym-app\STACK.md; docs\SPEC.md (Addendum 1, A1.4.5 and A1.6); docs\plans\2026-12-07-routines-and-cardio.md (Global constraints, Deviations in Phase 2, the Gate records, Phase 3); the Global Gotchas naming GymPal 24/7 in C:\Users\Kasutaja\Claude_Projects\STACK.md.

Gates and standing rules: as written in the plan (lint, npm test, next build + next start, check-ui-flows at 375 and 1440 plus 768 and 1920, /simplify, ship.mjs for every deploy, tests as the Clerk test user only; new offline steps use backOnline). Anything outside the addendum is new scope: name it, do not build it.

The owner pasted this prompt to continue the build: that is his go on the rest of the plan and its approvals (commit and push to master at the gate, the Finish steps). Work to the end without stopping for permission. Go.
```
