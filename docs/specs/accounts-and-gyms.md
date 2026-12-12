# Spec update 5: one GymPal per person (accounts, gyms, deletion)

| | |
|---|---|
| Project | GymPal 24/7 (repo `keeltekool/gympal`) |
| One line | Every person gets their own GymPal: their own account, settings, routines, membership, selected gym and history, fully separated, on a foundation built to production SaaS standard |
| Status | SPEC: complete (grilled in two rounds and confirmed on the review page by the owner, 11 Dec 2026). Built and live 12 Dec 2026; where the build differs, `docs/SPEC.md` U5.3 |
| Owner | egertv@gmail.com |
| URL | https://gym-app-eight-phi.vercel.app |
| Builds on | `docs/SPEC.md` (the rebuild, Addendum 1, Spec updates 2 to 4), `DESIGN.md` 2.1.0 |
| Process | Feature spec in this file while specing and building; principle changes go into `docs/SPEC.md` at confirmation; the as-built is folded into `docs/SPEC.md` at the Finish. Grill, then the review page. The design mock is the **first task of the build plan**, done in a fresh window and approved by the owner there before anything else is built (owner, 11 Dec 2026) |

This document is self-contained. Read top to bottom; every decision is captured here. Where it differs from `docs/SPEC.md`, this file wins.

---

## 1. Why this exists

**The ask.** The owner wants to share GymPal with a friend whose gym is in Thailand, then a close circle, then further. Each person must have their own GymPal: "Separate users, separated: their own setup, their own routines, … their own setup where they put their gym membership. Also separate home gyms." And: "I need assignment to be proper production SaaS-ready multi-tenant … We are building already with the imagination of being large."

**Why now.** In ApplyKit, account deletion, data export, abuse protection and a table that survived a delete were all found and fixed after launch, one at a time. The owner, 11 Dec 2026: "I want … already, since we are in a very beginning phase …, avoid this … backwards fixing, which is tedious and overpriced … I want, here with this task, to create a proper foundation." GymPal has two accounts today (the owner and the test user): the cheapest moment there will ever be.

**What GymPal is today (measured 11 Dec 2026).**
- Every query filters by the signed-in Clerk user, and the suite proves a planted second user's rows never show. That part holds.
- There is no account record. Four tables carry a Clerk user id as text, with no link to anything. A deleted person's rows would have to be hunted table by table, and a forgotten table would survive. This breaks the rule the owner approved after the ApplyKit delete (global STACK, S1): "Every table holding a user's data references the users table with `on delete cascade`."
- The database has no guard of its own: one query that forgets its filter would show another person's data.
- One gym is hard-coded for everyone. Settings shows "Your club: Keila Vesiveski" to every account; Create automatically knows only that club's machines; Train's generator and Swap ignore equipment. The club page is one hand-written block of text and photos. Owner: "this current Vesiveski was done as a … static thing, like a … corner cut, like fastly put together. It's not structured … Vesiveski is built from the ground up according to the principles."
- Nobody can delete their account. Sign out leaves the running session's copy on the phone.
- Clerk runs on a development instance (100-user cap). Accepted by the owner for now.

**Who.** The owner (Keila Vesiveski, sometimes Keila Keskus), his friend (a gym in Thailand), then a close circle. Everyone signs in with Google. English only.

---

## 2. Design tenets (added to the spec's tenets)

24. **One account per person; everything hangs off it.** Every row that belongs to a person links to their account and goes when the account goes. There is no row of personal data that the account does not own.
25. **The database guards the border too.** Isolation is enforced twice: in the app's one data layer, and by Postgres row-level security. A query that forgot its filter returns nothing, never someone else's rows.
26. **A gym is data, not a page.** Every gym is the same kind of record, shown by the same gym view. Keila Vesiveski is rebuilt on it from the ground up; Keila Keskus is the second gym and the proof.
27. **Gyms are a module, and they are central.** Choosing and showing gyms is its own part of the app with its own data and screens. Gyms are added only centrally, from their public material, never by the people who use the app (owner: "Nobody can add gyms, only centrally"). The rest of GymPal asks the module one question: which exercises can this person do at their selected gym?
28. **The selected gym decides what GymPal hands you.** Owner: "Whatever gym is selected … is the default gym at that moment, from what the app aligns and displays." Train's generator, Swap and Create automatically pick only exercises that gym can do. What a person saved stays as saved: "a routine is a routine."
29. **Deleting is complete, final and safe to repeat.** One action removes everything of that person everywhere it lives. If it is interrupted, doing it again finishes it.
30. **Nothing new where you train.** Train, Session, Progress, Exercises and Vault look as they do. The new things live in Settings, the gym screens and the first run.

---

## 3. How it works

### A new person (the friend)
1. He opens the link on his phone and signs in with Google. GymPal creates his account at that first sign-in.
2. **Where do you train?** He sees the gym list. His Thai gym is not in it yet, so he taps **Other gym**: a central stand-in with the Medium equipment (§5.3).
3. Train, as today. START SESSION gives him a workout built from the Medium equipment; Swap offers those exercises too.
4. When his gym is added centrally (§5.7), he selects it in Settings, and from then on his workouts fit its floor.
5. His visits, routines, membership and settings are his alone. Nobody else sees them, and he sees nobody else's.

### The owner
1. Nothing changes on Train, Session, Progress, Exercises or Vault. His history, routines, membership and default routine are all there; Keila Vesiveski is his selected gym.
2. Settings: the "Your club" tile becomes the gym tile, showing Keila Vesiveski.
3. He trains at Keila Keskus today: Settings → the gym tile → the gym list → Keila Keskus → select it. Train's next workout draws from Keskus's equipment. Switching changes nothing else: routines, history and settings stay as they are.
4. Tapping a gym shows its gym view: photos, areas, getting in, contacts and equipment.

### Leaving
1. Settings → Account → **DELETE ACCOUNT** → a sheet asks "Delete your account?" and says what goes.
2. He confirms who he is (§4.6).
3. Everything of his is deleted: visits, routines, membership, settings, his Google sign-in to GymPal. The phone forgets the session copy. He lands on the sign-in page with the line `Your account is deleted.`

### The screens are designed in the build
The layout, the words on the gym tile and the gym list, and the pieces used come from the design mock, the build plan's first task (§13). The owner's words for the gym tile: "Whatever gym is selected under gym is the default gym at that moment."

---

## 4. Screens

All new copy below is proposed; the owner approves it on the review page and, for the gym screens, in the design task. Labels are written in sentence case and shown in capitals (DESIGN.md §4).

### 4.1 Settings (changes spec 4.10 and U3.4)
- Tiles in this order: Default length, Sets per exercise, Membership, **the gym tile** (replaces "Your club"), Account.
- **Gym tile:** the selected gym's name (body-lg bold), its row line (body, muted), a chevron; the whole tile opens the gym list (§4.2). Heading word from the design task.
- **Account** tile: the email, **SIGN OUT**, and **DELETE ACCOUNT** (danger).
- Sign out now also clears the phone's running-session copy (§5.5).

### 4.2 Gym list (new: the switcher)
- **Purpose:** every gym in the app, which one is selected, and the way to select another.
- **Sections** by brand: `24/7 Fitness` (Keila Vesiveski, Keila Keskus); later gyms of other brands under their own heading, gyms without a brand after them; **Other gym** always last, on its own.
- **Rows:** name, row line (street, or town and country); the selected gym is marked. A tap opens the gym view (§4.3).
- **States:** a normal page load; a failed server read: the app's load error (`LoadFailed`); offline: the browser's own offline page, as on every screen (as built; finish review R8).

### 4.3 Gym view (rebuilt from the ground up; replaces `/settings/club`)
- **Purpose:** one view that shows any gym from its record. Every section shows only when the gym has data for it.
- **Sections, in order:**
  1. TopBar: back, the gym's name.
  2. Place line (brand, address, floor).
  3. Hero photo.
  4. About text.
  5. Getting in: lines, then phone and email as links.
  6. Areas: heading, text, a row of photos.
  7. **Equipment**: the stations this gym has, grouped (Free weights, Bars and benches, Machines, Cardio), then `Not here:` the stations it lacks.
  8. Closing line: `GymPal picks your workouts from this equipment.`
- **Action:** when it is not the selected gym, one primary button that selects it (word from the design task). Selecting returns to the gym list with the mark moved.
- **Desktop (lg):** as the club page today: the hero and the about text side by side; each area as text left, photos right; Getting in and Equipment side by side.
- **Other gym:** its view is blank: the TopBar with its name, the select button when it is not selected, nothing else. No equipment list is shown; behind it is the Medium equipment (owner: "this other has 'blank' view in the app, just behind is Vesiveski setup").

#### The two gyms (seeded from `docs/gyms/<slug>/`; copy proposed)
The text no longer says "your home club": a gym view is the same for everyone who opens it.

| | Keila Vesiveski | Keila Keskus |
|---|---|---|
| Place line | `24/7 Fitness · Tallinna mnt 18, Vesiveski Keskus, 2nd floor` | `24/7 Fitness · Harju tn 2, Keila Keskus, 2nd floor` |
| Row line | `Tallinna mnt 18` | `Harju tn 2` |
| Hero | the building with Rimi Super (photo 01) | the mall front with the 24/7 sign (photo 0764) |
| About | `On the second floor of the Vesiveski Keskus, above Rimi Super. It opened on 18 September 2025 as the first 24/7 club in Keila: 842 m², windows along one side, open around the clock and run without staff.` | `On the second floor of the Keila Keskus mall, beside Coop Maksimarket. It opened on 6 March 2026: 1300 m², open around the clock and run without staff, with a group training room.` |
| Getting in | today's three lines and contacts | `Front door 07:00–22:00. From 22:01 to 06:59 you get in with your membership card or the 24/7 app.` · `Register your car number at the parking kiosk in the club for 4 hours of free parking.` · `Accessible with reduced mobility.` · `+372 5309 6707 · info@24-7fitness.ee` |
| Areas | today's five areas and 14 photos | **Cardio** `Eight Technogym treadmills, two stair climbers, six Gymleco bikes, six cross-trainers, two Concept2 rowers, a SkiErg and a spin bike.` (0693, 0695, 0696) · **Machines** `Twenty-five weight-stack and twenty-eight plate-loaded Gymleco machines, multi cable stations and a cable crossover, a GluteBuilder and a Glute Lunge.` (0698, 0700, 0701, 0703, 0715, 0759) · **Free weights** `Two power racks on lifting platforms, an Eleiko platform, Olympic benches, dumbbells, kettlebells and bumper plates.` (0731, 0733, 0725, 0704, 0690) · **Functional area** `A turf lane with plyo boxes, wall bars and room to stretch.` (0688, 0689) · **Group room** `A group training room with a wooden floor and mirrors.` (0741, 0748) · **Changing rooms** `Men's and women's changing rooms with lockers and showers.` (0683, 0685) |
| Stations | all but leg extension, leg curl, calf raise, back extension, dip bars (the owner's answers, 8 Dec 2026) | barbell, dumbbells, kettlebells, bench, pull-up bar, cable, leg press, leg extension, leg curl, chest press, row machine, treadmill, bike, rower: what the club page and the photos show (0715 lying leg curl, 0721 seated leg extension, 0726 chest press, 0727 chest-supported row, 0711 plate-loaded leg press). Not seen, so not counted: Smith, hack squat, calf raise, back extension, pec fly, dip bars |

Photos: the curated ones copied from `docs/gyms/<slug>/photos/` to `public/gyms/<slug>/` at 1600 px, JPEG 80, with alt texts (Keskus's written from what each photo shows, in the review page).

### 4.4 Where do you train? (new: the first run)
- Shown once, after the first sign-in, before Train, and again whenever the account has no selected gym (a gym removed centrally).
- The gym list without the back arrow, titled `Where do you train?`; a tap selects the gym and opens Train. Someone whose gym is not listed picks Other gym.
- No skip: a gym decides every workout.

### 4.5 Train, Session, Progress, Exercises, Vault, the routine builder (unchanged on screen)
- **Train's generator** draws only exercises the selected gym can do. A movement slot with none is left out (the workout is shorter).
- **Swap** offers only exercises the selected gym can do; with none, the dice is disabled (today's behaviour when nothing is left).
- **Create automatically** draws only from the selected gym's exercises; with no cardio machine at the gym, the routine starts with strength.
- **Routines, the library and the builder's Add view** are not filtered: "a routine is a routine", a person can delete it and build a new one (owner). Swap in the session offers what the gym has.

### 4.6 Delete account (new)
1. **DELETE ACCOUNT** → ConfirmSheet: title `Delete your account?`, line `Your visits, routines, membership and settings are deleted. This can't be undone.`, buttons **DELETE ACCOUNT** (on top) and **KEEP MY ACCOUNT**.
2. **Confirm it's you:** Clerk's own reverification if it works for Google-only accounts on this instance; otherwise a fresh Google sign-in that must come back as the same account (ApplyKit finish review R1: the re-sign-in returned a different account and the dialog offered to delete that one). Spike S2 decides.
3. Deleting: the button reads `Deleting…`; then sign-in with `Your account is deleted.`
4. **Errors:** offline: `Couldn't delete. Check your connection.`; a step failed: the same line, and DELETE ACCOUNT again finishes the job (tenet 29).

### 4.7 Sign-in (changes 4.1)
- After a delete: the line `Your account is deleted.` above the card, once.

---

## 5. Data model

### 5.1 Tables (after this update)

| Table | Holds | Key fields | Links |
|---|---|---|---|
| `accounts` (was `user_settings`) | one row per person: identity and settings | `id` uuid pk; `clerk_user_id` text unique not null (the login's pointer, nothing else uses it); `gym_id` uuid null (the selected gym); `default_duration`, `default_sets`, `membership_start`, `membership_months`, `membership_price_cents`, `default_vault_id`; `created_at`, `updated_at` | `gym_id` → `gyms` on delete set null; `default_vault_id` → `vault_workouts` on delete set null (a link it never had) |
| `gyms` (new, central) | every gym in the app | `id` uuid pk; `slug` text unique not null; `kind` `'real' \| 'generic'` (Other gym is the one generic gym: a blank view); `brand` text null; `name` 1-60; `row_line` ≤80; `place_line`; `about`; `getting_in` text[]; `phone`; `email`; `hero` jsonb photo; `areas` jsonb array of `{heading, text, photos:[{file, alt}]}`; `stations` text[] not null; `sort` int; `created_at`, `updated_at` | none. Written only by migrations |
| `workout_sessions` | visits | `account_id` uuid not null (replaces `clerk_user_id`); the rest unchanged | `account_id` → `accounts` on delete cascade |
| `workout_exercises` | a visit's exercises | unchanged | → `workout_sessions` on delete cascade (as today) |
| `vault_workouts` | routines | `account_id` uuid not null (replaces `clerk_user_id`); the rest unchanged | `account_id` → `accounts` on delete cascade |

Indexes: every `account_id` column, `(account_id, started_at)` on sessions (replaces today's), the one-running-session unique index on `account_id`.

**Row-level security** on the four account tables: a row is visible and writable only to its account. `gyms` is readable by every signed-in account and writable by nobody through the app. The mechanism comes from spike S1 (§7).

### 5.2 Derived, never stored
- What the selected gym can do: an exercise is available when the gym has every station it needs (§5.3); an exercise that needs no station is always available.
- "Not here" on the gym view: the stations the gym lacks.

### 5.3 Stations (fixed list in code, unit-tested against the 68 exercises)

| Group | Station id | Label | Exercises that need it |
|---|---|---|---|
| Free weights | `barbell` | Barbells and a squat rack | the 13 barbell exercises |
| | `dumbbells` | Dumbbells | the 12 dumbbell exercises |
| | `kettlebells` | Kettlebells | Goblet Squat, Kettlebell Thruster, One-Arm Kettlebell Swings, Alternating Renegade Row |
| Bars and benches | `bench` | Benches | also: Barbell Bench Press, Dumbbell Bench Press, Incline Dumbbell Press, Barbell Hip Thrust, Barbell and Dumbbell Step Ups, Bench Dips |
| | `pullup-bar` | Pull-up bar | Pullups, Chin-Up, Hanging Leg Raise |
| | `dip-bars` | Dip bars | Dips - Triceps Version |
| | `back-extension` | Back extension bench | Hyperextensions (Back Extensions) |
| Machines | `cable` | Cable station with a lat pulldown | the 11 cable exercises |
| | `smith` | Smith machine | Smith Machine Squat, Smith Machine Incline Bench Press |
| | `leg-press` | Leg press | Leg Press |
| | `hack-squat` | Hack squat machine | Hack Squat |
| | `leg-extension` | Leg extension machine | Leg Extensions |
| | `leg-curl` | Leg curl machine | Lying Leg Curls |
| | `calf-raise` | Calf raise machine | Standing Calf Raises |
| | `chest-press` | Chest press machine | Machine Bench Press |
| | `pec-fly` | Pec fly machine | Butterfly |
| | `row-machine` | Row machine | Leverage High Row |
| Cardio | `treadmill` | Treadmill | Running, Treadmill |
| | `bike` | Exercise bike | Bicycling, Stationary |
| | `rower` | Rowing machine | Rowing, Stationary |

**Medium** (the owner's term, 11 Dec 2026) is the equipment of a gym GymPal does not know: the stations of Keila Vesiveski, copied once into Other gym's record. Both Keila clubs are on the higher end; Other gym takes "the machinery default from" Vesiveski. Medium is defined in this one place (Other gym's `stations`); a later change to Vesiveski's record does not change it.

The 12 bodyweight exercises need nothing. Keila Vesiveski's stations reproduce today's "Not at this club" exactly (the `NOT_AT_CLUB` and `CLUB` constants go; the gym records say it). Adding an exercise to the library means naming its stations, or `npm test` fails (replaces today's `PLACE_OF` / `NOT_AT_CLUB` rule).

### 5.4 JSON examples
```json
{ "account": { "id": "6f1c…", "clerkUserId": "user_2x…", "gymId": "b7e2…", "defaultDuration": 45, "defaultSets": 3,
  "membershipStart": "2026-12-01", "membershipMonths": 6, "membershipPriceCents": 12000, "defaultVaultId": "a91d…" } }

{ "gym": { "id": "c3d4…", "slug": "keila-keskus", "brand": "24/7 Fitness", "name": "Keila Keskus", "rowLine": "Harju tn 2",
  "placeLine": "Harju tn 2, Keila Keskus, 2nd floor",
  "stations": ["barbell","dumbbells","kettlebells","bench","pullup-bar","cable","leg-press","leg-extension","leg-curl","chest-press","row-machine","treadmill","bike","rower"],
  "areas": [{ "heading": "Cardio", "text": "Eight Technogym treadmills, …", "photos": [{ "file": "/gyms/keila-keskus/0695.jpg", "alt": "Two Concept2 rowers …" }] }] } }
```

### 5.5 The phone
- The running-session copy in `localStorage` is cleared on sign-out and after a delete. A copy that belongs to another account is never sent: the server refuses a session id that is not the signed-in account's (today's behaviour, kept and tested).

### 5.6 Per-account caps (so one account cannot fill the database)
- Routines in the Vault: 50 (owner, review page, 11 Dec 2026). Visits: one running at a time (today), one hand-added visit per day (today). Over the routine cap the API answers 409 and the builder says `You have 50 routines. Delete one to save another.`

### 5.7 How a gym joins the list (central)
- Until a person's gym joins, they use Other gym (Medium). When it joins, they select it; nobody is moved automatically.
- Its public material is collected into `docs/gyms/<slug>/` (README with sources and access dates, `equipment.json` with evidence per item, the photos), as for Keila Vesiveski (8 Dec 2026) and Keila Keskus (11 Dec 2026). For a 24/7 club the source is its page on 24-7fitness.ee.
- Its stations come from what the material shows; what is not shown is not counted.
- A migration inserts or updates its `gyms` row; its curated photos go to `public/gyms/<slug>/`. Shipped like any change.

---

## 6. User flows

1. **First sign-in:** Google → account created → Where do you train? → a gym, or Other gym → Train.
2. **Switch gym:** Settings → the gym tile → the gym list → a gym → select → the list, mark moved. The next START SESSION draws from it; a running session is not changed.
3. **Look at a gym:** the gym list → a gym → its view → back.
4. **Delete account:** §4.6. Interrupted after the database part: DELETE ACCOUNT again (the account is gone, so the step only removes the Clerk login). The account is also deleted when the Clerk user is deleted anywhere else (the Clerk dashboard): the `user.deleted` webhook deletes the account (§8).
5. **Offline:** selecting a gym or deleting says `Couldn't save. Check your connection.` / `Couldn't delete. Check your connection.` and keeps what is on screen.
6. **Two people, one phone:** A signs out (the session copy goes), B signs in: B sees only B.
7. **A gym removed centrally:** its accounts' `gym_id` becomes empty; their next screen is Where do you train?
8. **The owner's move (once, at deploy):** his `user_settings` row becomes his account with Keila Vesiveski selected; his visits and routines are linked to it; nothing he sees changes. The test user's rows are deleted and recreated by the suite as today.

---

## 7. Architecture and stack

Unchanged: Next.js 16.5 (App Router), React 19.2, Tailwind 4 with DESIGN.md 2.1.0, Clerk (development instance, Google only), Neon Postgres via Drizzle, Vercel (fra1), Playwright suite.

New:
- **One data layer.** Every route and page first resolves the signed-in Clerk user to an account (creating it on the first request: an idempotent insert, so it never races a webhook), then reads and writes only through functions that take that account. No route touches a table directly.
- **Row-level security (spike S1, before any other code).** Neon documents two ways with Clerk: Neon verifying the Clerk session token itself (policies read `auth.user_id()`; Drizzle's `$withAuth` on the HTTP driver), or the app connecting as a role without `BYPASSRLS` and setting the verified user per transaction. The spike builds both on a Neon branch with the Clerk development instance, measures a page's added time, and proves a query without a filter returns nothing. If neither works on this plan, the owner hears it and decides; it is not dropped quietly.
- **Account deletion** (spike S2: Clerk reverification for a Google-only account; S3: how the suite makes and deletes a throwaway Clerk user on an instance with email switched off). Order, every step safe to repeat: confirm identity → delete the account row (the cascade removes visits, exercises, routines) → `clerkClient.users.deleteUser` (a 404 counts as done) → the phone clears its copy and signs out.
- **Clerk webhook** `user.deleted` (verified with `verifyWebhook`, secret `CLERK_WEBHOOK_SIGNING_SECRET`; the route is public in the proxy) deletes the account. `user.created` is not used: the account is made on the first request.
- **The gyms module:** its own folder of pieces (gym list, gym view), its own lib (stations, availability), its own read API, and one function the rest of the app calls: the exercises an account can do at its selected gym.
- **Gym content** lives in the `gyms` table, seeded by migrations from `docs/gyms/<slug>/`; curated photos are static files under `public/gyms/<slug>/`. `src/lib/club.ts` and `/settings/club` go (the old address redirects to the selected gym's view).
- **Migrations** (plain SQL, `scripts/migrate.mjs`): `accounts` from `user_settings`; `gyms` with the two clubs; `account_id` columns filled from `clerk_user_id`, then the old columns dropped; links, indexes, row-level security. Every one is listed in the plan's approvals.

---

## 8. API routes

| Route | Method | Purpose |
|---|---|---|
| every existing route | | resolves the account first; behaviour unchanged |
| `/api/gyms` | GET | every gym (list fields) and which one is selected |
| `/api/settings` | PUT | also `{ gymId }`: an existing gym, else 404 |
| `/api/vault` | POST | as today; 409 at the routine cap |
| `/api/account/delete` | POST | §4.6; 403 with Clerk's reverification answer when identity is not fresh |
| `/api/webhooks/clerk` | POST | public, signed; `user.deleted` deletes the account |

---

## 9. Auth and access
- Google sign-in through Clerk, public sign-up (as today). Clerk development instance, 100-user cap, accepted for now.
- No roles and no admin screen. Gyms change only through migrations (§5.7).
- An account sees its own rows and every gym.

---

## 10. Responsive and devices
- Phone first at 375; every new screen has a desktop composition at 1440 (the gym view like today's club page; the gym list in the content width).

---

## 11. Constraints and exclusions
- ❌ People adding, editing or removing gyms (owner: "Nobody can add gyms, only centrally").
- ❌ Download my data (owner, 11 Dec 2026: no).
- ❌ Recording which gym a visit was at (owner: the selected gym is the gym at that moment).
- ❌ Changing or marking routines when the gym changes ("a routine is a routine").
- ❌ A domain and a Clerk production instance (owner: "I have no plan with the domain").
- ❌ Time zones: every account's days are cut in Tallinn time; a visit started before about 05:00 in Thailand lands on the previous day. Owner: "Don't worry about going international yet."
- ❌ Currencies: membership prices are euros only, up to 9999.99.
- ❌ Gyms or companies as customers, organisations, roles, an admin screen.
- ❌ Changes to how Train, Session, Progress, Exercises and Vault look.
- ❌ Gym scan from a photo (parked idea).
- ❌ Personal exercises added by a person.
- Free and current plans: Clerk development (100 users), Neon free (0.5 GB), Vercel Pro.

---

## 12. Decisions
**Settled in the grill, round 1 (owner, 11 Dec 2026):**
- Keila Keskus's stations come from its public material, collected like Vesiveski's: "You do the exact scraping to get all available data … and you are based on that." (§4.3)
- Gyms are central only: "Nobody can add gyms, only centrally." No gym editor, no own gyms.
- Routines stay as saved when the gym changes: "routine is a routine – he can delete and create new."
- No Download my data, no gym per visit: "Whatever gym is selected under gym is the default gym at that moment, from what the app aligns and displays."
- The design mock is the build plan's first task, in a fresh window, approved before the rest: "we currently here in spec phase don't build the full design mock – it will be separate first task in the build plan in fresh start and me approving this there and then all else build follows."

**Settled in the grill, round 2 (owner, 11 Dec 2026):**
- Keila Keskus's photos are stored like Vesiveski's and used in the app the same way: "you scrape and store pictures etc in directory and use in app for keskus as you did for vesiväraa." (Collected in `docs/gyms/keila-keskus/`.)
- A person whose gym is not listed picks **Other gym**: "B – yes – other too and this takes this Medium stance (define it somewhere) … just duplicate existing Vesiväraa under other as a site – meaning take the machinery default from there – but this other has 'blank' view in the app – just behind is Vesiväraa setup." (§4.3, §5.3)

**Confirmed on the review page (owner, 11 Dec 2026):** routines per account: **50** (changed from 100); a movement slot the gym cannot fill: **left out** (kept as proposed); the copy lines: unchanged.

**Mine (how-level, stated for the review page):** a movement slot the gym cannot fill is left out; the routine cap is 50 (owner's pick on the review page; options were 50, 100, 500); deleting confirms identity through Clerk or a same-account Google sign-in; the account is created on the first request.

**Open:** nothing for this build.
- Owner items from earlier, not part of this build unless he says so: migration 0005 (`CHECK (custom OR origin = 'automatic')`), a confirm before Delete in the Vault, R5 (MAKE DEFAULT's width).

## 13. Design (build plan, task 1, fresh window)
- A design mock, built from the GymPal design system (DESIGN.md 2.1.0, the `/system` pieces) and from real data, of: Settings with the gym tile and the Account tile, the gym list, the gym view for Keila Vesiveski and Keila Keskus, Where do you train?, and the Delete account sheet; today's production screenshots beside them. The owner approves it before any other build task starts.

## 14. Spikes (the build's first code, after the mock is approved)
- **S1** Row-level security with Clerk on Neon: both documented ways, measured; a query without a filter returns nothing.
- **S2** Clerk reverification for a Google-only account on this instance; else the fresh same-account Google sign-in.
- **S3** A throwaway Clerk user per suite run on an instance with email off, for the delete tests.

## 15. Proof (the Finish)
- A second test account with Keila Keskus selected: every isolation check runs between the two accounts.
- A check that lists every table from the database itself and fails when one holding account data has no `on delete cascade` link or no row-level security (ApplyKit: a new table without a link survived a delete).
- Delete: a throwaway account with visits and routines is deleted; nothing of it remains in any table or in Clerk; the owner's and the test user's row counts are the same before and after; a second delete call finishes cleanly.
- Generator, Swap and Create automatically never return an exercise the selected gym lacks (unit tests over both gyms' stations and a dumbbells-only station set).
- Full tier: every flow at 375 and 1440 on production; the owner's history unchanged after the move (counts before and after).
