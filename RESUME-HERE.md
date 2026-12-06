# GymPal 24/7: RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled: do not re-ask, do not re-litigate. Updated 6 Dec 2026.

## State

- Prod: https://gym-app-eight-phi.vercel.app (still the old GymPal; nothing of the rebuild is built yet).
- Repo: `C:\Users\Kasutaja\Claude_Projects\gym-app`, GitHub `keeltekool/gympal`, branch `master`.
- Last commits (docs only): `1f61432` spec + review page + plan, `a76e7a6` why the build matters + Fable reviewer, `049b402` spec appendices A-F + plan approvals, then this handoff commit.
- Tree: clean apart from ignored pack outputs (`docs/*.packed.html`, `docs/*.artifact.html`).
- Gates: none run yet. `scripts/check-ui-flows.mjs` does not exist yet (Task 1.1 creates it).
- Where we stopped: spec complete and approved, plan written with every approval granted. **Next: Phase 1, Task 1.1.**
- Context of the session that wrote this: about 400k of 1M tokens; handed over before Phase 1 on purpose so Phase 1 gets a clean window.

## What this project is (30 seconds)

GymPal was the owner's first gym app (03/2026): it generates a full-body workout for 30, 45 or 60 minutes from 36 exercises. It is being rebuilt as **GymPal 24/7**: the owner restarted the gym on a 6-month 24/7 Fitness membership and wants every visit and every minute tracked (month calendar with crossed-out days, membership summary with cost per visit), with a session clock that survives a sleeping iPhone, in a modernised 24/7 Fitness look. He will show the app to 24/7 Fitness at a recruiter interview around 13 Dec 2026, so it must look and work like a finished product. Single user, Google sign-in, iPhone home-screen app first, desktop second.

## Current state: done / undone

Done (6 Dec 2026):
- Full read of the old code and a code-health review (spec Appendix C: 16 findings).
- 24/7 Fitness style mapping from their live CSS, site and App Store screenshots (spec Appendix B).
- Spec `docs/SPEC.md`: complete, grilled, approved on the review page ("yes to all"), with appendices A (decision log), B (style reference), C (code findings), D (environment and data), E (proposed and dropped), F (owner's own steps).
- Review page (private artifact): https://claude.ai/code/artifact/42f3f4b6-f661-4f3a-b661-c9c64defb5ac (source `docs/spec-review.html`).
- Build plan `docs/plans/2026-12-06-gympal-24-7.md`: 3 phases, approvals section, every task with files, interfaces and proof.
- Reference images in `docs/reference/` (24/7 website, App Store, door screen; the owner's sauna app month view and cards).
- `~/.claude/scripts/review.mjs` now takes `REVIEW_MODEL` (owner's yes, 6 Dec); default stays Opus 5.5. Not yet committed in the claude-setup repo (SessionEnd auto-sync commits it).

Undone: everything in the plan. Phase 1 (Tasks 1.1-1.8, Gate 1), Phase 2 (2.1-2.5, Gate 2), Phase 3 (3.1-3.4, Gate 3 + Finish).

## Read next (in this order)

1. `docs/SPEC.md`: the whole product, top to bottom, including Appendices A-F. Appendix A is the owner's decision log; Appendix E lists what must not be proposed again.
2. `docs/plans/2026-12-06-gympal-24-7.md`: the approvals (granted), global constraints, and the task list. Tick tasks in this file as they land and commit the ticks with the code.
3. `STACK.md` (project) and `C:\Users\Kasutaja\Claude_Projects\STACK.md` (global gotchas: Clerk test users, Next 16 `proxy`, drizzle push risks, `fra1`, Playwright WebKit limits, `page.clock`).
4. `C:\Users\Kasutaja\Claude_Projects\cv-tailor-plus\DESIGN.md`: the design-system shape to copy (tokens, components, drift check), not its colours or font.
5. The old code you rebuild: `src/app/(app)/workout/page.tsx`, `src/app/(app)/train/page.tsx`, `src/app/api/workout/*`, `src/db/schema.ts`, `src/lib/workout-generator.ts`, `src/lib/exercises.ts`. Run `git show` before rewriting a file and checklist its features (CLAUDE.md §7).

## Critical context that must not be lost

**Why it matters.** This build is the owner's showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). Polish wins over speed (spec tenet 8). It is also the base for many later ideas, so the code must be simple and maintainable.

**Owner's orders for this build (overrides of global defaults):**
- `code-reviewer` at every gate (1, 2 and 3) runs with `model: "fable"`, `effort: "high"`. Brief: inputs only (project path, `docs/SPEC.md`, the plan, the phase's diff range), never pre-rated.
- Finish review: `REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs`.
- All approvals in the plan's "Approvals" section are granted: migration on the live Neon DB, Clerk test user, the 5 Dec session closing at 30 min, Next.js 16.5.0, deleting replaced code, `fra1`, commit and push at every gate with no "go" stop between phases. Work through all three phases without asking; ask only for new scope.

**Settled product decisions (detail in spec Appendix A):**
- Name **GymPal 24/7** (his dictation says "Chimple"/"Simple"; the typed correction is GymPal 24/7). Manifest short name "GymPal".
- English only. No Estonian, no Russian, no switch.
- Nothing says demo, concept or prototype. Nothing is built for the recruiter.
- START SESSION is the check-in; no separate check-in button. END SESSION is mandatory. Time between them counts minute by minute.
- Clock counts down from the pick, then time over in red (`+04:12`); no sounds; no switching length.
- Rules: one visit per day (Europe/Tallinn); a session ended under 5 minutes is deleted; a day's sessions add up; a session open 3 hours closes at its planned length; a hand-added visit is always 45 minutes (12:00 Tallinn), no editing; remove visit deletes every session that day.
- Progress tab: `Month | Summary` on the phone, side by side on desktop. Month view like the owner's sauna app (`docs/reference/sauna-app-month-view.png`), red X across the date (number readable on top), today navy ring, swipe and arrows, no time stats in it. Summary: membership hero (Day N of total, days left, dates), Overall tiles (Visits, Gym time, Average, Cost per visit, Last visit), By month rows. **Nothing weekly anywhere.**
- Train: navy header with the logo and `December: 3 visits` (replaces the old weekly bar and streak), length picker, START SESSION, last session row.
- Settings: default length; membership tile + sheet (start date, length 1-24 months default 6, optional price); one membership at a time.
- Look: light slate ground, white rounded tiles, no borders or shadows, round pill buttons with capital labels, navy `#1a3b59`, red `#de1d3d`, Lato (400/700, 900 italic for the logo). Logo order: red "24" block, "7" block, "GymPal" (on navy the 7 block is white with a navy 7). App icon and favicon: the two blocks alone.

**Settled technical decisions (spec §5, §7, §8; plan constraints):**
- Rebuild the core in the same repo; keep stack, catalog, 72 photos, generator, swap, shuffle, Vault, Clerk.
- The clock is `now - started_at` from the server; recomputed every second and on `visibilitychange`. The running session is copied to `localStorage`, pending ticks flushed on `online`.
- `started_at`/`completed_at` become `timestamptz` (old values read as UTC); new columns `source` ('workout' | 'manual'), `title`; `user_settings` gets `membership_start`, `membership_months`, `membership_price_cents`. Migration as a plain SQL file run by a node script, never `drizzle-kit push` on data.
- Visit and month math in SQL with `AT TIME ZONE 'Europe/Tallinn'`; time cutoffs as `now() - interval` in SQL.
- Membership period: start + N calendar months (31st clamps to month end), last day = that − 1 day; 29 Nov 2026 + 6 months = 29 Nov to 28 May, 181 days.
- Cost per visit = price ÷ visits in the period; By-month bars scale to max(busiest month, 12).
- New routes `/api/session`, `/api/session/[id]/end`, `/api/session/[id]/exercise/[exerciseId]`, `/api/session/[id]/shuffle`, `/api/train`, `/api/visits`, `/api/visits/[date]`, `/api/summary`, `/api/settings`; old `/api/workout/*` deleted in Phase 2. Every query filters on the Clerk user id.
- Tests sign in as a separate Clerk test user (development instance) with a sign-in token; tests never touch the owner's visits. The 3-hour rule is tested by inserting a session 4 hours back for the test user.
- Bug fixes get Playwright regression steps that fail on today's production before the fix (plan Task 1.1 steps a, b, c).

**Data facts:** Neon `gympal` (`lucky-lake-11063794`), PG 17.12, 7.6 MB. One session (owner, 2026-12-05 12:12 UTC, 30 min, never ended, 0/5 ticked), 5 exercise rows, 1 vault row, 1 settings row. Clerk app `app_3B1tF1MuLepM04cOUisKwrwdL6Y`, development keys in production. Not Supabase.

**Owner interaction:** dictates in English, messages pack several asks; answer every one. Short question rounds, yes/no with a default. No time estimates. Status lines say what each step serves. He wants independent progress: no "reply go" stops inside the approved plan.

## Gotchas from this session

- A long `cat >> file <<'EOF'` heredoc full of quotes and backticks failed in the Bash tool ("unexpected EOF"). Use Write or Edit for text with quotes, backticks or `\\`.
- `.env.local`: read only with Grep in count mode. To query the DB from a script, read `DATABASE_URL` inside the script and import `@neondatabase/serverless` through an absolute Windows file URL (`file:///C:/Users/Kasutaja/Claude_Projects/gym-app/node_modules/@neondatabase/serverless/index.mjs`); a `file:////c/...` Git Bash path fails.
- The html-plan pack: `node C:/Users/Kasutaja/.claude/plugins/cache/claude-community/html-plan/1.0.0/skills/html-plan/runtime/pack.mjs docs/spec-review.html --root <repo> --artifact`; republish `docs/spec-review.artifact.html` to the same artifact URL if the page changes.
- `review.mjs` takes no arguments; the model override is the `REVIEW_MODEL` env var.
- The 24/7 timetable page (`/tunnip/`) is a third-party Compucash widget; it rendered blank in devtools. Not needed.
- Lato on Google Fonts has only 100, 300, 400, 700, 900: no 500 or 600.

## Pending owner items

- [ ] After Phase 1 is live: delete the app from the iPhone home screen and add it again from Safari (new icon).
- [ ] At the next gym session after Phase 1: check the clock after the screen wakes and that ticks survive reopening the app.
- [ ] After Phase 2 is live: enter the real membership start date, length and price in Settings.

## The continuation prompt (paste into the fresh window)

```
Build GymPal 24/7. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly: settled decisions are settled, do not re-ask them.
Mission: run the approved plan C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-06-gympal-24-7.md from Phase 1, Task 1.1 (click-through suite with a Clerk test user; regression steps a, b, c must fail on production first), through Gate 1, and keep going into Phase 2 and Phase 3 and the Finish without stopping. Tick tasks in the plan as they land.
Sources: docs/SPEC.md (complete, appendices A-F), docs/reference/, C:\Users\Kasutaja\Claude_Projects\cv-tailor-plus\DESIGN.md (shape only), project and global STACK.md.
Gates: as written in the plan. Clean lint and build on next start, Playwright flows at 375 in scripts/check-ui-flows.mjs, npm test design drift check, /simplify, code-reviewer with model "fable" and effort "high" at every gate (owner's order for this build), ship.mjs tier full at Gate 1. Finish: REVIEW_MODEL=claude-fable-5-2 node ~/.claude/scripts/review.mjs.
Standing rules: every approval in the plan's Approvals section is granted; ask only for new scope. English only; nothing says demo; nothing weekly. Go.
```
