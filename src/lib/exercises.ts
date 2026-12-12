export type MovementPattern = 'squat' | 'hinge' | 'push' | 'pull' | 'core' | 'lunge'
export type Tier = 'A' | 'B' | 'C'
/** A before B before C: the generator's first choice. */
export const TIER_ORDER: Record<Tier, number> = { A: 0, B: 1, C: 2 }

/** The library's tabs. */
export type Group = 'upper' | 'lower' | 'core' | 'cardio'

/** Any exercise of the library: what a row and the detail show. */
export interface Exercise {
  name: string
  level: string
  equipment: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  instructions: string[]
  images: string[]
  localImages: [string, string]
  group: Group
}

/** One of the 36 with a movement pattern and a tier: what the generator, the dice and the Vault draw from. */
export interface PatternExercise extends Exercise {
  movementPattern: MovementPattern
  tier: Tier
}

// Image path helper: exercise name → folder name (spaces/special chars → underscores)
function toFolderName(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/_$/, '')
}

// Raw catalog data from exercise-catalog.json with tier + pattern assignments. Written A, then B, then C: the
// library's tabs list them in this order.
const catalogData: Array<{
  name: string
  movementPattern: MovementPattern
  tier: Tier
}> = [
  // === A-TIER (best compounds — dominate ~2/3 sessions) ===
  { name: 'Barbell Squat', movementPattern: 'squat', tier: 'A' },
  { name: 'Barbell Deadlift', movementPattern: 'hinge', tier: 'A' },
  { name: 'Romanian Deadlift', movementPattern: 'hinge', tier: 'A' },
  { name: 'Barbell Bench Press - Medium Grip', movementPattern: 'push', tier: 'A' },
  { name: 'Barbell Shoulder Press', movementPattern: 'push', tier: 'A' },
  { name: 'Bent Over Barbell Row', movementPattern: 'pull', tier: 'A' },

  // === B-TIER (strong alternatives) ===
  { name: 'Goblet Squat', movementPattern: 'squat', tier: 'B' },
  { name: 'Leg Press', movementPattern: 'squat', tier: 'B' },
  { name: 'Stiff-Legged Barbell Deadlift', movementPattern: 'hinge', tier: 'B' },
  { name: 'Barbell Hip Thrust', movementPattern: 'hinge', tier: 'B' },
  { name: 'Dumbbell Bench Press', movementPattern: 'push', tier: 'B' },
  { name: 'Dumbbell Shoulder Press', movementPattern: 'push', tier: 'B' },
  { name: 'Dips - Triceps Version', movementPattern: 'push', tier: 'B' },
  { name: 'Bent Over Two-Dumbbell Row', movementPattern: 'pull', tier: 'B' },
  { name: 'Wide-Grip Lat Pulldown', movementPattern: 'pull', tier: 'B' },
  { name: 'Seated Cable Rows', movementPattern: 'pull', tier: 'B' },
  { name: 'Dumbbell Lunges', movementPattern: 'lunge', tier: 'B' },
  { name: 'Barbell Lunge', movementPattern: 'lunge', tier: 'B' },
  { name: 'Barbell Walking Lunge', movementPattern: 'lunge', tier: 'B' },
  { name: 'Plank', movementPattern: 'core', tier: 'B' },
  { name: 'Russian Twist', movementPattern: 'core', tier: 'B' },

  // === C-TIER (variety / accessories) ===
  { name: 'Barbell Glute Bridge', movementPattern: 'hinge', tier: 'C' },
  { name: 'One-Arm Kettlebell Swings', movementPattern: 'hinge', tier: 'C' },
  { name: 'Barbell Step Ups', movementPattern: 'lunge', tier: 'C' },
  { name: 'Dumbbell Step Ups', movementPattern: 'lunge', tier: 'C' },
  { name: 'Machine Bench Press', movementPattern: 'push', tier: 'C' },
  { name: 'Decline Push-Up', movementPattern: 'push', tier: 'C' },
  { name: 'Push-Ups With Feet Elevated', movementPattern: 'push', tier: 'C' },
  { name: 'Pushups', movementPattern: 'push', tier: 'C' },
  { name: 'Incline Push-Up', movementPattern: 'push', tier: 'C' },
  { name: 'Kettlebell Thruster', movementPattern: 'push', tier: 'C' },
  { name: 'Close-Grip Front Lat Pulldown', movementPattern: 'pull', tier: 'C' },
  { name: 'Alternating Renegade Row', movementPattern: 'pull', tier: 'C' },
  { name: 'Mountain Climbers', movementPattern: 'core', tier: 'C' },
  { name: 'Bench Dips', movementPattern: 'push', tier: 'C' },
  { name: 'Push-Ups - Close Triceps Position', movementPattern: 'push', tier: 'C' },
]

// In the library only (spec Addendum 1, 7 Dec 2026): 19 strength exercises for what the 36 leave out, and the three
// cardio machines. No pattern and no tier, so the generator and the dice never pick them.
const libraryOnly: Array<{ name: string; group: Group }> = [
  { name: 'Pullups', group: 'upper' },
  { name: 'Chin-Up', group: 'upper' },
  { name: 'One-Arm Dumbbell Row', group: 'upper' },
  { name: 'Incline Dumbbell Press', group: 'upper' },
  { name: 'Butterfly', group: 'upper' },
  { name: 'Side Lateral Raise', group: 'upper' },
  { name: 'Reverse Flyes', group: 'upper' },
  { name: 'Dumbbell Shrug', group: 'upper' },
  { name: 'Barbell Curl', group: 'upper' },
  { name: 'Hammer Curls', group: 'upper' },
  { name: 'Triceps Pushdown', group: 'upper' },
  { name: 'Standing Dumbbell Triceps Extension', group: 'upper' },
  { name: 'Hyperextensions (Back Extensions)', group: 'lower' },
  { name: 'Leg Extensions', group: 'lower' },
  { name: 'Lying Leg Curls', group: 'lower' },
  { name: 'Standing Calf Raises', group: 'lower' },
  { name: 'Cable Crunch', group: 'core' },
  { name: 'Hanging Leg Raise', group: 'core' },
  { name: 'Air Bike', group: 'core' },
  { name: 'Rowing, Stationary', group: 'cardio' },
  { name: 'Running, Treadmill', group: 'cardio' },
  { name: 'Bicycling, Stationary', group: 'cardio' },
  // Spec update 3, 8 Dec 2026: for the machines and stations of Keila Vesiveski
  { name: 'Hack Squat', group: 'lower' },
  { name: 'Smith Machine Squat', group: 'lower' },
  { name: 'Pull Through', group: 'lower' },
  { name: 'Smith Machine Incline Bench Press', group: 'upper' },
  { name: 'Cable Crossover', group: 'upper' },
  { name: 'Leverage High Row', group: 'upper' },
  { name: 'Straight-Arm Pulldown', group: 'upper' },
  { name: 'Cable Rope Rear-Delt Rows', group: 'upper' },
  { name: 'Pallof Press', group: 'core' },
  { name: 'Standing Cable Wood Chop', group: 'core' },
]

const PATTERN_GROUP: Record<MovementPattern, Group> = { push: 'upper', pull: 'upper', squat: 'lower', hinge: 'lower', lunge: 'lower', core: 'core' }

// Load and merge with full exercise data
import rawCatalog from './exercise-catalog.json' with { type: 'json' }

const rawMap = new Map((rawCatalog as Array<Omit<Exercise, 'localImages' | 'group'>>).map(e => [e.name, e]))

/** The catalog entry of a name with its two bundled photos and its tab; nothing for a name the catalog lacks. */
function entry(name: string, group: Group): Exercise[] {
  const raw = rawMap.get(name)
  const folder = toFolderName(name)
  return raw ? [{ ...raw, group, localImages: [`/exercises/${folder}/0.jpg`, `/exercises/${folder}/1.jpg`] }] : []
}

/** The 36 the generator, the dice and the Vault draw from, A tier first. */
export const patternExercises: PatternExercise[] = catalogData.flatMap(({ name, movementPattern, tier }) =>
  entry(name, PATTERN_GROUP[movementPattern]).map((e) => ({ ...e, movementPattern, tier })),
)

/** The whole library: the 36, then the library-only ones. */
export const exercises: Exercise[] = [...patternExercises, ...libraryOnly.flatMap(({ name, group }) => entry(name, group))]

// Helpers
export function getExercisesByPattern(pattern: MovementPattern): PatternExercise[] {
  return patternExercises.filter(e => e.movementPattern === pattern)
}

const byName = new Map(exercises.map((e) => [e.name, e]))
/** Any library exercise: its photos and detail. */
export function getExerciseByName(name: string): Exercise | undefined {
  return byName.get(name)
}

/** The pattern and tier a session row stores: the generator's for one of the 36, none for any other (spec A1.5). */
export function patternOf(name: string): { movementPattern: MovementPattern | null; tier: Tier | null } {
  const p = getPatternExercise(name)
  return { movementPattern: p?.movementPattern ?? null, tier: p?.tier ?? null }
}

/** Cardio counts minutes; everything else sets × reps (spec A1.2, tenet 11). */
export const isCardio = (e: { group: Group }) => e.group === 'cardio'

/** One a session or the Vault may hold: it has the pattern and tier their rows store. */
export function getPatternExercise(name: string): PatternExercise | undefined {
  return patternExercises.find(e => e.name === name)
}
