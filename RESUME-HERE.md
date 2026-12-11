# GymPal 24/7 — RESUME HERE

> Fresh-session entry point. Read top to bottom, then the "Read next" files in order.
> Settled decisions are settled — do not re-ask, do not re-litigate. Updated 11 Dec 2026.

## State
Production https://gym-app-eight-phi.vercel.app · repo `keeltekool/gympal` (public), branch `master` · last app deploy `f85fb22` (`dpl_CxKpPiqtgK7KrN8T6rmQFSN35hck`, the UI repair's Finish; whole suite on production green) · this handoff commits the confirmed spec and the plan · **the owner said GO on the build plan** `docs/plans/2026-12-11-accounts-and-gyms.md` (Spec update 5) · **Stopped at:** Phase 0 done; **Phase 1, Task 1.1 (the design mock) is next and runs in this fresh window**, by the owner's order.

## What this project is (30 seconds)
The owner's gym PWA (iPhone home-screen app first, desktop second): Train (START SESSION is the check-in), Session (computed clock, END SESSION), Progress (month calendar, membership summary), Exercises (68, photos), Vault (routines: Automatic and Manual, one DEFAULT, a builder), Settings. Google sign-in through Clerk. Design system `DESIGN.md` 2.1.0, binding before any UI change. Stack, commands, test user, gotchas: `STACK.md`.

## Current state — done / undone
Done (11 Dec 2026):
- The UI repair finished and shipped (DESIGN.md 2.1.0; finish review answered; Livery package at https://livery-sooty.vercel.app/systems/gympal).
- Spec update 5 written, grilled in two rounds, confirmed on the review page (https://claude.ai/code/artifact/6dd67603-6968-4ce9-baa2-3f5075198d2b): `docs/specs/accounts-and-gyms.md`, status `SPEC: complete`. Its principles (tenets 24 to 30) are also at the end of `docs/SPEC.md`.
- Keila Keskus collected the way Keila Vesiveski was: `docs/gyms/keila-keskus/` (README with sources, `equipment.json` with evidence per station, 40 gallery photos and the opening image at 2400 px).
- Build plan `docs/plans/2026-12-11-accounts-and-gyms.md`: Phase 0 done (Task 0.1 applied the review answers; Task 0.2 is this handoff).

Undone (the plan, in order):
1. **Phase 1, Task 1.1: the design mock** (this window). Then Gate 1: the owner approves it, in his words, quoted into the plan. Nothing else is built before that.
2. Phase 2: spikes S1 (row-level security with Clerk on Neon, both documented ways, measured), S2 (confirming identity for a Google-only account before a delete), S3 (a throwaway Clerk user per suite run).
3. Phase 3: accounts and isolation (migrations 0005 expand, 0006 row-level security, 0007 contract; the data layer; routine cap 50; the second test account; flow `accounts`).
4. Phase 4: gyms as a module (system pieces first, migration 0008 gyms with Vesiveski, Keskus and Other gym, the gyms lib, the screens, flow `gyms`).
5. Phase 5: the selected gym drives the generator, Swap and Create automatically (flow `gymworkouts`).
6. Phase 6: account deletion, sign-out clearing, the Clerk webhook (flow `delete`).
7. Finish: headed journey, `review.mjs` (the fresh-agent adversarial review against the spec) with a response to every finding, Full-tier ship, Lighthouse, fold the spec into `docs/SPEC.md`, `/wrap-up`, the owner's iPhone check.

## Read next (in this order)
1. `docs/plans/2026-12-11-accounts-and-gyms.md` — the plan: tasks, interfaces, gates, the end-to-end proof table, review focus, pre-flight.
2. `docs/specs/accounts-and-gyms.md` — the spec: every screen with its copy, the data model, the 20 stations, Medium, flows, routes, exclusions; §12 holds every owner decision with his words.
3. `DESIGN.md` — binding for the mock: the frame, the button ladder, which piece for what, the checks.
4. `docs/gyms/keila-vesiveski/README.md` and `docs/gyms/keila-keskus/README.md` (+ their `equipment.json` and `photos/`) — the real content the gym views show.
5. `docs/design/ui-repair-v2.html` — the format of the last mock the owner approved (today's production screenshots beside the drawn proposal, a reason per change).
6. `STACK.md` — commands, the test user, gotchas.

## Critical context that must not be lost
**The build's purpose (owner, 11 Dec 2026):** each person gets their own GymPal: "Separate users, separated: their own setup, their own routines, … their own setup where they put their gym membership. Also separate home gyms." "I need assignment to be proper production SaaS-ready multi-tenant … building already with the imagination of being large." "Avoid this … backwards fixing, which is tedious and overpriced … create a proper foundation." He shares it first with a friend whose gym is in Thailand, then a close circle. "Quality is upmost": end-to-end testing stressed, and a separate fresh-agent adversarial review against the spec (`review.mjs` at the Finish; `code-reviewer` at the gates that touch login, shared data and deletion).

**Settled decisions (do not re-ask; his words in spec §12):**
- Gyms are central only: "Nobody can add gyms, only centrally." No gym editor, no gyms owned by users.
- Keila Vesiveski is rebuilt from the ground up on the gym model; its old page was "a … static thing, like a … corner cut … It's not structured." Keila Keskus is the second gym, collected from public material: "You do the exact scraping to get all available data … and you are based on that." Its stations are decided from the club page and the photos (spec §4.3); what is not seen is not counted.
- "Choose your gym" is "its own separate structured feature, modular, bc gyms and data is different."
- Other gym: for anyone whose gym is not listed. "B – yes – other too and this takes this Medium stance (define it somewhere) … just duplicate existing Vesivärava under other as a site – meaning take the machinery default from there – but this other has 'blank' view in the app." Medium = Vesiveski's stations copied once; the view is blank.
- The selected gym is the gym the app works from: "Whatever gym is selected under gym is the default gym at that moment – from what the app aligns and displays." No gym stored per visit. No Download my data.
- Routines are never changed by a gym switch: "routine is a routine – he can delete and create new."
- Review page answers: routine cap **50**; a movement slot the gym cannot fill is **left out**; copy lines unchanged.
- Out of scope: domain and Clerk production instance ("I have no plan with the domain"), time zones ("Don't worry about going international yet"), currencies, roles, admin, organisations.
- The design mock runs here, in a fresh window, and he approves it "there and then all else build follows". The words on the gym tile and the gym list are decided in the mock (his phrase: "Whatever gym is selected under gym is the default gym").

**How to do the mock (owner's standing rules):** a before/after mock from real data with today's production screenshots beside each proposed screen and a reason per change; built from the `/system` pieces and DESIGN.md 2.1.0 (a missing piece is named, and enters the system in Phase 4 before any screen uses it); `impeccable` for its `reference/craft-floor.md` principles only, none of its process (no context script, no PRODUCT.md, no questions, no review agents); no new UI text beyond the spec's lines without his yes; no bells and whistles. Screens: Settings (gym tile, Account with DELETE ACCOUNT), the gym list (24/7 Fitness section, Other gym last, the selected mark), the gym view for Keila Vesiveski, Keila Keskus and Other gym, Where do you train?, the Delete account sheet, the sign-in line after a delete; phone 375 and desktop 1440. Publish as a private artifact (`docs/design/accounts-and-gyms-v1.html`) and give him the link.

**After his approval (same window):** continue Phase 2 onward exactly as the plan says; his GO covers the plan's pre-flight list with its defaults (production migrations after each gate with his row counts checked, Neon branches, Clerk dashboard steps that I drive and he clicks the final approve on, Vercel env vars, one `ship.mjs` per phase). Anything outside the plan: one line to him while unblocked work continues.

**Working with the owner:** he dictates; a message can hold several asks: answer every one. A question gets its answer first. Prose with an opinion, never option boxes; grill rounds short; never ask him a fact I can find myself (he was angry when asked to confirm Keskus's machines and whether users add gyms); never re-ask a settled decision. Facts and photos are mine to collect.

**Standing build rules:** CLAUDE.md §2 (ship through `ship.mjs`, verify on production), §7 (regression step red before every bug fix, root cause first), §9 (subagents read-only in this repo; `code-reviewer` on Opus 5.5 high, inputs only), §10 (one phase at a time, tick tasks in the plan and commit them, gate before the next phase, context check at each gate close). No paid AI. Test accounts only; the owner's data is touched only by the planned migrations, with counts before and after.

## Gotchas from this session
- **The html-plan review page keeps answers in the viewer's own browser.** Reading the published artifact shows nothing; the owner must press Respond, then Copy response, and paste (or screenshot) it.
- **Local and production share one Neon database** (`.env.local` points at production). Every migration runs first on a Neon branch for the local gate (`neonctl branches create`), then on production with counts before and after. Expand, deploy, contract: never drop a column the live code still reads.
- **The Clerk CLI is not linked in this folder:** `clerk config pull --app app_3B1tF1MuLepM04cOUisKwrwdL6Y` (the instance has email off, `sign_up_mode: public`, Google with Clerk's shared credentials).
- **Mobile emulation hides horizontal overflow:** a page wider than 375 is zoomed out, and the only sign is `innerHeight` above the viewport (821 for 812). The `session` flow now checks `scrollWidth`.
- **`scrollbar-gutter: stable` cannot stop the dialog-open jump** on Windows (Chrome drops the gutter under any overflow lock); headless Chromium reserves the gutter yet hides scrollbars, so desktop centring is measured against the html element's width.
- **Windows locks a folder that a shell sits in:** the Livery push failed with EPERM while the session's working directory was inside `livery/.shots`. Run tools from the repo root.
- **`node -e "…"` with backticks or `\'` in Bash breaks:** write the patch to a `.mjs` file (MEMORY rule).
- The suite's `journey` and `session` flows fail in the first 47 and 6 minutes of a Tallinn day (STACK gotcha); run them alone after 00:48.

## Pending owner items
- [ ] Approve the design mock (Gate 1) — next.
- [ ] From earlier work, not part of this build unless he says so: migration `CHECK (custom OR origin = 'automatic')`; a confirm before Delete in the Vault; R5 (MAKE DEFAULT is wider than its cell at 375: shorter label or smaller step); the CLAUDE.md §4 design-system rule he is considering; the UI repair's iPhone check.

## The continuation prompt (paste into the fresh window)
```
Continue the GymPal 24/7 build of Spec update 5 (one GymPal per person: accounts, central gyms, deletion). Read C:\Users\Kasutaja\Claude_Projects\gym-app\RESUME-HERE.md first and follow it exactly; settled decisions are settled, do not re-ask them.
Mission: Phase 1, Task 1.1 of C:\Users\Kasutaja\Claude_Projects\gym-app\docs\plans\2026-12-11-accounts-and-gyms.md: the design mock of Settings (gym tile, Account with DELETE ACCOUNT), the gym list, the gym views of Keila Vesiveski, Keila Keskus and Other gym, Where do you train?, the Delete account sheet and the sign-in line after a delete, at 375 and 1440, from real data with today's production screenshots beside each and a reason per change. Publish it as a private artifact, give me the link and wait for my approval (Gate 1). After I approve, continue Phase 2 onward exactly as the plan says.
Sources: C:\Users\Kasutaja\Claude_Projects\gym-app\docs\specs\accounts-and-gyms.md (the spec, decisions in §12), C:\Users\Kasutaja\Claude_Projects\gym-app\DESIGN.md (binding), C:\Users\Kasutaja\Claude_Projects\gym-app\docs\gyms\ (both clubs' material and photos), C:\Users\Kasutaja\Claude_Projects\gym-app\docs\design\ui-repair-v2.html (the mock format I approved last time), C:\Users\Kasutaja\Claude_Projects\gym-app\STACK.md.
Gates and rules: every phase's gate as written in the plan (clean build, its flows in Playwright at 375 and 1440 on a Neon branch, /simplify, code-reviewer on the phases touching login, shared data and deletion, ship.mjs and the flows on production); migrations expand, deploy, contract, with my row counts before and after; regression step red before every fix; quality is utmost; the fresh-agent adversarial review (review.mjs) against the spec at the Finish with a response to every finding. No paid AI; test accounts only. Go.
```
