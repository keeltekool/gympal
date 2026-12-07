# GymPal 24/7, drag to reorder in the routine builder: Build Plan

**Status: finished and live 8 Dec 2026** (ship `0eaf16f`, `dpl_5b2oNwf1sfFpXcpSUrhounzoeD6G`). Gate 1 record under the phase.

**Goal:** a grip on every row of the routine builder that moves the exercise to a new place in the list, by touch on the phone, by mouse and keyboard on desktop.
**Spec:** `docs/SPEC.md`, "Spec update 2 (7 Dec 2026): drag to reorder in the routine builder" at the end (U2.1 to U2.8), on top of the spec and Addendum 1.
**Stack (lockfile):** next 16.5.0, react 19.2.3, tailwindcss 4.2.1, lucide-react 0.577.0, typescript 5.9.3, Playwright 1.61.1 (from `~/.claude/scripts/node_modules`). New: `@dnd-kit/react` 0.5.3 and `@dnd-kit/helpers` 0.5.3, exact.

## Read first (a fresh window has no other context)

1. `STACK.md` (commands, test user, gotchas).
2. `docs/SPEC.md`: A1.4.4 (the builder) and Spec update 2 in full.
3. This plan.
4. `src/components/vault/RoutineBuilder.tsx` and the `routines` flow in `scripts/check-ui-flows.mjs` (helpers `tapLibrary`, `vaultMeta`, `sheet`, `backOnline`, `ROW_AND_LEGS`).

## Approvals

The owner's go (pasting the continuation prompt) covers all of these; work to the end without stopping for permission.
1. Installing `@dnd-kit/react` and `@dnd-kit/helpers`, both `0.5.3`, exact (`--save-exact`).
2. Commit and push to `master` at the gate; Vercel deploys production.
3. Tests sign in as the Clerk test user only and delete its rows at the start and end.

Ask only for new scope. Anything in U2.8 stays out.

## Global constraints

- Tenets 9 and 15: the builder gains one control per row (the grip). Nothing else on any screen changes.
- Design system first: tokens in `src/app/tokens.css`, components in `src/components/ui`. `cn()` joins without merging: one class per property. `npm test` refuses colour literals, shadows, arbitrary type sizes. No card in a card. The dragged row: white tile, navy outline, no shadow.
- No visible new copy. The grip's screen-reader name is "Move <exercise name>".
- The order is the `items` array's order; SAVE sends it as today. No server or schema change.
- Context7 at the installed version before using any `@dnd-kit` API, and the installed package's `.d.ts` files as the final word (Context7 served current docs, not a 0.5.3 snapshot, on 7 Dec).
- Every bug fix gets a suite step run red on the old build first. New behaviour gets a step, no red run. New offline steps use `backOnline`.
- Verify: `npm run lint`, `npm test`, `npx next build && npx next start -p 3000`, `node scripts/check-ui-flows.mjs http://localhost:3000`; deploy only with `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs [--flows a,b] <routes>`.

## Phase 1: the grip

Owner sees: a six-dot grip at the left of every exercise in the routine builder; he holds it, drags rowing to the top, lets go, saves; the Vault and the next session list rowing first.

- [x] **Task 1.1: the packages** (8 Dec 2026: both at `0.5.3` exact, `tsc --noEmit` clean; Context7 served current docs again, so the installed `.d.ts` and source decided; see Deviations)
  - `npm install --save-exact @dnd-kit/react@0.5.3 @dnd-kit/helpers@0.5.3`.
  - Context7 `/websites/dndkit` for: `DragDropProvider` (`onDragEnd`, `sensors`, `plugins`), `useSortable` from `@dnd-kit/react/sortable` (`id`, `index`, `disabled`, returns `ref`, `handleRef`, `isDragging`), `move` from `@dnd-kit/helpers`, the Feedback plugin. Then read the installed types under `node_modules/@dnd-kit/react` and `node_modules/@dnd-kit/helpers` and note any difference in the plan's deviations.
  - Done when: `package.json` holds both at `0.5.3` without a caret, the lockfile is updated, `npx tsc --noEmit` is clean.

- [x] **Task 1.2: the grip in the builder** (8 Dec 2026)
  - Files: `src/components/vault/RoutineBuilder.tsx` only.
  - A row component in the same file (`useSortable` is a hook per row): `useSortable({ id: x.name, index, disabled: saving })`; `ref` on the `<li>`, `handleRef` on the grip `<button type="button" aria-label="Move <name>">` with `GripVertical` (`size-5`, `text-muted`), a 44 × 44 px target (`size-11`, as the ✕), placed before the photo. The rest of the row as today.
  - `DragDropProvider` around the `<ul>`; `onDragEnd={(event) => { setFailed(false); setItems((list) => move(list, event)) }}` (`move` leaves the list on a cancelled drag; check that in the types or by the step).
  - The dragged row (`isDragging`): white tile, `outline-2 outline-navy` (or the token the focus ring uses), rounded as the tile; no shadow. Check how the Feedback plugin draws it inside the modal `<dialog>` at 375 and in the centred dialog at 1440; if the lifted row is misplaced, configure Feedback per the docs and record it as a deviation.
  - Touch: keep the library's touch default (250 ms hold, 5 px tolerance) unless the step shows the grip scrolling the list; the grip may need `touch-none` (`touch-action: none`) so the browser does not take the gesture; check in the docs, then by the step.
  - The confirm on Back already compares `[name, items]`, so a reorder counts as a change; verify, do not add code for it.
  - Done when: the steps of Task 1.3 pass at 375 and 1440, and every existing `routines` step still passes.

- [x] **Task 1.3: suite steps (flows 24 to 27)** (8 Dec 2026: 10 steps at 375, 12 from 768, in `routines`, all passing at 375, 768, 1440, 1920 on a local `next start`)
  - Files: `scripts/check-ui-flows.mjs`, `routines` flow (and `desktop` for 1440 if it fits there better).
  - A helper `dragByTouch(page, from, to)`: a CDP session sends `Input.dispatchTouchEvent` `touchStart` at the centre of the grip `from`, waits 350 ms, `touchMove` in steps of about 10 px to the top half of `to`, then `touchEnd` (real touch events, so the pointer sensor sees `pointerType: 'touch'` and its hold delay).
  - 375: build `Squat, Leg Extensions, Rowing` (rowing last) through the library; `dragByTouch` rowing's grip onto the squat row → `listed()` reads `Rowing, Stationary`, `Barbell Squat`, `Leg Extensions`, the total is unchanged; a touch swipe on a row's name (no hold) leaves the order (flow 25); Back → "Discard this routine?" → Keep editing keeps the order (flow 26); name it, SAVE → the Vault's open row lines start with `Rowing, Stationary 10 min` (rowing is added at 10); USE THIS WORKOUT → the first card is rowing (flow 24).
  - EDIT path: EDIT that routine, drag the squat to the end, SAVE, reload → the Vault reads the new order.
  - 1440: a mouse drag by the grip (`page.mouse` down on the grip, moves, up on the target) reorders; the keyboard path: focus rowing's grip, Space, ArrowUp ×2, Space → rowing first (flow 27); Escape mid-drag leaves the order.
  - Screenshots mid-drag at 375 and 1440 (`snap` while the touch or mouse is held) to look at the lifted row.
  - Done when: these steps pass at 375 and 1440 on a local `next start`.

**Gate 1 (the Finish of this build):** lint, `npm test`, `next build` + `next start`; flows `routines, vault, desktop, journey` at 375 and 1440, `routines` and `desktop` at `--width 768` and `--width 1920`; look at the grip and the lifted row at 375, 768, 1440 and 1920; `/simplify` on the diff; no `code-reviewer` and no `review.mjs` (one control on one screen, no data, login or money). Tier: patch (a control on an existing screen; the new packages load only with the builder): `MSYS_NO_PATHCONV=1 node C:/Users/Kasutaja/.claude/scripts/ship.mjs --flows routines,vault,desktop,journey /vault`. Then `STACK.md` (the two packages pinned exact and why; a gotcha if the dialog or touch needed one), the memory note through `stack-sync`, the gate record here, `RESUME-HERE.md` removed. Owner sees: he drags rowing to the top on his iPhone.

**Gate 1 record (8 Dec 2026): closed.**
- Local, on `next build` + `next start` with the final code (after `/simplify`): `npm run lint` clean; `npm test` design check and 23/23 units; `tsc --noEmit` clean.
- Flows `routines, vault, desktop, journey` at 375 and 1440: 194/0 before midnight. After `/simplify`: `routines, vault, desktop` passed and `journey` failed at 00:05 Tallinn. The cause is the suite, not this change: the journey moves a session's start 47 min back, so the visit lands on yesterday (STACK.md gotcha). Rerun alone at 00:49: 56/0.
- `routines` and `desktop` at 768: 35/0; at 1920: 56/0.
- The grips and the lifted row looked at in mid-drag screenshots at 375, 768, 1440 and 1920. The suite also checks the lifted row's look (top layer, white, a 2 px navy outline, no shadow).
- `/simplify` (reuse, simplification, efficiency, altitude). Applied: one class string for the grip and ✕; in the suite, one read of the open workout's lines (the old "EDIT: the list follows" step uses it too), `inOrder`, visible actions, `Promise.all` for the two boxes. Skipped: `next/dynamic` for the builder (Deviation 7); dropping `disabled` or the unmoved-row guard (both are spec behaviour); a shared Vault helper in the `vault` flow (outside this diff).
- No `code-reviewer` and no `review.mjs`, as planned.
- Ship (tier patch): `ship.mjs --flows routines,vault,desktop,journey /vault`. Commit `0eaf16f`, `dpl_5b2oNwf1sfFpXcpSUrhounzoeD6G` created 8 Dec 00:50. verify-deploy PASS on `/vault` at 375 and 1440 (0 console errors, 0 failed requests); flows on production 194/0, the touch drag included.
- Docs: `STACK.md` (the packages and why exact, three gotchas, smoke test 4), a global `STACK.md` gotcha (touch drags in Playwright need CDP touch events), the memory note, `RESUME-HERE.md` removed.
- Owner's side: on the iPhone, hold the grip of rowing in the builder and drag it to the top.

## Deviations (8 Dec 2026)

Checked against `node_modules/@dnd-kit/{react,dom,helpers,abstract}` 0.5.3 (types and built source).
1. **`arrayMove`, not `move`.** `move(items, event)` types `items` as plain ids or `{ id }` objects; the builder's `Item` is `{ name, minutes? }`, the shape SAVE stores, so no `id` is added. `onDragEnd` returns on `canceled`, on a non-sortable source and on an unmoved row, then calls `arrayMove(list, source.initialIndex, source.index)` from `@dnd-kit/helpers`. This is what 0.5.3's `move` itself falls back to when items carry no id. On a cancel the OptimisticSortingPlugin puts the DOM back itself.
2. **Grip placement.** `-ml-3` on the `<ul>`, not on the `<li>`: the grip's 44 px target reaches into the tile's padding, its icon lines up with the tile edge, and `Rowing, Stationary` stays on one line at 375. A margin on the `<li>` would shift the lifted row: the library's `margin: unset` for it sits in `@layer dnd-kit`, which it prepends to `<head>`, so Tailwind's utilities outrank it. The same order keeps `bg-surface` and the outline on the lifted row.
3. **Touch: no `touch-none`.** The library's default (250 ms hold, 5 px) holds; after the hold it stops the page scrolling with its own non-passive `touchmove` listener. The suite shows a held touch moves a row and a swipe without the hold does not.
4. **Feedback plugin: defaults.** The lifted `<li>` opens as a popover in the top layer above the modal `<dialog>`, in place at 375, 768, 1440 and 1920; no configuration.
5. **Escape mid-drag.** Both sensors call `preventDefault()` on Escape, so the dialog's `cancel` never fires: the builder neither closes nor asks. Covered by a keyboard step and a mouse step from 768.
6. **Suite placement.** Flow 26 runs in the EDIT path, where the reorder is the only change (on a new routine Back asks anyway). The keyboard path, the mouse drag and both Escape steps run at every non-touch width (768 and up), the touch steps below 768. The grip locator needs `exact: true`: Playwright matches role names as substrings, and "Move Rowing, Stationary" sits inside "Remove Rowing, Stationary".
7. **Bundle.** `VaultScreen` imports the builder statically, so the packages load with the `/vault` route (dnd-kit as used: 114 KB minified, 38 KB gzip, measured with esbuild on 8 Dec), not only on opening the builder as U2.7 put it. Kept on purpose: with `next/dynamic` the chunk would load at the tap, so NEW ROUTINE and EDIT would fail without a connection (a gym basement), where today they open from the loaded page.

## Out of scope

Copied from U2.8: dragging from anywhere on the row; reordering the Vault's list, a running session or the Add exercises view; move up / move down buttons; haptics, sounds or animation beyond the library's sliding.
