# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 7 Dec 2026.

## State

- Live: https://gym-app-eight-phi.vercel.app. Repo `keeltekool/gympal`, branch `master`, last commit before this file `908e383` (docs only: spec Addendum 1 and its build plan; deployment `dpl_HVVPQVRpn3f6fHR7DBRTcFHx9rJm`, verify-deploy PASS on /train at 375 and 1440). Tree clean.
- App code on `master` is the finished rebuild of 6 Dec 2026 (`3be026c`), unchanged.
- Branch `phase-1-library-wip` (`b41214d`, pushed): started Phase 1 work, typechecked only, never built or tested.
- Where we stopped: Addendum 1 is specced and planned. The build has not started. Next is Phase 1, Task 1.1 of the plan.

## What this project is (30 seconds)

The owner's gym PWA and his showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). START SESSION is the check-in, END SESSION is mandatory, the clock is computed from the saved start; Progress has a month calendar with crossed-out visit days and a membership Summary with cost per visit; plus Exercises, Vault, Settings, sign-in. Single user, Google sign-in, iPhone home-screen app first, desktop second. English only, nothing weekly, nothing says demo, polish over speed.

## Current state: done and undone

Done:
- The rebuild (three phases and the Finish), closed 6 Dec 2026. Records: `docs/plans/2026-12-06-gympal-24-7.md`.
- Addendum 1 spec: `docs/SPEC.md`, the last part of the file, sections A1.1 to A1.14.
- Addendum 1 plan: `docs/plans/2026-12-07-routines-and-cardio.md` (three phases, 12 tasks, no task ticked).
- On the side branch only: 22 catalog entries in both catalog JSON files, their 44 photos under `public/exercises/`, the library split in `src/lib/exercises.ts` (36 pattern exercises for the generator, 58 for the library), four tabs in `ExercisesScreen.tsx`, Effort guidance hidden for cardio in `exercise-detail.tsx`.

Undone (all of the build):
- Phase 1: take over the branch (Task 1.1), suite steps (1.2), Gate 1, ship.
- Phase 2: migration 0003, the time rule, Vault and settings on the server, sessions with cardio rows, Session and Day sheet rows, Sets per exercise in Settings, the Vault screen, the routine builder, Gate 2 (tier full, code-reviewer), ship.
- Phase 3: Custom on Train, the journey and documents, Gate 3 and the Finish (review.mjs, Lighthouse, /wrap-up, delete the side branch).

## Read next (in this order)

1. `STACK.md`: stack, commands, the test user, gotchas, smoke tests.
2. `docs/SPEC.md`: §2 tenets, §4 screens, §5 data model, §11 exclusions, Appendix E; then Addendum 1 in full. A1.13 holds the owner's words, A1.12 the four defaults he did not state outright, A1.11 what stays out.
3. `docs/plans/2026-12-07-routines-and-cardio.md`: "Approvals", "Global constraints", then the phase being built.
4. `C:\Users\Kasutaja\Claude_Projects\STACK.md`: the Global Gotchas that name GymPal 24/7.

## Critical context that must not be lost

Settled by the owner on 7 Dec 2026 (his words are in spec A1.13):
- Cardio is exactly three: `Rowing, Stationary`, `Running, Treadmill`, `Bicycling, Stationary`. Cardio carries minutes, 5 to 45 in steps of 5.
- Strength additions: the 19 of table A1.14. He rejected the full strength set of the source (548 more) and set the cap at 20.
- He builds several routines himself. Exactly one is the default; he chooses it on the routines screen; Custom on Train starts it.
- The builder shows a running time total. A set counts 2 minutes; only cardio has a time picker ("Lets keep the same thing, only the cardio will get the time customization steps").
- Sets default to 3 and are changeable to 2 or 1 in Settings.
- New exercises must look and feel exactly like the existing ones.
- The app's simplicity must stay.
- Build order: the exercises first, then everything else.
- No review page. The spec and the plan are the record.
- The gym scan (photo or video of the gym, AI lists the equipment) is a later spec of its own. Do not build or propose it here.

Built on defaults he did not state outright (spec A1.12); he may overrule any with one line, and until then they stand:
1. Routines live in the Vault tab, one list with the saved workouts.
2. Sets per exercise is one live value in Settings for every built routine; no per-exercise sets.
3. The 19 strength exercises as listed.
4. Tab labels `Upper`, `Lower`, `Core`, `Cardio`.

How to work with the owner here:
- New scope runs spec, then plan, then build. On 7 Dec the builder started coding the exercises after "Building must first start that you acquire and implement all additional exercises" and was stopped hard: that sentence set the order of phases, it was not a go. The plan now exists, and pasting the continuation prompt below is his go on it and on its approvals list.
- Once the go is given, build to the end without stopping for permission. He reads repeated "reply go" questions as stalling.
- A question from him gets its answer first and alone. Replies short and plain.
- Anything not in the addendum is new scope: name it as a suggestion, do not build it. Spec §11, Appendix E and A1.11 are his decisions.

Standing rules of this repo (details in the plan's "Global constraints"):
- Design system first: tokens in `src/app/tokens.css`, `src/components/ui`, then the screen. `cn()` does not merge classes. `npm test` refuses colour literals, shadows, arbitrary type sizes.
- Two root layouts, `app/(main)` and `app/(auth)`; no Clerk components in `(main)`.
- `router.refresh()` after any change another screen shows; query parameters always carry a value.
- Tests sign in as the Clerk test user only, never the owner.
- Deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs`.
- Review at gates follows CLAUDE.md (code-reviewer on Opus 5.5 at Gate 2, review.mjs at the Finish). The Fable 5.2 reviewer was the owner's order for the 6 Dec build only.

Source facts checked on 7 Dec 2026:
- free-exercise-db (`github.com/yuhonas/free-exercise-db`, Unlicense): 880 entries; categories strength 584, stretching 123, plyometrics 61, powerlifting 38, olympic weightlifting 35, strongman 21, cardio 18. Photos at `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<Folder>/0.jpg` and `1.jpg`, 850 px wide.
- Four cardio entries have no photos (Burpees, Fan Bike, Jumping Jacks, Shadow Boxing); none of them is used.
- The app's 36 match the source's instructions exactly; `EXERCISE-CATALOG.md` (March) shows wrong steps under Barbell Squat, but the app does not read that file.

## Gotchas from this session

- A shell command holding a long heredoc fails on Windows with `ENAMETOOLONG`, and heredocs with backticks or `\n` inside quotes get mangled. Write file content with the Write and Edit tools.
- The one-off import script for the 22 exercises lived in a session temp folder and is gone. Its result (catalog entries and photos) is on the side branch; nothing has to be downloaded again.
- Four tabs with the old labels ("Upper body 31") do not fit 375 px by calculation (about 87 px of text in 65 px). The one-word labels were not yet seen in a real build: look at them at Gate 1.
- `src/lib/exercises.ts` imports the catalog JSON, so `node --test` cannot load it. Logic that needs unit tests (the time rule) lives in a module that does not import it.
- The generator is a fixed three-workout cycle per pattern (highest tier not in the last two workouts). Assigning a pattern or tier to a new exercise would change what the dice and the generator hand out; the addendum forbids that.

## Pending owner items

- [ ] Overrule any of the four defaults in spec A1.12, if he wants to.
- [ ] From the rebuild, unchanged: the iPhone checks (new icon, Google sign-in from the home-screen app, membership sheet inputs), entering his real membership, the confirm step before Delete in the Vault, the wording of "Try again", "Page not found", "Go to Train". Do not re-ask these.

## The continuation prompt (paste into the fresh window)

```
Build Addendum 1 of GymPal 24/7. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.

Mission: build docs/plans/2026-12-07-routines-and-cardio.md from Phase 1, Task 1.1 to the Finish, one phase at a time, ticking tasks in the plan file and writing a record under each gate. Phase 1: the 22 library exercises (start from branch phase-1-library-wip, commit b41214d, which was typechecked only). Phase 2: routines in the Vault (migration 0003, the builder, the default, Sets per exercise, sessions with cardio rows). Phase 3: Custom on Train and the Finish.

Sources: C:\Users\Kasutaja\Claude_Projects\gym-app\STACK.md; docs\SPEC.md (the spec, then "Addendum 1" at the end, A1.1 to A1.14); docs\plans\2026-12-07-routines-and-cardio.md; the Global Gotchas naming GymPal 24/7 in C:\Users\Kasutaja\Claude_Projects\STACK.md.

Gates and standing rules: as written in the plan (lint, npm test, next build + next start, check-ui-flows at 375 and 1440, /simplify, code-reviewer at Gate 2, ship.mjs for every deploy, tests as the Clerk test user only). Anything outside the addendum is new scope: name it, do not build it.

The owner pasted this prompt to start the build: that is his go on the plan and on its approvals list (migration 0003 on the live database, taking over the side branch, commit and push to master at every gate). Work to the end without stopping for permission. Go.
```
