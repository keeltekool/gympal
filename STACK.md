# GymPal 24/7: STACK.md

**Last updated:** 2026-12-06 (rebuild finished: Phases 1 to 3 and the Finish)

## Stack
- **Framework:** Next.js 16.5.0 (App Router), React 19.2, TypeScript; `src/proxy.ts` (Clerk), functions in `fra1` (`vercel.json`)
- **Layouts:** two root layouts sharing `components/shell/Document`: `app/(main)` (the app and Session) and `app/(auth)` (sign-in, sign-up). No `app/layout.tsx`
- **Styling:** Tailwind CSS v4; tokens in `src/app/tokens.css` (type scales up from `lg` there), components in `src/components/ui/`; `npm test` refuses colour literals, palette classes, shadows, arbitrary type sizes outside tokens and `components/brand/`
- **Auth:** Clerk, Google only, development instance keys in production (app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`, named "GymPal 24/7")
- **Database:** Neon Postgres `gympal` (`lucky-lake-11063794`, eu-central-1) via Drizzle neon-http
- **Hosting:** Vercel, auto-deploy from GitHub `keeltekool/gympal` `master`
- **Icons:** lucide-react; logo and app icons drawn by `scripts/make-icons.mjs` (opentype.js, dev only)

## Services
| Service | Purpose | Env vars (`.env.local`, Vercel) |
|---|---|---|
| Clerk | Google sign-in | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` |
| Neon | sessions, exercises, vault, settings | `DATABASE_URL` |

## Brand
Navy `#1a3b59` (pressed `#0e2132`), red `#de1d3d`, light slate ground, white tiles. Lato 400/700 (`next/font`, its variable on `<html>`); the logo is Lato Black Italic outlines. Light only.

## URLs
- **Production:** https://gym-app-eight-phi.vercel.app
- **Docs:** `docs/SPEC.md`, `docs/plans/2026-12-06-gympal-24-7.md` (gate and Finish records), `docs/reviews/` (finish review and responses)

## Commands
- Build and run like production: `npx next build && npx next start -p 3000`
- Tests: `npm test` (design drift check + `node --test` units); `npm run lint`
- Click-through: `node scripts/check-ui-flows.mjs <base> [--only flow,flow] [--width 375] [--headed]`; flows `api, regression, train, session, resilience, progress, summary, exercises, vault, settings, signin, desktop, journey`. Without `--width`: 375 and 1440 (about 4 min locally); `--width 768` and `--width 1920` for tablet and wide. `VERBOSE=1` prints passed steps. Signs in as the test user, never the owner
- Lighthouse, signed in: `node ~/.claude/scripts/lighthouse-check.mjs <base> --login scripts/lh-login.mjs /train /progress /exercises /vault /settings`
- Schema: plain SQL in `drizzle/migrations/`, applied once each by `node scripts/migrate.mjs` (table `schema_migrations`; 0001, 0002 applied). Never `drizzle-kit push`
- Icons after a logo change: `node scripts/make-icons.mjs`
- Deploy: `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs [--flows a,b] <routes>`

## Test user
Automated runs sign in as Clerk user `user_3N6JPStxCwQcQqfbhpS6Bfhc6Uj` (`external_id` `gympal-check`, email `gympal-check+clerk_test@example.com`); the suite deletes its rows at the start and end. `scripts/test-user.mjs` mints a sign-in token (Backend API) and redeems it in the page: `Clerk.client.signIn.create({ strategy: 'ticket' })` + `setActive`.
Recreating it: Clerk redeems tokens only for a user with an email, and this instance has email off. `clerk config pull` (keep a copy) → `clerk config patch --json '{"auth_email":{"used_for_sign_up":true,"verification_strategies":["email_code"]}}'` → `POST /v1/users` with the `external_id` → `POST /v1/email_addresses` `{ user_id, email_address, verified: true, primary: true }` → patch back to `false` / `[]` → `clerk config pull` and diff against the copy (must be identical).

## Gotchas
| Issue | Fix |
|---|---|
| Clerk's sign-in UI bundle loads only under `(auth)`; `(main)` uses `prefetchUI={false}`, where `<SignIn />` cannot draw | Keep Clerk components out of `(main)`. Crossing the two root layouts is a full page load by Next, which is what gives the card its UI |
| No top-level layout: `not-found.tsx` and `error.tsx` live in `(main)`; unknown addresses reach them through `(main)/[...missing]/page.tsx` | A new top-level route goes into one of the two groups |
| Next keeps visited pages for Back; a change through `/api` does not invalidate them | `router.refresh()` after every change another screen shows (visits, settings, Save to Vault, End, vault delete) |
| A query parameter without a value never reaches `searchParams` on Vercel | `?open=membership`, `?day=2026-12-05`: always a value |
| `cn()` joins classes without merging, so two classes for one property lose by CSS order | One class per property on an element; a control's fill follows the surface through `--inset` (tiles and sheets set `on-surface`) |
| The 3-hour rule lives in `closeStale()`, run first in every read of the running session | Call `getRunning()` before any visit read (Train does) |
| Clerk's own rule for the Google button outranks an `appearance.elements` style | The one `!important` in `components/brand/clerk-appearance.ts` |
| Without `NEXT_PUBLIC_CLERK_SIGN_IN_URL` on Vercel, a logged-out visit goes to Clerk's Account Portal | Vercel production and preview hold `/sign-in` and `/sign-up` |

## Smoke tests (production)
1. `/train` signed out → the sign-in card under the logo; signed in → month line, START SESSION
2. START SESSION → Session at `30:00 left`; a tick reads back after a reload; END SESSION → Train; the day is crossed out in Progress
3. `node scripts/check-ui-flows.mjs https://gym-app-eight-phi.vercel.app` → 0 failed
