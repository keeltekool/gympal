---
version: alpha
name: GymPal
description: One frame for a phone-first app. A white top bar that stays, content on a light slate ground, a white bottom bar; navy and red on calm white tiles, Lato, round controls, no borders, no shadows. Light only.
colors:
  primary: "#de1d3d"
  brand: "#de1d3d"
  brand-pressed: "#b5132f"
  brand-text: "#b5132f"
  brand-tint: "#fde8ec"
  brand-on-navy: "#ff6b7d"
  on-brand: "#ffffff"
  navy: "#1a3b59"
  navy-pressed: "#0e2132"
  on-navy: "#ffffff"
  on-navy-muted: "#b9c6d3"
  navy-track: "rgba(255, 255, 255, 0.2)"
  ground: "#eef1f5"
  surface: "#ffffff"
  sunken: "#e6ebf1"
  sunken-pressed: "#d8dfe7"
  backdrop: "rgba(14, 33, 50, 0.45)"
  ink: "#14273a"
  muted: "#586878"
  line: "#7f8e9d"
  danger: "#a40004"
typography:
  clock:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 700
    lineHeight: "64px"
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.01em"
  display:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "34px"
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: "28px"
  heading:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "24px"
  body-lg:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  body:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  small:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  caption:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  micro:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: "14px"
  button:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: "18px"
    letterSpacing: "0.08em"
  button-lg:
    fontFamily: "Lato, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: "22px"
    letterSpacing: "0.08em"
rounded:
  photo: "10px"
  field: "12px"
  tile: "16px"
  sheet: "22px"
  control: "9999px"
spacing:
  unit: "4px"
  tile-gap: "8px"
  tile-pad: "16px"
  tile-pad-wide: "20px"
  page-gutter: "16px"
  page-gutter-desktop: "32px"
  page-max: "1200px"
  top-bar: "52px"
  tab-bar: "60px"
  desktop-nav: "64px"
  control-md: "44px"
  control-lg: "56px"
  chip: "32px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.brand-pressed}"
  button-primary-lg:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button-lg}"
    rounded: "{rounded.control}"
    height: "56px"
    padding: "0 32px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.navy}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-secondary-hover:
    backgroundColor: "{colors.sunken}"
  button-secondary-on-tile:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.navy}"
  button-secondary-on-tile-hover:
    backgroundColor: "{colors.sunken-pressed}"
  button-text:
    textColor: "{colors.navy}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-text-hover:
    backgroundColor: "{colors.sunken}"
  button-danger:
    textColor: "{colors.brand-text}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: "44px"
  button-danger-hover:
    backgroundColor: "{colors.brand-tint}"
  icon-button:
    textColor: "{colors.navy}"
    rounded: "{rounded.control}"
    size: "44px"
  icon-button-row:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    size: "36px"
  icon-button-hover:
    backgroundColor: "{colors.sunken}"
  segmented-track:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "4px"
  segmented-track-on-tile:
    backgroundColor: "{colors.sunken}"
  segmented-option:
    textColor: "{colors.muted}"
    typography: "{typography.small}"
    rounded: "{rounded.control}"
    height: "40px"
  segmented-option-current:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
  segmented-option-fit:
    padding: "0px 6px"
  value-chip:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.navy}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 28px 0 12px"
  tag:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand-text}"
    typography: "{typography.micro}"
    rounded: "{rounded.control}"
    padding: "4px 10px"
  check:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    size: "28px"
  check-checked:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
  tile:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.tile}"
    padding: "16px"
  tile-wide:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.tile}"
    padding: "20px"
  hero-tile:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
    rounded: "{rounded.tile}"
    padding: "20px"
  row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.tile}"
    padding: "16px"
  row-hover:
    backgroundColor: "{colors.sunken}"
  row-selected:
    backgroundColor: "{colors.brand-tint}"
  row-next:
    backgroundColor: "{colors.brand-tint}"
  photo:
    backgroundColor: "{colors.sunken}"
    rounded: "{rounded.photo}"
    size: "56px"
  text-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.field}"
    height: "48px"
    padding: "0 16px"
  text-field-error:
    textColor: "{colors.danger}"
  top-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    height: "52px"
  action-bar:
    backgroundColor: "{colors.surface}"
    padding: "12px 16px"
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    typography: "{typography.micro}"
    height: "60px"
  tab-bar-item-current:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand-text}"
    rounded: "{rounded.control}"
  desktop-nav-item:
    textColor: "{colors.muted}"
    typography: "{typography.small}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  desktop-nav-item-current:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand-text}"
  sheet:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.sheet}"
    padding: "8px 20px 16px"
  overlay:
    backgroundColor: "{colors.ground}"
    rounded: "{rounded.sheet}"
  stat:
    backgroundColor: "{colors.surface}"
    typography: "{typography.stat}"
    rounded: "{rounded.tile}"
    padding: "16px"
  error-line:
    textColor: "{colors.danger}"
    typography: "{typography.small}"
  progress-line:
    backgroundColor: "{colors.sunken}"
    rounded: "{rounded.control}"
    height: "6px"
---

# GymPal: One frame

## Overview

A phone-first app that is used standing up, with a thumb: every screen is the same three parts. A white bar at the top that stays while the content scrolls (a back arrow, the title or the mark, one text action, and an optional second row holding a Segmented control that must stay in reach). Content on a light slate ground, 12 px under the bar, nothing fixed inside it. A white bar at the bottom: the five-tab bar on root screens, or an ActionBar with the view's one action on an overlay and on a screen without navigation. A full-screen view over a page (an editor, a detail) is the same frame drawn as a modal dialog, and the page under it is locked, so nothing moves under a finger. Every question is a sheet with its two answers stacked.

Two hues only. Navy is the chosen state and the hero; red is the one primary action of a view, the focus ring and the one red word in a list. White tiles on the ground, no borders except inputs, no shadows. Lato at 400 and 700, ten steps that grow from 1024 px through CSS variables, so screens carry no desktop type classes. Every screen also has a real desktop composition: the top bar becomes the page's static title row under a 64 px navigation, and lists and panels sit side by side.

The rules, each one checkable:

- **Screens assemble, they don't style.** A screen places pieces and lays them out with flex, grid and gap. Colour, type size, corner and fill come from the tokens through pieces or role utilities, never from literals.
- **One frame, one ladder, one question.** Every screen has the frame above, every button a place on the ladder (§Components), every question is a ConfirmSheet.
- **A pattern enters the system before it enters a page.** A missing piece or state is added with its specimen on the reference page, then used. Never hand-built inside a screen file.
- **Nothing moves under your finger.** Bars are opaque and stay; an overlay locks the page under it; the page is never wider than the screen; motion is colour only.
- **A rule a machine can check is a check.** A build fails on a colour literal, a palette class, a shadow, an arbitrary step, and in a screen file on a hand-written control, dialog, h1, or a fixed or sticky class.

## Colors

Roles, not colours: pick the role that says what the thing is. Values live in the tokens file (Tailwind 4 `@theme`), so every role is a utility (`bg-surface`, `text-muted`, `bg-brand-tint`).

| Role | Use |
|---|---|
| `brand`, `brand-pressed` | The one primary button of a view (white text); the focus ring; a crossed-out day. |
| `brand-text` | Red text on white, the ground or the tint: the Tag, danger text buttons, the current tab's label and icon. |
| `brand-tint` | Behind the Tag, the current tab's pill, the row that is next, a danger button's hover. |
| `brand-on-navy` | The one red on navy: a clock that has run over (large text only). |
| `navy`, `navy-pressed` | The hero tile; the chosen option of a Segmented; the Check's circle when done; the drawn tick. Text buttons are navy. |
| `on-navy`, `on-navy-muted`, `navy-track` | Text on the hero; its quieter line; the track of a progress line on navy. |
| `ground` | The page and the overlay's background. |
| `surface` | Tiles, bars, sheets, the Segmented's track and secondary buttons on the ground. |
| `sunken`, `sunken-pressed` | Inside a white surface: the Segmented's track and secondary buttons on a tile (through `--inset`), a hovered row, a photo's placeholder, the sheet's handle. Never a tile in a tile. |
| `backdrop` | Behind dialogs (no blur). |
| `ink` | Titles, names, numbers, body text. |
| `muted` | Meta lines, small headings on tiles, inactive tabs, quiet icons. 5.1:1 on the ground. |
| `line` | Input borders and the Check's empty circle. Nothing else has a line. |
| `danger` | Error lines and an input's error border. 7:1 on the ground. |

Contrast, measured: white on brand 4.8:1, white on navy 11.6:1, muted on ground 5.1:1, brand-text on brand-tint 5.8:1, brand-on-navy on navy 4.2:1 (large text only). No new hue.

## Typography

Lato (Google Fonts via `next/font`, variable `--font-lato`), 400 and 700 only. Ten steps, each with its own line height: `clock` 64/64 (the running clock on the hero), `stat` 30/36 (number tiles), `display` 28/34 (desktop page titles), `title` 22/28 (the top bar, a sheet's title, a desktop panel's title), `heading` 18/24 (section headings, the hero's line), `body-lg` 16/24 (row names, the lg button, values, inputs), `body` 15/22 (the default), `small` 13/18 (meta lines, tile headings, md buttons, segmented options), `caption` 12/16 (a stat's caption), `micro` 11/14 (tab labels, the Tag).

From 1024 px every step grows through its CSS variable (clock 88, stat 36/42, display 34/40, title 24/30, heading 20/26, body-lg 18/26, body 16/24, small 14/20, caption 13/18, micro 12/16), so screens never carry `lg:` type classes.

Button labels and the Tag are written in sentence case and shown in capitals, 700, tracked 0.08em. Numbers that line up use `tabular-nums`. A page title stays one line (`truncate`); an overlay's title and a row's name wrap: a name is never cut, except in an editable list's compact row, which is one line with an ellipsis.

## Layout

- **Page width:** one column, `max-w-app` (1200 px), side gutters 16 px on the phone and 32 px from lg. Content starts 12 px under the top bar (16 px from lg).
- **TopBar (phone):** 52 px plus the notch, white, sticky, no line under it: a back arrow (44 px) when the view was pushed or opened over another, the title at `title` (or the mark on the home screen, the title screen-reader only), at most one `text` Button at the right. An optional second row (white, 10 px under) holds a Segmented control that must stay in reach while the list scrolls. **From lg** the bar is the static title row on the ground at `display`, under the desktop navigation, the second row's control at the right of the title; `barOn="phone"` when the desktop composition shows that control elsewhere.
- **Bottom (phone):** the 60 px white tab bar fixed to the bottom on the five root screens (icon over an 11 px label, the current one on a tint pill; the home bar's inset inside it); page content clears it (`clear-tab-bar`). An overlay and a screen without navigation end in an **ActionBar**: white, sticky to the bottom edge, in the flow after the content, holding `BarText` and one md Button or one lg Button alone. A screen gets it through `Screen`'s `footer` (`footerOn="phone"` when desktop shows the action elsewhere), which owns the screen-high column, so the bar sits at the edge on a short page too.
- **Desktop navigation (lg):** a 64 px white sticky bar with the mark at the left and the five tabs as 40 px pills at the right (the current one on the tint). Pages end with 48 px of ground.
- **Home:** a navy hero with one line (right from lg), the picker and the one primary in a white tile at the left from lg (plain on the ground on the phone), the last item as a Row under the hero.
- **A list screen:** sections with a `small` muted heading, rows 8 px apart; on the phone a row opens under itself (its lines, the primary full width, three lesser actions in equal cells); from lg the lists sit left (2fr) and the picked item in a `tile-wide` panel right (3fr), the picked row tinted.
- **A library:** rows 8 px apart on the phone, three columns from lg (rows `h-full` so they line up); the tabs in the top bar's second row on the phone, beside the title from lg; a count line under the title from lg only.
- **A running task:** no navigation; the navy hero is the header (its title the page's h1, the clock right-aligned, a progress line), two `text` Buttons bleeding to the edges, cards (two columns from lg) each with a 64 px photo, the name as a TextLink, the meta line, an IconButton and a Check; the lg primary in the ActionBar on the phone, an md primary in the hero from lg.
- **Settings:** tiles with a `small` muted heading, two columns from lg; a choice saved on tap shows "Saved" at the heading's right for 1.5 s.
- **Overlay:** the frame as a modal `<dialog>`: full screen on the phone, from lg a centred `min(90dvh, 48rem)` tall, 1024 px wide dialog with the sheet radius. Scrolling content goes in an `OverlayBody`; two side by side from lg (`grid-cols-[2fr_3fr]`) each scroll on their own; a control that must stay (the library's tabs) is the body's `head`, above its scroller.
- **Sheet:** from the bottom on the phone (handle, 20 px side padding, the home bar's inset), a centred 448 px dialog from md.
- Spacing is Tailwind's 4 px scale; tiles 8 px apart (`gap-2`, 12 px from lg), 16 px inside (`p-tile`), 20 px inside a hero or a panel (`p-tile-wide`). No arbitrary paddings.

## Elevation & Depth

Flat. No shadows, no gradients, no blur. Depth comes from three tones: the slate ground, white surfaces on it, and `sunken` inside white (a control's fill follows its surface through `--inset`, so a Segmented or a secondary Button is white on the ground and sunken on a tile without a prop). A tile is never inside a tile. Dialogs dim the page with `backdrop` and sit on the top layer (native `<dialog>`); an open dialog locks the page under it (`body:has(dialog[open]) { overflow: hidden }`). A lifted row in a drag is a white tile with a 2 px navy outline, no shadow.

## Shapes

Five radii and no others: `rounded-photo` 10 px (photos, the mark's slot), `rounded-field` 12 px (inputs), `rounded-tile` 16 px (tiles, rows, cards, the hero, panels), `rounded-sheet` 22 px (sheets and the desktop overlay), `rounded-control` fully round (buttons, pills, chips, the Segmented and its options, the Check, the Tag, the tab pill).

The button ladder, by place: alone in an ActionBar or a Sheet, `lg` 56 px full width (stacked in a sheet); sharing a bar or a row with text, or the top bar's action, `md` 44 px hugging its label; a tile's one action, `md` full; a row of lesser actions, `md` `text` or `danger` in an `ActionRow` of equal cells (a cell that does not apply is disabled, never removed); a value inside a list row, a `ValueChip` drawn 32 px over a 44 px target; an icon alone, `IconButton` 44 px, or `row` 36 px drawn with a 44 px target. No `sm`. One primary per view.

Icons: lucide-react only, stroke 1.75, 16 px beside text, 20 px alone, 24 px as a calendar arrow; coloured by the text role around them.

## Components

All live in `starter/components/`; the reference template (`/components`) shows each in its variants and states.

- **Button** (`actions.tsx`): `primary` (brand, white, the view's action), `secondary` (follows the surface, navy text: beside a primary or a tile's lesser action), `text` (navy, no fill, sunken on hover: low stakes, the top bar's action), `danger` (red text, tint on hover). Sizes `md` 44 and `lg` 56; `full`; `bleed="start" | "end"` at a tile's or bar's edge cancels 16 px of the side room, so the box stays inside the surface. Disabled is 50 % opacity. `buttonClass()` for a link that must look like one. **IconButton**: icon only, label required; `md` 44 or `row` 36 with a 44 px target; `navy` or `muted`; `bleed`. **TextLink**: a name that opens something. **ActionRow**: equal cells. **Tag**: the red mark on a row. **ValueChip**: a native select drawn as a 32 px chip (16 px text, so iOS never zooms; a 44 px target through transparent borders). **Check** (a 44 px target around a 28 px circle, navy when done; a checkbox to the screen reader) and **CheckMark** (the drawn tick alone).
- **Segmented** (`forms.tsx`): 2 to 5 options on native radios; equal cells by default, `fit` sizes each cell to its label where equal cells cannot hold them (five tabs on a phone, a long word on a narrow tile; a count beside a label shows from lg only there) (arrow keys, "1 of 3"), the chosen one a navy pill, the track following the surface; a label may carry a count; `null` for nothing chosen yet; it names its own radio group, so two copies on one page never clash. **Field**: label, 48 px input with the one border in the system, error line. **ErrorLine**: `role="alert"`, red, small, bold, under the control that failed.
- **Tile**, **HeroTile** (navy; `title` as the page's h1 and `action` at its right when it is the header), **Stat** (label, number at `stat`, caption), **Photo** (the sunken square a photo goes in: 40, 56 or 64 px), **Row** (a tile that opens, picks or navigates: leading photo, optional label above the name, name wrapping, meta, trailing chevron, tick or Tag; `flat` inside a tile, `selected` from lg; a button or an anchor), **ListRow** (an editable list's compact row: 40 px photo, one-line name, meta with a plain figure or a ValueChip, ✕), **BarText** (the ActionBar's figure with its line under it, read aloud as one line), **ProgressLine** (6 px, on navy or on white) (`surfaces.tsx`).
- **TopBar**, **ActionBar**, **Screen** (the frame from props: `title | mark`, `back`, `action`, `bar`, `barOn`), **TabBar**, **DesktopNav**, **AppShell**, **Mark** (the brand's slot: the app sets its own mark) (`frame.tsx`).
- **Sheet** (bottom sheet on the phone, centred from md; `dismissible={false}` while an action must finish), **ConfirmSheet** (the one shape for a question: title, two lg Buttons stacked, the one that goes ahead on top), **Overlay** (the frame as a modal dialog; Back, Escape, the phone's gesture and a tap beside it call `onBack`; `ref.close()` for a view that asks first), **OverlayBody**, `useBackdropClose`, `ownEvent` (a nested Sheet's close never closes the Overlay) (`overlays.tsx`).

States: hover and press are a fill change only (`transition-colors`; nothing moves or slides); focus is a 2 px brand outline 2 px away, keyboard only, shown at once (`focus-ring`); disabled is 50 % opacity (30 % on an IconButton) with no pointer events. Anything drawn under 44 px gets `hit-area`. The page refuses pull-to-refresh, tap flash, double-tap zoom and long-press selection (an app, not a page); inputs and reading views opt back into selection.

## Do's and Don'ts

Do:
- Give every screen the frame: a TopBar with its title, content on the ground, the tab bar or an ActionBar.
- Put a control that must stay in reach in the TopBar's second row; put a question in a ConfirmSheet.
- Place every button by the ladder; keep one primary per view; disable a cell that does not apply instead of removing it.
- Build screens from the pieces and role utilities; lay them out with flex, grid and gap.
- Give a screen that ends in an action its bar through `Screen`'s `footer`, never a hand-built column.
- Give every icon-only control a label; keep text in form controls at 16 px.

Don't:
- Write a bar, a title, a control or a dialog inside a screen file; add a `fixed` or `sticky` class to content.
- Add borders, shadows, gradients or blur; put a tile inside a tile.
- Use a third button size, a new hue, a new type step or radius, weight 500 or 600, an arbitrary padding, a raw hex in a screen.
- Let anything be wider than the screen (a bleed past the gutter, an unwrapped name): iOS pans the page sideways.
- Animate position or size; fade a focus ring in; add a dark mode piecemeal with `dark:`.
