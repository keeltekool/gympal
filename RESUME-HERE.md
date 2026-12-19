# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 19 Dec 2026.

## State
https://gym-app-eight-phi.vercel.app · repo `keeltekool/gympal` (public), branch `master` · production still `5c2c417` (Spec update 5) · docs commit `77fedfe` + this handoff · tree clean · no code changed yet for Spec update 6 · stopped at: spec complete, mock approved, plan approved ("go"); Phase 1 not started.

## What this project is (30 seconds)
The owner's gym PWA in the 24/7 Fitness look (navy, red, Lato). Train → START SESSION is the check-in, END SESSION is mandatory, Progress shows visits and membership use, the Vault holds routines (Automatic and Manual), Settings holds sets, membership and gym. Clerk (Google) + Neon under row-level security. He uses it at every gym visit, mostly at Keila Vesiveski, mostly through **Custom** (his default Vault routine) on Train.

## Current state: done / undone
**Done (19 Dec 2026, this window, docs only):**
- Spec `docs/specs/kettlebell-and-focus.md`: SPEC complete (grilled, decisions D1 to D13 with the owner's words).
- Mock v1 `docs/design/focus-and-kettlebell-v1.html` approved ("I approve everything"), artifact https://claude.ai/code/artifact/6e98f726-e9b6-4ad9-8e4d-7c4349106ab6.
- Review page `docs/specs/kettlebell-and-focus-review.html` confirmed (defaults), artifact https://claude.ai/code/artifact/dc00fc70-917a-45ba-8723-ab72e9444c6e.
- Plan `docs/plans/2026-12-19-focus-and-kettlebell.md` approved ("go"), every pre-flight approval given ("YES to allll").

**Undone:** Phases 1 to 4 of the plan, all tasks unticked. Next: Phase 1, Task 1.1 (`Segmented fit` in the design system).

## Read next (in this order)
1. `docs/plans/2026-12-19-focus-and-kettlebell.md`: the tasks, gates, pre-flight approvals and global constraints. Tick tasks as they land.
2. `docs/specs/kettlebell-and-focus.md`: the why, every rule (§5), the 78 exercises' patterns (§5.2, §5.3), orders and pools (§5.4), decisions (§12).
3. `docs/design/focus-and-kettlebell-v1.html`: the approved screens (open in a browser); the build matches these renders at 375 and 1440.
4. `DESIGN.md` (2.2.0): binding UI rules; `STACK.md`: commands, exercises section, gyms.
5. Code the plan touches: `src/lib/exercises.ts`, `src/lib/automatic.ts`, `src/lib/workout-generator.ts`, `src/lib/sessions.ts`, `src/components/train/TrainScreen.tsx`, `src/components/vault/RoutineBuilder.tsx`, `src/components/exercises/ExerciseList.tsx`, `src/components/ui/Segmented.tsx`, `scripts/check-ui-flows.mjs`.

## Critical context that must not be lost
- **The model (settled):** every exercise has one movement pattern; the tab is the equipment (kettlebells → Kettlebell tab), the pattern is what it trains. One generator builds Train START, Shuffle, Vault Automatic and ROLL AGAIN from a focus = which tabs + a pattern order. Focuses: Full body, Upper, Lower, Kettlebell (Kettlebell is full body with kettlebells only). Kettlebell exercises also fill Full body, Upper and Lower slots by pattern ("would be possible to mix in kettlebell to these other routines as well"); combination moves only in Kettlebell.
- **Compound only** in every generated workout, no arms slot (owner: "i prefer not those isolated baby exercises"). Isolation exercises stay in the library for hand-built routines.
- **Every focus opens with 5 min of cardio** (the Vault's rule today). Custom stays untouched: it starts the default routine as saved; the focus row disappears on Custom.
- **Train opens on the last start** (Custom, or the length and focus of the last generated session); Settings' Default length tile goes (owner did not understand what it did; it never covered Custom).
- **Merging the generators replaces the owner's 8 Dec rule** "keep the classic Train generator" (spec tenets 13, 17). He accepted it knowingly with a before/after table ("ok"). Train's 30/45/60 now give cardio + Settings' sets × 12 from the whole library.
- **Kettlebell list (14):** Two-Arm Kettlebell Swings (own entry, uses the One-Arm swing photos, owner's order), One-Arm Kettlebell Swings, Kettlebell One-Legged Deadlift, Goblet Squat, Front Squats With Two Kettlebells, Two-Arm Kettlebell Military Press, One-Arm Kettlebell Push Press, One-Arm Kettlebell Row, Alternating Renegade Row, Kettlebell Turkish Get-Up (Lunge style), One-Arm Kettlebell Clean, One-Arm Kettlebell Snatch, Kettlebell Thruster, Two-Arm Kettlebell Clean and Press (own entry; photos = Two-Arm Kettlebell Clean 0.jpg + Two-Arm Kettlebell Military Press 1.jpg). Picked from a 10-source tally (spec §1).
- **Design calls approved:** phone tabs without counts (desktop keeps them); the builder's focus row uses a new `Segmented fit` (cells sized to labels), added to the system first (DESIGN.md 2.3.0, `/system` specimen, baseline); Train's two rows keep equal cells; builder heading `Focus` above `Length`.
- **Pre-flight approvals (all yes):** migrations 0009 (add `workout_sessions.focus`) and 0010 (drop `workout_exercises.movement_pattern`, `tier`, `accounts.default_duration`) on production after a Neon branch run, owner counts before/after must match; deploy at every gate with `ship.mjs`; `code-reviewer` at Gate 2 and `review.mjs` at the Finish; the test account's sessions on production (never the owner's); design system change and Livery re-push; `docs/SPEC.md` tenets replaced at the Finish.
- **Tier:** Full for the remaining work (sessions and schema are shared mechanisms).
- **How the owner wants to be talked to here:** plain explanations grounded in how the app works today (he challenged answers that didn't match the real app); settle every open question in one list before writing a plan or the next artifact; never say "one thing open" and then bring more.

## Gotchas from this session
- A git worktree with a junctioned `node_modules` fails `next build` (Turbopack: "Could not find the Next.js package"): run `npm ci` in the worktree.
- Five tabs with counts overflow a 375 phone ("Kettlebell 14" past the edge); "Kettlebell" overflows an equal quarter of the builder's tile. Hence `fit` and phone tabs without counts.
- Screenshots of the builder overlay show the back arrow's red focus ring; blur the active element before capturing a mock render.
- `exercises-db.json` (root) holds image paths relative (`Name/0.jpg`); the app catalog stores full raw URLs (`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/...`). Copy entries with full URLs; photos go to `public/exercises/<Folder>/` (STACK.md "Adding one").
- Wikimedia's two-hand swing photos (Taco Fleur) were viewed and rejected: blue arrows, shirtless, sea backdrop.
- `scripts/check-ui-flows.mjs` imports `PLACE_OF` (line 16) and asserts "only the 36" (line 678) and pattern/tier storage (lines 324-670, 1322, 1505): Phases 2 and 4 rewrite those steps (plan Tasks 2.1, 4.1).
- Earlier gotchas (neonctl hangs on a lapsed login, Clerk navigation after setActive, Vercel prod env vars are secrets, the suite under load makes Claude in Chrome time out): STACK.md and memory.

## Pending owner items
- [ ] His iPhone checks from Spec update 5 and before (memory `project_gym_app.md` NEXT 1 and 2), still open; not part of this build.
- [ ] After each gate: try the slice on the phone (Gate 1: Exercises → Kettlebell; Gate 2: Train → Kettlebell → START SESSION; Gate 3: Vault → NEW ROUTINE → Kettlebell).

## The continuation prompt (paste into the fresh window)
```
Continue the GymPal build (Spec update 6: focus and kettlebell). Read
C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled
decisions are settled, do not re-ask them.
Mission: build Phase 1 of C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-19-focus-and-kettlebell.md
(Task 1.1 Segmented fit in the design system, 1.2 the 12 exercises and photos, 1.3 one classification
with derived tabs), then Gate 1 and ship; continue phase by phase through Phase 4 and the Finish.
Sources: docs/specs/kettlebell-and-focus.md (spec, complete), docs/design/focus-and-kettlebell-v1.html
(approved mock: the target renders at 375 and 1440), DESIGN.md, STACK.md.
Gates and rules: each gate as written in the plan (lint, next build + next start, the named flows at 375
and 1440 in scripts/check-ui-flows.mjs, /design-audit against mock v1, /simplify, code-reviewer at Gate 2,
ship.mjs). Every pre-flight approval is already given (plan header): migrations on a Neon branch first,
owner counts before/after, then production. Tier: Full. Tick tasks in the plan as they land. Go.
```
