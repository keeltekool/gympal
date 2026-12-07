# GymPal 24/7, Addendum 1: Build Plan

**Status: written 7 Dec 2026; build started 7 Dec 2026 (Phase 1).** Tick tasks here as they land; each gate gets a record under it.

**Goal:** 22 more exercises in the library (19 strength, 3 cardio), routines the owner builds by hand with a running time total, one default routine started by Custom on Train, and Sets per exercise in Settings.
**Spec:** `docs/SPEC.md`, "Addendum 1 (7 Dec 2026)", sections A1.1 to A1.14, on top of the spec above it. The owner asked for no review page; his words are in A1.13, the four defaults he did not state outright in A1.12.
**Stack (lockfile):** next 16.5.0, react 19.2.3, @clerk/nextjs 7.9.20, drizzle-orm 0.45.4 + @neondatabase/serverless 1.0.2 (neon-http), tailwindcss 4.2.1, lucide-react 0.577.0, typescript 5.9.3, Playwright 1.61.1 (from `~/.claude/scripts/node_modules`). No new packages.

## Read first (a fresh window has no other context)

1. `STACK.md` (commands, test user, gotchas).
2. `docs/SPEC.md`: §2, §4, §5, §11, Appendix E, then Addendum 1 in full.
3. This plan.
4. The code each task names, before editing it.

## Approvals

The owner's go on this plan covers all of these; work to the end without stopping for permission.
1. Migration `0003` on the live Neon database `gympal` (adds columns, relaxes four NOT NULLs; every existing row stays valid). Apply it before the Phase 2 deploy: the code live at that moment runs unchanged on the new schema.
2. Taking over branch `phase-1-library-wip` (commit `b41214d`) as the start of Phase 1.
3. Commit and push to `master` at every gate; Vercel deploys production; no stop between phases.
4. Tests sign in as the Clerk test user only and delete its rows at the start and end.

Ask only for new scope. Anything in A1.11 stays out.

## Global constraints

- Tenets A1.2: every existing screen keeps its shape and gains at most one control; the generator, its 36 exercises, its sets × reps and its rotation are not touched; a new exercise's row and detail cannot be told from an old one's.
- Names as the source writes them: `Rowing, Stationary`, `Running, Treadmill`, `Bicycling, Stationary`, `Pullups`, `Chin-Up` and so on (table A1.14).
- Counts: 58 exercises; tabs `Upper 31 | Lower 18 | Core 6 | Cardio 3`.
- Time rule: a set is 2 minutes; cardio is its own minutes; cardio minutes are 5, 10, 15, 20, 25, 30, 35, 40, 45, added at 10; a built routine's strength exercise is `default_sets` × 12; `default_sets` is 1, 2 or 3, default 3.
- Routine limits: 1 to 20 exercises, each once, name 1 to 80 characters, total at most 180 minutes.
- Default workout: `default_vault_id` if it is the user's, else the oldest Vault workout, else none.
- Copy: exactly as in A1.4 and A1.12. Labels in sentence case in code, shown in capitals by `Button`. English only. Nothing weekly. Nothing says demo.
- Design system: tokens in `src/app/tokens.css`, components in `src/components/ui` first, then the screen. `cn()` joins without merging: one class per property. `npm test` refuses colour literals, shadows, arbitrary type sizes. No card in a card.
- New UI (the builder): `impeccable` `reference/craft-floor.md` principles only, none of its process (CLAUDE.md §4). Build at 375 first, then a real desktop composition.
- Two root layouts, `app/(main)` and `app/(auth)`; no Clerk components in `(main)`; no new top-level route is needed.
- After any change another screen shows: `router.refresh()`. Query parameters always carry a value (`/vault?open=new`).
- Every statement filters on the signed-in Clerk user id; ids from the phone are never trusted alone. Multi-statement writes go in one `db.batch`; Vault writes sit behind the per-user advisory lock already used in `vault.ts`.
- Schema changes are plain SQL in `drizzle/migrations/`, applied by `node scripts/migrate.mjs`; `src/db/schema.ts` mirrors the database. Never `drizzle-kit push`.
- Every bug fix gets a suite step run red on the old build first. New behaviour gets a step, no red run.
- Context7 at the lockfile version before touching a library API not already used in the repo.
- Review: CLAUDE.md defaults (`code-reviewer` on Opus 5.5 where a gate names it; `review.mjs` at the Finish). The Fable 5.2 order of 6 Dec was for that build only.
- Verify: `npm run lint`, `npm test`, `npx next build && npx next start -p 3000`, `node scripts/check-ui-flows.mjs http://localhost:3000`; deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs [--flows a,b] <routes>`.

## Phase 1: the 22 exercises in the library

Owner sees: Exercises with four tabs and 58 exercises; every new one opens with its two photos and its steps, looking exactly like the old ones; the three cardio machines in their own tab.

- [x] **Task 1.1: take over the started work** (7 Dec: squash-merged; every hunk read against A1.4.1, A1.4.2, A1.7, A1.14; the 22 entries match table A1.14, the 36 old entries are byte-for-byte unchanged; `tsc` clean, 58 photo folders, both catalogs identical)
  - `git switch master && git merge --squash phase-1-library-wip` (do not commit yet). The branch was typechecked only, never built or tested; treat it as a draft and read every hunk against A1.4.1, A1.4.2, A1.7 and A1.14.
  - What it holds: `exercise-catalog.json` and `src/lib/exercise-catalog.json` (identical, 58 entries sorted by name, the fields `name, level, mechanic, equipment, primaryMuscles, secondaryMuscles, instructions, images`; `Hyperextensions (Back Extensions)` with equipment `hyperextension bench`; cardio entries have `mechanic: null`); 22 new folders under `public/exercises/` with `0.jpg` and `1.jpg` at source size; `src/lib/exercises.ts` (`Group`, `Exercise` with `group`, `PatternExercise` with `movementPattern` and `tier`, `patternExercises`, `exercises`, `getExercisesByPattern`, `getExerciseByName`, `getPatternExercise`, the `libraryOnly` list in A1.14's order); `workout-generator.ts`, `vault.ts`, `active-session.ts` on the pattern-only lookups; `ExercisesScreen.tsx` with four one-word tabs listing by `group`; `exercise-detail.tsx` hiding Effort guidance when `group === 'cardio'`.
  - Interfaces produced: `exercises: Exercise[]` (58, the 36 first in tier order, then the 22), `patternExercises: PatternExercise[]` (36), `getPatternExercise(name): PatternExercise | undefined`.
  - Done when: `npx tsc --noEmit` is clean; `ls public/exercises | wc -l` prints 58; both catalog files are byte-identical.

- [x] **Task 1.2: suite steps for the library** (7 Dec: plus a step that the four tabs fit one row without clipping, and the two new details draw both photos, not only show them)
  - Files: `scripts/check-ui-flows.mjs` (`exercises`, `api`, `desktop` flows).
  - `exercises`: count line `58 exercises in the library`; the four tabs with their counts and first three names (`Upper` 31: Barbell Bench Press - Medium Grip, Barbell Shoulder Press, Bent Over Barbell Row; `Lower` 18: Barbell Squat, Barbell Deadlift, Romanian Deadlift; `Core` 6: Plank, Russian Twist, Mountain Climbers; `Cardio` 3: Rowing, Stationary; Running, Treadmill; Bicycling, Stationary); the last name of Upper is `Standing Dumbbell Triceps Extension`; the row `Rowing, Stationary Machine`; `Barbell Curl` opens with both photos, numbered steps and Effort guidance; `Rowing, Stationary` opens with both photos and steps and no Effort guidance; for every row of every tab the two photo files (path read from the row's image) answer 200 with `image/jpeg`. The existing Plank steps move to the Core tab.
  - `api`: across starts at 30, 45 and 60 and one shuffle each, no row carries one of the 22 new names (tenet 13); a Vault save holding only `Barbell Curl` answers 400 (until Phase 2, nothing outside the 36 can enter a session).
  - `desktop`: Exercises is still a three-column grid; the four tabs sit in the header row.
  - Done when: these steps pass at 375 and 1440 on a local `next start`.

**Gate 1:** `npm run lint`, `npm test`, `next build` + `next start`; every flow at 375 and 1440 locally (`exercises.ts` feeds Session and Vault), plus `--width 768` and `--width 1920` for the tab row; look at the four tabs and one new detail at 375 and 1440; `/simplify` on the diff; no `code-reviewer` (no stored data, no login, no money). Ship: `ship.mjs /exercises /train /vault` with every flow. Owner sees: the library above.

**Gate 1 record (7 Dec 2026, closed).** Lint clean; `npm test` 19/19 and the design check clean; `next build` + `next start`: every flow 473 passed, 0 failed at 375 and 1440; `exercises`, `desktop`, `api` at 375 (81/0), 768 (81/0), 1440 (100/0), 1920 (100/0). Looked at: the four tabs at 375, 768, 1440, 1920 (one row, nothing clipped), Barbell Curl and Rowing, Stationary details at 375 and 1440 (both photos, steps; no Effort guidance on rowing). `/simplify` (four reviewers): applied: photo checks in parallel, `sheetClosed`, `group` required on the detail data, `PatternExercise` unaliased in the generator, the `TIER_ORDER` comment, the unread `mechanic` field dropped from `Exercise`; skipped: `libraryOnly` as a record (the flat list mirrors table A1.14), `entry()` returning one item, folding Plank into the detail loop. Commit `cc8cead`; ship PASS: deployment `dpl_BR9WfLGP25qZresRDrxppgUkraTi`, verify-deploy PASS on `/exercises /train /vault` at 375 and 1440, every flow 473/0 on production.

## Phase 2: routines in the Vault

Owner sees: NEW ROUTINE and the builder with a total that grows as he adds exercises; minutes on cardio; the default mark and MAKE DEFAULT; EDIT; Sets per exercise in Settings; USE THIS WORKOUT starting a session whose rowing row reads `15 min`.

- [x] **Task 2.1: migration 0003** (7 Dec: `applied 0003_routines.sql` on the live database, columns and checks read back; production on Phase 1 code passed `api,session,vault` 139/0)
  - Files: `drizzle/migrations/0003_routines.sql`, `src/db/schema.ts`.
  - SQL: `user_settings` + `default_sets integer NOT NULL DEFAULT 3 CHECK (default_sets BETWEEN 1 AND 3)`, + `default_vault_id uuid`; `vault_workouts` + `custom boolean NOT NULL DEFAULT false`; `workout_exercises` + `minutes integer CHECK (minutes BETWEEN 5 AND 45)`, `sets`, `reps`, `movement_pattern`, `tier` `DROP NOT NULL`, + `CHECK ((minutes IS NULL AND sets IS NOT NULL AND reps IS NOT NULL) OR (minutes IS NOT NULL AND sets IS NULL AND reps IS NULL))`.
  - Done when: `node scripts/migrate.mjs` prints `applied 0003_routines.sql`; production (still on Phase 1 code) passes `check-ui-flows.mjs <production> --only api,session,vault`.

- [x] **Task 2.2: the time rule** (7 Dec: `npm test` 23/23)
  - Files: create `src/lib/routine.ts`, `src/lib/routine.test.ts`. Pure, no imports from `exercises.ts` (the unit runner cannot load its JSON import).
  - Interfaces: `MIN_PER_SET = 2`, `ROUTINE_REPS = 12`, `CARDIO_MINUTES` (5 … 45), `CARDIO_DEFAULT = 10`, `SETS_OPTIONS = [1, 2, 3]`, `MAX_EXERCISES = 20`, `MAX_NAME = 80`, `MAX_TOTAL = 180`; `type Row = { name: string } & ({ sets: number; reps: number } | { minutes: number })`; `isCardioMinutes(v)`, `isSets(v)`; `rowMinutes(row)`, `totalMinutes(rows)`; `rowLabel(row)` → `15 min` or `3 × 12`; `defaultId(oldestFirstIds: string[], chosen: string | null): string | null`.
  - Proof (unit, logic no flow isolates): rowing 15 + four exercises at 3 sets = 39, at 2 sets = 31; 12 is not a cardio step; `defaultId` returns the chosen id when listed, the oldest when it is stale or null, null for an empty Vault.
  - Done when: `npm test` passes with the new file.

- [x] **Task 2.3: Vault and settings on the server**
  - Files: `src/lib/vault.ts`, `src/app/api/vault/route.ts`, `src/lib/settings.ts`, `src/app/api/settings/route.ts`.
  - Interfaces: `type VaultWorkout = { id: string; name: string; custom: boolean; isDefault: boolean; minutes: number; exercises: Row[] }`; `listVault(userId)` (newest first; settings read in the same round trip); `getVaultWorkout(userId, id)`; `getDefaultWorkout(userId): Promise<VaultWorkout | null>`; `buildRoutine(userId, input)` and `editRoutine(userId, id, input)` (null for input that breaks a limit, `undefined` from `editRoutine` when the id is not the user's); `saveToVault(userId, input)` (a snapshot, `custom = false`, length 5 to 180); `deleteFromVault` unchanged. `Settings` gains `defaultSets: 1 | 2 | 3` and `defaultVaultId: string | null`; `SettingsChange` gains `{ defaultSets }` and `{ defaultVaultId }`.
  - Reading a stored row: the name must be in the catalog (`getExerciseByName`), else the row is dropped; a cardio exercise takes its stored minutes when they are a step, else 10; a strength exercise takes `default_sets` × 12 when the workout is `custom`, else its stored sets × reps (1 to 10, 1 to 50, fallback 3 × 12, as today). `minutes` of a workout: the computed total when `custom`, else the stored `duration`.
  - Save to Vault dedupe: among the user's workouts with that name, one whose rows read exactly like the incoming rows is returned instead of inserting (compare in code, behind the advisory lock).
  - Routes: `POST /api/vault` with `custom: true` builds, otherwise saves a snapshot; `PUT /api/vault` edits (404 not the user's, 400 invalid); `PUT /api/settings` accepts `{ defaultSets }` or `{ defaultVaultId }` (404 when that workout is not the user's), still one kind of change per request.
  - Proof (`api` flow, real calls as the test user): build `Row and legs` (rowing 15 + four strength) → GET lists it with `minutes: 39`, `isDefault: true`, strength rows `3 × 12`; `defaultSets: 2` → `minutes: 31`, rows `2 × 12`; a second routine is not the default; `defaultVaultId` moves the default; deleting the default hands it to the oldest; edit changes name, list and minutes; 400 for 21 exercises, a repeated exercise, minutes 12, a total over 180, an empty name, an unknown exercise only; 404 for another user's id on PUT and on `defaultVaultId`; a snapshot saved twice is one row; a hand-inserted workout with unknown names lists no exercises and starts nothing. The Phase 1 step "a Vault save holding only Barbell Curl answers 400" flips to 200.
  - Done when: those steps pass on a local `next start`.

- [x] **Task 2.4: sessions that hold cardio and new exercises**
  - Files: `src/lib/sessions.ts`, `src/lib/workout-generator.ts`, `src/lib/active-session.ts`, `src/lib/visits.ts` (`DaySession` rows), `src/app/api/session/[id]/exercise/[exerciseId]/route.ts` if its validation names a pattern.
  - Interfaces: `SessionExercise` becomes `{ id, exerciseName, movementPattern: string | null, tier: string | null, sets: number | null, reps: number | null, minutes: number | null, orderIndex, completed }`; a start from the Vault copies the workout's rows as read in 2.3 and sets `duration` to its `minutes`; `swapCandidates(currentName: string, sessionNames: string[]): Exercise[]` and `pickSwapExercise(currentName, sessionNames)` (the pattern parameter goes): one of the 36 → the same pattern among the 36; cardio → the other cardio exercises; any other → library exercises with the same `primaryMuscles[0]`, cardio excluded; never the current one or one in the session. A swap rewrites name, pattern and tier and leaves sets × reps or minutes as they are. `DaySession.exercises` rows gain `minutes`.
  - Proof (`api` flow): a session started from `Row and legs` has `duration: 39`, title `Row and legs`, a rowing row `{ minutes: 15, sets: null }` and strength rows `3 × 12`; a swap of rowing to `Bicycling, Stationary` keeps 15 minutes; a swap of `Barbell Curl` to `Hammer Curls` is accepted and to `Barbell Squat` is 400; in a generated session a swap to `Pullups` is 400; changing Sets per exercise while the session runs leaves its rows; the day read lists the rowing row with its minutes; a 180-minute routine session inserted 4 hours back closes at 180 minutes.
  - Done when: those steps pass, and the existing `api`, `session` and `resilience` flows still pass.

- [x] **Task 2.5: cardio rows on Session and the Day sheet**
  - Files: `src/components/session/ExerciseCard.tsx`, `src/components/session/SessionScreen.tsx` (`canSwap`, `swap`, the Save to Vault payload with `minutes` rows), `src/components/progress/DaySheet.tsx`.
  - Behaviour: a row's second line reads `rowLabel` then the equipment (`15 min · machine`, `3 × 12 · barbell`); the exercise detail opened from a cardio row shows no `Sets × reps` fact and no Effort guidance; a copy of a running session kept on the phone from before this deploy has rows without `minutes`: treat a missing value as none. The Day sheet shows `15 min` for a cardio row.
  - Proof (`session` and `progress` flows): start `Row and legs` from the Vault → the clock reads `39:00`, the rowing row reads `15 min · machine`; the dice on rowing gives a cardio exercise still at 15 min; tick all → the End sheet; after END the Day sheet lists rowing with `15 min`.
  - Done when: those steps pass at 375.

- [x] **Task 2.6: Sets per exercise in Settings**
  - Files: `src/components/settings/SettingsScreen.tsx`.
  - Behaviour: a tile "Sets per exercise" under Default length, `Segmented` with `1 | 2 | 3`, saved on tap exactly like Default length ("Saved", revert and "Couldn't save. Check your connection." on failure, `router.refresh()`). Share the saving logic with Default length instead of copying it.
  - Proof (`settings` flow): pick `2` → "Saved" → reload shows `2`; offline pick goes back and shows the error line; the Vault's total for `Row and legs` reads 31 min after Back.
  - Done when: those steps pass at 375.

- [x] **Task 2.7: the Vault screen**
  - Design: `impeccable` craft floor.
  - Files: `src/app/(main)/(app)/vault/page.tsx` (reads `?open=new`, passes `defaultSets`), `src/components/vault/VaultScreen.tsx`.
  - Behaviour per A1.4.3: NEW ROUTINE beside the title; the meta line `Default · 39 min · 5 exercises` on the default; open row lines with `rowLabel`; USE THIS WORKOUT; under it EDIT, MAKE DEFAULT (not on the default), Delete; the empty state "No routines yet. Build one, or save a session with Save to Vault." with NEW ROUTINE; desktop keeps the list left and the picked workout right.
  - Proof (`vault` flow): the empty state; after a build the row and its `Default · ` line; a second routine opened → MAKE DEFAULT moves the mark and survives a reload; offline MAKE DEFAULT shows the error line and leaves the mark; Delete on the default hands the mark to the oldest; `/vault?open=new` opens the builder.
  - Done when: those steps pass at 375.

- [x] **Task 2.8: the routine builder**
  - Design: `impeccable` craft floor; the dialog follows `src/components/exercise-detail.tsx` (native modal dialog, `useBackdropClose`, full screen on the phone, centred from `lg`).
  - Files: create `src/components/vault/RoutineBuilder.tsx`; create `src/components/exercises/ExerciseList.tsx` (the four tabs and the rows, taken out of `ExercisesScreen.tsx`, with an optional marked set and a row action) and use it in both; `VaultScreen.tsx` mounts the builder.
  - Interfaces: `RoutineBuilder({ workout?: VaultWorkout, defaultSets, onClose, onSaved })`; `ExerciseList({ onPick, marked? })`.
  - Behaviour per A1.4.4: the routine view (Back, title, Name, rows with ✕, the native `<select>` of nine minute steps on a cardio row, `3 × 12 · barbell` on a strength row, ADD EXERCISES, the bottom bar with the total and SAVE), the Add exercises view (tap adds at the end, a second tap removes, tick mark on added rows, the same total, DONE), every rule and state listed there, the discard confirm inside the dialog, and the desktop composition with both views side by side.
  - Proof (new `routines` flow, the journey of A1.3): the total reads `0 min · 0 exercises`, then `10 min · 1 exercise` after rowing, `16 min · 2 exercises` after Barbell Squat, `34 min · 5 exercises` after the fifth, `39 min · 5 exercises` with rowing at 15; SAVE without a name shows "Give it a name."; SAVE lists it in the Vault; EDIT → rowing to 20, one removed, one added → the list and total follow after a reload; Back with changes asks "Discard this routine?" and Keep editing keeps them; SAVE offline shows the error line and keeps the builder; a 21st exercise cannot be added; a total over 180 shows "Keep it under 3 hours." and disables SAVE. `desktop` flow: at 1440 the routine sits left of the library and no ADD EXERCISES button exists.
  - Done when: the `routines` flow passes at 375 and its `desktop` steps at 1440.

**Deviations in Phase 2 (7 Dec, from `/simplify`):** `defaultId(newestFirstIds, chosen)` takes the Vault in the order it is listed (the oldest is the last), so no caller reverses it; `buildRoutine` and `editRoutine` are one `writeRoutine(userId, input, id?)` (same return contract: null for a broken limit, undefined for an id that is not the user's); `routine.ts` gains `Item` and `toRows(items, sets)`, the one rule the builder's total and the server's share, and the builder sends its items as stored; `readVault(userId)` returns the list with the sets it was read with (the Vault page reads settings once); `isMine(userId, id)` checks `defaultVaultId`; Vault rows carry `{ name, sets, reps }` or `{ name, minutes }` without pattern and tier (a session row takes them from `patternOf(name)`); `Button` gains size `sm` (the same 44 px height, less side room) for EDIT, MAKE DEFAULT and Delete in one row at 375.

**Gate 2:** lint, `npm test`, `next build` + `next start`; every flow at 375 and 1440 locally, `--width 768` and `--width 1920` (new layouts); look at the Vault, the builder's two views, a routine session and Settings at 375, 1440 and 1920; `/simplify` on the diff; `code-reviewer` (Opus 5.5) on the phase's diff: a schema change and stored user work. Tier full: `ship.mjs` with every flow on `/vault /settings /train /exercises /progress`. Owner sees: he builds a routine on his phone, makes it the default and starts it from the Vault.

**Gate 2 record (7 Dec 2026, closed).** Migration 0003 applied first (Task 2.1 record). Lint clean; `npm test` 23/23, design check clean; `next build` + `next start`: every flow at 375 and 1440 585/3 on the first full run (the three: `summary` at 1440, passed alone, see below), then the touched flows after each change; `vault, routines, settings, session, desktop, summary` at 768 (128/0) and 1920 (147/0). Looked at: the builder's two views at 375 and 768, the desktop builder at 1440 and 1920 (routine left, library right), the Vault at 375 (EDIT, MAKE DEFAULT, Delete in one row) and 1440, a routine session at 375 (`39:00`, `15 min · Machine`, the calves' dice dimmed: nothing else trains calves), Settings at 1440 (Sets per exercise beside Default length). `/simplify` (four reviewers): applied `patternOf`, `toRows`/`Item`, `readRows(stored, sets | null)`, `writeRoutine`, `isMine`, `readVault`, `defaultId` newest first, the builder's buttons, `isCardio` in the detail, two suite helpers (the deviations paragraph above); skipped: a shared full-screen dialog (the builder's cancel and disabled header differ), a session amount union type, un-exporting the plan's interfaces, dropping `custom` and `getDefaultWorkout` (Phase 3 uses it). `code-reviewer` (Opus 5.5) on `cc8cead..5a8af31`: no Critical; Important I1 (a routine read past 180 min after Sets per exercise goes up started a session the forgotten-End rule closed in the future) fixed: a session from the Vault runs at most 180 min; Minor m1 (Save to Vault of a 2-min routine's own session answered 400) fixed; m3 (`defaultVaultId` not an id → 400) fixed; m4 (MAKE DEFAULT hid a default chosen elsewhere after a refresh) fixed; m5 NEW ROUTINE is the brand button on an empty Vault; m6 a step starts a routine after Sets changed (31 min, 2 × 12). Each bug fix has a suite step run red on `5a8af31` first (5 red: 404, `started: 237`, `actual_duration: 14220`, `status: 400`, the mark on the wrong row), green after (`api, vault, session, routines` 248/0). Not fixed, for the owner: m2, the builder shows "Couldn't save. Check your connection." also for a routine deleted on another device (404) or a total pushed past 180 by Sets changed elsewhere (400); telling them apart needs new copy (suggestion, not built). Unverified by the reviewer and still open: the iPhone's own swipe Back on the builder (same pattern as the exercise detail; Android's Back and Escape ask first). Ship 1 (`b68174a`, `dpl_WHkA6MK88mEUdzZsVuVoWcf4g5x4`): verify-deploy PASS, flows 586/2, two `vault` steps at 1440; three solo reruns 24/0 and a full production run 599/0; cause from Vercel's request log (18:58 UTC): a reload one second after the suite went back online met a session token that lapsed while offline, Clerk's handshake redirected three times (`GET /vault 307` ×3) and landed on `/sign-in`, then the suite's call got a 401. Not an app defect (a phone's Clerk renews on reconnecting; the app's calls refresh on 401): the suite now renews the token on reconnecting (`backOnline`), the auth-lapse step keeps proving the app recovers alone. The `summary` 1440 failure of the first local run (an added visit not shown) did not recur in four full runs since; its step now reports whether ADD VISIT closed its sheet. Ship 2 (`e55b4b7`): SHIP PASS, deployment `dpl_6CPV3tQyiKDdjPQfqQmb7EVz9Nrs`, verify-deploy PASS on `/vault /settings /train /exercises /progress` at 375 and 1440, every flow 599/0 on production.

## Phase 3: Custom on Train, and the Finish

Owner sees: `30 min | 45 min | 60 min | Custom` on Train; Custom names his default routine and START SESSION runs it.

- [x] **Task 3.1: Custom on Train** (7 Dec: `train` 375 and 1440 plus the `desktop` step for the line in the start panel; BUILD A ROUTINE is a link with `buttonClass`, it navigates)
  - Files: `src/app/(main)/(app)/train/page.tsx` (adds `getDefaultWorkout`), `src/components/train/TrainScreen.tsx`.
  - Interfaces: `TrainScreen` gains `custom: { id: string; name: string; minutes: number } | null`; the picker's value is `Duration | 'custom'`.
  - Behaviour per A1.4.5: the fourth choice; the line `Row and legs · 39 min` under the picker only while Custom is picked; START SESSION posts `{ vaultId }`; with an empty Vault the line reads "No routine yet." and the button reads BUILD A ROUTINE and goes to `/vault?open=new`; a 404 on start shows "Couldn't start. Check your connection." and reads the page again. Settings' default length keeps its three choices.
  - Proof (`train` flow): four choices fit one row at 375; Custom shows the default's name and total; START opens Session titled `Row and legs` at `39:00`; after MAKE DEFAULT on another routine and Back, the line names that one; empty Vault → BUILD A ROUTINE opens the builder; a default deleted behind the page → the error line, then "No routine yet.".
  - Done when: those steps pass at 375.

- [ ] **Task 3.2: the journey and the documents**
  - Files: `scripts/check-ui-flows.mjs` (`journey` gains: build a routine, make it default, train it through Custom, the Day sheet), `STACK.md` (58 exercises and where they come from, how an exercise is added, migration 0003, the `routines` flow), `docs/SPEC.md` only where a deviation changed it.
  - Done when: `journey` passes headed at 375 and 1440 on production.

**Gate 3 and Finish:** lint, `npm test`, build; every flow at 375 and 1440, `--width 768` and `--width 1920`; `/simplify`; one headed journey from an empty test account at 375 and 1440; `node ~/.claude/scripts/review.mjs` with a response to every finding; `ship.mjs` (tier full, every flow, all six routes); Lighthouse signed in on `/train /progress /exercises /vault /settings`; global `STACK.md` and the memory note through `stack-sync`; `/wrap-up`; delete branch `phase-1-library-wip`.

## Review focus

1. A phone that still holds a running session from before the deploy (rows without `minutes`) opens it without an error. Covered by a `resilience` step that writes such a copy to localStorage before loading Session.
2. The generator never hands out one of the 22. Covered by the `api` step of Task 1.2, kept through Phase 3.
3. Two devices: a routine deleted or changed on one while the other shows Train or the builder. Covered by the 404 step in Task 3.1 and an `api` step editing a workout that was deleted (404).
4. Sets per exercise changed between building and starting, and during a session. Covered by the steps in Tasks 2.3 and 2.4.
5. A workout saved from a session before this build (rows `{ name, sets, reps }`, `custom = false`) lists, starts and reads exactly as before, and becomes a built routine only through EDIT. Covered by a `vault` step on a seeded pre-build row.

## Out of scope

Copied from A1.11: more exercises than the 22; cardio beyond rowing, treadmill running and the stationary bike; any change to the generator; sets per exercise inside a routine, reps other than 12, weights, rest timers; a per-exercise countdown for cardio; changing cardio minutes during a session; Custom as a choice of Settings' default length; reordering by dragging; the same exercise twice in a routine; the exercise detail from the builder's Add exercises view; a confirm step before Delete in the Vault; the gym scan; renaming the database's exercise names.
