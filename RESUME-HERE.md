# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 7 Dec 2026 (late evening).

## State

- Live: https://gym-app-eight-phi.vercel.app. Repo `keeltekool/gympal`, branch `master`, tree clean after the handoff commit.
- The routines and cardio update (the spec's "Addendum 1": 58 exercises, cardio by minutes, routines built in the Vault, the default, Custom on Train, Sets per exercise) is **finished and live**: code ship `d425381` (`dpl_7EXywHB97Z2VxqZL1hkn4LoiQi8i`), closing docs `5f567b5`. Every gate and the Finish are recorded in `docs/plans/2026-12-07-routines-and-cardio.md`.
- **New build, not started:** drag to reorder the exercises of a routine in the builder. Spec written ("Spec update 2" at the end of `docs/SPEC.md`), plan written (`docs/plans/2026-12-07-routine-drag-reorder.md`, one phase, Tasks 1.1 to 1.3, Gate 1). No code yet. **Next is Task 1.1.**

## What this project is (30 seconds)

The owner's gym PWA and his showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). START SESSION is the check-in, END SESSION is mandatory, the clock is computed from the saved start; Progress has a month calendar with crossed-out visit days and a membership Summary with cost per visit; Exercises (58), the Vault (saved workouts and routines built by hand), Settings, Google sign-in. Single user, iPhone home-screen app first, desktop second. English only, nothing weekly, nothing says demo, polish over speed.

## Current state: done and undone

Done:
- The rebuild (6 Dec) and the routines and cardio update (7 Dec), shipped and verified; records in the two plan files.
- Research for drag to reorder (7 Dec, this session): npm and Context7 `/websites/dndkit`. Findings are in spec U2.7; the choice is settled (below).
- Spec "Spec update 2" (U2.1 to U2.8) and the plan.

Undone (the mission):
- Task 1.1: install `@dnd-kit/react@0.5.3` and `@dnd-kit/helpers@0.5.3`, exact; check the APIs against the installed types.
- Task 1.2: the grip in `src/components/vault/RoutineBuilder.tsx`.
- Task 1.3: suite steps for flows 24 to 27 in the `routines` flow (touch drag at 375 with real touch events, mouse and keyboard at 1440).
- Gate 1: as written in the plan (patch tier, `ship.mjs --flows routines,vault,desktop,journey /vault`), then STACK.md, the memory note through `stack-sync`, the gate record, and this file removed.

## Read next (in this order)

1. `docs/plans/2026-12-07-routine-drag-reorder.md`: approvals, global constraints, the three tasks, Gate 1.
2. `docs/SPEC.md`: "Spec update 2" at the end (U2.1 to U2.8), and A1.4.4 (the builder as it is).
3. `STACK.md`: commands, the test user, the gotchas (the Clerk token lapse, the Vault's desktop panel, `useOpenOnce`, query parameters with a value).
4. `src/components/vault/RoutineBuilder.tsx`: the builder; `items` is the order SAVE stores.
5. `scripts/check-ui-flows.mjs`: the `routines` flow and its helpers (`tapLibrary`, `vaultMeta`, `sheet`, `sheetClosed`, `backOnline`, `ROW_AND_LEGS`, `ROUTINE_CLOCK`, `startSession(page, 'Custom')`).

## Critical context that must not be lost

The owner's ask, his words (7 Dec): "inside the routine building I need functionality of drag and drop to new place the selected exercise. Example I added rowing it was placed at the end of list i need it to be first. This is mobile feature i need to push and drag to new spot in lineup." He asked for research through Context7, the best modern solution, then planning with spec carryover and a prompt for a fresh window.

Settled (do not reopen):
- **Library:** `@dnd-kit/react` + `@dnd-kit/helpers`, both exactly `0.5.3` (pre-1.0, so pinned). Reasons in spec U2.7: maintained (published 31 Oct 2026), declares React 19; built in: touch hold delay (250 ms, 5 px), mouse on a handle at once, keyboard, auto-scroll, screen-reader announcements, and a Feedback plugin that lifts the dragged row into the top layer with the Popover API (the layer of the builder's modal `<dialog>`). The classic `@dnd-kit/core` 6.3.1 + `@dnd-kit/sortable` 10.0.0 was last published December 2024.
- **Interaction:** a six-dot grip (lucide `GripVertical`) at the left of every row, 44 px target; only the grip starts a drag; the name, photo and minutes picker keep scrolling the list. No visible new copy; the grip's screen-reader name is "Move <exercise name>". The dragged row: white tile, navy outline, no shadow.
- **Scope:** the builder only. Out (U2.8): drag from anywhere on the row, reordering the Vault list, a session or the Add exercises view, move up/down buttons, haptics or extra animation.
- **No data change:** the order is the `items` array; SAVE sends it as today; a session copies it.
- **No review page, no `code-reviewer`, no `review.mjs`** for this build (one control on one screen, no data, login or money). Tier patch at the gate.
- Context7 served the current dnd-kit docs, not a 0.5.3 snapshot: check every API against `node_modules/@dnd-kit/*` types before relying on it.

Owner preferences seen this session:
- He does not know or want the jargon "Addendum". In chat, call it "the routines and cardio update" and "drag to reorder". The spec file keeps its section names.
- A question from him gets its answer first and alone.
- Pasting the continuation prompt is his go on the plan and its approvals (install the two packages, commit and push to `master` at the gate). Work to the end without stopping for permission; he reads repeated "reply go" questions as stalling. Anything not in Spec update 2 is new scope: name it as a suggestion, do not build it.

Standing rules of this repo (details in the plan's "Global constraints" and STACK.md):
- Design system first; `cn()` does not merge classes; `npm test` refuses colour literals, shadows, arbitrary type sizes.
- `router.refresh()` after any change another screen shows; query parameters always carry a value; a sheet opened once by a parameter reads it through `useOpenOnce`.
- Tests sign in as the Clerk test user only, never the owner.
- Deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs`.

## Gotchas from this session

- **Clerk token lapse in the suite.** Clerk's one-minute session token sometimes lapses in a test page (after going offline, and once on production right after a reload: the app's own 401 retry left 81 ms later, before a fresh token, and MAKE DEFAULT failed). The suite now logs Clerk's handshakes and redirects to sign-in and prints the last minute of them under every FAIL. Rule: a failure outside the change gets a solo rerun; read that auth line and Vercel's request log (`vercel logs requests --deployment <dpl> --since <ISO> --until <ISO> --query 'httpStatus >= 400' --json -n 500`) before deciding. A sturdier retry in `src/lib/api-client.ts` is a named follow-up, not built (root cause not proven).
- **Local Neon timeouts.** One local run failed because this PC's connection to Neon timed out (`ConnectTimeoutError` in the `next start` log). Read the server's output before blaming the app.
- **Touch drag in Playwright.** `page.mouse` sends pointer events of type mouse even in a touch context. The plan's `dragByTouch` uses a CDP session with `Input.dispatchTouchEvent` (touchStart, a 350 ms hold, touchMoves, touchEnd) so the library sees real touch; this is the plan's design, not yet proven.
- **`review.mjs` picks the newest plan by file name.** `2026-12-07-routine-drag-reorder.md` sorts before `2026-12-07-routines-and-cardio.md`, so a `review.mjs` run would read the old plan. This build does not run it; if one is ever wanted, rename the plan first.
- **Suite length:** 638 steps, about 333 s locally at 375 and 1440 (ship's cap is 10 min). This build's ship runs four flows only.
- **Shell:** a heredoc holding backslashes gets mangled; write edit scripts with the Write tool and run them with node from the scratchpad.

## Pending owner items

- [ ] On the iPhone after this build: drag rowing to the top in the builder.
- [ ] Still open from the routines and cardio update: the builder's minutes picker no longer zooms the page; the builder with the system swipe Back and with the keyboard open.
- [ ] Overrule any of the four defaults in spec A1.12, if he wants to. Suggestion, not built: tell "deleted on another device" and "over 3 hours" apart from "Couldn't save" in the builder (needs his wording).
- [ ] From the rebuild, unchanged: the iPhone checks (new icon, Google sign-in from the home-screen app, membership sheet inputs), entering his real membership, the confirm step before Delete in the Vault. Do not re-ask these.

## The continuation prompt (paste into the fresh window)

```
Build "drag to reorder" in GymPal 24/7's routine builder. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.

Mission: docs/plans/2026-12-07-routine-drag-reorder.md, Phase 1 to its gate: Task 1.1 (install @dnd-kit/react and @dnd-kit/helpers at exactly 0.5.3, check the APIs against the installed types), Task 1.2 (the grip on every row of src/components/vault/RoutineBuilder.tsx: hold and drag to a new place, mouse and keyboard on desktop), Task 1.3 (suite steps for flows 24 to 27, a real touch drag at 375), then Gate 1 (ship, STACK.md, stack-sync, the gate record, RESUME-HERE.md removed). Tick tasks in the plan file and write the gate record under it.

Sources: C:\Users\Kasutaja\Claude_Projects\gym-app\docs\SPEC.md ("Spec update 2" at the end, U2.1 to U2.8; A1.4.4); C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-07-routine-drag-reorder.md; C:\Users\Kasutaja\Claude_Projects\gym-app\STACK.md.

Gates and standing rules: as written in the plan (lint, npm test, next build + next start, the four flows at 375 and 1440, routines and desktop at 768 and 1920, a look at the lifted row, /simplify, ship.mjs patch tier; tests as the Clerk test user only; Context7 plus the installed types before any dnd-kit API). Anything outside Spec update 2 is new scope: name it, do not build it.

The owner pasted this prompt: that is his go on the plan and its approvals (install the two packages, commit and push to master at the gate). Work to the end without stopping for permission. Go.
```
