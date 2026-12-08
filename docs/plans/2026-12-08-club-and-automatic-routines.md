# GymPal 24/7, the home club and automatic routines: Build Plan

**Status: finished and live 9 Dec 2026** (ship `8baf37f`, `dpl_7sByH6ryQCt7mh4js1XHVT1xsWUt`). Gate records under each phase, the Finish record under Finish; one owner question open (migration 0005, finish review R2).

**Goal:** a page about the owner's home club Keila Vesiveski under Settings, 10 exercises for its floor, "Create automatically" in the routine builder, and the Vault in two lists (Automatic, Manual).
**Spec:** `docs/SPEC.md`, "Spec update 3 (8 Dec 2026)" at the end, U3.1 to U3.12, on top of the spec, Addendum 1 and Spec update 2.
**Stack (lockfile):** next 16.5.0, react 19.2.3, tailwindcss 4.2.1, lucide-react 0.577.0, typescript 5.9.3, @dnd-kit/react and @dnd-kit/helpers 0.5.3, sharp (Next's own, for resizing photos in a script), Playwright 1.61.1 (from `~/.claude/scripts/node_modules`). No new package.

## Read first (a fresh window has no other context)

1. `STACK.md` (commands, test user, gotchas, including the journey's midnight window).
2. `docs/SPEC.md`: A1.4.3 (Vault), A1.4.4 (builder), A1.5 (data), Spec update 2, then Spec update 3 in full.
3. This plan.
4. `docs/gyms/keila-vesiveski/README.md` and `equipment.json` (the source of the club page's facts and photos).
5. Code: `src/lib/exercises.ts`, `src/lib/routine.ts`, `src/lib/vault.ts`, `src/app/api/vault/route.ts`, `src/db/schema.ts`, `src/components/vault/RoutineBuilder.tsx`, `src/components/vault/VaultScreen.tsx`, `src/components/settings/SettingsScreen.tsx`, and in `scripts/check-ui-flows.mjs` the flows `api`, `exercises`, `vault`, `routines`, `settings`, `desktop`, `journey` with their helpers (`tapLibrary`, `vaultMeta`, `drag`, `sheet`, `backOnline`).

## Approvals

The owner's go (pasting the continuation prompt) covers all of these; work to the end without stopping for permission.
1. Migration `0004_vault_origin.sql` on the Neon database (`node scripts/migrate.mjs`), before Phase 2's code ships. It only adds a column with a default and backfills it; the running app keeps working.
2. Commit and push to `master` at each gate; Vercel deploys production.
3. Tests sign in as the Clerk test user only and delete its rows at the start and end.
4. No paid AI anywhere in this build.

Ask only for new scope. Everything in U3.8 stays out.

## Global constraints

- Train and the Session screen do not change (U3.2 tenet 17). Train's generator and its 36 do not change (tenet 13).
- Copy exactly as U3.4 writes it, English only, no em dashes in new copy (the spec's own `·` and `–` stay as written).
- Design system first: tokens in `src/app/tokens.css`, components in `src/components/ui`. `cn()` does not merge classes: one class per property. `npm test` refuses colour literals, shadows, arbitrary type sizes. No card in a card.
- Automatic routine: lengths 30, 45, 60; cardio 5 min first; strength = Settings' sets × 2 min each; `n = min(19, floor((length − 5) / (2 × sets)))`; place order and pools exactly U3.9 and U3.10; `NOT_AT_CLUB` = Leg Extensions, Lying Leg Curls, Standing Calf Raises, Hyperextensions (Back Extensions), Dips - Triceps Version.
- `origin` is `'manual' | 'automatic'`; Save to Vault and Create automatically give `'automatic'`; EDIT never changes it.
- `router.refresh()` after any change another screen shows; query parameters always carry a value; a sheet opened by a parameter reads it through `useOpenOnce`.
- Every bug fix gets a suite step run red on the old build first. New behaviour gets a step, no red run.
- Verify: `npm run lint`, `npm test`, `npx next build && npx next start -p 3000`, `node scripts/check-ui-flows.mjs http://localhost:3000 [--only …] [--width …]`; deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs [--flows a,b | --no-flows] <routes>`.

## Phase 1: the club page and the 10 exercises

Owner sees: Settings has a "Your club" tile; it opens a page about Keila Vesiveski with its photos; the Exercises tab lists 68 exercises including Hack Squat and Pallof Press.

- [x] **Task 1.1: the 10 exercises**
  - Files: `src/lib/exercise-catalog.json` and the root `exercise-catalog.json` (byte-identical), `public/exercises/<Folder>/0.jpg`, `1.jpg` (10 folders), `src/lib/exercises.ts` (`libraryOnly`, with a comment line "Spec update 3, 8 Dec 2026: for the machines and stations of Keila Vesiveski").
  - Source: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json` (entry by exact name, U3.5 table) and photos from `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<source id>/0.jpg` and `1.jpg`, saved at source size under the app's folder name (`toFolderName` in `exercises.ts`: `Straight-Arm Pulldown` → `Straight_Arm_Pulldown`). Fields `name, level, mechanic, equipment, primaryMuscles, secondaryMuscles, instructions, images`, the catalog sorted by name.
  - Groups: lower: Hack Squat, Smith Machine Squat, Pull Through; upper: Smith Machine Incline Bench Press, Cable Crossover, Leverage High Row, Straight-Arm Pulldown, Cable Rope Rear-Delt Rows; core: Pallof Press, Standing Cable Wood Chop.
  - Proof: the `exercises` flow reads `Upper 36 | Lower 21 | Core 8 | Cardio 3` and the desktop line `68 exercises in the library`; opening Hack Squat and Pallof Press shows both photos and numbered steps (the flow's detail helper).
  - Done when: `npm test` passes (catalog check), the `exercises` and `desktop` flows pass at 375 and 1440 with the new counts.

- [x] **Task 1.2: the club page and the Settings tile**
  - Files: create `src/lib/club.ts` (page content per U3.4: title, subtitle, intro, getting-in lines, areas `{ heading, text, photos: { file, alt }[] }[]`, not-at-club line, closing line, and `NOT_AT_CLUB: readonly string[]`), `src/app/(main)/(app)/settings/club/page.tsx`, `public/club/keila-vesiveski/*.jpg` (the 14 photos of U3.4 at 1600 px, JPEG 80, made once with a script using Next's `sharp` from `docs/gyms/keila-vesiveski/photos/`; the script stays in the scratchpad, not the repo); modify `src/components/settings/SettingsScreen.tsx` (the tile after Membership, a link).
  - Design: a new screen: read impeccable's `reference/craft-floor.md` for principles only (CLAUDE.md §4: none of its process), then build in the app's design system.
  - Interfaces: `export const CLUB: { title: string; subtitle: string; intro: string; gettingIn: string[]; phone: string; email: string; hero: { file: string; alt: string }; areas: { heading: string; text: string; photos: { file: string; alt: string }[] }[]; notHere: string; closing: string }`; `export const NOT_AT_CLUB: readonly string[]` (Phase 2 uses it).
  - Proof (new `club` steps in the `settings` flow, 375 and 1440): Settings shows `Your club`, `Keila Vesiveski`, `24/7 Fitness · Tallinna mnt 18`; tapping the tile opens `/settings/club` with the title, `Getting in`, the five area headings in order, `Not at this club`, the closing line; every image has its alt text and has loaded (`naturalWidth > 0`); Settings is `aria-current="page"` in the nav; Back returns to `/settings`; `tel:+37253096707` and `mailto:info@24-7fitness.ee` links exist; no page errors. `desktop` flow at 1440: the header photo left of the intro, area photos in a row, nothing scrolls sideways.
  - Done when: the `settings` and `desktop` flows pass at 375, 1440, and `--width 768`, `--width 1920`.

- [x] **Task 1.3: suite**
  - Files: `scripts/check-ui-flows.mjs` (the steps of 1.1 and 1.2); `STACK.md` (exercises: 68, tab counts; the club page and its source folder).
  - Done when: the full suite passes at 375 and 1440 on a local `next start`.

**Gate 1 (tier Feature: a new screen):** lint, `npm test`, `next build` + `next start`; flows `exercises, settings, desktop` at 375 and 1440, `settings, desktop` at 768 and 1920; a look at the club page at 375, 768, 1440, 1920 (photos, rhythm, no card in a card); `/simplify` on the diff. No `code-reviewer` (content and a catalog addition, no data or login). Ship: `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs --flows exercises,settings,desktop /settings /settings/club /exercises`. Gate record here.

**Gate 1 record (9 Dec 2026): closed.**
- Local, on `next build` + `next start` with the final code (after `/simplify`): `npm run lint` clean; `npm test` design check and 23/23 units; `tsc --noEmit` clean.
- Flows `exercises, settings, desktop` at 375 and 1440: 181/0; `settings, desktop` at 768: 38/0, at 1920: 61/0.
- Task 1.3, the whole suite at 375 and 1440 (before `/simplify`'s last edits, which touched only image `sizes` and the tile's title): every flow but `journey` 643/1. The one FAIL, `session` "Back to Progress after END SESSION shows today crossed out", ran at 00:05 Tallinn: the step moves a session's start 6 min back, so the visit lands on yesterday. Rerun alone at 00:11: 39/0; added to the STACK.md midnight gotcha. `journey` alone at 00:49: 56/0.
- The club page looked at in full-page screenshots at 375, 768, 1440 and 1920: photos load and keep 3:2 (the header 16:9), the phone rows snap, desktop grids of two or three, Getting in beside Not at this club, no card in a card. Fixed on the way: the email link wrapped at its hyphen (now kept whole), the address line left "floor" alone (balanced).
- `/simplify` (reuse, simplification, efficiency, altitude). Applied: the Settings tile no longer imports the club copy into the client bundle; image `sizes` follow the real columns (240 px in a row of three, 370 px otherwise, the lone Lobby photo full width on the phone); the `CLUB` type annotation dropped (the literal gives it). Skipped: a shared link-tile class (the other copies are on Train and Exercises, which this build leaves alone); replacing the desktop `order` swap (the spec sets both orders); the 16:9 header crop (spec); forcing the photos to load eagerly in the suite (it scrolls each one in, as a user does).
- Interface note: `CLUB` has `phoneHours` beside `phone` (the contact line's `(09:00–21:00)`), so all copy stays in `club.ts`.
- No `code-reviewer`, as planned.
- Ship (tier Feature): commit `d519ed4`, `dpl_EUvv8bzgEqTjZWytkTQdytxGXzhm` created 9 Dec 00:14. verify-deploy PASS on `/settings`, `/settings/club`, `/exercises` at 375 and 1440 (0 console errors, 0 failed requests); flows `exercises, settings, desktop` on production 181/0.
- Owner's side: Settings → Your club on the iPhone; Exercises → Lower → Hack Squat.

## Phase 2: automatic routines and the Vault in two lists

Owner sees: NEW ROUTINE offers "Create automatically 30 | 45 | 60"; 45 gives rowing (or another cardio) at 5 min and six exercises; ROLL AGAIN changes them; SAVE puts it under "Automatic"; his hand-built routines sit under "Manual"; one Default; Custom on Train starts whichever is the Default.

- [x] **Task 2.1: `origin` in the database and the API**
  - Files: create `drizzle/migrations/0004_vault_origin.sql` (exactly U3.5); modify `src/db/schema.ts` (`origin: text('origin', { enum: ['manual', 'automatic'] }).notNull().default('manual')`), `src/lib/vault.ts` (`VaultWorkout.origin`; `writeRoutine` stores `input.origin === 'automatic' ? 'automatic' : 'manual'` on insert, never on update, and its twin check compares `origin`; `saveToVault` inserts `'automatic'`; `toList` passes `origin`), `src/app/api/vault/route.ts` (doc comments).
  - Order: apply the migration with `node scripts/migrate.mjs` first (approval 1), check the backfill: `SELECT origin, custom, count(*) FROM vault_workouts GROUP BY 1, 2` shows no `custom = false` row with `origin = 'manual'`.
  - Proof (`api` flow, real calls as the test user): POST `{ custom: true, name, exercises, origin: 'automatic' }` → `origin: 'automatic'`; POST without `origin` → `'manual'`; POST with `origin: 'x'` → `'manual'`; PUT on the automatic one with `origin: 'manual'` → stays `'automatic'`; Save to Vault → `'automatic'`; the same automatic routine posted twice is one row; GET lists `origin` on every row.
  - Done when: those steps pass.

- [x] **Task 2.2: the automatic routine**
  - Files: create `src/lib/automatic.ts`, `src/lib/automatic.test.ts`; export `routineInput` from `src/lib/vault.ts` only if the test needs it (else test the limits through `toRows`/`totalMinutes` from `routine.ts`).
  - Interfaces: `export type Place = 'legs' | 'back of the legs' | 'chest' | 'back' | 'shoulders' | 'core' | 'arms'`; `export const PLACE_OF: Record<string, Place | 'cardio'>` (the 63 of U3.10, explicit); `export const PLACE_ORDER: Place[]` (the 19 of U3.9); `export const AUTOMATIC_LENGTHS = [30, 45, 60] as const`; `export function createAutomatic(length: 30 | 45 | 60, sets: Sets, previous?: Item[], random?: () => number): Item[]`.
  - Proof: the unit tests listed in U3.9 (counts and totals for every length × sets, cardio first at 5, order, no duplicates, nothing from `NOT_AT_CLUB`, pools of at least 5, `PLACE_OF` covers exactly the library minus `NOT_AT_CLUB`, a roll with `previous` differs at every place, limits hold). The flow proof is Task 2.3's.
  - Done when: `npm test` passes with the new file.

- [x] **Task 2.3: Create automatically in the builder**
  - Files: `src/components/vault/RoutineBuilder.tsx` only.
  - Behaviour exactly U3.4 "The routine builder": the block (sunken panel, heading `Create automatically`, Segmented labelled `Length`, `30 min | 45 min | 60 min`, nothing selected) for a new routine while empty or once automatic; a length tap fills via `createAutomatic(length, defaultSets)`; `ROLL AGAIN` (secondary) calls it with `previous`; the name rule (`Full body · <length> min` only into an empty field or the last filled name); a new routine started by ADD EXERCISES hides the block; SAVE posts `origin: 'automatic'` for an automatic routine; EDIT unchanged.
  - Proof (`routines` flow, flows 28, 30, 34, 35 at 375 and 1440): NEW ROUTINE shows the block with no length selected; 45 min → the first row is a cardio exercise at 5 min, 7 rows, `41 min · 7 exercises` (the test user's Settings at 3 sets), the name `Full body · 45 min`, every row in `PLACE_OF` and none in `NOT_AT_CLUB`; ROLL AGAIN → a different list of the same total; a typed name survives ROLL AGAIN and a tap on 60 min (60 → `59 min · 10 exercises`); drag (U2 helper), ✕, the minutes picker work on the filled list; Back → "Discard this routine?" → Discard stores nothing; SAVE → the Vault lists it under Automatic; a routine started with ADD EXERCISES shows no block after the first add and lands under Manual.
  - Done when: those steps and every existing `routines` step pass at 375 and 1440.

- [x] **Task 2.4: the Vault in two lists**
  - Files: `src/components/vault/VaultScreen.tsx` (group `shown` by `origin`, Automatic first, newest first inside; headings `Automatic`, `Manual` in the Settings heading style; a group without rows has no heading; desktop picks the first row on screen until one is picked; everything else on a row unchanged).
  - Proof (`vault` and `desktop` flows; flows 29, 31, 32): with one routine of each origin, the headings read `Automatic` then `Manual` with the right rows under each; EDIT on the automatic one shows no block and no ROLL AGAIN, SAVE keeps it under Automatic; Train 30, START, Save to Vault → `Full body · 30 min` under Automatic; MAKE DEFAULT on the automatic one moves `Default · ` there and Train's Custom names it; with only manual routines there is no `Automatic` heading; `desktop` at 1440: both headings in the left column, the panel shows the first row on screen.
  - Done when: `vault`, `routines`, `desktop` pass at 375 and 1440, `routines` and `desktop` at 768 and 1920.

- [x] **Task 2.5: the journey and the docs**
  - Files: `scripts/check-ui-flows.mjs` (`journey`: after the hand-built Row and legs, one Create automatically 45 routine saved and listed under Automatic, then deleted in the housekeeping); `STACK.md` (the migration 0004, `origin`, the automatic routine in one line, a gotcha if one appeared).
  - Done when: `journey` passes at 375 and 1440 (outside 00:00 to 00:48 Tallinn, STACK.md gotcha).

**Gate 2 (tier Full: a database change and stored user work):** lint, `npm test`, `next build` + `next start`; **every** flow at 375 and 1440 (the whole suite, about 6 minutes), `routines, vault, desktop, settings` at 768 and 1920, the logged-out journey, the STACK.md smoke tests; `/simplify` on the phase's diff; a `code-reviewer` pass (Opus, high effort) with inputs only: the project path, `docs/SPEC.md`, this plan, the diff range of Phase 2. Fix every real finding in one batch (bug fixes get a red-first step). Ship: `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs --no-flows /train /vault /settings /settings/club /exercises` (the suite outlasts ship's 10-minute cap), then the whole suite on production yourself right after. Gate record here.

**Gate 2 record (9 Dec 2026): closed.**
- Migration `0004_vault_origin.sql` applied on the Neon database at 00:55 (`node scripts/migrate.mjs`): `origin` text, not null, default `'manual'`, check `vault_workouts_origin_check`. Backfill query `SELECT origin, custom, count(*) FROM vault_workouts GROUP BY 1, 2`: one row, `manual` / `custom = true` (the owner's one hand-built routine); no saved-from-session row left `manual`. The suite now repeats that check (review I1).
- Local, on `next build` + `next start`: `npm run lint` clean; `npm test` design check and 29/29 units (6 new in `automatic.test.ts`, 100 seeds per length × sets); `tsc --noEmit` clean.
- The whole suite at 375 and 1440 on `da7a27b` (after `/simplify`), run at 01:03 Tallinn: 750/0, the logged-out journey (`signin`) and `journey` included. After the review batch, the touched flows `api, vault, routines, desktop, journey` at 375 and 1440: 326/2 → the two FAILs were the new flow 29 step reading the list while dnd-kit's placeholder row was still there (the order was right); it now waits as the `routines` flow does, and `vault` passed at 375, 1440, 768 and 1920 (34, 33, 34, 33/0). `routines, vault, desktop, settings` at 768: 118 + the vault rerun, at 1920: 141 + the vault rerun, 0 failed.
- Looked at: the builder with Create automatically at 375 and 1440 (sunken panel, white track, 45 selected, the list filled), the Vault's two lists at 375 and 1440 (headings in the Settings style, the desktop panel on the first row on screen).
- `/simplify` (reuse, simplification, efficiency, altitude). Applied: the builder keeps one `byHand` flag (the list's origin follows from the chosen length) and derives the last filled name from it; the Length control uses `DURATION_OPTIONS`; the 5-minute opener constant no longer shares a name with `routine.ts`'s `CARDIO_MINUTES`; `Origin` follows the schema column. Skipped: deriving `PLACE_OF` from the muscles (U3.10 asks for an explicit map, the test holds it to the rule); a shared "Full body · N min" helper (the other copies are on the Session screen, which this build leaves alone); grouping the pools once (66 keys, under a millisecond); suite micro-speedups.
- `code-reviewer` (Opus, high) on `8caa7d3..da7a27b`: no Critical; Important 1 (no repeatable check of the backfill) fixed with an `api` step; Minor 1 (a pre-build fixture without `origin`), 2 (an empty button row on desktop), 3 (deviation wording), 4 (the `AUTOMATIC_LENGTHS` alias, now Train's `Duration` directly), 5 (flow 29 without drag, add and minutes) all fixed in one batch, commit `e513b0f`. No bug fix among them, so no red-first step.
- Ship (tier Full, `--no-flows`): commit `e513b0f`, `dpl_HUXqF8sd15LPdAXENtGDv7aLiJ1C` created 9 Dec 01:18. verify-deploy PASS on `/train`, `/vault`, `/settings`, `/settings/club`, `/exercises` at 375 and 1440 (0 console errors, 0 failed requests). The whole suite on production right after: 753/0 at 375 and 1440 (it holds STACK.md smoke tests 1 to 5).
- Owner's side: Vault → NEW ROUTINE → 45 min → ROLL AGAIN → SAVE; the routine under Automatic; MAKE DEFAULT; Train → Custom → START.

## Finish

1. One headed journey from an empty account at 375 and 1440 (the `journey` flow with `--headed`).
2. `node ~/.claude/scripts/review.mjs` (it reads the newest plan by file name: this one). Answer every finding under "## Responses" in its report; a Critical or Important left unfixed needs the owner's yes.
3. `/simplify`, deploy, CLAUDE.md §2 verification (Full tier as Gate 2).
4. Lighthouse on the live app, signed in: `node ~/.claude/scripts/lighthouse-check.mjs https://gym-app-eight-phi.vercel.app --login scripts/lh-login.mjs /train /progress /exercises /vault /settings /settings/club`; fix what it lists and ship the fixes.
5. `/wrap-up`: STACK.md, the memory note, the Finish record here, `RESUME-HERE.md` removed.

Owner sees: on his iPhone, Settings → Your club; Vault → NEW ROUTINE → 45 min → ROLL AGAIN → SAVE; the routine under Automatic; MAKE DEFAULT; Train → Custom → START.

**Finish record (9 Dec 2026): closed, one owner question open (R2).**
- Headed `journey` from an empty test account on production at 375 and 1440: 60/0.
- `review.mjs` (Opus 5.5) on `2771347..d51908a`: ready, 0 Critical, 0 Important, 4 Minor, `docs/reviews/2026-12-09-0131-finish.md` with a response to each. Fixed: R1 (saved-from-session fixtures under Automatic; the desktop two-list step now checks the panel against a newer hand-built routine), R3 (a second tap on the chosen length changes nothing), R4 kept as a documented production data check (STACK.md). R2 not fixed: its fix is a new migration 0005 (`CHECK (custom OR origin = 'automatic')`), outside the approved 0004, and the safety check stopped it on the Neon database. Its suite step ran red first (the row was stored); the step and the SQL are parked until the owner's yes.
- `/simplify` skipped on the finish batch (one image prop and suite fixtures, under 20 lines; both phases had their pass).
- Lighthouse signed in on production (before the fixes): desktop 100 on all six; phone Train and Progress 90, Exercises 87, Vault 90, Settings 90, Your club 87 (7 Dec: Exercises 84, Vault 88, Settings 90). New on the club page only: "LCP request discovery" (the preloaded hero had no `fetchpriority=high`), fixed. "Improve image delivery" (Next's 640 px step for a 532 px slot, already at quality 75) left as is; the rest is the app-wide list known since 6 Dec (14 KiB legacy JavaScript, a render-blocking stylesheet, the dependency tree, back/forward cache off). After the fix: the club page's LCP item gone; phone 81, then 88 on a repeat (blocking time 770 → 470 ms, first paint and main content unchanged: the usual spread).
- Ship (tier Full): commit `8baf37f`, `dpl_7sByH6ryQCt7mh4js1XHVT1xsWUt` created 9 Dec 01:37. verify-deploy PASS on `/train`, `/progress`, `/exercises`, `/vault`, `/settings`, `/settings/club` at 375 and 1440 (0 console errors, 0 failed requests). The whole suite on production right after: 755/0 at 375 and 1440.

## Deviations (9 Dec 2026)

1. **ROLL AGAIN draws away from every name the list holds**, not only from the one at the same position. Same result on an untouched list (every place changes, the unit test proves it), and it stays right after the list was dragged, cut or added to by hand, where "the one it had" has no position. When a place's pool has nothing unused outside the list, it takes any unused exercise of that same pool (unit test: a list holding the whole legs pool).
2. **`Segmented` takes `value: T | null`** for "nothing selected" (the builder's Length). No other consumer changes.
3. **`automatic.ts` exports `poolOf(place)`** beside the planned names: the unit test checks the pools through it. It has no `AUTOMATIC_LENGTHS`: the lengths are Train's `DURATIONS` (`durations.ts`), and the builder's Length control uses `DURATION_OPTIONS` (Gate 2 `/simplify` and review minor 4).
4. **`CLUB.phoneHours`** beside `phone` (Phase 1): the contact line's hours stay in `club.ts`.
5. **The unit test checks the builder's limits through `routine.ts`** (`toRows`, `totalMinutes`, `MAX_EXERCISES`, `MAX_TOTAL`, `isCardioMinutes`), as the plan allowed: `routineInput` stays private (`vault.ts` imports the database).

## Review focus

1. **A typed name overwritten by a roll**: the name rule; covered by the Task 2.3 step "a typed name survives".
2. **The migration's backfill**: a saved-from-session row left `manual`; covered by the Task 2.1 query and the Save to Vault API step.
3. **Twin rows**: the same automatic routine saved twice after a lost reply; covered by the API step "posted twice is one row".
4. **Desktop panel after grouping**: the panel showing a row that is not first on screen; covered by the Task 2.4 desktop step.
5. **Pools drifting from the catalog**: an exercise renamed or added later with no place; covered by the unit test "`PLACE_OF` covers exactly the library minus `NOT_AT_CLUB`".

## Out of scope

Copied from U3.8: any change to Train (30/45/60 stay the classic generator, Custom stays the Vault default); any change to the Session screen (its dice may offer a NOT_AT_CLUB exercise: accepted); ROLL AGAIN or Create automatically when editing; a badge on each Vault row; which machine an exercise uses, a floor map, occupancy; another club; functional-area exercises (sled, ropes, boxes, wall balls); more than these 10 exercises and more cardio machines; removing the NOT_AT_CLUB exercises from the library; weights, rest timers, AI weight advice, streaks, badges, charts; the camera.
