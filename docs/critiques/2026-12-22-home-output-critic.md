# Output critic: home screen, rounds one and two

| | |
|---|---|
| Date | 22 Dec 2026 |
| What | The `output-critic` agent (CLAUDE.md §9) judged the home screen from screenshots only: no code, no diff, no builder notes |
| Bar | The purpose below, CLAUDE.md §4, and impeccable's craft floor (§4 wins where they differ) |
| Screenshots | `livery/.shots/home-original-375.png` and `livery/.shots/home-original-1440.png`, both taken 19 Dec 2026 17:31. The 375 file is a 2x capture; sizes below are CSS px estimated from the images |
| Runs | Two independent runs on the same screenshots. Both returned "not ready". Their full reports are at the end, unedited |
| Status | Closed by the owner on 22 Dec 2026, nothing open. Fixed in one batch; round two (the last) ran the same day: 7 fixed, 1 partly fixed, 3 not fixed. Answers and the report are at the end |

## Purpose given to the critic

This is the home screen of GymPal 24/7, a personal gym app used mostly on a phone at the gym and sometimes on a desktop. The app's one line: "Two taps per gym visit (Start, End); the app turns them into a visit calendar, gym time and membership use." The user is one person tracking their own gym visits and workouts.

## Findings, merged from both runs, worst first

Findings 1 to 7 came from both runs. Findings 8 to 11 came from one run each.

1. **375, START SESSION out of thumb reach.** The button ends about 316px down, followed by about 435px of blank grey before the tab bar. The one button used on every visit sits in the upper half and the easy-to-reach lower half is empty. Better: anchor the duration row, the workout row and Start just above the tab bar, with the month line at the top.
2. **1440, the desktop layout is unfinished.** All content stops at y=380 of 900, so more than half the page is blank and desktop reads as a phone layout split in two. Better: give the two existing blocks real size as one deliberate composition.
3. **1440, right column mismatched.** "December: 0 visits" is a 70px strip beside a 216px panel, so the row looks broken. Better: equal heights, or one clearly dominant block.
4. **375, the heaviest block is not the main action.** "December: 0 visits" is a full-width, solid navy, rounded bar, the first thing read, and it reports a zero. Its shape and width match the Start button, so it looks tappable and competes with it. Better: plain text or a quiet tint or border, so red Start is the only heavy block.
5. **Both, navy means two things.** It marks the chosen option ("45 min", "Full body") and also fills the month bar, which is only information. Better: keep solid navy for selected options and take it off the month bar.
6. **1440, boxes inside boxes.** A white rounded panel holds grey rounded tracks, which hold navy pills. §4 bans that nesting, and the 375 version does without the outer panel. Better: one container level only.
7. **375, spacing shows no grouping.** The gaps between month bar, duration, workout and Start are all 12px, so status, choices and action read as one uniform stack. Better: selectors and Start tight as one group, with clearly more space between that group and the month line.
8. **1440, type not scaled for desktop** (run 1). Labels are about 14px and Start about 16px, the same as on the phone, inside a 560px-wide panel. Better: step up label and button type at desktop width, or narrow the controls to suit the text.
9. **1440, loose top spacing** (run 1). A 100px empty band sits between the header and the content, against 16px between the two columns, so the content floats free of the header. Better: cut the top gap to the page's spacing and widen the column gap.
10. **Both, the visit count does not lead** (run 2). "December:", "0" and "visits" all have the same size and weight, though the count is the app's payoff. Better: the number clearly leads, with the month and "visits" subordinate, using the same words.
11. **375 bottom nav against 1440 top nav, active "Train"** (run 2). On mobile the icon is red in a pink pill with a near-black label outside it; on desktop icon and label are both red inside the pill. Better: one active treatment on both.

## Not checked by the critic

- Measured contrast ratios, especially the grey unselected labels on the grey tracks (1440) and the small bottom nav labels (375).
- Hover, pressed, disabled, loading and error states; keyboard focus; motion; text selection, caret and scrollbar styling.
- The running session with its End button, which is half of the "two taps" purpose, and what "Custom" opens.
- The month bar with real visits; both screenshots show only the zero state.
- About 1920px width, which §4 also requires, and the bottom nav's clearance from the iPhone home indicator.

## Run 1, full report

```
## Verdict: not ready

## Findings
Pixel values are CSS px. The 375 file is a 2x capture.

1. **375, whole screen: Start is out of thumb reach.** START SESSION ends about 316px down, followed by about 435px of blank grey before the tab bar. The one button used at the gym sits in the upper half and the easy-to-reach lower half is empty. Better: anchor the duration row, workout row and Start just above the tab bar, with the month line at the top.

2. **1440, whole screen: the desktop layout is unfinished.** All content stops at y=380 of 900, so more than half the page is blank. The right column holds one 70px bar next to a 216px card, so the two columns look mismatched. Better: size and place the existing two blocks as one deliberate composition, with equal heights or one clearly dominant block.

3. **375, top, "December: 0 visits": the heaviest block is not the main action.** It is a full-width, solid navy, rounded bar, the first thing read, and it currently reports a zero. Its shape and width match the Start button, so it also looks tappable. Better: set the same line as plain text or on a quiet tint, so red Start is the only heavy block.

4. **Both screenshots: navy means two different things.** It marks the chosen option ("45 min", "Full body") and also fills the month bar, which is only information. Better: keep solid navy for selected options and take it off the month bar.

5. **1440, left card: boxes inside boxes.** A white rounded card holds grey rounded tracks, which hold navy pills. That is the nesting §4 bans, and the 375 version does without the outer card. Better: drop the white card and put the tracks and button straight on the page, as on mobile.

6. **375, the four stacked blocks: spacing shows no grouping.** The gaps between month bar, duration, workout and Start are all 12px, so status, choices and action read as one uniform stack of rounded bars. Better: keep the two choice rows tight together, with clearly more space after the month line and before Start.

7. **1440, option labels and Start: type is not scaled for desktop.** Labels are about 14px and Start about 16px, the same as on the phone, inside a 560px-wide card, so they look small and lost. Better: step up label and button type at desktop width, or narrow the controls to suit the text.

8. **1440, y=64 to 164: loose vertical spacing.** There is a 100px empty band between the header and the content, but only 16px between the two columns, so the content floats free of the header. Better: cut the top gap to match the page's spacing and widen the column gap.

## Not checked
- Measured contrast ratios, including the grey unselected labels on the grey tracks at 1440.
- Hover, pressed, disabled, loading and error states; keyboard focus; motion.
- The Custom duration state, the running session with its End button, and the month bar with real visits.
- Text selection, caret and scrollbar styling.
- Width of about 1920px; no screenshot supplied.
```

## Run 2, full report

```
## Verdict: not ready

Files reviewed: C:\Users\Kasutaja\Claude_Projects\gym-app\livery\.shots\home-original-375.png and home-original-1440.png. The 375 file is a 2x capture; all sizes below are CSS px estimated from the images.

## Findings
1. **375, START SESSION (y about 260-315), purpose.** The one button used on every visit sits in the upper third, with about 435px of empty background between it and the bottom nav. That is a stretch for a one-handed thumb. Anchor the two selectors and the button together just above the nav, and let the free space fall between them and the visit card.
2. **1440, everything below y 380.** All content ends at y 380 and the lower 58% of the screen is blank, so desktop reads as a phone layout split in two. §4 asks for a real desktop composition. Give the two existing panels real size (larger type, taller controls, a taller visit panel) so they fill the first view.
3. **1440, right column, "December: 0 visits".** A 70px strip sits beside a 216px panel, so the row looks broken and the right column unfinished. Make both panels the same height and set the visit count at a size that fills its panel.
4. **375 and 1440, navy visit card.** The visit result is the app's payoff, yet it is one flat line where "December:", "0" and "visits" all have the same size and weight. The number should clearly lead, with the month and "visits" subordinate, using the same words.
5. **375, navy card against the navy "45 min" and "Full body" pills.** The same solid navy means "information" on the card and "selected" on the pills. As the first and largest block, the card can pass for a button and competes with the red one. Keep solid navy for the selected state and put the visit card on a quieter tone or border.
6. **375, the four stacked blocks (y 64-315).** Every gap is the same 12px, so the visit status, the two choices and the action read as one undifferentiated stack. Keep the selectors and START SESSION tight as one group, and put clearly more space between that group and the visit card.
7. **1440, left panel (x 152-712).** White panel, grey track, navy pill: three stacked surfaces for two simple choices, close to the card-in-card look §4 bans. On 375 the same tracks sit directly on the page. Drop the white panel or the grey tracks so only one container level remains.
8. **375 bottom nav against 1440 top nav, active "Train".** On mobile the icon is red in a pink pill with a near-black label outside it; on desktop icon and label are both red inside the pill. Use one active treatment, with the label the same red as the icon on both.

## Not checked
- Measured contrast, especially the grey unselected labels on the grey tracks (1440) and the small bottom nav labels (375).
- Hover, pressed, disabled, loading and error states, keyboard focus, motion, and themed browser surfaces.
- The running-session state with the End tap, which is half of the "two taps" purpose, and what "Custom" opens.
- The card with visits recorded; both screenshots show only the zero state.
- About 1920px width, which §4 also requires, and the bottom nav's clearance from the iPhone home indicator.
```

## Answers, 22 Dec 2026

All 11 findings still showed on the live page before the fix. Before and after, taken as the test user: `2026-12-22-home/phone-375.png` (with visits before, after; no visits before, after) and `2026-12-22-home/desktop-1440.png` (before, after).

| # | Result | What changed, or why not |
|---|---|---|
| 1 | Fixed | The pickers, START and the last session sit at the bottom of the phone's screen (START ends at 616 px, 692 px before the first visit; it was 316). Custom's line and the error line have their own room, so START and the picker never move |
| 2 | Not fixed | The columns now line up as one block, but the area below stays blank and grew. Filling it takes taller controls or larger type (DESIGN.md §7: no new type step or button size; a new Segmented size changes the `/system` baseline, which needs the owner to have seen it) or new content (outside this job) |
| 3 | Fixed | Both columns run from 96 to 280 px |
| 4 | Not fixed, conflict | SPEC.md 4.2 and Appendix E (a light ground with a navy header tile was chosen) and DESIGN.md §5 (HeroTile is navy). It now sits about 300 px away from START, so it competes less |
| 5 | Not fixed, conflict | The same rule as 4; DESIGN.md also makes the chosen option a navy pill |
| 6 | Fixed | The white panel around the desktop pickers is gone |
| 7 | Fixed | 12 px inside the group, at least 24 px to the month line (about 300 px on this phone) |
| 8 | Partly fixed | The controls are narrower (442 px, were 520), the critic's second option. The type keeps the system's desktop steps (DESIGN.md §7) |
| 9 | Fixed | 32 px under the navigation (was 100) and 32 px between the columns (was 16) |
| 10 | Fixed | The count is at the hero's number step, the same words around it smaller and muted |
| 11 | Fixed | The active tab's label is red on the phone too |

## Round two, full report

```
## Verdict: not ready
Round two, last round. 7 fixed, 1 partly fixed, 3 not fixed (2, 4, 5). Sizes are CSS px estimated from the images. I also opened the two earlier screenshots named in the critique file, to compare.

## Findings
1. **Fixed.** 375: START SESSION now ends at about y 692 (empty) and 616 (with visits) instead of 316. The tab bar starts at 752, so the button is in thumb reach.
2. **Not fixed.** 1440, both states: all content ends at y 280 of 900, and everything below is blank. It still reads as a phone layout split in two.
3. **Fixed.** 1440: both columns run from y 96 to 280, in the empty state and with visits.
4. **Not fixed.** 375: the month bar is still full-width solid navy and the first thing read, and it grew from 64 to 74px tall. The distance from Start means it competes less, but Start is still not the only heavy block.
5. **Not fixed.** All four screenshots: the same solid navy fills the month bar (information) and the "45 min" and "Full body" pills (selected).
6. **Fixed.** 1440: the outer white panel is gone, and the white tracks sit straight on the page as on 375.
7. **Fixed.** 375: the selectors and Start stay 12px apart as one group, with about 300 to 380px between that group and the month bar.
8. **Partly fixed.** 1440: the controls narrowed from 520 to 442px, which suits the text better. Labels are still about 14px and Start about 16px, so they still look small in their tracks.
9. **Fixed.** 1440: the gap under the header went from 100 to 32px, and the column gap from 16 to 32px.
10. **Fixed.** Both widths: the number is about twice the size of the words and pure white; "December:" and "visits" are smaller and muted.
11. **Fixed.** 375: the "Train" label is now the same red as its icon, matching desktop. The mobile pill still wraps only the icon, but the mismatched label colour is gone.

**Made worse by the fixes**
- **empty-1440, right column:** the navy month panel grew from 560x70 to 662x184, about three times the area. It is now the heaviest block on the page, mostly empty navy around one short line reporting zero, and it outweighs red Start. This deepens findings 4 and 5; a quiet tint or border at the same size would fix all three.
- **1440, both states, below y 280:** closing the top gap and removing the panel moved the end of the content up from y 380 to 280. The blank area grew from about 58% to 69% of the screen, which deepens finding 2.

No third item.

## Not checked
- Measured contrast ratios, especially the muted "December:" and "visits" on navy and the grey unselected labels.
- Hover, pressed, disabled, loading and error states; keyboard focus; motion; text selection, caret and scrollbar styling.
- The running session with its End button, and what "Custom" opens.
- Two-digit visit counts, and longer "Last session" lines at 375.
- About 1920px width, phones shorter than this capture, and clearance from the iPhone home indicator.
- Whether "Last session" got better or worse: the earlier screenshots had no visits, so there is nothing to compare it with.
```
