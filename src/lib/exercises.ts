/** What an exercise trains (Spec update 6, §5.1): one per exercise. Internal words, never shown. */
export type Pattern =
  | 'squat' | 'lunge' | 'hinge' | 'horizontal-push' | 'vertical-push' | 'horizontal-pull' | 'vertical-pull' | 'arms' | 'core'
  | 'combination' | 'cardio'

/** The old Train generator's patterns and tiers (Phase 2 deletes them). */
export type MovementPattern = 'squat' | 'hinge' | 'push' | 'pull' | 'core' | 'lunge'
export type Tier = 'A' | 'B' | 'C'
/** A before B before C: the generator's first choice. */
export const TIER_ORDER: Record<Tier, number> = { A: 0, B: 1, C: 2 }

/** The library's tabs. */
export type Tab = 'upper' | 'lower' | 'core' | 'cardio' | 'kettlebell'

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
  pattern: Pattern
  tab: Tab
}

/** One of the 36 with a movement pattern and a tier: what the old generators and the dice draw from. */
export interface PatternExercise extends Exercise {
  movementPattern: MovementPattern
  tier: Tier
}

// Image path helper: exercise name → folder name (spaces/special chars → underscores)
function toFolderName(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/_$/, '')
}

/**
 * Every library exercise and its one pattern (spec §5.2, §5.3), in the library's order: each tab lists its exercises
 * as written here. A unit test holds this table to the catalog. Adding an exercise means a line here and its stations
 * in `NEEDS` (gyms/stations.ts).
 */
export const PATTERN_OF: Record<string, Pattern> = {
  // Upper (34)
  'Barbell Bench Press - Medium Grip': 'horizontal-push',
  'Barbell Shoulder Press': 'vertical-push',
  'Bent Over Barbell Row': 'horizontal-pull',
  'Dumbbell Bench Press': 'horizontal-push',
  'Dumbbell Shoulder Press': 'vertical-push',
  'Dips - Triceps Version': 'arms',
  'Bent Over Two-Dumbbell Row': 'horizontal-pull',
  'Wide-Grip Lat Pulldown': 'vertical-pull',
  'Seated Cable Rows': 'horizontal-pull',
  'Machine Bench Press': 'horizontal-push',
  'Decline Push-Up': 'horizontal-push',
  'Push-Ups With Feet Elevated': 'horizontal-push',
  Pushups: 'horizontal-push',
  'Incline Push-Up': 'horizontal-push',
  'Close-Grip Front Lat Pulldown': 'vertical-pull',
  'Bench Dips': 'arms',
  'Push-Ups - Close Triceps Position': 'arms',
  Pullups: 'vertical-pull',
  'Chin-Up': 'vertical-pull',
  'One-Arm Dumbbell Row': 'horizontal-pull',
  'Incline Dumbbell Press': 'horizontal-push',
  Butterfly: 'horizontal-push',
  'Side Lateral Raise': 'vertical-push',
  'Reverse Flyes': 'horizontal-pull',
  'Dumbbell Shrug': 'vertical-pull',
  'Barbell Curl': 'arms',
  'Hammer Curls': 'arms',
  'Triceps Pushdown': 'arms',
  'Standing Dumbbell Triceps Extension': 'arms',
  'Smith Machine Incline Bench Press': 'horizontal-push',
  'Cable Crossover': 'horizontal-push',
  'Leverage High Row': 'horizontal-pull',
  'Straight-Arm Pulldown': 'vertical-pull',
  'Cable Rope Rear-Delt Rows': 'horizontal-pull',
  // Lower (19)
  'Barbell Squat': 'squat',
  'Barbell Deadlift': 'hinge',
  'Romanian Deadlift': 'hinge',
  'Leg Press': 'squat',
  'Stiff-Legged Barbell Deadlift': 'hinge',
  'Barbell Hip Thrust': 'hinge',
  'Dumbbell Lunges': 'lunge',
  'Barbell Lunge': 'lunge',
  'Barbell Walking Lunge': 'lunge',
  'Barbell Glute Bridge': 'hinge',
  'Barbell Step Ups': 'lunge',
  'Dumbbell Step Ups': 'lunge',
  'Hyperextensions (Back Extensions)': 'hinge',
  'Leg Extensions': 'squat',
  'Lying Leg Curls': 'hinge',
  'Standing Calf Raises': 'squat',
  'Hack Squat': 'squat',
  'Smith Machine Squat': 'squat',
  'Pull Through': 'hinge',
  // Core (8)
  Plank: 'core',
  'Russian Twist': 'core',
  'Mountain Climbers': 'core',
  'Cable Crunch': 'core',
  'Hanging Leg Raise': 'core',
  'Air Bike': 'core',
  'Pallof Press': 'core',
  'Standing Cable Wood Chop': 'core',
  // Cardio (3)
  'Rowing, Stationary': 'cardio',
  'Running, Treadmill': 'cardio',
  'Bicycling, Stationary': 'cardio',
  // Kettlebell (14): swings and hinge, squats, presses, rows, combination moves
  'Two-Arm Kettlebell Swings': 'hinge',
  'One-Arm Kettlebell Swings': 'hinge',
  'Kettlebell One-Legged Deadlift': 'hinge',
  'Goblet Squat': 'squat',
  'Front Squats With Two Kettlebells': 'squat',
  'Two-Arm Kettlebell Military Press': 'vertical-push',
  'One-Arm Kettlebell Push Press': 'vertical-push',
  'One-Arm Kettlebell Row': 'horizontal-pull',
  'Alternating Renegade Row': 'horizontal-pull',
  'Kettlebell Turkish Get-Up (Lunge style)': 'combination',
  'One-Arm Kettlebell Clean': 'combination',
  'One-Arm Kettlebell Snatch': 'combination',
  'Kettlebell Thruster': 'combination',
  'Two-Arm Kettlebell Clean and Press': 'combination',
}

const TAB_OF: Record<Pattern, Tab> = {
  squat: 'lower', lunge: 'lower', hinge: 'lower',
  'horizontal-push': 'upper', 'vertical-push': 'upper', 'horizontal-pull': 'upper', 'vertical-pull': 'upper', arms: 'upper',
  core: 'core', combination: 'kettlebell', cardio: 'cardio',
}

// Load and merge with full exercise data
import rawCatalog from './exercise-catalog.json' with { type: 'json' }

const rawMap = new Map((rawCatalog as Array<Omit<Exercise, 'localImages' | 'pattern' | 'tab'>>).map((e) => [e.name, e]))
/** The whole library in tab order. The tab is the equipment, the pattern is what it trains (tenet 33): kettlebells
 *  are in Kettlebell, any other takes its pattern's tab. */
export const exercises = Object.entries(PATTERN_OF).map<Exercise>(([name, pattern]) => {
  const raw = rawMap.get(name)!
  const folder = toFolderName(name)
  return { ...raw, pattern, tab: raw.equipment === 'kettlebells' ? 'kettlebell' : TAB_OF[pattern], localImages: [`/exercises/${folder}/0.jpg`, `/exercises/${folder}/1.jpg`] }
})

const byName = new Map(exercises.map((e) => [e.name, e]))
/** Any library exercise: its photos and detail. */
export function getExerciseByName(name: string): Exercise | undefined {
  return byName.get(name)
}

/** Cardio counts minutes; everything else sets × reps (spec A1.2, tenet 11). */
export const isCardio = (e: { tab: Tab }) => e.tab === 'cardio'

// The old Train generator's 36 with their old pattern and tier (Phase 2 of the focus build deletes them with
// workout-generator.ts).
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

/** The 36 the old generators and the dice draw from, A tier first. */
export const patternExercises: PatternExercise[] = catalogData.map(({ name, movementPattern, tier }) => ({ ...byName.get(name)!, movementPattern, tier }))

export function getExercisesByPattern(pattern: MovementPattern): PatternExercise[] {
  return patternExercises.filter(e => e.movementPattern === pattern)
}

/** The pattern and tier a session row stores: the generator's for one of the 36, none for any other (spec A1.5). */
export function patternOf(name: string): { movementPattern: MovementPattern | null; tier: Tier | null } {
  const p = getPatternExercise(name)
  return { movementPattern: p?.movementPattern ?? null, tier: p?.tier ?? null }
}

/** One a session or the Vault may hold: it has the pattern and tier their rows store. */
export function getPatternExercise(name: string): PatternExercise | undefined {
  return patternExercises.find(e => e.name === name)
}
