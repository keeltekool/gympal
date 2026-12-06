# GymPal 24/7 — STACK.md

**Last updated:** 2026-12-06 (rebuild Phase 1 at Gate 1)

## Stack
- **Framework:** Next.js 16.5.0 (App Router), React 19.2, TypeScript; `src/proxy.ts` (Clerk), functions in `fra1` (`vercel.json`)
- **Styling:** Tailwind CSS v4; tokens in `src/app/tokens.css`, components in `src/components/ui/`; `npm test` refuses colour literals, palette classes, shadows, arbitrary sizes outside tokens and `components/brand/`
- **Auth:** Clerk, Google only, development instance keys in production (app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`)
- **Database:** Neon Postgres `gympal` (`lucky-lake-11063794`, eu-central-1) via Drizzle neon-http
- **Hosting:** Vercel, auto-deploy from GitHub `keeltekool/gympal` `master`
- **Icons:** lucide-react; logo and app icons drawn by `scripts/make-icons.mjs` (opentype.js, dev only)

## Services
| Service | Purpose | Env vars (`.env.local`, Vercel) |
|---|---|---|
| Clerk | Google sign-in | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` |
| Neon | sessions, exercises, vault, settings | `DATABASE_URL` |

## Brand
Navy `#1a3b59` (pressed `#0e2132`), red `#de1d3d`, light slate ground, white tiles. Lato 400/700 (`next/font`); the logo is Lato Black Italic outlines. Light only.

## URLs
- **Production:** https://gym-app-eight-phi.vercel.app
- **Docs:** `docs/SPEC.md`, `docs/plans/2026-12-06-gympal-24-7.md`, `RESUME-HERE.md`

## Commands
- Build and run like production: `npx next build && npx next start -p 3000`
- Tests: `npm test` (design drift check + `node --test` units); `npm run lint`
- Click-through: `node scripts/check-ui-flows.mjs <base> [--only api,regression,train,session,resilience,calendar,exercises,vault,settings] [--width 375]` (both widths by default, about 2 min locally)
- Schema: plain SQL in `drizzle/migrations/`, applied once each by `node scripts/migrate.mjs` (table `schema_migrations`; 0001, 0002 applied). Never `drizzle-kit push`.
- Icons after a logo change: `node scripts/make-icons.mjs`
- Deploy: `node ~/.claude/scripts/ship.mjs [--flows a,b] <routes>`

## Test user
Automated runs sign in as Clerk user `user_3N6JPStxCwQcQqfbhpS6Bfhc6Uj` (`external_id` `gympal-check`, email `gympal-check+clerk_test@example.com`), never the owner; the suite deletes its rows at the start and end. `scripts/test-user.mjs` mints a sign-in token (Backend API) and redeems it in the page: `Clerk.client.signIn.create({ strategy: 'ticket' })` + `setActive`.
Recreating it: Clerk redeems tokens only for a user with an email, and this instance has email off. `clerk config pull` (keep a copy) → `clerk config patch --json '{"auth_email":{"used_for_sign_up":true,"verification_strategies":["email_code"]}}'` → `POST /v1/users` with the `external_id` → `POST /v1/email_addresses` `{ user_id, email_address, verified: true, primary: true }` → patch back to `false` / `[]` → `clerk config pull` and diff against the copy (must be identical).

## Gotchas
| Issue | Fix |
|---|---|
| Clerk manifest 404 | The proxy matcher excludes `.json` |
| Without `NEXT_PUBLIC_CLERK_SIGN_IN_URL` on Vercel, `protect()` sends a logged-out visit to Clerk's Account Portal (`*.accounts.dev`), whose CSP notice fails verify-deploy | Vercel production and preview hold `/sign-in` and `/sign-up` (set 06.12.2026) |
| `cn()` joins classes without merging, so `hidden` vs a component's `inline-flex` loses by CSS order | Wrap the element for responsive display; a control's fill follows the surface through `--inset` (tiles and sheets set `on-surface`) |
| The 3-hour rule lives in `closeStale()`, run first in every read of the running session (`getRunning`, End) | Call `getRunning()` before any visit read (Train does) |

## Smoke tests (production)
1. `/train` signed out → Clerk sign-in; signed in → logo, month line, START SESSION
2. START SESSION → Session at `30:00 left`; tick reads back after a reload; END SESSION → Train
3. `node scripts/check-ui-flows.mjs https://gym-app-eight-phi.vercel.app` → 0 failed
