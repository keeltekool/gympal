# GymPal 24/7: STACK.md

**Last updated:** 2026-12-10 (the UI repair's Finish: review fixes, DESIGN.md 2.1.0, the system in Livery)

## Stack
- **Framework:** Next.js 16.5.0 (App Router), React 19.2, TypeScript; `src/proxy.ts` (Clerk), functions in `fra1` (`vercel.json`)
- **Layouts:** two root layouts sharing `components/shell/Document`: `app/(main)` (the app and Session) and `app/(auth)` (sign-in, sign-up). No `app/layout.tsx`
- **Styling:** the design system in `DESIGN.md` (read it before any UI change). Tailwind CSS v4; tokens in `src/app/tokens.css` (type scales up from `lg` there); pieces in `src/components/ui/` and the frame in `src/components/shell/` (Screen, TopBar, ActionBar, Overlay); the reference page `/system` (signed in). `npm test` refuses colour literals, palette classes, shadows, arbitrary type steps, and in any screen file a hand-written `<button>`, `<select>`, `<input>`, `<textarea>`, `<dialog>` or `<h1>`, a `fixed`/`sticky` class or a `role="button"` (`scripts/check-design.mjs`)
- **Auth:** Clerk, Google only, development instance keys in production (app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`, named "GymPal 24/7")
- **Database:** Neon Postgres `gympal` (`lucky-lake-11063794`, eu-central-1) via Drizzle neon-http
- **Hosting:** Vercel, auto-deploy from GitHub `keeltekool/gympal` `master`
- **Icons:** lucide-react; logo and app icons drawn by `scripts/make-icons.mjs` (opentype.js, dev only)
- **Drag to reorder:** `@dnd-kit/react` + `@dnd-kit/helpers` 0.5.3, pinned exact (pre-1.0: a minor may change the API; read the installed `.d.ts` before an upgrade). Used by the routine builder only, in the `/vault` chunk (38 KB gzip)

## Services
| Service | Purpose | Env vars (`.env.local`, Vercel) |
|---|---|---|
| Clerk | Google sign-in | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` |
| Neon | sessions, exercises, vault, settings | `DATABASE_URL` |

## Brand
Navy `#1a3b59` (pressed `#0e2132`), red `#de1d3d`, light slate ground, white tiles. Lato 400/700 (`next/font`, its variable on `<html>`); the logo is Lato Black Italic outlines. Light only.

## URLs
- **Production:** https://gym-app-eight-phi.vercel.app
- **Docs:** `docs/SPEC.md` (Addendum 1 from line 481, Spec update 2, Spec update 3 at the end), `docs/plans/2026-12-06-gympal-24-7.md`, `docs/plans/2026-12-07-routines-and-cardio.md` and `docs/plans/2026-12-07-routine-drag-reorder.md`, `docs/plans/2026-12-08-club-and-automatic-routines.md`, `docs/plans/2026-12-09-ui-repair.md` (gate and Finish records), `docs/reviews/` (finish reviews and responses)
- **Design system in Livery:** https://livery-sooty.vercel.app/systems/gympal (v2 package in `livery/`: manifest, DESIGN.md in Google's format, tokens, a starter with six templates, originals captured by `node livery/capture-originals.mjs` signed in as the test user). After a design change: `node livery/capture-originals.mjs` then `node ~/.claude/skills/livery-push/push.mjs livery --push`. `livery/` is excluded from the app's tsconfig and ESLint; no logo is ever stored there

## Exercises
- **68 in the library:** the 36 the generator draws from (each with a movement pattern and a tier) and 32 in the library only: 19 strength and 3 cardio (`Rowing, Stationary`, `Running, Treadmill`, `Bicycling, Stationary`) from Addendum 1, and 10 for the machines and stations of Keila Vesiveski (Spec update 3: Hack Squat, Smith Machine Squat, Pull Through, Smith Machine Incline Bench Press, Cable Crossover, Leverage High Row, Straight-Arm Pulldown, Cable Rope Rear-Delt Rows, Pallof Press, Standing Cable Wood Chop). Tabs `Upper 36 | Lower 21 | Core 8 | Cardio 3`.
- **Source:** free-exercise-db (`github.com/yuhonas/free-exercise-db`, Unlicense; 880 entries, checked 7 Dec 2026), names as the source writes them. One correction: `Hyperextensions (Back Extensions)` has equipment `hyperextension bench` (the source says `other`).
- **Adding one:** copy the source entry (fields `name, level, mechanic, equipment, primaryMuscles, secondaryMuscles, instructions, images`, sorted by name) into both `src/lib/exercise-catalog.json` and the root `exercise-catalog.json` (keep them byte-identical); put its two photos at source size in `public/exercises/<Folder_Name>/0.jpg` and `1.jpg` (every run of non-alphanumerics → one `_`, trailing `_` dropped); add `{ name, group }` to `libraryOnly` in `src/lib/exercises.ts` (a name missing from the catalog is silently left out of the library). Only `catalogData` entries (pattern + tier) reach the generator and the dice by pattern; tenet 13 says the generator stays at its 36. Then update the `exercises` flow's counts and first names.
- **The home club** (Spec update 3): `/settings/club`, a static page from `src/lib/club.ts` (copy, photo list, `NOT_AT_CLUB`: the five library exercises the club lacks). Photos in `public/club/keila-vesiveski/` (1600 px, JPEG 80, made with Next's own `sharp` from `docs/gyms/keila-vesiveski/photos/`, the club's public material collected 8 Dec 2026). The suite reads the copy from `club.ts`.
- **Automatic routines** (Spec update 3, U3.9 and U3.10): `src/lib/automatic.ts`, pure and unit-tested, used by the builder only (Train's generator untouched). `PLACE_OF` maps the 63 exercises the club can do to a place; 5 min of cardio, then `PLACE_ORDER`'s first `min(19, floor((length − 5) / (2 × sets)))` places; ROLL AGAIN draws away from every name the list holds. Adding an exercise to the library: give it a place in `PLACE_OF` or add it to `NOT_AT_CLUB`, or `npm test` fails.
- **Time rule** (`src/lib/routine.ts`, unit-tested, shared by the server and the builder): a set is 2 minutes, a built routine's strength exercise is Settings' sets × 12, cardio is its own minutes (5 to 45 in steps of 5, added at 10); a routine is 1 to 20 exercises, each once, a name of 1 to 80, at most 180 min.

## Commands
- Build and run like production: `npx next build && npx next start -p 3000`
- Tests: `npm test` (design drift check + `node --test` units); `npm run lint`. Visual baseline of `/system`: `node scripts/check-design-visual.mjs <base> [--update]` (375 and 1440 against `tests/visual/`; `--update` only after a system change the owner has seen)
- Click-through: `node scripts/check-ui-flows.mjs <base> [--only flow,flow] [--width 375] [--headed]`; flows `api, regression, train, session, resilience, progress, summary, exercises, vault, routines, settings, signin, desktop, system, journey`. Without `--width`: 375 and 1440 (628 steps, 331 s locally on 7 Dec 2026); `--width 768` and `--width 1920` for tablet and wide. `VERBOSE=1` prints passed steps. Signs in as the test user, never the owner
- Lighthouse, signed in: `node ~/.claude/scripts/lighthouse-check.mjs <base> --login scripts/lh-login.mjs /train /progress /exercises /vault /settings /settings/club /system`
- Schema: plain SQL in `drizzle/migrations/`, applied once each by `node scripts/migrate.mjs` (table `schema_migrations`; 0001 to 0004 applied). Never `drizzle-kit push`. `0003_routines.sql` (7 Dec 2026): `user_settings.default_sets` (1 to 3, default 3) and `default_vault_id`; `vault_workouts.custom`; `workout_exercises.minutes` (5 to 45) with `sets`, `reps`, `movement_pattern`, `tier` nullable and a check that a row has minutes or sets and reps. `0004_vault_origin.sql` (9 Dec 2026): `vault_workouts.origin` `'manual' | 'automatic'` (default manual, saved-from-session rows backfilled to automatic): the Vault's two lists. Create automatically and Save to Vault store automatic; EDIT never changes it
- Icons after a logo change: `node scripts/make-icons.mjs`
- Deploy: `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs [--flows a,b] <routes>`

## Test user
One `api` step is a production data check (finish review R4, 9 Dec 2026): it counts, never reads or changes, the rows of every other user where a workout saved from a session (`custom = false`) sits under Manual; it must be 0 (migration 0004's backfill, and every insert path sets `origin`). A real row breaking that fails the suite.
Automated runs sign in as Clerk user `user_3N6JPStxCwQcQqfbhpS6Bfhc6Uj` (`external_id` `gympal-check`, email `gympal-check+clerk_test@example.com`); the suite deletes its rows at the start and end. `scripts/test-user.mjs` mints a sign-in token (Backend API) and redeems it in the page: `Clerk.client.signIn.create({ strategy: 'ticket' })` + `setActive`.
Recreating it: Clerk redeems tokens only for a user with an email, and this instance has email off. `clerk config pull` (keep a copy) → `clerk config patch --json '{"auth_email":{"used_for_sign_up":true,"verification_strategies":["email_code"]}}'` → `POST /v1/users` with the `external_id` → `POST /v1/email_addresses` `{ user_id, email_address, verified: true, primary: true }` → patch back to `false` / `[]` → `clerk config pull` and diff against the copy (must be identical).

## Gotchas
| Issue | Fix |
|---|---|
| Clerk's sign-in UI bundle loads only under `(auth)`; `(main)` uses `prefetchUI={false}`, where `<SignIn />` cannot draw | Keep Clerk components out of `(main)`. Crossing the two root layouts is a full page load by Next, which is what gives the card its UI |
| No top-level layout: `not-found.tsx` and `error.tsx` live in `(main)`; unknown addresses reach them through `(main)/[...missing]/page.tsx` | A new top-level route goes into one of the two groups |
| Next keeps visited pages for Back; a change through `/api` does not invalidate them | `router.refresh()` after every change another screen shows (visits, settings, Save to Vault, End, vault delete, MAKE DEFAULT, a builder save, Train's 404 on Custom) |
| A query parameter without a value never reaches `searchParams` on Vercel | `?open=membership`, `?open=new`, `?day=2026-12-05`: always a value |
| A sheet a link opens once (`?open=new`) and closes with `history.replaceState` reopened on Back: Next copies the server render made with the parameter into the rewritten history entry, so a server prop comes back true | Read the parameter with `useOpenOnce(param, value)` (`src/lib/use-open-once.ts`, through `useSearchParams`, which follows the rewritten address); never as a server prop |
| `cn()` joins classes without merging, so two classes for one property lose by CSS order | One class per property on an element; a control's fill follows the surface through `--inset` (tiles and sheets set `on-surface`) |
| The 3-hour rule lives in `closeStale()`, run first in every read of the running session | Call `getRunning()` before any visit read (Train does). A session from the Vault runs at most 180 min, whatever the routine reads |
| Clerk's own rule for the Google button outranks an `appearance.elements` style | The one `!important` in `components/brand/clerk-appearance.ts` |
| Without `NEXT_PUBLIC_CLERK_SIGN_IN_URL` on Vercel, a logged-out visit goes to Clerk's Account Portal | Vercel production and preview hold `/sign-in` and `/sign-up` |
| The suite's context goes offline long enough for Clerk's one-minute token to lapse; a page load in the second after reconnecting meets it, Clerk's handshake redirects three times (`GET /vault 307` ×3) and lands on `/sign-in` | Every new offline step reconnects with `backOnline(ctx, page)` (renews the token). The resilience "auth lapse" step keeps the plain reconnect on purpose. Also seen without going offline (ship `d425381`, 7 Dec): right after a reload the app's 401 retry left 81 ms after the first try, before a fresh token, so MAKE DEFAULT failed once; the suite prints Clerk's handshakes and sign-in redirects under every FAIL |
| The Vault's desktop panel (hidden on the phone) repeats a row's meta line and its DEFAULT tag, so a bare `getByText` matches two elements and Playwright's strict mode refuses | Read a row through `vaultMeta(page, name)` (it reads the tag back as `Default · `); click a panel action with `.filter({ visible: true })` |
| While the builder asks "Discard this routine?" two dialogs are open (the Overlay and the ConfirmSheet): `getByRole('dialog')` is ambiguous | `question(page, title)` finds the sheet by its title; the routines flow's `b` is the dialog named New routine, Edit routine or Add exercises; `sheetClosed` counts dialogs |
| The drift check's `fixed`/`sticky` rule matches the word anywhere in a screen file outside a comment, a prop name or a string included | Name such props and strings otherwise (ActionBar is `sticky` in the flow, inside `shell/`) |
| dnd-kit lifts the dragged `<li>` into the top layer (popover) and prepends its `@layer dnd-kit` resets to `<head>`, so Tailwind utilities outrank them: a margin on a sortable `<li>` shifts the lifted row | Spacing goes on the parent (`<ul className="-ml-3">`); the lifted look is plain classes on `isDragging` |
| `getByRole('button', { name: 'Move Rowing, Stationary' })` also matches "Remove Rowing, Stationary", and `{ name: 'Back' }` matches the library row "Hyperextensions (Back Extensions)" once the Lower tab is open (role names match as substrings) | `exact: true` on the grip and on Back; touch drags go through the suite's `drag(page, from, to, { touch })` |
| Playwright's scroll-into-view lands a control at the viewport's bottom edge, under the phone's fixed tab bar, and the click hits the bar's icon | The frame sets `scroll-padding` on `html` for its bars (globals.css); never a scroll hack in a test |
| The `journey` flow fails when run in the first 47 minutes of a Tallinn day: it moves the session's start 47 min back, the visit lands on yesterday, and the steps expect today. The `session` flow's first step ("Back to Progress … today crossed out") does the same with 6 minutes (seen 9 Dec, 00:05) | Run the suite after 00:48 Tallinn; the app is right (a visit counts on its start day) |
| A text Button's `bleed` wider than its container's padding puts the button's box past the edge: on Session a 20 px bleed in main's 16 px gutter made the page 379 px wide on a 375 px phone (the mobile emulation zooms out, `innerHeight` reads 821; iOS pans the page sideways) | Bleed is 16 px (DESIGN.md §5); the `session` flow checks `scrollWidth <= width`. Any other overflow shows the same way: `innerHeight` above the viewport's height at 375 |
| Two copies of one Segmented on a page (a control in the TopBar and again in the content) shared a radio `name`, so the browser treated them as one group and the hidden copy took the check | `Segmented` names its own group with `useId`; `name` is optional |
| `scrollbar-gutter: stable` on `html` does not stop the 15 px jump when a dialog locks the page on Windows: Chrome drops the viewport's gutter under any `overflow: hidden` (measured headed, 10 Dec 2026), and headless Chromium hides scrollbars yet reserves the gutter (dialogs centre in 1425 px while `clientWidth` says 1440) | Not used. Measure desktop centring against `document.documentElement.getBoundingClientRect().width`, never `clientWidth` or the window |
| A suite step that scrolls the Session page or starts a short session after 00:00 Tallinn: the session flow's first step moves the start 6 min back, the journey 47 min (see below) | Rerun those flows alone after 00:06 and 00:48 |
| A flaky suite step on production | Vercel's request log: `vercel logs requests --deployment <dpl> --since <ISO> --until <ISO> --query 'httpStatus >= 400' --json -n 500` (fields under `data`) |

## Smoke tests (production)
1. `/train` signed out → the sign-in card under the logo; signed in → month line, START SESSION
2. START SESSION → Session at `30:00 left`; a tick reads back after a reload; END SESSION → Train; the day is crossed out in Progress
3. Vault, NEW ROUTINE → rowing 15 min + four strength → `39 min · 5 exercises`, SAVE; Train, Custom → `Row and legs · 39 min`; START SESSION → Session `Row and legs` at `39:00`
4. Vault, EDIT → hold the grip of the last exercise, drag it to the top, SAVE → the Vault lists it first
5. `node scripts/check-ui-flows.mjs https://gym-app-eight-phi.vercel.app` → 0 failed
