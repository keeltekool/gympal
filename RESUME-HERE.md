# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 8 Dec 2026 (evening).

## State

- Live: https://gym-app-eight-phi.vercel.app. Repo `keeltekool/gympal`, branch `master`, tree clean after the handoff commit.
- Drag to reorder (Spec update 2) is **finished and live** (ship `0eaf16f`, gate record in `docs/plans/2026-12-07-routine-drag-reorder.md`); the owner tested it on his iPhone: "This works fine."
- His home club's public material is **collected and committed**: `docs/gyms/keila-vesiveski/` (commits `4e43763`, `4bcc7de`, `f651ca4`).
- **New build, not started:** the home club page, 10 exercises, automatic routines and the Vault in two lists. Spec written ("Spec update 3" at the end of `docs/SPEC.md`, U3.1 to U3.12, status complete), plan written (`docs/plans/2026-12-08-club-and-automatic-routines.md`, Phase 1, Phase 2, Finish). No code yet. **Next is Task 1.1.**

## What this project is (30 seconds)

The owner's gym PWA and his showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). START SESSION is the check-in, END SESSION is mandatory, the clock is computed from the saved start; Progress has a month calendar with crossed-out visit days and a membership Summary with cost per visit; Exercises (58 today, 68 after this build), the Vault (saved workouts and routines built by hand, drag to reorder), Settings, Google sign-in. Single user, iPhone home-screen app first, desktop second. English only, nothing weekly, nothing says demo, polish over speed.

## Current state: done and undone

Done (8 Dec 2026, this session):
- Drag to reorder built, gated, shipped, tested by the owner.
- Research and ideation for the next feature: tracker benchmark (Strong, Hevy, Fitbod, JEFIT), 24/7 Fitness and chain apps, the home club in detail.
- `docs/gyms/keila-vesiveski/`: README (every public fact), `equipment.json` (published list, what the photos show with status, the owner's answers), 15 official photos (2400 px), Gymleco reference catalogue (204 products with photos, 300 and 200 series specs), other makers' reference photos.
- Spec update 3 and its build plan.

Undone (the mission): Phase 1 (Tasks 1.1 to 1.3, Gate 1), Phase 2 (Tasks 2.1 to 2.5, Gate 2), Finish. All in the plan file.

## Read next (in this order)

1. `docs/plans/2026-12-08-club-and-automatic-routines.md`: approvals, global constraints, every task, the gates, Finish.
2. `docs/SPEC.md`: "Spec update 3" at the end in full (screens, copy, data, the automatic rule U3.9, the pools U3.10, decision log U3.11, defaults U3.12); then A1.4.3, A1.4.4, A1.5 and Spec update 2 for the Vault and builder as they are.
3. `STACK.md`: commands, the test user, the gotchas.
4. `docs/gyms/keila-vesiveski/README.md` and `equipment.json`: where the club page's facts and photos come from.
5. The code files listed in the plan's "Read first".

## Critical context that must not be lost

**What the owner asked for (8 Dec 2026), in short** (his words in spec U3.11):
- His home gym is **24/7 Fitness Keila Vesiveski**, Tallinna mnt 18, Vesiveski Keskus 2nd floor (the Rimi Super building), 99% of his visits. Not Keila Keskus (Harju tn 2).
- A club page under Settings that narrates the collected material and says the equipment is used for automatic routines.
- 10 new exercises from free-exercise-db for the club's equipment (he accepted "how much you really need"): Hack Squat, Smith Machine Squat, Pull Through, Smith Machine Incline Bench Press, Cable Crossover, Leverage High Row, Straight-Arm Pulldown, Cable Rope Rear-Delt Rows, Pallof Press, Standing Cable Wood Chop. 58 → 68.
- "Create automatically" inside the Vault's NEW ROUTINE builder: 30, 45 or 60 min; 5 min cardio first, then full body from Vesiveski equipment; ROLL AGAIN while creating; then fully editable like any routine.
- The Vault: one view, two lists under the headings **Automatic** and **Manual**, one Default across both. Save to Vault from a session lands under Automatic (his tap is the "button"). Editing keeps the list. The headings are the marking (no badges).
- **Train stays exactly as today**: 30/45/60 are the classic generator ("I would still want those most classic ones"), Custom starts the Vault's Default. The Session screen does not change.

**Settled, do not reopen:**
- His equipment answers: kettlebells YES; seated chest press machine YES; NO leg extension, leg curl, calf raise machine, back-extension bench, dip bars. Those five library exercises (`NOT_AT_CLUB`) stay in the library; automatic routines skip them.
- Dropped for good: weights in any form ("no fucking weight ... I'm not micromanaging"), rest timers, AI weight advice, streaks, badges, charts, a Train split "Automatic | My routine", moving the automatic engine onto Train's 30/45/60, machine-level mapping (the data has equipment types, not models: only Gymleco 343, 326, 334 are confirmed).
- The functional area (sled, ropes, boxes, wall balls) stays out of exercises: timed or distance work.
- No review page for this build (his order: "skip the spec memo step"). `code-reviewer` at Gate 2 (database change, stored user work) and `review.mjs` at the Finish.
- Tier: Gate 1 Feature (a new screen), Gate 2 Full (migration 0004 on the Neon database, stored user work).
- The 5 defaults in spec U3.12 are built as written unless he overrules (random cardio per roll, no preselected length, Automatic above Manual, name `Full body · <length> min`, the club tile after Membership).

**Owner preferences seen this session (strong):**
- Plain language. He did not understand jargon-heavy or dense replies ("What the fuck is this - i just didnt understand"). Short sentences, real words, one idea per line, and a mock of the real screen before any UI decision ("you have to mock ideate with me").
- Don't overdo. Propose only what the data supports ("you dont have the data for that ... dont overdooooo").
- A question from him gets its answer first and alone.
- He does not want the jargon "Addendum": say "the routines and cardio update", "drag to reorder".
- Pasting the continuation prompt is his go on the plan and its approvals (migration 0004 on the Neon database, commits and pushes to `master`). Work to the end without stopping for permission; anything outside Spec update 3 is new scope: name it, do not build it.

**Standing rules of this repo** (details in the plan's "Global constraints" and STACK.md):
- Design system first; `cn()` does not merge classes; `npm test` refuses colour literals, shadows, arbitrary type sizes; no card in a card.
- `router.refresh()` after any change another screen shows; query parameters always carry a value; a sheet opened by a parameter reads it through `useOpenOnce`.
- Tests sign in as the Clerk test user only, never the owner.
- Deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs`.

**Data locations:**
- Club photos for the page: copy from `docs/gyms/keila-vesiveski/photos/` (2400 px) into `public/club/keila-vesiveski/` at 1600 px, JPEG 80, with Next's own `sharp` (resolve it from the repo: `createRequire(join(process.cwd(), 'package.json'))('sharp')`; `require('sharp/package.json')` fails on its exports).
- free-exercise-db: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json`; photos at `.../main/exercises/<source id>/0.jpg` and `1.jpg`.

## Gotchas from this session

- **Playwright role names match as substrings**: `getByRole('button', { name: 'Move Rowing, Stationary' })` also matched "Remove Rowing, Stationary". Use `exact: true` (already in the suite's `grip()`).
- **Real touch in Playwright** needs CDP `Input.dispatchTouchEvent`; the suite's `drag()` helper does it (global STACK.md gotcha).
- **The `journey` flow fails between 00:00 and 00:48 Tallinn time** (its back-dated start lands on yesterday). Run it after 00:48; STACK.md gotcha.
- **dnd-kit's lifted row** keeps Tailwind classes (its CSS layer is prepended, so utilities win): spacing goes on the `<ul>`, never on a sortable `<li>`.
- **Downloads without a timeout hang** on some hosts (Concept2's CDN 404'd, another stalled ship's background job). Scripts that fetch need a timeout.
- **`review.mjs` reads the newest plan by file name**: `2026-12-08-club-and-automatic-routines.md` is the newest, as wanted.
- Suite length: about 6 minutes at 375 and 1440 locally; ship's cap is 10 minutes, so Gate 2 ships with `--no-flows` and runs the whole suite on production right after.

## Pending owner items

- [ ] Overrule any of the five defaults in spec U3.12, if he wants to.
- [ ] Still open from the routines and cardio update: the builder with the system swipe Back and with the keyboard open on the iPhone.
- [ ] From the rebuild, unchanged: the iPhone checks (new icon, Google sign-in from the home-screen app, membership sheet inputs), entering his real membership, the confirm step before Delete in the Vault. Do not re-ask these.

## The continuation prompt (paste into the fresh window)

```
Build the home club page and automatic routines in GymPal 24/7. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.

Mission: docs/plans/2026-12-08-club-and-automatic-routines.md from Task 1.1 to the Finish. Phase 1: the 10 exercises (58 → 68) and the "Your club" page under Settings (Keila Vesiveski, copy and photos exactly as spec U3.4), Gate 1. Phase 2: migration 0004 (the Vault's origin column), the automatic routine (src/lib/automatic.ts, rules U3.9 and U3.10), "Create automatically" and ROLL AGAIN in the routine builder, the Vault in two lists (Automatic, Manual), Gate 2. Then the Finish (review.mjs, Lighthouse, wrap-up). Train and the Session screen do not change. Tick tasks in the plan file and write each gate record under it.

Sources: C:\Users\Kasutaja\Claude_Projects\gym-app\docs\SPEC.md ("Spec update 3" at the end, U3.1 to U3.12); C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-08-club-and-automatic-routines.md; C:\Users\Kasutaja\Claude_Projects\gym-app\STACK.md; C:\Users\Kasutaja\Claude_Projects\gym-app\docs\gyms\keila-vesiveski\.

Gates and standing rules: as written in the plan (Gate 1 tier Feature, Gate 2 tier Full with a code-reviewer pass; lint, npm test, next build + next start, the flows at 375 and 1440 plus 768 and 1920 where the plan says; tests as the Clerk test user only). Anything outside Spec update 3 is new scope: name it, do not build it.

The owner pasted this prompt: that is his go on the plan and its approvals (migration 0004 on the Neon database, commits and pushes to master). Work to the end without stopping for permission. Go.
```
