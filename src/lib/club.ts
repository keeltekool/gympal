// The owner's home club (Spec update 3, U3.4 and U3.5): the Your club page's copy and photos, and the library exercises
// whose equipment the club lacks. Facts from 24/7's published material and the club's photos (docs/gyms/keila-vesiveski/,
// collected 8 Dec 2026). Pure constants: automatic.ts and its unit test import this file.

type Photo = { file: string; alt: string }

const photo = (name: string, alt: string): Photo => ({ file: `/club/keila-vesiveski/247-gallery-${name}.jpg`, alt })

export const CLUB = {
  title: 'Keila Vesiveski',
  subtitle: '24/7 Fitness · Tallinna mnt 18, Vesiveski Keskus, 2nd floor',
  intro:
    'Your home club is on the second floor of the Vesiveski Keskus, above Rimi Super. It opened on 18 September 2025 as the first 24/7 club in Keila: 842 m², windows along one side, open around the clock and run without staff.',
  gettingIn: [
    'Front door 07:00–22:00. From 22:01 to 06:59 you get in with your membership card or the 24/7 app.',
    'Free parking in front of the building and in the underground car park, which has two EV chargers.',
    'Accessible with reduced mobility.',
  ],
  phone: '+372 5309 6707',
  phoneHours: '(09:00–21:00)',
  email: 'info@24-7fitness.ee',
  hero: photo('01-exterior-vesiveski-keskus-rimi', 'The Vesiveski Keskus building with Rimi Super and the 24/7 Fitness sign'),
  areas: [
    {
      heading: 'Cardio by the windows',
      text: 'Five Technogym treadmills, a StairMaster, six Gymleco bikes, four cross-trainers, three Concept2 rowers, a SkiErg and a Rogue Echo Bike.',
      photos: [
        photo('10-cardio-zone-rowergs-by-windows', 'Three Concept2 rowers and the cardio machines along the windows'),
        photo('11', 'Treadmills, cross-trainers and bikes on the cardio side'),
      ],
    },
    {
      heading: 'Machines',
      text: 'Ten weight-stack and twenty plate-loaded Gymleco machines. Among them a seated leg press, a standing pec fly, a standing side raise, a seated chest press, iso-lateral pulldowns, 45° hack squat machines and a cable station.',
      photos: [
        photo('12', 'The seated leg press, the SkiErg and the 45° hack squat machines'),
        photo('13-cable-station-low-row', 'The cable station with a low-row bench'),
        photo('09', 'The standing side raise and standing pec fly machines by the dumbbells'),
        photo('03', 'Plate-loaded machines by the mirrored wall'),
      ],
    },
    {
      heading: 'Free weights',
      text: 'A Smith machine, half racks, an Eleiko lifting platform, dumbbells, kettlebells, benches, EZ and hex bars, and a Glute Builder.',
      photos: [
        photo('05-smith-machine-half-racks', 'The Smith machine and a half rack'),
        photo('08-eleiko-platform-and-turf', 'The lifting platform with bumper plates'),
        photo('06-iso-lateral-pulldown-dumbbells-benches', 'Iso-lateral pulldowns, benches and dumbbells'),
      ],
    },
    {
      heading: 'Functional area',
      text: 'A 9 × 6 m rig with pull-up bars, suspension straps, battle ropes, medicine balls and punching bags, and a turf lane with a push sled and plyo boxes.',
      photos: [
        photo('02-functional-rig-sled-lane', 'The rig and the turf sled lane'),
        photo('04-rig-punching-bags', 'Punching bags, straps and medicine balls on the rig'),
        photo('14-turf-plyo-boxes-sled', 'Plyo boxes and a push sled on the turf'),
      ],
    },
    {
      heading: 'Lobby',
      text: "Men's and women's changing rooms with padlock lockers (bring a padlock or buy one from the vending machine), and drinks and snacks.",
      photos: [photo('15', 'The lobby with vending machines and the changing rooms')],
    },
  ],
  notHere: 'No leg extension, leg curl or calf raise machine, no back-extension bench, no dip bars.',
  closing: 'GymPal uses this equipment when it creates automatic routines: every exercise it picks can be done here.',
}

/** Library exercises whose equipment the club lacks (owner, 8 Dec 2026): they stay in the library, Create automatically
 *  never picks them. */
export const NOT_AT_CLUB: readonly string[] = [
  'Leg Extensions',
  'Lying Leg Curls',
  'Standing Calf Raises',
  'Hyperextensions (Back Extensions)',
  'Dips - Triceps Version',
]
