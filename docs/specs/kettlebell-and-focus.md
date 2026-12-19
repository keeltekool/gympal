# Spec update 6: one workout engine with a focus, and the kettlebell section

| | |
|---|---|
| Project | GymPal 24/7 (repo `keeltekool/gympal`) |
| One line | Every exercise gets one movement pattern; one generator builds every automatic workout from a focus (Full body, Upper, Lower, Kettlebell); the library gains a Kettlebell tab of 14 classic kettlebell exercises |
| Status | SPEC: complete (grilled, mock v1 approved, review page confirmed by the owner, 19 Dec 2026) |
| Owner | egertv@gmail.com |
| URL | https://gym-app-eight-phi.vercel.app |
| Builds on | `docs/SPEC.md` (the rebuild, Addendum 1, Spec updates 2 to 5), `docs/specs/accounts-and-gyms.md`, `DESIGN.md` 2.2.0 |
| Process | Feature spec in this file; principle changes go into `docs/SPEC.md` at confirmation; the as-built is folded in at the Finish. Grill, then the review page. The design mock (today next to proposed, real data) is the **first task of the build plan**, approved by the owner before any other code |

This document is self-contained. Read top to bottom; every decision is captured here. Where it differs from `docs/SPEC.md`, this file wins.

---

## 1. Why this exists

**The ask.** The owner trains with kettlebells and GymPal "doesn't cater to or suit my training preferences 100%". He wants a kettlebell section of the classics, "both for lower and upper body", including the combination moves ("you can squat, but at the same time do this overhead push in one exercise set"). The most classic one, the two-hand swing, "we didn't even have". Not all 53 kettlebell exercises in the source: "it would also disproportionately take a big part of the exercise pool, and I don't want that".

**Then the bigger point.** Automatic workouts by type: "upper body, lower body, universal kettlebell". Built with "utmost logic", "in harmony with the existing logic or the existing logic is improved", not "piece by piece, separately, randomly, piece-together, kind of wood house shed". And: "The UI needs to stay clean and fucking logical, so we do everything by the book." "I need to be convinced that you won't fuck up our currently hard-earned and hard-sewn-in design."

**What GymPal is today (read in the code, 19 Dec 2026).** Three updates left three ways of classifying an exercise and two generators:

| Where | What builds the workout | How exercises are classified |
|---|---|---|
| Train → 30/45/60 → START SESSION, and Session's Shuffle | `generateWorkout` (`src/lib/workout-generator.ts`, March 2026) | 6 movement patterns with A/B/C tiers, on 36 of the 68 exercises (`catalogData` in `src/lib/exercises.ts`); 5, 6 or 7 exercises at 3 × 12, 3 × 12, 4 × 10; no cardio |
| Vault → NEW ROUTINE → Automatic, ROLL AGAIN | `createAutomatic` (`src/lib/automatic.ts`, Spec update 3) | 7 body places on all 68 (`PLACE_OF`); Settings' sets × 12; 5 min cardio first |
| Session's swap (the dice) | `swapCandidates` | same pattern among the 36, else same first primary muscle |
| Exercises tabs, the builder's Add view | `group` set by hand per exercise | Upper 36, Lower 21, Core 8, Cardio 3 |

So the same 30/45/60 gives a different kind of full-body workout from Train than from the Vault, and a kettlebell focus added to that would have to be built twice, with a swap that offers a barbell deadlift in a kettlebell session.

**The kettlebell source (measured 19 Dec 2026).** free-exercise-db holds 53 kettlebell exercises (56 upstream; the 3 newer ones, the halo variants, have no photos). GymPal uses 4: One-Arm Kettlebell Swings, Goblet Squat, Kettlebell Thruster, Alternating Renegade Row. The source has no two-hand swing (checked against upstream `dist/exercises.json`, 887 entries).

**Which kettlebell exercises are the classics.** Ten sources opened 19 Dec 2026 (StrongFirst Simple & Sinister and SFG I requirements, RKC Big Six, kettlebell lifting on Wikipedia, BarBend, Garage Gym Reviews, Breaking Muscle, kettlebellsworkouts.com, Cleveland Clinic, Onnit). How many name each move:

| Move | Sources | | Move | Sources |
|---|---|---|---|---|
| Swing | 9 | | Deadlift | 4 |
| Turkish get-up | 8 | | Single-leg deadlift | 4 |
| Clean | 7 | | Thruster (squat + press) | 4 |
| Press | 7 | | Front squat | 3 |
| Goblet squat | 6 | | Push press | 3 |
| Snatch | 6 | | Clean and press | 3 |
| Row | 6 | | Halo, floor press | 2 |

Windmill, renegade row and high pull: 1 each. Links: `https://www.strongfirst.com/kettlebell-simple-sinister/`, `https://www.strongfirst.com/certifications/sfg-i-requirements/`, `https://kettlebellfitness.com/2024/01/rkc-big-six-workout/`, `https://en.wikipedia.org/wiki/Kettlebell_lifting`, `https://barbend.com/best-kettlebell-exercises/`, `https://www.garagegymreviews.com/best-kettlebell-exercises`, `https://breakingmuscle.com/best-kettlebell-exercises/`, `https://kettlebellsworkouts.com/kettlebell-exercises-for-men/`, `https://health.clevelandclinic.org/is-kettlebell-training-right-for-you`, `https://www.onnit.com/blogs/the-edge/top-6-kettlebell-exercises-for-beginners` (all accessed 19 Dec 2026).

**Who.** The owner first (Keila Vesiveski: kettlebells confirmed 8 Dec 2026), then everyone with an account. Both Keila gyms and Other gym have kettlebells.

---

## 2. Design tenets (added to the spec's tenets; 31 replaces 13 and 17, 33 replaces 20)

31. **One classification.** Every exercise has exactly one movement pattern (§5.2). Its tab follows from it. Nothing else classifies exercises: no tiers, no places, no hand-set groups.
32. **One generator.** Train's START SESSION, Session's Shuffle, the Vault's Automatic and ROLL AGAIN build from the same rule (§5.4). A focus changes which exercises and in which order, never the rule.
33. **The tab is the equipment, the pattern is what it trains.** A focus fills its slots by pattern. Full body, Upper and Lower draw from their tabs and from Kettlebell (owner, 19 Dec 2026: "would be possible to mix in kettlebell to these other routines as well, altough they have separate section"); Kettlebell draws from Kettlebell only. Every focus opens with 5 min from Cardio.
34. **Swap keeps the pattern inside the session's focus.** In a Full body session a kettlebell swing can swap to a Romanian deadlift and back; in a Kettlebell session it stays kettlebell.
35. **A routine is still a list** (tenet 19 stands). A routine stores no focus; its name says what it is.
36. **Two taps per visit, for real** (tenet 1). Train opens on what was started last: the length or Custom, and the focus. A normal visit is START and END. Settings' Default length, whose only job was Train's preselected length (and never Custom), goes (owner, 19 Dec 2026: "even me dont understand what the lenght setup under settinfs does").
37. **The look stays.** Every new control is an existing piece used the existing way (DESIGN.md). Each screen gains at most one control (tenet 9): Train and the builder a focus row, Exercises a tab; Settings loses a tile.

---

## 3. How it works

### A kettlebell visit
1. Train opens on what he started last. He taps **Kettlebell** (or it was his last), START SESSION.
2. Session: `Kettlebell · 45 min`. 5 min on a rower, then for example Two-Arm Kettlebell Swings, Goblet Squat, Two-Arm Kettlebell Military Press, One-Arm Kettlebell Row, Kettlebell Turkish Get-Up, One-Arm Kettlebell Swings.
3. The dice on the swing offers another kettlebell hinge. SHUFFLE draws a new kettlebell workout of the same length.
4. END SESSION. Progress shows the day; the day's sheet names it `Kettlebell · 45 min`.

### Any focus
The same steps with Full body, Upper or Lower. Custom (the default routine) is unchanged: it starts the routine; the focus row does not apply to it (§4.1).

### A routine
Vault → NEW ROUTINE → Automatic → focus → length: the list fills, named `Kettlebell · 45 min`; ROLL AGAIN draws again in the same focus; SAVE puts it under Automatic. From there it is a routine like any other.

### The library
Exercises: tabs Upper 34, Lower 19, Core 8, Cardio 3, Kettlebell 14 (78 in the library). The four kettlebell exercises already in the app move from Upper and Lower to Kettlebell. The builder's ADD EXERCISES shows the same tabs.

---

## 4. Screens

All new copy is proposed; the owner approves it on the review page and in the design mock. Labels are written in sentence case and shown in capitals (DESIGN.md §4). The layout of every change comes from the design mock (§13).

### 4.1 Train (changes spec 4.2, A1.4.5)
- **Focus row:** a Segmented under the length row: `Full body | Upper | Lower | Kettlebell`, aria label `Workout focus`.
- **What Train opens on:** the last session started (not a hand-added visit): a routine's session (it has a title) → Custom; a generated one → its length (30, 45 or 60 by today's rounding). The focus row opens on the focus of the last generated session. A new account: 45 min, Full body (today's default length).
- **Kettlebell** shows only when the selected gym has kettlebells; with none, the row has three values, and a last focus of Kettlebell opens on Full body.
- **Custom:** the focus row gives way to the routine's line (`Kettlebell day · 45 min`, as today), so nothing is shown that does not apply. The mock confirms that the swap does not move START SESSION.
- START SESSION sends `{ minutes, focus }`; Custom sends `{ vaultId }` as today.

### 4.2 Session (changes spec 4.3)
- Title: a generated session shows `<Focus> · <length> min` (`Upper · 45 min`); a routine's session shows the routine's name (today's rule).
- **Swap** (dice): another exercise of the same pattern and the same tab that the gym can do and the session does not hold (§5.6). With none, the dice is disabled (today's rule).
- **Shuffle:** a new workout in the session's focus and length (§5.5).
- **Save to Vault:** unchanged; the name it carries is the session's title.

### 4.3 Progress
- The day's sheet shows a generated session as `<Focus> · <length> min`; sessions from before this update show `Full body · <length> min` (today's text).

### 4.4 Vault and the routine builder (changes U3.4, U4.3)
- **Automatic** (a new routine): Name, then the **focus row** (`Full body | Upper | Lower | Kettlebell`, starts on Full body), then the length tile (30 | 45 | 60, no preselected length, as today), then the list.
- Tapping a focus with a length chosen refills the list in that focus; with none chosen, nothing is drawn until a length is tapped.
- The name fills as `<Focus> · <length> min` (today `Full body · 45 min`); a name he typed stays (today's rule).
- ROLL AGAIN draws again in the same focus and length.
- Manual, EDIT and the Vault lists: unchanged.
- **ADD EXERCISES:** the library's tabs, now five (§4.5).

### 4.5 Exercises (changes spec 4.8)
- Tabs: `Upper 34 | Lower 19 | Core 8 | Cardio 3 | Kettlebell 14`; the desktop line `78 exercises in the library`.
- **Five tabs.** The Segmented holds 2 to 4 values (DESIGN.md §5). The design task fits five within the system: a Segmented of five is a system change (its own commit, DESIGN.md minor version, a `/system` specimen, the visual baseline updated after the owner has seen it), proved at 375 px with the counts. The mock shows it.
- **Kettlebell tab order:** swing and hinge, squat, press, pull, combination (the §5.3 table's order).
- Each exercise's detail is unchanged in shape.

### 4.6 Settings (changes spec 4.10)
- The **Default length** tile goes. Tiles: Sets per exercise, Membership, Gym, Account. Sets per exercise stays: it sets every routine's and every generated workout's sets.

### 4.7 Exercise detail, new entries
- Same shape as every exercise: two photos, How to, Info.
- Photos: §5.8.

---

## 5. Data model and rules

### 5.1 Patterns
Eleven strength patterns plus cardio. Internal words, never shown.

| Pattern | Means | Tab |
|---|---|---|
| `squat` | knee-dominant leg work | Lower |
| `lunge` | one leg forward or up | Lower |
| `hinge` | hip-dominant: deadlifts, bridges, swings | Lower |
| `horizontal-push` | chest: presses, push-ups, flyes | Upper |
| `vertical-push` | overhead press, raises | Upper |
| `horizontal-pull` | rows, rear-delt work | Upper |
| `vertical-pull` | pull-ups, pulldowns, shrugs | Upper |
| `arms` | curls, triceps, dips | Upper |
| `core` | trunk | Core |
| `combination` | two patterns in one rep, or floor to overhead | Kettlebell only |
| `cardio` | the cardio machines | Cardio |

**Tab rule:** an exercise whose equipment is kettlebells is in Kettlebell; any other takes its pattern's tab.

### 5.2 Every exercise's pattern (78)

| Pattern | Exercises |
|---|---|
| squat (6) | Barbell Squat, Leg Press, Hack Squat, Smith Machine Squat, Leg Extensions, Standing Calf Raises |
| lunge (5) | Barbell Lunge, Barbell Walking Lunge, Dumbbell Lunges, Barbell Step Ups, Dumbbell Step Ups |
| hinge (8) | Barbell Deadlift, Romanian Deadlift, Stiff-Legged Barbell Deadlift, Barbell Hip Thrust, Barbell Glute Bridge, Pull Through, Lying Leg Curls, Hyperextensions (Back Extensions) |
| horizontal-push (11) | Barbell Bench Press - Medium Grip, Dumbbell Bench Press, Incline Dumbbell Press, Machine Bench Press, Smith Machine Incline Bench Press, Butterfly, Cable Crossover, Pushups, Incline Push-Up, Decline Push-Up, Push-Ups With Feet Elevated |
| vertical-push (3) | Barbell Shoulder Press, Dumbbell Shoulder Press, Side Lateral Raise |
| horizontal-pull (7) | Bent Over Barbell Row, Bent Over Two-Dumbbell Row, One-Arm Dumbbell Row, Seated Cable Rows, Leverage High Row, Reverse Flyes, Cable Rope Rear-Delt Rows |
| vertical-pull (6) | Wide-Grip Lat Pulldown, Close-Grip Front Lat Pulldown, Pullups, Chin-Up, Straight-Arm Pulldown, Dumbbell Shrug |
| arms (7) | Barbell Curl, Hammer Curls, Triceps Pushdown, Standing Dumbbell Triceps Extension, Bench Dips, Push-Ups - Close Triceps Position, Dips - Triceps Version |
| core (8) | Plank, Russian Twist, Mountain Climbers, Cable Crunch, Hanging Leg Raise, Air Bike, Pallof Press, Standing Cable Wood Chop |
| cardio (3) | Rowing, Stationary; Running, Treadmill; Bicycling, Stationary |
| **Kettlebell tab (14)** | below |

Tabs: Upper 11 + 3 + 7 + 6 + 7 = 34; Lower 6 + 5 + 8 = 19; Core 8; Cardio 3; Kettlebell 14. Today's tabs hold the same exercises except the four kettlebell ones (checked against `group` in `src/lib/exercises.ts`).

### 5.3 The 14 kettlebell exercises

| Pattern | Exercise (database name) | Source | Sources naming the move |
|---|---|---|---|
| hinge | **Two-Arm Kettlebell Swings** | own entry (§5.8) | swing 9 |
| hinge | One-Arm Kettlebell Swings | in the app | swing 9 |
| hinge | Kettlebell One-Legged Deadlift | free-exercise-db | 4 |
| squat | Goblet Squat | in the app | 6 |
| squat | Front Squats With Two Kettlebells | free-exercise-db | 3 |
| vertical-push | Two-Arm Kettlebell Military Press | free-exercise-db | press 7 |
| vertical-push | One-Arm Kettlebell Push Press | free-exercise-db | 3 |
| horizontal-pull | One-Arm Kettlebell Row | free-exercise-db | row 6 |
| horizontal-pull | Alternating Renegade Row | in the app | 1 (kept: saved routines may hold it) |
| combination | Kettlebell Turkish Get-Up (Lunge style) | free-exercise-db | 8 |
| combination | One-Arm Kettlebell Clean | free-exercise-db | 7 |
| combination | One-Arm Kettlebell Snatch | free-exercise-db | 6 |
| combination | Kettlebell Thruster | in the app | 4 |
| combination | **Two-Arm Kettlebell Clean and Press** | own entry (§5.8) | 3 |

Not taken: the plain kettlebell deadlift (the two swings and the single-leg deadlift cover the hinge; it is the swing's learning step), the reverse lunge and the halo (next in line; no matching photos), double and alternating duplicates, warm-up drills (figure 8, pass between the legs, pirate ships), niche lifts (pistol, overhead squat, bent press, para press, seesaw, Arnold, plyo push-ups, windmill, high pull, floor press).

### 5.4 The generator (one function; replaces `generateWorkout` and `createAutomatic`)

`generate(focus, length, sets, stations, avoid, random)` → a list of rows.

1. **How many.** `n = min(len(order), floor((length − 5) / (2 × sets)))` strength exercises (today's Vault rule). A strength row is Settings' sets × 12 reps (A1 time rule); cardio is 5 min.
2. **Cardio first:** one cardio exercise the gym can do, 5 min, when it has any (today's rule).
3. **Then the focus's order**, one exercise per slot, drawn at random from the exercises of that pattern that are in the focus's tabs, the gym can do and the list does not hold.
4. **Compound only:** every slot draws only from compound exercises (`mechanic` in the catalog). Isolation exercises stay in the library for routines built by hand, and are never generated. Owner, 19 Dec 2026: "Since I am doing those shorts visitis there all exercises should be towards max bang meaning i prefer not those isolated baby exercises in and of the full, lower, upper, etccc". Out of generated workouts: Barbell Curl, Hammer Curls, Triceps Pushdown, Standing Dumbbell Triceps Extension, Butterfly, Cable Crossover, Side Lateral Raise, Reverse Flyes, Dumbbell Shrug, Straight-Arm Pulldown, Leg Extensions, Lying Leg Curls, Standing Calf Raises, Hyperextensions (Back Extensions), Plank, Cable Crunch, Hanging Leg Raise, Pallof Press (18). The `arms` slot goes from every order (its compound members, Bench Dips, Push-Ups - Close Triceps Position and Dips - Triceps Version, reach a workout only through a routine).
5. **Avoid:** each slot takes an exercise outside `avoid` while its pool has one. Train's START and Shuffle pass the exercises of the last two workouts (today's Train rule); ROLL AGAIN passes the current list (today's Vault rule).
6. A slot with nothing left is left out; the workout is shorter (today's rule).

**The orders** (a round is one pass; Full body follows today's Vault shape, legs, back of the legs, chest, back, shoulders, core, arms):

| Focus | Draws from | Order |
|---|---|---|
| Full body | Upper, Lower, Core, Kettlebell | squat, hinge, horizontal-push, horizontal-pull, vertical-push, core · lunge, vertical-pull, horizontal-push, hinge, horizontal-pull, squat · horizontal-push, hinge, vertical-pull, lunge, vertical-push, core · horizontal-pull (19) |
| Upper | Upper, Kettlebell | horizontal-push, horizontal-pull, vertical-push, vertical-pull × 4 · horizontal-push, horizontal-pull, horizontal-push (19) |
| Lower | Lower, Core, Kettlebell | squat, hinge, lunge, core × 3 · squat, hinge, lunge, hinge, squat, hinge, lunge (19) |
| Kettlebell | Kettlebell | hinge, squat, vertical-push, horizontal-pull, combination · hinge, combination, squat, vertical-push, horizontal-pull, combination · hinge, combination, combination (14) |

**Compound pools at Keila Vesiveski** (kettlebell ones in brackets): squat 4 (+2), lunge 5, hinge 6 (+3), horizontal-push 9, vertical-push 2 (+2), horizontal-pull 6 (+2), vertical-pull 4, core 4 (Russian Twist, Mountain Climbers, Air Bike, Standing Cable Wood Chop), combination (5). The most any order asks of a pattern at 19: Full body hinge 3, horizontal-push 3, horizontal-pull 3; Upper horizontal-push 6, horizontal-pull 5, vertical-push 4, vertical-pull 4; Lower squat 5, hinge 6, lunge 5, core 3. Every order fills all 19 slots at Vesiveski and Other gym (a unit test holds this). Keila Keskus has fewer squat machines (no Smith, no hack squat), so its Lower at 1 set runs one squat short: that slot is left out (rule 6). At 3 and 2 sets every focus fills at every real gym (unit test).

**Counts at Train's lengths** (strength exercises after the 5 min cardio):

| Sets | 30 min | 45 min | 60 min |
|---|---|---|---|
| 3 | 4 | 6 | 9 |
| 2 | 6 | 10 | 13 |
| 1 | 12 | 19 (Kettlebell 14) | 19 (Kettlebell 14) |

**What changes on Train** (tenets 13 and 17 replaced): today's Train gives 5, 6 or 7 exercises at 3 × 12, 3 × 12, 4 × 10 from 36 exercises, no cardio. After: the table above from the focus's tabs at Settings' sets × 12, 5 min of cardio first.

### 5.5 A session's focus
- Stored on the session (`workout_sessions.focus`, §5.7).
- **From Train with a length:** the focus picked.
- **From a routine (Custom, USE THIS WORKOUT):** derived once at start: Kettlebell when every strength exercise is a kettlebell one; else Upper when every one has an Upper pattern; else Lower when every one has a Lower or core pattern; else Full body (also for a routine with no strength exercise).
- **Shuffle** draws in the session's focus at its length (30, 45 or 60 by today's rounding).

### 5.6 Swap
Candidates: same pattern, among the session's focus's tabs (§5.4), the gym can do it, not in the session, not the current one. Cardio swaps to cardio. Random pick (today's rule). Replaces the 36-pattern and first-muscle rules.

### 5.7 Database (migration 0009)
- `accounts.default_duration`: dropped (Train reads the last session instead; nothing else reads it).
- `workout_sessions.focus text` (null for hand-added visits and sessions before this update), check in (`full-body`, `upper`, `lower`, `kettlebell`).
- `workout_exercises.movement_pattern` and `tier`: dropped. No screen reads them (grep of `src/` and `scripts/`, 19 Dec 2026): they are written by `sessions.ts` and `active-session.ts`, returned in the session JSON, and asserted only by suite steps that test their own storage (`check-ui-flows.mjs` lines 324-670, 1322, 1505), which are rewritten. The pattern comes from the catalog by name.
- `vault_workouts`: unchanged.

**API:** `POST /api/session` accepts `focus` with `minutes` (400 on an unknown focus, or Kettlebell at a gym without kettlebells); `PATCH /api/settings` no longer accepts `defaultDuration`. Shuffle and swap read the session's focus on the server.

### 5.8 The two own entries and photos
Same fields as a catalog entry (`name, level, mechanic, equipment, primaryMuscles, secondaryMuscles, instructions, images`), both catalog JSON copies, `NEEDS` = kettlebells.
- **Two-Arm Kettlebell Swings:** intermediate, compound, kettlebells; hamstrings; glutes, lower back, shoulders. Instructions written from One-Arm Kettlebell Swings with both hands on the handle. **Photos:** the two One-Arm Kettlebell Swings photos (the same movement, the same red-gym series; the name and instructions say both hands). Owner, 19 Dec 2026: "none of the photos is becoming from vesiveski they are exercise database pictures - just one arm picture there instead".
- **Two-Arm Kettlebell Clean and Press:** intermediate, compound, kettlebells; shoulders; hamstrings, glutes, quadriceps, triceps. Instructions: Two-Arm Kettlebell Clean then Two-Arm Kettlebell Military Press. **Photos:** `Two-Arm_Kettlebell_Clean/0.jpg` (two bells between the feet, hinged) and `Two-Arm_Kettlebell_Military_Press/1.jpg` (both bells locked out overhead): same man, same red gym, checked by eye 19 Dec 2026.
- **The other 10** from free-exercise-db with their own two photos, `public/exercises/<Folder>/` as today.
- Rejected after viewing (19 Dec 2026): the Wikimedia two-hand swing photos (one with a blue arrow drawn over a shirtless lifter against plywood, one a blue bell against the sea).

---

## 6. User flows (added to the suite, `scripts/check-ui-flows.mjs`)
1. **Kettlebell visit:** Train, Kettlebell, START SESSION, Session titled `Kettlebell · 45 min` with only Kettlebell-tab exercises after the cardio; the dice gives a kettlebell exercise of the same pattern; SHUFFLE keeps the focus; END SESSION; Progress day sheet shows the title.
2. **Train opens on the last start:** a Kettlebell 45 session ended → Train opens on 45 and Kettlebell; a Custom session ended → Train opens on Custom; Settings has no Default length tile.
3. **Upper and Lower:** a session each; only their patterns (kettlebell ones allowed, no combination moves). A Full body session may hold kettlebell exercises; its dice on a swing can offer a barbell hinge.
4. **Automatic routine:** NEW ROUTINE, Kettlebell, 45: list and name; ROLL AGAIN changes it; switch focus with a length chosen: refilled; SAVE: under Automatic; MAKE DEFAULT; Train Custom START: the session's focus is Kettlebell (the dice stays in the tab).
5. **Library:** five tabs with counts at 375 and 1440; Kettlebell lists 14; Upper no longer holds the thruster or the renegade row; ADD EXERCISES has the same tabs.
6. **A gym without kettlebells:** (a test gym in the suite) Train's row has three values; the API refuses Kettlebell.
7. **Every existing flow** of the suite, unchanged except the counts and the Train workout's shape.

---

## 7. Architecture
- Stack unchanged (Next.js 16.5, Drizzle, Neon under RLS, Clerk).
- `src/lib/exercises.ts`: one table of every exercise's pattern; `group` derived (§5.1); tiers and `catalogData` / `libraryOnly` go.
- `src/lib/generator.ts` (from `automatic.ts`): `generate`, `FOCUSES` (tabs + order per focus), `swapCandidates`. `workout-generator.ts` goes.
- Callers: `sessions.ts` (start, shuffle, swap check), `RoutineBuilder.tsx`, `SessionScreen.tsx`, `TrainScreen.tsx`, `SettingsScreen.tsx`, the Progress day sheet.
- Tests: the generator (counts, order, tabs per focus, compound only, avoid, no duplicates, gym filter, every focus at every real gym fills its count at 3 and 2 sets), the classification (every catalog exercise exactly one pattern; tab counts 34/19/8/3/14), swap, the session-focus derivation.

## 8. API routes
`POST /api/session` (+ `focus`), `POST /api/session/[id]/shuffle` (uses the stored focus), the swap change (server checks §5.6), `PATCH /api/settings` stops accepting `defaultDuration` (there is no default focus: §4.1, §5.7). No new route.

## 9. Auth and access
Unchanged. The new columns sit in tables already under row-level security.

## 10. Responsive and devices
Phone first at 375 px (Train's focus row, the five tabs); desktop at 1440 and about 1920 in the existing compositions. The mock shows both.

## 11. Constraints and exclusions
- ❌ A Core or Cardio focus (8 core exercises cannot fill 60 min; cardio is the opener).
- ❌ Focus × equipment (Upper with kettlebells): 2 presses and 2 pulls cannot fill a session.
- ❌ A weekly plan or split schedule (spec tenet 5, "nothing weekly"). He picks the focus at each visit.
- ❌ A focus stored on routines.
- ❌ Weights, kettlebell sizes, reps per exercise (Appendix E, dropped 8 Dec 2026).
- ❌ More kettlebell exercises than the 14; the halo, reverse lunge and plain deadlift wait.
- ❌ Tiers.

## 12. Decisions

| # | Decision | State |
|---|---|---|
| D1 | One generator; Full body follows the Vault's rules, compound exercises only (D10); Train's 30/45/60 change shape (§5.4). This replaces his 8 Dec rule "I would still want those most classic ones" (tenets 13, 17) | Owner, 19 Dec: "yes, I want this"; asked again with the before/after table: "ok" |
| D2 | Focuses Full body, Upper, Lower, Kettlebell (full body, kettlebells only) | Owner, 19 Dec: "this is a good succession", "yes, I want this" |
| D3 | Kettlebell exercises also fill Full body, Upper and Lower slots by pattern (combination moves only in Kettlebell). At Vesiveski about a third of the hinges and squats and half of the big overhead presses are kettlebell ones: one or two per 45 min Full body workout on average | Owner, 19 Dec: "would be possible to mix in kettlebell to these other routines as well, altough they have separate section" |
| D4 | Two-hand swing photos: the One-Arm Kettlebell Swings photos from the exercise database | Owner, 19 Dec: "just one arm picture there instead" |
| D5 | Train opens on what was started last (length or Custom, and the focus); Settings' Default length tile goes | Owner, 19 Dec: "ok" |
| D6 | The 14 exercises (§5.3) | Owner, 19 Dec: kettlebell section approved, two-hand swing required |
| D7 | Names of the own entries: `Two-Arm Kettlebell Swings`, `Two-Arm Kettlebell Clean and Press` (the source's naming) | Proposed |
| D8 | Five tabs: on the phone without counts (desktop keeps them); the builder's focus pills sized to their words, a new `fit` form of Segmented added to the system first (specimen on `/system`, DESIGN.md minor bump); Train's two rows stay equal cells | Owner, 19 Dec: mock v1 calls C1 and C5, "I approve everything" |
| D10 | Generated workouts use compound exercises only, in every focus; no arms slot | Owner, 19 Dec: "i prefer not those isolated baby exercises in and of the full, lower, upper, etccc" |
| D11 | The slot orders of §5.4 as written | Owner, 19 Dec, review page defaults: "Yes exactly lets do that hee!!!" |
| D12 | A routine's session gets its focus from its exercises (§5.5) | Same answer |
| D13 | Migration 0009 drops `workout_exercises.movement_pattern`, `workout_exercises.tier`, `accounts.default_duration` | Same answer |
| D9 | The design: mock v1 `docs/design/focus-and-kettlebell-v1.html` (https://claude.ai/code/artifact/6e98f726-e9b6-4ad9-8e4d-7c4349106ab6): Train's focus row under the length row, gone on Custom; the builder's Focus heading above Length in the one tile; the focus words Full body, Upper, Lower, Kettlebell; the names Two-Arm Kettlebell Swings and Two-Arm Kettlebell Clean and Press; Settings without Default length | Owner, 19 Dec 2026: "I already took the time, and I approve everything." Answered before: Custom "remains untouched"; every focus opens with the 5 min cardio |

## 13. Design (approved 19 Dec 2026)
Mock v1 `docs/design/focus-and-kettlebell-v1.html`, approved by the owner before the plan ("I approve everything"): Train, Train with Custom, Session, the builder's Automatic, Exercises (Upper and Kettlebell tabs), the two new exercises' detail, Settings, each today next to proposed at 375 and 1440. It was rendered by the app itself with the changes, on a throwaway worktree (deleted). The build matches its renders; Gate checks compare each built screen with the mock at the same width. Found while mocking: five tabs with counts overflow 375 ("Kettlebell 14" past the edge); "Kettlebell" overflows an equal quarter of the builder's tile.

## 14. Order of the build (for the plan)
1. Mock and approval.
2. Classification and generator with unit tests (no screen changes).
3. The 10 + 2 exercises and photos; the five tabs.
4. Migration 0009; Train, Session, Shuffle, swap, Settings.
5. The builder.
6. Finish: the whole suite at 375 and 1440, the review, Lighthouse, Livery re-push.

## 15. Proof (the Finish)
The flows in §6 green on production; the existing suite green; `check-design.mjs` clean; `/system` visual baseline updated only after the owner saw the five-tab Segmented; a headed kettlebell visit on production.
