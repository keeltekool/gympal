---
version: 2.6.0
updated: 2026-12-23
---

# GymPal 24/7 design system

Read this before any UI change: a new screen, a control on an existing one, a copy or CSS tweak. Values live in the code this file points at; this file says what goes where. Spec: `docs/SPEC.md` (§2 tenets, §7, Appendix B). The repair that made this binding: `docs/plans/2026-12-09-ui-repair.md`, mock `docs/design/ui-repair-v2.html`.

## 1. What it is

24/7 Fitness colours on calm tiles: navy and red, Lato, white tiles and white bars on a light slate ground, round controls, no borders (inputs excepted), no shadows, light only. A phone app first; every screen also has a real desktop composition.

| What | Where |
|---|---|
| Tokens (colour, type steps, radii, bar heights) | `src/app/tokens.css`, Tailwind v4 `@theme`: every token is a utility (`bg-surface`, `text-small`, `rounded-tile`, `h-top-bar`) |
| Pieces | `src/components/ui/` (controls, rows, sheets, overlay) and `src/components/shell/` (Screen, TopBar, ActionBar, navigation) |
| Reference page | `/system`, signed in, not in the tab bar: every piece in every state (`src/components/system/SystemScreen.tsx`) |
| Checks | `scripts/check-design.mjs` in `npm test`; `scripts/check-design-visual.mjs <base>` and `scripts/check-ui-sweep.mjs <base>` at gates |
| Logo | `src/components/brand/` (drawn paths; the only place a colour literal may live) |

## 2. Tenets

1. **The code is the system.** Tokens and pieces in the repo are the truth; this file points at them.
2. **Screens assemble, they don't style.** A screen places pieces and lays them out with flex, grid and gap. Colour, type size, corner and fill come from tokens through pieces or role utilities, never from literals.
3. **A pattern enters the system before it enters a page.** A missing piece or state is added to `ui/` or `shell/` with its specimen on `/system`, then used. Never hand-built inside a screen file.
4. **A rule a machine can check is a check.** `npm test` fails on drift (§6); a gate compares `/system` with its baseline.
5. **One frame, one ladder, one question.** Every screen has the frame in §3, every button a place on the ladder in §4, every question is a sheet.
6. **Nothing moves under your finger.** Bars are opaque and stay; an overlay locks the page under it; motion is colour only.
7. **Light only, 24/7 colours only.** No dark mode, no new hue without the owner's yes.

## 3. The frame

Every screen and every full-screen overlay is three parts:

- **TopBar** (`shell/TopBar`): on the phone a white sticky bar, 52 px plus the notch. Everything in it stands on the content's own lines: the arrow's icon or the title at the left edge, the action's label at the right. The first line of the title is 26 px from the bar's top on every screen and width, the arrow and the action on that line. A back arrow when the view was pushed (the gym list, a gym's view) or opened over another (an overlay); the title at `text-title` (a page title one line; an overlay's title, an exercise's name, wraps); Train shows the logo instead; at most one action at the right, a `text` Button (the bar cancels its side room). An optional second row, same white (the bar is `on-surface`, so the control's track shows on it), holds a Segmented control that must stay in view while the list scrolls (Exercises, Progress, the detail's How to | Info, the builder's mode and its Add view's tabs); `barOn="phone"` when the desktop composition shows that control in the content. From lg the bar is the static title row on the ground under the desktop navigation, at `text-display`, the second row's control at the right of the title. Train has no row there: the navigation carries the logo, so its content starts 32 px under it.
- **Content** on the ground, 12 px under the bar, scrolling; a page opens at its top. Tiles stand 12 px apart, 16 from lg; the rows of a list 8, 12 from lg (`RowList`); a small heading 12 px over its control. Tiles side by side start their headings on one line. Nothing inside the content is `fixed` or `sticky`. A short screen whose action belongs in the thumb's reach (Train) takes `max-lg:fill-phone` and pushes that group down with `mt-auto`; a line that comes and goes there has its room kept (tenet 6). `Screen` draws the bar and the content from its props (`title`, `logo`, `back`, `action`, `bar`, and `footer` for a screen that ends in an ActionBar: it then owns a screen-high column, so the bar sits at the bottom edge on a short page too).
- **Bottom bar**: the tab bar on the five root screens and the pages pushed from them (`shell/AppNav`), the active tab's icon and label red as in the desktop navigation; an `ActionBar` on an overlay (SAVE, DONE) and on Session (END SESSION). It stays in the flow after the content and sticks to the screen's bottom edge, so nothing has to clear it. White; the home bar's inset is inside it. It holds `BarText` and one md Button, or one lg Button alone.
- **Overlay** (`ui/Overlay`): the same frame as a modal `<dialog>` over a page (the routine builder, the exercise detail). Scrolling content goes in an `OverlayBody` (two side by side from lg); a control that must stay above a scroller (the library's tabs) is its `head`. A list in it scrolls all the way to the bars. The page under it is locked (`globals.css`). Back, Escape, the phone's gesture and a tap beside it call `onBack`.
- **Sheet** (`ui/Sheet`): a box from the bottom (the membership form, a day) and, as `ConfirmSheet`, the one shape for a question: title, optional `line` saying what goes, two lg Buttons stacked, the answer that goes ahead on top. `working` is the top button's label while the answer runs (both buttons off, the sheet cannot be closed); `error` is the failed answer's line, under the buttons, in every sheet. The day sheet asks its question inside itself, in the same shape under the date.

**Focus.** A dialog opens with the focus on itself (`openModal`), never on its first button: Safari would draw the keyboard's ring there after a tap. The first Tab goes to the first control. A ring belongs to the keyboard and to a field being typed in.

Session has no TopBar: its navy `HeroTile` is the header (its `title` is the page's h1, its `action` desktop's END), END SESSION is Screen's `footer` on the phone, and it has no navigation (spec 4.3).

**A screen without navigation** (Session, Where do you train?) lives outside `app/(main)/(app)`, so it has no tab bar and no desktop navigation: nothing else can be opened from it. Where do you train? keeps the TopBar with its title and no back arrow.

**Sign-in** (`app/(auth)`): the logo, then at most one `StatusLine` (shell), shown once (`Your account is deleted.`), then Clerk's card in a white tile.

## 4. The button ladder

| Where | Size | Width |
|---|---|---|
| Alone in an ActionBar or a Sheet | `lg` (56 px) | `full`; stacked in a sheet |
| Sharing a bar or a row with text; the TopBar's action | `md` (44 px) | hugs its label |
| The page's one action, on the ground (START SESSION, SELECT THIS GYM) | `lg` | `full` |
| A tile's one action | `md` | a `primary` `full`; a `secondary` (EDIT, ADD MEMBERSHIP) hugs, at the left |
| Alone under the logo (a Notice) | `md` | hugs, centred |
| A row of lesser actions | `md`, `text` or `danger`, in an `ActionRow` | equal cells; a cell that does not apply is `disabled`, never removed |
| A tile's danger action beside its lesser action (SIGN OUT, DELETE ACCOUNT) | `md`: the `secondary` at the left, the `danger` at the right edge (`bleed="end"`), apart so a thumb going for one does not land on the other | hugs |
| A value inside a list row | `ValueChip` (32 px) | hugs |
| An icon alone | `IconButton`: `md` 44 px, `row` 36 px drawn with a 44 px target | |

One `primary` per view. Labels are written in sentence case and shown in capitals.

## 5. Which piece for what

- **Button** `primary` (the view's action), `secondary` (beside it, or a tile's lesser action: EDIT, ADD MEMBERSHIP), `text` (low stakes: Save to Vault, Shuffle, the TopBar's action), `danger` (text, red: REMOVE VISIT, DELETE). A link that must look like one takes `buttonClass`. At a tile's or bar's edge a text Button or an IconButton takes `bleed="start" | "end"`: the icon or the label then stands on the content edge. A Button without a fill has 16 px of side room (20 with one), all of it cancelled, so its box never leaves a tile or the phone's 16 px gutter (a 20 px bleed put Session's Shuffle past the screen, 10 Dec 2026). An ActionRow does the same on both sides. Screens never write a negative margin for that.
- **IconButton** for an icon-only action; its label is required. **Check** for a session row's tick (`bleed` stands its circle on the card's edge); **CheckMark** alone for a drawn tick (a library row already in the routine).
- **Segmented** picks one of 2 to 5 values (length, sets, Month | Summary, the builder's Automatic | Manual, the library's tabs); it names its own radio group, so two copies on one page never clash. A label's target is 44 px tall in its 48 px track. Cells are equal; `fit` sizes cells to their labels where equal cells cannot hold them (the library's five tabs, the builder's focus row). Train's rows stay equal.
- **Row** is a tile that opens, picks or navigates: photo, an optional small label above the name (Train's "Last session"), the name (wraps when long: a library name is never cut), meta line, trailing chevron or tick or Tag; `selected` for the one shown in a desktop panel; `flat` inside a tile (the Vault's open row). Settings' Gym tile keeps its own heading line and stays a Link on `tileClass`. The builder's rows are `RoutineRow` (grip from the sortable list, 40 px photo, one-line name, meta with the ValueChip, ✕), the same piece the system page shows. A list of rows or cards is a **RowList**. A small line's parts are joined by ` · `, never by a gap. **Tag** is the red mark on a row (DEFAULT in the Vault, SELECTED in the gym list), before the chevron; its fill is the red tint, white on a selected row (`on-tint`).
- **Field** is a labelled input with its error line; inputs are the one place with a border. **ValueChip** is a value picked inside a row.
- **Tile**, **HeroTile** (navy), **Stat** (a number tile). Never a tile inside a tile: inside a white surface use `bg-sunken`.
- **Disclosure** a line on a tile that opens its text in place (Effort guidance): a sunken box, 44 px, the Vault's chevron.
- **ErrorLine** under the control whose action failed, with the approved `OFFLINE` wording; in an ActionBar above the row, so its button stays under the finger. **BarText** in an ActionBar.
- **Notice** / **LoadFailed** for a page that stands alone under the logo. **StatusLine** (shell) for the one line above the sign-in card.
- **Area** a gym's area: heading, text, 1 to 6 photos (a sideways row on the phone; from lg text left, photos right, 3 across for 3, 5 or 6). **StationList** a tile of a gym's stations by group, then the grey `Not here:` line; an empty group draws nothing.
- Not pieces: the month grid (`progress/MonthCalendar`, its own control), the session card (`session/ExerciseCard`, built from IconButton and Check), the clock.

Type steps (`tokens.css`): `clock`, `stat`, `display` (desktop titles, the hero's number), `title` (the TopBar, a sheet's title), `heading`, `body-lg` (names, button lg), `body`, `small` (meta, buttons), `caption`, `micro` (tab labels, Tag). Weights 400 and 700 only. Icons: lucide-react, stroke 1.75 (Button and IconButton set it), 16 px with text, 20 px alone, 24 px as a calendar arrow; the tick and the open circle of an exercise are marks, drawn heavier.

## 6. Checks

`scripts/check-design.mjs` (in `npm test`) refuses, in every file under `src/` outside `ui/`, `shell/`, `brand/` and the two composites it names:
- a colour literal, a colour function, a palette class, a shadow, an arbitrary type, radius or tracking step, a `dark:` class, a movement class (`transition-transform`, `animate-`);
- a hand-written `<button>`, `<select>`, `<input>`, `<textarea>`, `<dialog>` or `<h1>`, or a `role="button"`;
- a `fixed` or `sticky` class (the word, so a hand-set position too).

Each hit prints `file:line`, the rule and the piece to use. A comment is exempt from the screen rules only. There is no exemption file; fix the code or add the piece.

`scripts/check-design-visual.mjs <base> [--update]` signs in as the test user, screenshots `/system` at 375 and 1440 and compares with `tests/visual/`. Run it at every gate; `--update` only after a system change the owner has seen.

`scripts/check-ui-sweep.mjs <base>` opens every screen, overlay, sheet and question by tapping, empty and filled, in WebKit at 375 (an iPhone's engine: the suite's Chromium shows some things differently) and Chromium at 1440, and counts what looks wrong: a ring after a tap, a mark 2 to 14 px off its surface's left or right line, a control's, a Tag's or a chip's fill on its own colour, a target under 44 px, text cut, over text or outside its box, sideways scroll, a page not at its top, a title off its button's line, tiles side by side with uneven headings, a label wider than its button, a sheet's button off the ladder, an icon off 1.75, cramped tabs, a list cut before a bar, and any gap between two pieces that differs from the same gap elsewhere. It also reads §3, §4, §5 and §7 off every drawn page (frame, button ladder, type steps, weights, icons, colours, corners, borders, movement) and prints that table. It must print 0. Look at its screenshots too: a flaw it misses becomes a rule; a rule is never loosened to pass.

A system change (a new piece, state or token; a changed value) is its own commit, bumps `version` above (minor for new, major for removed or renamed, patch for no visual change) and updates the specimen.

## 7. Don'ts

- No shadows, gradients, glows or blur; dialogs use the backdrop only.
- No tile in a tile; no borders except `line` on inputs and the check's circle, and today's navy ring in the month grid.
- No new hue, type step, radius, icon set or button size.
- No bar, title or control written inside a screen file.
- No new UI text without the owner's yes; every element does a job he needs.
- No movement animations, no hover-only affordances.
- No full-viewport hero; the next thing peeks above the fold on every device.
- Nothing weekly, nothing that asks for data entry during a visit (spec tenets and Appendix E).
