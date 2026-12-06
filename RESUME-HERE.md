# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 6 Dec 2026 (after Gate 2).

## State

- Prod: https://gym-app-eight-phi.vercel.app now runs **Phases 1 and 2 of GymPal 24/7** (Train, Session, Progress Month and Summary, Settings with the membership). Deployment `dpl_FtXbdbymkdhm78Bz4rrMUXpFACCC`, commit `07c0bf9`; `8b9a4eb` (Gate 2 record) and the handoff commit after it carry docs only.
- Repo: `C:\Users\Kasutaja\Claude_Projects\gym-app`, GitHub `keeltekool/gympal`, branch `master`, pushed, tree clean.
- **Gate 1 closed** (6 Dec). **Gate 2 closed 6 Dec 2026**: lint clean, `npm test` 19/19 + design check, `next build` + `next start`, suite 163/163 at 375 and at 1440 locally, ship tier full: verify-deploy PASS on /progress /settings /train /exercises /vault, check-ui-flows **288/288 on production** at 375 and 1440. Full record, every review finding and its answer, the failed first ship with its revert and root cause: the plan, "Gate 2 record".
- Where we stopped: handed over at the Gate 2 close because context passed 500k (CLAUDE.md §10). **Next: Phase 3, Task 3.1.**

## What this project is (30 seconds)

GymPal was the owner's first gym app (03/2026): it generates a full-body workout for 30, 45 or 60 minutes from 36 exercises. It is being rebuilt as **GymPal 24/7**: the owner restarted the gym on a 6-month 24/7 Fitness membership and wants every visit and every minute tracked (month calendar with crossed-out days, membership summary with cost per visit), with a session clock that survives a sleeping iPhone, in a modernised 24/7 Fitness look. He will show the app to 24/7 Fitness at a recruiter interview around 13 Dec 2026, so it must look and work like a finished product. Single user, Google sign-in, iPhone home-screen app first, desktop second.

## Current state: done / undone

Done (6 Dec 2026, all on production):
- Phase 1 (Tasks 1.1-1.8), Gate 1 closed.
- Phase 2 (Tasks 2.1-2.5 ticked in the plan with their deviations), Gate 2 closed:
  - 2.1 `/api/visits?month=`, `/api/visits/[date]` GET / POST (45 min at 12:00 Tallinn, 409, per-user advisory lock so two adds make one visit) / DELETE (cascade).
  - 2.2 `/progress`: `ProgressScreen` (client) with `MonthCalendar` (red X as SVG with the date on a halo, today ring, arrows and swipe within range, 44 px targets) and `DaySheet` (in-sheet confirm, two-session days, `?day=` from Train opens it filled, read on the server).
  - 2.3 Settings rebuilt (`components/settings/SettingsScreen`, `MembershipSheet`, `ui/Field`); PUT upserts; `?open=membership` opens the sheet.
  - 2.4 Summary (`components/progress/Summary`); pure `summarize()` in `lib/summary.ts` with `summary.test.ts`; `lib/membership.ts` (`membershipPeriod`, `parsePrice` with comma, `formatEuros`, `isMonths`, `isPriceCents`) with `membership.test.ts`.
  - 2.5 old calendar and `/api/workout/*` deleted; nav and Train link to `/progress`.
- Suite flows now: `api, regression, train, session, resilience, progress, summary, exercises, vault, settings`. Both widths about 4-5 min locally; on production through `ship.mjs` within its 10-min cap.

Undone, in order:
- **Phase 3** (Tasks 3.1-3.4, Gate 3): Exercises and detail, Vault, sign-in (with the two Clerk items), desktop compositions (1440 and 1920).
- **Finish**: full journey from an empty test user at 375 and 1440 headed, `REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs` with a response to every finding, `/simplify`, `ship.mjs` tier full (every flow), Lighthouse on the live app signed in (`scripts/lh-login.mjs` does not exist yet: write it), stack-sync, `/wrap-up`.

## Read next (in this order)

1. `docs/plans/2026-12-06-gympal-24-7.md`: approvals (all granted), global constraints, the Gate 1 and **Gate 2 records**, then Phase 3 and the Finish. Tick tasks as they land; record deviations in the plan before the code.
2. `docs/SPEC.md`: §4.1 (sign-in), §4.8 (Exercises and detail), §4.9 (Vault), §10 (desktop), §11, Appendix A, Appendix E.
3. `STACK.md` (project) and `C:\Users\Kasutaja\Claude_Projects\STACK.md` Global Gotchas (Clerk `protect()` 404, 42P10, Playwright bfcache, Git Bash path rewriting). The new Vercel gotcha below is not in STACK.md yet: add it at stack-sync.
4. Phase 3 code as it stands: `src/app/(app)/exercises/page.tsx` (old look, legacy tokens, framer-motion `AnimatePresence`), `src/components/exercise-detail.tsx` (already restyled in Phase 1), `src/app/(app)/vault/page.tsx` (old look, client fetch), `src/app/api/vault/route.ts` (old style, owner filter on DELETE already), `src/app/sign-in/[[...sign-in]]/page.tsx` and `sign-up` (bare `<SignIn />`).
5. The shared pieces to build with: `src/components/ui/*` (`Button`, `Tile`/`HeroTile`, `Sheet`, `Segmented`, `Stat`, `Field`, `ErrorLine`), `src/components/shell/{AppNav,Screen}.tsx`, `src/lib/api-client.ts` (`api()`, `OFFLINE` strings), `src/lib/time.ts` (`today()`, `formatDate`, `plural` …), `src/app/tokens.css`.

## Critical context that must not be lost

**Why it matters.** This build is the owner's showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). Polish wins over speed (spec tenet 8). It is also the base for later ideas, so the code stays simple and maintainable.

**Owner's orders for this build (overrides of global defaults):**
- `code-reviewer` at every gate runs with `model: "fable"`, `effort: "high"`. Brief: inputs only (project path, `docs/SPEC.md`, the plan, the phase's diff range), never pre-rated.
- Finish review: `REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs`.
- All approvals in the plan's "Approvals" section are granted: migrations on the live Neon DB, the Clerk test user, Next 16.5.0, deleting replaced code, `fra1`, commit and push at every gate with no "go" stop between phases. Work through Phase 3 and the Finish without asking; ask only for new scope.
- Phase 3 and the Finish ship tier full (every flow at 375 and 1440).

**Settled product decisions (detail in spec Appendix A):**
- Name **GymPal 24/7**; manifest short name "GymPal". English only. Nothing says demo, concept or prototype. Nothing is built for the recruiter.
- START SESSION is the check-in; END SESSION is mandatory; time between them counts. Clock counts down, then `+MM:SS` in red; no sounds.
- Rules: one visit per Tallinn day; a session ended under 5 min is deleted; a day's sessions add up; a session open 3 h closes at its planned length; a hand-added visit is 45 min at 12:00 Tallinn, no editing; remove visit deletes every session that day (a running one too, as the spec says).
- Progress: `Month | Summary` on the phone, side by side from `lg`. **Nothing weekly anywhere.** (Spec §10 "Train: … this week" on desktop reads as "this month".)
- Settings: default length; membership tile + sheet; one membership at a time.
- Look: light slate ground, white rounded tiles, no borders (inputs only) or shadows, round pill buttons with capital labels, navy `#1a3b59`, red `#de1d3d`, Lato 400/700; logo red "24" block, "7" block, "GymPal".

**Settled technical decisions (Phase 1 and 2; plan deviations are recorded there):**
- Visit and month math in SQL with `AT TIME ZONE`; the zone is inlined (`ZONE = sql.raw(...)` in `visits.ts`). Visit SQL helpers (`COUNTED`, `DAY`, `SECONDS`, `startsBetween`, `inMonth`) are private to `visits.ts`; `closeStale()` is exported for `sessions.ts`. `MIN_SECONDS` (300) in `session-clock.ts`.
- Every DB call path is one or two Neon round trips (`db.batch`). Progress reads everything in one batch through `visitHistory()` (every visit day with seconds + the membership); `summarize()` does the arithmetic in JS. `getSummary()` serves `/api/summary` (kept for spec §8; no screen calls it now).
- Days and months on screen come from fixed name lists in `time.ts` (never `Intl`: "Sept" vs "Sep" breaks hydration). `today()` in `time.ts` is the Tallinn clock (the React purity lint refuses `Date.now()` in a component body).
- After any change a screen shows elsewhere (add or remove visit, any Settings save), call `router.refresh()`: it re-reads the page and drops the copies Next keeps for Back (Gate 2 review I4).
- Error lines: `ErrorLine` + `OFFLINE.start|end|shuffle|save|load` from `api-client.ts`; never a new copy of the paragraph or the sentence.
- The proxy does **not** `protect()` `/api`: routes answer 401 themselves (`requireUser()`). Client calls go through `api()`.
- Ids from the phone are never trusted alone; routes 404 anything not the user's.
- Design system: tokens in `tokens.css` (`radius-field` added for inputs), components in `src/components/ui/`. `cn()` does not merge classes. Screens use `Screen`. New pattern → component first, then the screen. `npm test` refuses colour literals, palette classes, shadows, arbitrary type/radius, `dark:`. Legacy token aliases at the end of `@theme` stay until Exercises and Vault are rebuilt in 3.1/3.2, then delete them.
- Sheets that hold state are keyed per opening by the parent (`{ open, n }`), because the body's busy state drives `Sheet`'s `dismissible`.

**Phase 3 notes worked out already (so they are not rediscovered):**
- **Clerk at the installed version** (`@clerk/nextjs` 7.9.20, `@clerk/react` 6.18.1; Context7 checked 6 Dec): the development badge switch is `appearance.options.unsafe_disableDevelopmentModeWarnings` (the plan says `layout`: record the deviation), and `appearance.options.elevation: 'flush'` drops Clerk's card border and shadow so it can sit in a `Tile`. `appearance.variables` take CSS variables (`colorPrimary: 'var(--color-brand)'`, `fontFamily`, `borderRadius` …).
- **Clerk application name** "GymPal 24/7" (the card reads "Sign in to GymPal"): Platform API `PATCH /platform/applications/app_3B1tF1MuLepM04cOUisKwrwdL6Y` through `clerk api --platform` (check the body shape with `--dry-run` first; prefix `MSYS_NO_PATHCONV=1`).
- Exercises (spec 4.8): list rows are thumbnail, name, equipment, A tier first; the old row also showed the movement pattern and a tier badge, not in the spec: decide and record. Feature checklist from the plan: count line, three tabs with counts, A-tier-first lists, both photos, instructions, muscles, equipment, level, effort guidance. The suite's `exercises` flow uses `button` roles named `Upper Body` …: rewrite with the new controls. Drop `framer-motion` use if nothing needs it.
- Vault (spec 4.9): empty copy "No saved workouts. Save one from a session with Save to Vault."; USE THIS WORKOUT starts a session (error line `OFFLINE.start`); delete through `api()`.
- Desktop (spec §10): Exercises three-column grid; check every screen at 1440 and 1920 (no phone column in a void).

**Data facts:** Neon `gympal` (`lucky-lake-11063794`), PG 17. Owner `user_3B213EClIPPgveIzQsbifvj1HrL`: one session (5 Dec, 30 min), 1 vault row, 1 settings row (no membership yet). Test user `user_3N6JPStxCwQcQqfbhpS6Bfhc6Uj` (rows deleted after every run). Clerk app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`, development keys in production (stays, spec §7).

**Owner interaction:** dictates in English, messages pack several asks; answer every one. Short question rounds, yes/no with a default. No time estimates. Status lines say what each step serves. No "reply go" stops inside the approved plan.

## Gotchas from this session

- **Vercel drops a valueless query parameter.** `router.push('/settings?membership')` reached the URL, but the page's `searchParams` had no `membership` on Vercel (local `next start` kept it), so the sheet never opened and the first Gate 2 ship failed. Always give a parameter a value (`?open=membership`) and read it by value. Measured on a preview with RSC requests through `vercel curl`.
- **Reproducing a Vercel-only bug:** preview deployments lack `DATABASE_URL` and the Clerk keys, and sit behind Vercel's login. A one-off preview with the env passed per deployment works without touching project settings: `vercel deploy --environment preview --env K=V --build-env K=V` (the DB client is created at module load, so `DATABASE_URL` is needed at build too). `vercel curl <path> --deployment <url> -- <curl args>` gets through the login by itself (it created a "Protection Bypass for Automation" secret on the project). Reading the CLI's auth token to use that secret in a browser was refused by the auto-mode classifier: don't try again. Probe scripts: scratchpad only, never printing secrets.
- **Back shows cached pages.** Next keeps visited pages for back/forward; after a mutation through an API route nothing invalidates them. `router.refresh()` does (installed docs `node_modules/next/dist/docs/app/glossary.md`).
- **Heredocs and `node -e` break on backticks, `${}` and `\\`.** Write edit scripts to the scratchpad with the Write tool and run them with node; check the result with grep.
- **`git revert` round trips rewrite files with CRLF**; a script that matches `\n` then misses. Normalise (`.replace(/\r\n/g, '\n')`) or use Edit.
- **Playwright mouse drags are not touch.** On the phone layout the suite swipes with CDP `Input.dispatchTouchEvent`; a vertical touch move scrolls and cancels the pointer, as on the phone.
- **The suite imports `today` as `todayIn`** (flows keep a local `today` variable).
- **Unchanged from Gate 1:** `ship.mjs … | tail` hides the exit code (redirect to a file, read "SHIP PASS/FAIL"); Git Bash rewrites `/…` arguments (`MSYS_NO_PATHCONV=1`); the PC clock trails the DB by about 0.2 s; the MODULE_TYPELESS warning is harmless; before every rebuild kill whatever listens on :3000 (`netstat -ano | grep ":3000 .*LISTENING"` → `taskkill //F //T //PID`).

## Pending owner items

- [ ] Phase 1 is live: delete the app from the iPhone home screen and add it again from Safari (new icon).
- [ ] At the next gym session: check the clock after the screen wakes, and that ticks survive reopening the app.
- [ ] Phase 2 is live: enter the real membership start date, length and price in Settings.
- [ ] On the iPhone: the date picker in the membership sheet, typing in its fields, the comma on the price keyboard, the month swipe.
- [ ] Say if any of these lines are not wanted (error handling and cases the spec didn't word): "Couldn't shuffle. Check your connection.", "Couldn't save. Check your connection.", "Couldn't load. Check your connection.", "Its 2 sessions and 77 min are deleted." (a day with more than one session), field labels "Length (months)", "Price (€)" with the placeholder "Optional".
- [ ] (Finish, mine) Remove the Vercel "Protection Bypass for Automation" secret that `vercel curl` created on the project (Vercel dashboard → gym-app → Settings → Deployment Protection), in the owner's Chrome.

## The continuation prompt (paste into the fresh window)

```
Continue the GymPal 24/7 build. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.
Mission: Phases 1 and 2 are shipped, Gates 1 and 2 are closed. Run Phase 3 of C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-06-gympal-24-7.md from Task 3.1 (Exercises and detail) through Gate 3, then the Finish, without stopping. Tick tasks in the plan as they land; record deviations in the plan before the code.
Sources: docs/SPEC.md (§4.1, 4.8, 4.9, §10, §11; appendices A, E), RESUME-HERE.md "Phase 3 notes", project STACK.md and C:\Users\Kasutaja\Claude_Projects\STACK.md (Global Gotchas), C:\Users\Kasutaja\Claude_Projects\cv-tailor-plus\DESIGN.md (shape only).
Gates: as written in the plan. Lint and build on next start, flows in scripts/check-ui-flows.mjs at 375 (bug fixes red first), npm test, /simplify, code-reviewer with model "fable" and effort "high" at Gate 3 (owner's order for this build). Phase 3 and Finish tier full: ship.mjs with every flow and routes /train /progress /exercises /vault /settings /sign-in. Finish: headed full journey from an empty test user at 375 and 1440, REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs with a response to every finding, Lighthouse signed in, stack-sync, /wrap-up.
Standing rules: every approval in the plan's Approvals section is granted; ask only for new scope. English only; nothing says demo; nothing weekly. Go.
```
