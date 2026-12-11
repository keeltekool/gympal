-- Spec update 5 (§4.3, §5.1, §5.3, §5.7; plan Task 4.2): gyms are central data. Every gym is one row, written only by
-- migrations; the app's role may read them and nothing else. The selected gym is accounts.gym_id (expand only: the live
-- old code neither reads nor writes either, so this is safe before the deploy).
-- Content from docs/gyms/<slug>/ (the clubs' public material, 8 and 11 Dec 2026); photos under public/gyms/<slug>/.

CREATE TABLE gyms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- 'generic' is Other gym: a blank view with the Medium stations behind it
  kind text NOT NULL CHECK (kind IN ('real', 'generic')),
  brand text,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  row_line text CHECK (char_length(row_line) <= 80),
  place_line text,
  about text,
  getting_in text[] NOT NULL DEFAULT '{}',
  phone text,
  -- Shown after the phone (the approved mock: Vesiveski's "(09:00–21:00)"); not in the spec's table, added by the plan
  phone_hours text,
  email text,
  hero jsonb,
  areas jsonb NOT NULL DEFAULT '[]',
  -- The 20 station ids of spec §5.3 (src/lib/gyms/stations.ts); any other value is refused
  stations text[] NOT NULL CHECK (stations <@ ARRAY[$t$barbell$t$, $t$dumbbells$t$, $t$kettlebells$t$, $t$bench$t$, $t$pullup-bar$t$, $t$dip-bars$t$, $t$back-extension$t$, $t$cable$t$, $t$smith$t$, $t$leg-press$t$, $t$hack-squat$t$, $t$leg-extension$t$, $t$leg-curl$t$, $t$calf-raise$t$, $t$chest-press$t$, $t$pec-fly$t$, $t$row-machine$t$, $t$treadmill$t$, $t$bike$t$, $t$rower$t$]::text[]),
  sort integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

INSERT INTO gyms (slug, kind, brand, name, row_line, place_line, about, getting_in, phone, phone_hours, email, hero, areas, stations, sort) VALUES (
  $t$keila-vesiveski$t$, $t$real$t$, $t$24/7 Fitness$t$, $t$Keila Vesiveski$t$, $t$Tallinna mnt 18$t$, $t$Tallinna mnt 18, Vesiveski Keskus, 2nd floor$t$,
  $t$On the second floor of the Vesiveski Keskus, above Rimi Super. It opened on 18 September 2025 as the first 24/7 club in Keila: 842 m², windows along one side, open around the clock and run without staff.$t$,
  ARRAY[$t$Front door 07:00–22:00. From 22:01 to 06:59 you get in with your membership card or the 24/7 app.$t$, $t$Free parking in front of the building and in the underground car park, which has two EV chargers.$t$, $t$Accessible with reduced mobility.$t$]::text[],
  $t$+372 5309 6707$t$, $t$(09:00–21:00)$t$, $t$info@24-7fitness.ee$t$,
  $j${"file":"/gyms/keila-vesiveski/247-gallery-01-exterior-vesiveski-keskus-rimi.jpg","alt":"The Vesiveski Keskus building with Rimi Super and the 24/7 Fitness sign"}$j$::jsonb,
  $j$[{"heading":"Cardio by the windows","text":"Five Technogym treadmills, a StairMaster, six Gymleco bikes, four cross-trainers, three Concept2 rowers, a SkiErg and a Rogue Echo Bike.","photos":[{"file":"/gyms/keila-vesiveski/247-gallery-10-cardio-zone-rowergs-by-windows.jpg","alt":"Three Concept2 rowers and the cardio machines along the windows"},{"file":"/gyms/keila-vesiveski/247-gallery-11.jpg","alt":"Treadmills, cross-trainers and bikes on the cardio side"}]},{"heading":"Machines","text":"Ten weight-stack and twenty plate-loaded Gymleco machines. Among them a seated leg press, a standing pec fly, a standing side raise, a seated chest press, iso-lateral pulldowns, 45° hack squat machines and a cable station.","photos":[{"file":"/gyms/keila-vesiveski/247-gallery-12.jpg","alt":"The seated leg press, the SkiErg and the 45° hack squat machines"},{"file":"/gyms/keila-vesiveski/247-gallery-13-cable-station-low-row.jpg","alt":"The cable station with a low-row bench"},{"file":"/gyms/keila-vesiveski/247-gallery-09.jpg","alt":"The standing side raise and standing pec fly machines by the dumbbells"},{"file":"/gyms/keila-vesiveski/247-gallery-03.jpg","alt":"Plate-loaded machines by the mirrored wall"}]},{"heading":"Free weights","text":"A Smith machine, half racks, an Eleiko lifting platform, dumbbells, kettlebells, benches, EZ and hex bars, and a Glute Builder.","photos":[{"file":"/gyms/keila-vesiveski/247-gallery-05-smith-machine-half-racks.jpg","alt":"The Smith machine and a half rack"},{"file":"/gyms/keila-vesiveski/247-gallery-08-eleiko-platform-and-turf.jpg","alt":"The lifting platform with bumper plates"},{"file":"/gyms/keila-vesiveski/247-gallery-06-iso-lateral-pulldown-dumbbells-benches.jpg","alt":"Iso-lateral pulldowns, benches and dumbbells"}]},{"heading":"Functional area","text":"A 9 × 6 m rig with pull-up bars, suspension straps, battle ropes, medicine balls and punching bags, and a turf lane with a push sled and plyo boxes.","photos":[{"file":"/gyms/keila-vesiveski/247-gallery-02-functional-rig-sled-lane.jpg","alt":"The rig and the turf sled lane"},{"file":"/gyms/keila-vesiveski/247-gallery-04-rig-punching-bags.jpg","alt":"Punching bags, straps and medicine balls on the rig"},{"file":"/gyms/keila-vesiveski/247-gallery-14-turf-plyo-boxes-sled.jpg","alt":"Plyo boxes and a push sled on the turf"}]},{"heading":"Lobby","text":"Men's and women's changing rooms with padlock lockers (bring a padlock or buy one from the vending machine), and drinks and snacks.","photos":[{"file":"/gyms/keila-vesiveski/247-gallery-15.jpg","alt":"The lobby with vending machines and the changing rooms"}]}]$j$::jsonb,
  ARRAY[$t$barbell$t$, $t$dumbbells$t$, $t$kettlebells$t$, $t$bench$t$, $t$pullup-bar$t$, $t$cable$t$, $t$smith$t$, $t$leg-press$t$, $t$hack-squat$t$, $t$chest-press$t$, $t$pec-fly$t$, $t$row-machine$t$, $t$treadmill$t$, $t$bike$t$, $t$rower$t$]::text[], 10);

INSERT INTO gyms (slug, kind, brand, name, row_line, place_line, about, getting_in, phone, phone_hours, email, hero, areas, stations, sort) VALUES (
  $t$keila-keskus$t$, $t$real$t$, $t$24/7 Fitness$t$, $t$Keila Keskus$t$, $t$Harju tn 2$t$, $t$Harju tn 2, Keila Keskus, 2nd floor$t$,
  $t$On the second floor of the Keila Keskus mall, beside Coop Maksimarket. It opened on 6 March 2026: 1300 m², open around the clock and run without staff, with a group training room.$t$,
  ARRAY[$t$Front door 07:00–22:00. From 22:01 to 06:59 you get in with your membership card or the 24/7 app.$t$, $t$Register your car number at the parking kiosk in the club for 4 hours of free parking.$t$, $t$Accessible with reduced mobility.$t$]::text[],
  $t$+372 5309 6707$t$, NULL, $t$info@24-7fitness.ee$t$,
  $j${"file":"/gyms/keila-keskus/247-keskus-0764.jpg","alt":"The Keila Keskus mall with Coop Maksimarket and Apollo Kino"}$j$::jsonb,
  $j$[{"heading":"Cardio","text":"Eight Technogym treadmills, two stair climbers, six Gymleco bikes, six cross-trainers, two Concept2 rowers, a SkiErg and a spin bike.","photos":[{"file":"/gyms/keila-keskus/247-keskus-0693.jpg","alt":"A stair climber and a row of cross-trainers on the cardio floor"},{"file":"/gyms/keila-keskus/247-keskus-0695.jpg","alt":"Two Concept2 rowers by the windows, stair climbers behind them"},{"file":"/gyms/keila-keskus/247-keskus-0696.jpg","alt":"A row of treadmills, the plate-loaded machines beyond"}]},{"heading":"Machines","text":"Twenty-five weight-stack and twenty-eight plate-loaded Gymleco machines, multi cable stations and a cable crossover, a GluteBuilder and a Glute Lunge.","photos":[{"file":"/gyms/keila-keskus/247-keskus-0698.jpg","alt":"Plate-loaded and weight-stack machines across the floor"},{"file":"/gyms/keila-keskus/247-keskus-0700.jpg","alt":"A multi cable station with its seats by the mirrored wall"},{"file":"/gyms/keila-keskus/247-keskus-0701.jpg","alt":"The cable crossover, cardio machines behind it"},{"file":"/gyms/keila-keskus/247-keskus-0703.jpg","alt":"Red plate-loaded machines in rows"},{"file":"/gyms/keila-keskus/247-keskus-0715.jpg","alt":"The lying leg curl beside the turf lane"},{"file":"/gyms/keila-keskus/247-keskus-0759.jpg","alt":"Plate trees, a plate-loaded machine and benches"}]},{"heading":"Free weights","text":"Two power racks on lifting platforms, an Eleiko platform, Olympic benches, dumbbells, kettlebells and bumper plates.","photos":[{"file":"/gyms/keila-keskus/247-keskus-0731.jpg","alt":"Two power racks with coloured bumper plates"},{"file":"/gyms/keila-keskus/247-keskus-0733.jpg","alt":"The power racks on their lifting platforms by the mirror"},{"file":"/gyms/keila-keskus/247-keskus-0725.jpg","alt":"Olympic benches with bar racks, plate trees behind"},{"file":"/gyms/keila-keskus/247-keskus-0704.jpg","alt":"A preacher curl bench, benches and the dumbbell rack"},{"file":"/gyms/keila-keskus/247-keskus-0690.jpg","alt":"Kettlebells and a bar rack beside the turf lane"}]},{"heading":"Functional area","text":"A turf lane with plyo boxes, wall bars and room to stretch.","photos":[{"file":"/gyms/keila-keskus/247-keskus-0688.jpg","alt":"The turf lane with plate trees and wall bars"},{"file":"/gyms/keila-keskus/247-keskus-0689.jpg","alt":"A knee raise station, wall bars and plyo boxes on the turf"}]},{"heading":"Group room","text":"A group training room with a wooden floor and mirrors.","photos":[{"file":"/gyms/keila-keskus/247-keskus-0741.jpg","alt":"The group training room's wooden floor and windows"},{"file":"/gyms/keila-keskus/247-keskus-0748.jpg","alt":"The group room with its mirrors and the 24/7 wall"}]},{"heading":"Changing rooms","text":"Men's and women's changing rooms with lockers and showers.","photos":[{"file":"/gyms/keila-keskus/247-keskus-0683.jpg","alt":"A shower room and the corridor to the lockers"},{"file":"/gyms/keila-keskus/247-keskus-0685.jpg","alt":"Lockers and washbasins"}]}]$j$::jsonb,
  ARRAY[$t$barbell$t$, $t$dumbbells$t$, $t$kettlebells$t$, $t$bench$t$, $t$pullup-bar$t$, $t$cable$t$, $t$leg-press$t$, $t$leg-extension$t$, $t$leg-curl$t$, $t$chest-press$t$, $t$row-machine$t$, $t$treadmill$t$, $t$bike$t$, $t$rower$t$]::text[], 20);

-- Other gym (spec §5.3, Medium): Keila Vesiveski's stations copied once; a later change to Vesiveski does not move it
INSERT INTO gyms (slug, kind, name, stations, sort)
SELECT 'other', 'generic', 'Other gym', stations, 1000 FROM gyms WHERE slug = 'keila-vesiveski';

-- The selected gym. A gym removed centrally leaves its accounts without one: their next screen is Where do you train?
ALTER TABLE accounts ADD COLUMN gym_id uuid REFERENCES gyms (id) ON DELETE SET NULL;
CREATE INDEX accounts_gym_idx ON accounts (gym_id);

-- Every account so far was at Keila Vesiveski (the app had it written in for everyone): the owner's move (spec §6.8)
UPDATE accounts SET gym_id = (SELECT id FROM gyms WHERE slug = 'keila-vesiveski');

-- Read-only for the app (tenet 27): no INSERT, UPDATE or DELETE grant, and row-level security on like every public
-- table (the accounts flow's table check). Gyms are public material, the same for every account.
GRANT SELECT ON gyms TO gympal_app;
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;
CREATE POLICY gyms_read ON gyms FOR SELECT TO gympal_app USING (true);
