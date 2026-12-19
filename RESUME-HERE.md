# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 19 Dec 2026 (after Gate 2).

## State
https://gym-app-eight-phi.vercel.app · repo `keeltekool/gympal` (public), branch `master` · production `ba96411` (Spec update 6, Phase 2) · tree clean after this handoff commit · migrations 0001 to 0009 on production · Gate 1 and Gate 2 closed and shipped · stopped at: Phase 3 not started (Task 3.1, the builder's focus row). Handover at a closed gate because the window was at 446k tokens (CLAUDE.md §10).

## What this project is (30 seconds)
The owner's gym PWA in the 24/7 Fitness look (navy, red, Lato). Train → START SESSION is the check-in, END SESSION is mandatory, Progress shows visits and membership use, the Vault holds routines (Automatic and Manual), Settings holds sets, membership and gym. Clerk (Google) + Neon under row-level security. He uses it at every gym visit, mostly at Keila Vesiveski, mostly through **Custom** (his default Vault routine) on Train.

## Current state: done / undone
**Done (19 Dec 2026):**
- Spec, mock v1, review page, plan (see the earlier docs commit `77fedfe`).
- **Phase 1, shipped `3ce50ab`** (and `09d14a9`, the design-system commit): `Segmented fit` in DESIGN.md 2.3.0 with two `/system` specimens and the visual baseline updated; 10 new kettlebell exercises (8 from free-exercise-db, the 2 own entries with the steps from mock v1's renders) with photos; `PATTERN_OF` classifies all 78; tabs derived (Upper 34, Lower 19, Core 8, Cardio 3, Kettlebell 14); five tabs, counts from lg only. Production suite 276/0 on Gate 1's flows.
- **Phase 2, shipped `ba96411`:** `src/lib/generator.ts` (from `automatic.ts`, git mv) is the one generator; `src/lib/focus.ts` holds `Focus`, `FOCUSES`, `FOCUS_IDS`, `isFocus`, `FOCUS_OPTIONS`, `focusesAt(stations)`, `titleOf(focus, length)` (no catalog, so client screens stay light); `workout-generator.ts`, tiers and `PLACE_OF` are gone; migration 0009 (`workout_sessions.focus`); sessions store their focus (a routine's derived by `focusOf`); Shuffle and swap stay in it; `lastStart()` drives Train (Custom or length, plus the last generated focus); Train has the focus row (hidden on Custom, Kettlebell only where the gym has kettlebells); Session and the day sheet titles `<Focus> · <length> min`; Settings' Default length is gone (UI, `settings.ts`, API). Whole suite on a Neon branch 1103/12 then all 12 fixed and rerun green; production 440/0 on Gate 2's flows; design audit PASS on Train, Train Custom, Session, Settings at 375 and 1440; `/simplify` and `code-reviewer` (Opus) done, every finding fixed or recorded in the plan.

**Undone:** Phase 3 (Task 3.1), Phase 4 (Tasks 4.1 to 4.3: migration 0010, docs, the Finish). Plan ticks are current in `docs/plans/2026-12-19-focus-and-kettlebell.md`.

## Read next (in this order)
1. `docs/plans/2026-12-19-focus-and-kettlebell.md`: Phase 3 and 4 tasks, gates, and the as-run and deviation notes under Task 2.2 (they change what Task 3.1 imports).
2. `docs/specs/kettlebell-and-focus.md`: §4.4 (the builder), §5 rules, §12 decisions.
3. `docs/design/focus-and-kettlebell-v1.html`: the builder renders (`builder-proposed-375`, `builder-proposed-1440` in its embedded images) are the target for Gate 3.
4. `DESIGN.md` 2.3.0 (`Segmented fit` is for the builder's focus row; Train's rows stay equal), `STACK.md` (commands; the Neon-branch gate recipe, now with the quoting rule).
5. Code for Phase 3: `src/components/vault/RoutineBuilder.tsx` (today calls `generate('full-body', …)` and names with `titleOf('full-body', …)`), `src/lib/focus.ts`, `src/lib/generator.ts`, the `routines` flow in `scripts/check-ui-flows.mjs` (the "automatic:" steps, `automaticOk`).

## Critical context that must not be lost
- **The model (settled):** every exercise has one movement pattern; the tab is the equipment (kettlebells → Kettlebell tab), the pattern is what it trains. One generator builds Train START, Shuffle, Vault Automatic and ROLL AGAIN from a focus = which tabs + a pattern order. Focuses: Full body, Upper, Lower, Kettlebell. Kettlebell exercises also fill Full body, Upper and Lower slots by pattern; combination moves only in Kettlebell. Compound only in generated workouts, no arms slot. Every focus opens with 5 min of cardio. Custom is untouched.
- **Phase 3 as the plan says:** the builder's Length tile gets the heading `Focus` and a `Segmented fit` row (`FOCUS_OPTIONS` from `@/lib/focus`) above `Length`; focus starts Full body; a focus tap with a length chosen refills; name `<Focus> · <length> min` via `titleOf` (a typed name stays; the old rule compares against the last filled name); ROLL AGAIN keeps the focus. Should the builder offer Kettlebell at a gym without kettlebells? The spec doesn't say; Train hides it (`focusesAt`). Apply the same rule in the builder (same mechanism, one line) and say so in one line in the report.
- **Train opens on the last start:** a session with a title → Custom; else its length (toDuration) and its focus. After a Custom visit the focus row still opens on the last *generated* session's focus (Gate 2 review C1; spec §4.1). A new account: 45, Full body.
- **API:** `POST /api/session { minutes, focus }`; a missing focus starts Full body (an old Train bundle in the home-screen app; review I1); an unknown focus or one the gym cannot start (`focusesAt`) is 400; a workout the gym can draw nothing for is refused (400), Shuffle returns 404 then.
- **Migration 0009 is already on production** (applied 19 Dec 15:58 EET through the unquoted-env slip, before the branch; additive, pre-approved; owner counts identical before and after: sessions 8, exercises 29, ticked 18, routines 3). Recorded in the plan under Task 2.2. Do not re-run or undo it.
- **Phase 4 / Task 4.1 (0010)** drops `workout_exercises.movement_pattern`, `tier`, `accounts.default_duration`. Before it: nothing in `src/` reads them (checked at Gate 2); still referencing `default_duration`: `scripts/check-ui-flows.mjs` `resetSettings` (near line 63) and `scripts/owner-counts.mjs` (line 22). Both must change in Task 4.1, or the suite and the counts break after 0010. The suite's planted inserts no longer write `movement_pattern`/`tier` (done in Phase 2).
- **Finish fixes already known:** spec §8 says `PATCH /api/settings (+ defaultFocus)`; that line is wrong (no such setting; §4.1 and §5.7 rule). Fix it with the `docs/SPEC.md` tenets at Task 4.2.
- **Pre-flight approvals (all yes, plan header):** migrations on production after a Neon branch run with owner counts before/after; deploy at every gate with `ship.mjs`; `code-reviewer` at Gate 2 (done) and `review.mjs` at the Finish; the test account's sessions on production; design system change and Livery re-push; `docs/SPEC.md` tenets replaced at the Finish.
- **Tier:** Full for the remaining work.
- **How the owner wants to be talked to here:** plain explanations grounded in how the app works today; settle every open question in one list before the next artifact; never "one thing open" and then more.

## Gotchas from this session
- **Branch env files must quote their values.** A Neon URL holds `&channel_binding=`; unquoted, `set -a && . ./.env.<gate>` backgrounds the assignment, the variables stay unset, and every script falls back to `.env.local` (production). That is how 0009 reached production first. Write `KEY='value'`, then print the two hostnames before `migrate.mjs` (STACK.md says so now).
- **VS Code listens on 127.0.0.1:3000** (Code.exe): `localhost:3000` sometimes hits it ("File not found c:\Users\Kasutaja\sign-in"). Run local gate servers on **port 3100** (`next start -p 3100`, suite base `http://localhost:3100`); Clerk's dev instance accepts it.
- **This PC's clock runs about 1.5 s behind the database** (Windows time source "Local CMOS Clock", `w32tm /resync` needs admin). The suite now measures it once (`SKEW`) and the two clock steps add it. If clock steps fail by 1 to 2 s, it is the PC.
- **Editing the suite from bash:** template literals and regexes with `\s` or backticks get mangled in heredocs and `node -e`. Write a `.cjs` patch script with the Write tool into the scratchpad and run it (two such scripts did Phase 2's suite changes).
- Many source files are CRLF in the working copy; a Node replace helper that normalises `\r\n` to `\n` before matching works (git's autocrlf restores them).
- `exercises.ts` imports its JSON `with { type: 'json' }`, so plain Node scripts (the suite, one-off scripts) can import `src/lib/exercises.ts`, `focus.ts` and `generator.ts` directly.
- One-Arm Kettlebell Swings has no steps in free-exercise-db (empty `instructions`, in the app since March). Not part of this build; offer it to the owner as a one-line follow-up, never add copy without his yes.
- Code-reviewer minors left as they are: Upper and Lower focus contents and the Full body swing → Romanian Deadlift swap are proven through the API (`api` flow), not as UI steps; the `api` flow plants a gym `suite-no-kettlebells` for a few seconds on production (cleanup drops it, also at the run's start).
- Earlier gotchas (neonctl hangs on a lapsed login, Clerk navigation after setActive, Vercel prod env vars are secrets, the suite under load makes Claude in Chrome time out, a worktree with junctioned node_modules fails `next build`): STACK.md and memory.

## Pending owner items
- [ ] Try on the phone: Gate 1 Exercises → Kettlebell; Gate 2 Train → Kettlebell → START SESSION (then END: Train reopens on 45 and Kettlebell). Gate 3 when shipped: Vault → NEW ROUTINE → Kettlebell.
- [ ] His iPhone checks from Spec update 5 and before (memory `project_gym_app.md` NEXT 1 and 2), still open; not part of this build.

## The continuation prompt (paste into the fresh window)
```
Continue the GymPal build (Spec update 6: focus and kettlebell). Read
C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled
decisions are settled, do not re-ask them. Phases 1 and 2 are shipped (ba96411, migration 0009 on
production).
Mission: build Phase 3 of C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-19-focus-and-kettlebell.md
(Task 3.1, the builder's Focus row with Segmented fit, FOCUS_OPTIONS and titleOf from src/lib/focus.ts),
then Gate 3 and ship; then Phase 4 (0010 on a Neon branch first with quoted env values, owner counts
before/after, then production; docs; the Finish with review.mjs, Lighthouse, Livery re-push, /wrap-up).
Sources: docs/specs/kettlebell-and-focus.md, docs/design/focus-and-kettlebell-v1.html (builder renders at
375 and 1440), DESIGN.md 2.3.0, STACK.md.
Gates and rules: each gate as written in the plan (lint, next build + next start on port 3100, the named
flows at 375 and 1440, /design-audit against mock v1, /simplify, ship.mjs). Every pre-flight approval is
already given (plan header). Tier: Full. Tick tasks in the plan as they land. Go.
```
