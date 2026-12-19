// The stations a gym can have and what each library exercise needs (Spec update 5, §5.3). Pure: Train's generator,
// Swap, Create automatically and the gym view ask this file what a gym can do. Adding an exercise to the library means
// naming its stations here, or `npm test` fails (stations.test.ts).

export type Station =
  | 'barbell' | 'dumbbells' | 'kettlebells'
  | 'bench' | 'pullup-bar' | 'dip-bars' | 'back-extension'
  | 'cable' | 'smith' | 'leg-press' | 'hack-squat' | 'leg-extension' | 'leg-curl' | 'calf-raise' | 'chest-press' | 'pec-fly' | 'row-machine'
  | 'treadmill' | 'bike' | 'rower'

export const GROUPS = ['Free weights', 'Bars and benches', 'Machines', 'Cardio'] as const

/** Every station, in the order the gym view lists them. The database refuses any other id (migration 0008). */
export const STATIONS: readonly { id: Station; label: string; group: (typeof GROUPS)[number] }[] = [
  { id: 'barbell', label: 'Barbells and a squat rack', group: 'Free weights' },
  { id: 'dumbbells', label: 'Dumbbells', group: 'Free weights' },
  { id: 'kettlebells', label: 'Kettlebells', group: 'Free weights' },
  { id: 'bench', label: 'Benches', group: 'Bars and benches' },
  { id: 'pullup-bar', label: 'Pull-up bar', group: 'Bars and benches' },
  { id: 'dip-bars', label: 'Dip bars', group: 'Bars and benches' },
  { id: 'back-extension', label: 'Back extension bench', group: 'Bars and benches' },
  { id: 'cable', label: 'Cable station with a lat pulldown', group: 'Machines' },
  { id: 'smith', label: 'Smith machine', group: 'Machines' },
  { id: 'leg-press', label: 'Leg press', group: 'Machines' },
  { id: 'hack-squat', label: 'Hack squat machine', group: 'Machines' },
  { id: 'leg-extension', label: 'Leg extension machine', group: 'Machines' },
  { id: 'leg-curl', label: 'Leg curl machine', group: 'Machines' },
  { id: 'calf-raise', label: 'Calf raise machine', group: 'Machines' },
  { id: 'chest-press', label: 'Chest press machine', group: 'Machines' },
  { id: 'pec-fly', label: 'Pec fly machine', group: 'Machines' },
  { id: 'row-machine', label: 'Row machine', group: 'Machines' },
  { id: 'treadmill', label: 'Treadmill', group: 'Cardio' },
  { id: 'bike', label: 'Exercise bike', group: 'Cardio' },
  { id: 'rower', label: 'Rowing machine', group: 'Cardio' },
]

/** What each of the 78 library exercises needs; [] needs nothing (bodyweight). */
export const NEEDS: Readonly<Record<string, readonly Station[]>> = {
  // Free weights
  'Barbell Bench Press - Medium Grip': ['barbell', 'bench'],
  'Barbell Curl': ['barbell'],
  'Barbell Deadlift': ['barbell'],
  'Barbell Glute Bridge': ['barbell'],
  'Barbell Hip Thrust': ['barbell', 'bench'],
  'Barbell Lunge': ['barbell'],
  'Barbell Shoulder Press': ['barbell'],
  'Barbell Squat': ['barbell'],
  'Barbell Step Ups': ['barbell', 'bench'],
  'Barbell Walking Lunge': ['barbell'],
  'Bent Over Barbell Row': ['barbell'],
  'Romanian Deadlift': ['barbell'],
  'Stiff-Legged Barbell Deadlift': ['barbell'],
  'Bent Over Two-Dumbbell Row': ['dumbbells'],
  'Dumbbell Bench Press': ['dumbbells', 'bench'],
  'Dumbbell Lunges': ['dumbbells'],
  'Dumbbell Shoulder Press': ['dumbbells'],
  'Dumbbell Shrug': ['dumbbells'],
  'Dumbbell Step Ups': ['dumbbells', 'bench'],
  'Hammer Curls': ['dumbbells'],
  'Incline Dumbbell Press': ['dumbbells', 'bench'],
  'One-Arm Dumbbell Row': ['dumbbells'],
  'Reverse Flyes': ['dumbbells'],
  'Side Lateral Raise': ['dumbbells'],
  'Standing Dumbbell Triceps Extension': ['dumbbells'],
  'Alternating Renegade Row': ['kettlebells'],
  'Goblet Squat': ['kettlebells'],
  'Kettlebell Thruster': ['kettlebells'],
  'One-Arm Kettlebell Swings': ['kettlebells'],
  'Two-Arm Kettlebell Swings': ['kettlebells'],
  'Kettlebell One-Legged Deadlift': ['kettlebells'],
  'Front Squats With Two Kettlebells': ['kettlebells'],
  'Two-Arm Kettlebell Military Press': ['kettlebells'],
  'One-Arm Kettlebell Push Press': ['kettlebells'],
  'One-Arm Kettlebell Row': ['kettlebells'],
  'Kettlebell Turkish Get-Up (Lunge style)': ['kettlebells'],
  'One-Arm Kettlebell Clean': ['kettlebells'],
  'One-Arm Kettlebell Snatch': ['kettlebells'],
  'Two-Arm Kettlebell Clean and Press': ['kettlebells'],
  // Bars and benches
  'Bench Dips': ['bench'],
  'Chin-Up': ['pullup-bar'],
  'Hanging Leg Raise': ['pullup-bar'],
  'Pullups': ['pullup-bar'],
  'Dips - Triceps Version': ['dip-bars'],
  'Hyperextensions (Back Extensions)': ['back-extension'],
  // Machines
  'Cable Crossover': ['cable'],
  'Cable Crunch': ['cable'],
  'Cable Rope Rear-Delt Rows': ['cable'],
  'Close-Grip Front Lat Pulldown': ['cable'],
  'Pallof Press': ['cable'],
  'Pull Through': ['cable'],
  'Seated Cable Rows': ['cable'],
  'Standing Cable Wood Chop': ['cable'],
  'Straight-Arm Pulldown': ['cable'],
  'Triceps Pushdown': ['cable'],
  'Wide-Grip Lat Pulldown': ['cable'],
  'Smith Machine Incline Bench Press': ['smith'],
  'Smith Machine Squat': ['smith'],
  'Leg Press': ['leg-press'],
  'Hack Squat': ['hack-squat'],
  'Leg Extensions': ['leg-extension'],
  'Lying Leg Curls': ['leg-curl'],
  'Standing Calf Raises': ['calf-raise'],
  'Machine Bench Press': ['chest-press'],
  'Butterfly': ['pec-fly'],
  'Leverage High Row': ['row-machine'],
  // Cardio
  'Running, Treadmill': ['treadmill'],
  'Bicycling, Stationary': ['bike'],
  'Rowing, Stationary': ['rower'],
  // Bodyweight
  'Air Bike': [],
  'Decline Push-Up': [],
  'Incline Push-Up': [],
  'Mountain Climbers': [],
  'Plank': [],
  'Push-Ups - Close Triceps Position': [],
  'Push-Ups With Feet Elevated': [],
  'Pushups': [],
  'Russian Twist': [],
}

/** Whether a gym with these stations has everything the exercise needs. A name the library does not know: no. */
export function canDo(stations: readonly Station[], name: string): boolean {
  const needs = NEEDS[name]
  return needs !== undefined && needs.every((s) => stations.includes(s))
}

/** The gym view's Equipment: its stations by group, and the ones it lacks (spec 4.3, 5.2). */
export function equipment(stations: readonly Station[]) {
  return {
    groups: GROUPS.map((name) => ({ name, items: STATIONS.filter((s) => s.group === name && stations.includes(s.id)).map((s) => s.label) })),
    missing: STATIONS.filter((s) => !stations.includes(s.id)).map((s) => s.label),
  }
}
