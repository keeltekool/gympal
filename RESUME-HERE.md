# GymPal 24/7 — RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled — do not re-ask, do not re-litigate. Updated 9 Dec 2026, 22:45 (Tallinn).

## State
Production https://gym-app-eight-phi.vercel.app · repo `keeltekool/gympal`, branch `master` · last commit `e18ed17` (Phases 2 and 3 of the UI repair), deployment `dpl_5C3puECcvYwgoXFk37MEJM6KEhfZ` (9 Dec 22:26) · tree clean apart from this file and the plan's last lines · gates: Phase 1 (60422a9), Phase 2, Phase 3 all closed; the whole suite on production **828 passed, 0 failed** at 375 and 1440; verify-deploy PASS on seven routes; headed full journey from an empty database 60/0. **Stopped at:** the Finish (Phase 4) of `docs/plans/2026-12-09-ui-repair.md`, not started, because the build window's context passed 500k at the gate close (CLAUDE.md §10.5).

## What this project is (30 seconds)
The owner's gym PWA and his showcase for a job at 24/7 Fitness (recruiter interview about 13 Dec 2026). Single user, Google sign-in, iPhone home-screen app first. Train (START SESSION is the check-in), Session (computed clock, END SESSION), Progress (month calendar, membership summary), Exercises (68, photos), Vault (routines: Automatic and Manual lists, one DEFAULT, a builder), Settings (length, sets, membership, the home club page). Stack and commands: `STACK.md`. Spec: `docs/SPEC.md` (ends with Spec update 4, the UI repair).

## Current state — done / undone
Done this window (9 Dec):
- The owner's complaint after a gym visit (the Vault and builder from 7 to 9 Dec were "beyond embarrassing": button proportions, screens moving under the finger, no separation of automatic and manual, the default not marked) → findings F1 to F15, plan, mock v1 → v2 (the builder as two modes) → his go ("OK good, now Im satisified all!").
- Phase 1: the frame (TopBar, ActionBar, Overlay, Screen), the pieces (IconButton, Row, Tag, ActionRow, ValueChip, ConfirmSheet, Check/CheckMark, TextLink, RoutineRow), `DESIGN.md` 2.0.0, `scripts/check-design.mjs` with the screen rules (no raw control/dialog/h1/fixed in a screen file; the red run found 19 hits, 6 in the two slop files), the `/system` reference page, `scripts/check-design-visual.mjs` + `tests/visual/` baselines, the `system` flow.
- Phase 2: every screen on the frame. Phase 3: the Vault (DEFAULT tag, START SESSION, EDIT · MAKE DEFAULT · DELETE in equal cells) and the builder (Automatic | Manual, the Length tile with ROLL AGAIN, RoutineRow, the ValueChip, the ConfirmSheet, the Add view with tabs in the bar). Regression steps run red on production (8baf37f) before the deploy; the code review's Critical and 4 Important fixed; the simplify batch applied. All recorded in the plan.
- Spec update 4 in `docs/SPEC.md`; STACK.md updated; memory updated.

Undone (the Finish, Phase 4 in the plan):
1. `node ~/.claude/scripts/review.mjs` (independent adversarial review of the whole build, writes `docs/reviews/`), then a response to every finding (fixed: commit + regression step; not fixed: reason; a Critical or Important left unfixed needs the owner's yes). `ship.mjs` refuses a deploy while such a finding has no response.
2. Lighthouse signed in: `node ~/.claude/scripts/lighthouse-check.mjs https://gym-app-eight-phi.vercel.app --login scripts/lh-login.mjs /train /progress /exercises /vault /settings /settings/club /system`; fix what it lists and ship the fixes (`ship.mjs --no-flows <routes>`, then the touched flows on production yourself: the whole suite outlasts the script's 10-minute cap).
3. `/livery-push` of the GymPal system (owner's Q6: yes). Logos are never stored in Livery.
4. The owner's iPhone check (the one check we cannot run): Vault → NEW ROUTINE → Automatic 45 min → scroll, Back, Discard; Manual → ADD EXERCISES → the tabs in the bar → DONE → SAVE; the DEFAULT tag; Session's END SESSION bar; the detail's How to | Info staying put; nothing moving under the finger. Ask him for it; his findings are the next work.
5. `/wrap-up` (STACK.md is current; memory `project_gym_app.md` has the section "UI repair and the design system rulebook"; portfolio; remove this file at the end).
6. Separate yes from the owner, not part of this job: the CLAUDE.md §4 rule he is considering (every multi-screen app gets DESIGN.md + pieces + reference page + drift check before its second screen). My draft wording is in the 9 Dec chat and quoted in memory; propose it after the Finish, with the GymPal result as the proof.

## Read next (in this order)
1. `docs/plans/2026-12-09-ui-repair.md` — the findings, every phase's gate record, the code review responses, the simplify record, the ship record, the owner's calls Q1 to Q7.
2. `DESIGN.md` — binding before any UI change: the frame, the button ladder, which piece for what, the checks.
3. `docs/SPEC.md`, "Spec update 4" (the end of the file) — the behaviour as agreed, with the owner's words.
4. `STACK.md` — commands, the test user, gotchas (new ones from this window at the end of the table).
5. `docs/design/ui-repair-v2.html` — the mock the owner agreed to (open in a browser; 1 MB with the production screenshots embedded).

## Critical context that must not be lost
- **The owner's standard for this app:** polish over speed; it is the interview showcase. He uses only the phone. Every UI change gets a before/after mock from real data before he agrees (memory `feedback_ui_changes_need_before_after_mock`).
- **His calls, all settled (9 Dec):** Q1 Train's logo in the top bar, the hero keeps the month line. Q2 the `/system` page exists (signed in, not in the tab bar). Q3 "68 exercises in the library" desktop only. Q4 the mark reads DEFAULT. Q5 the open row's primary reads START SESSION. Q6 Livery push at the Finish. Q7 the only new copy is the tile heading "Length". The builder is two modes behind `Automatic | Manual`; **Manual has no length control** ("time is the combined length of added exercises"); EDIT has no mode row; switching modes never discards; a hand-picked exercise turns a new routine to Manual.
- **The rulebook is binding:** a screen places pieces, it never styles. A missing pattern goes into `ui/` or `shell/` with a specimen on `/system` first. `npm test` fails on a raw `<button|select|input|textarea|dialog|h1>` or a `fixed`/`sticky` class in a screen file. The drift check reads the word `fixed` anywhere in a screen file, comments included (ActionBar's prop is `pinned`-free now; it is `sticky`, in the flow). Re-baseline `check-design-visual` only after a system change the owner has seen; the baselines are local-build baselines (production renders the photo thumbnails differently: 0.2 to 0.5 % of pixels, in the thumbnail bands only).
- **Deploy tier for the Finish's fixes:** Patch per fix (lint, build, the touched flows at 375 and 1440 on production). The whole suite: `node scripts/check-ui-flows.mjs https://gym-app-eight-phi.vercel.app` (about 13 min, 828 steps). Never a bare `git push` for app code; docs-only commits were pushed plain this window.
- **Paid AI:** none in this app. Test user only (`gympal-check`); the owner's data is never touched by the suite.
- **Dropped for good (owner, 8 Dec):** weight logging, rest timers, streaks, charts, anything that asks for data entry during a visit.
- **Pending from earlier work, still the owner's:** migration 0005 (`CHECK (custom OR origin = 'automatic')`, finish review R2 of Spec update 3); a confirm step before Delete in the Vault (he never decided; with ConfirmSheet it is now a one-line change if he says yes).

## Gotchas from this session
- React runs a `<dialog>`'s `close`/`cancel` handlers up the component tree: a Sheet inside an Overlay closed the Overlay. Guard with `ownEvent(e)` (`ui/useBackdropClose.ts`); both pieces do.
- A percentage height (`h-full`) on a grid item's child hides the item's other children from its height: the open Vault row's body overflowed and the page could not scroll MAKE DEFAULT above the tab bar. Row has no `h-full`; the library grid passes it (one child per item).
- Playwright role names match substrings: `{ name: 'Back' }` hit the library row "Hyperextensions (Back Extensions)"; `exact: true` everywhere on Back and on the grips.
- Two dialogs are open while the builder asks a question: find the sheet with `question(page, title)`; the routines flow's `b` is the dialog named New routine / Edit routine / Add exercises; `sheetClosed` counts dialogs.
- BarText draws the total on two lines with an sr-only " · ": `getByText` with a regex matches; `innerText()` keeps the line break, normalise it.
- A `node -e "…"` with backslashes in Bash breaks on Windows; write the patch to a `.mjs` file. Files in this repo are LF on disk, CRLF in Git's eyes (warnings only). A heredoc that writes `.mjs` with backslashes is fine; `node -e` is not.
- The Clerk token lapse after an offline step can land a reload on `/sign-in` (STACK gotcha); seen once in this window, not again.
- `next build` while `next start` holds port 3000: kill the listener first (the `netstat | taskkill` line in the gate commands).

## Pending owner items
- [ ] The iPhone check (item 4 above); his findings become the next work order.
- [ ] A yes or no on the CLAUDE.md §4 design-system rule (item 6).
- [ ] Earlier: migration 0005; a confirm before Delete in the Vault.

## The continuation prompt (paste into the fresh window)
```
Continue the GymPal 24/7 UI repair. Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly; settled decisions are settled, do not re-ask them.
Mission: the Finish (Phase 4) of C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-09-ui-repair.md. Phases 1 to 3 are live (e18ed17, dpl_5C3puECcvYwgoXFk37MEJM6KEhfZ, production suite 828/0). Do, in order: node ~/.claude/scripts/review.mjs and a response to every finding (fix with a regression step, or the reason); Lighthouse signed in on /train /progress /exercises /vault /settings /settings/club /system and ship what it lists; /livery-push of the GymPal system; then ask the owner for the iPhone check listed in RESUME-HERE.md and wait for his findings; then /wrap-up.
Sources: DESIGN.md (binding before any UI change), docs/SPEC.md "Spec update 4", STACK.md (commands, test user, gotchas), the plan's gate records.
Gates: Patch tier per fix: lint, next build + next start, the touched flows at 375 and 1440, ship.mjs --no-flows then the touched flows on production; npm test must stay clean (the drift check refuses raw controls in screen files); check-design-visual against the local build only. No paid AI; test user only; no migration without the owner's yes.
Go.
```
