// Create automatically (Spec update 3, U3.9 and U3.10; Spec update 5, 4.5): a full-body routine for the selected gym.
// 5 min of cardio, then strength places in a fixed order, as many as the length holds at Settings' sets; only what the
// gym's stations allow, and a place it cannot fill is left out. Pure and used by the builder only.
import type { Duration } from './durations.ts'
import { canDo, type Station } from './gyms/stations.ts'
import { MIN_PER_SET, type Item, type Sets } from './routine.ts'

export type Place = 'legs' | 'back of the legs' | 'chest' | 'back' | 'shoulders' | 'core' | 'arms'

/**
 * Every library exercise and its place (U3.10): from its first primary muscle, Mountain Climbers as core. A unit test
 * holds this map to the catalog; the gym's stations decide which of a place can be drawn.
 */
export const PLACE_OF: Record<string, Place | 'cardio'> = {
  'Barbell Squat': 'legs',
  'Goblet Squat': 'legs',
  'Leg Press': 'legs',
  'Hack Squat': 'legs',
  'Smith Machine Squat': 'legs',
  'Barbell Lunge': 'legs',
  'Barbell Walking Lunge': 'legs',
  'Dumbbell Lunges': 'legs',
  'Barbell Step Ups': 'legs',
  'Dumbbell Step Ups': 'legs',
  'Leg Extensions': 'legs',
  'Standing Calf Raises': 'legs',

  'Barbell Deadlift': 'back of the legs',
  'Romanian Deadlift': 'back of the legs',
  'Stiff-Legged Barbell Deadlift': 'back of the legs',
  'Barbell Hip Thrust': 'back of the legs',
  'Barbell Glute Bridge': 'back of the legs',
  'One-Arm Kettlebell Swings': 'back of the legs',
  'Pull Through': 'back of the legs',
  'Lying Leg Curls': 'back of the legs',
  'Hyperextensions (Back Extensions)': 'back of the legs',

  'Barbell Bench Press - Medium Grip': 'chest',
  'Dumbbell Bench Press': 'chest',
  'Incline Dumbbell Press': 'chest',
  'Machine Bench Press': 'chest',
  Butterfly: 'chest',
  'Smith Machine Incline Bench Press': 'chest',
  'Cable Crossover': 'chest',
  Pushups: 'chest',
  'Incline Push-Up': 'chest',
  'Decline Push-Up': 'chest',
  'Push-Ups With Feet Elevated': 'chest',

  'Bent Over Barbell Row': 'back',
  'Bent Over Two-Dumbbell Row': 'back',
  'One-Arm Dumbbell Row': 'back',
  'Alternating Renegade Row': 'back',
  'Wide-Grip Lat Pulldown': 'back',
  'Close-Grip Front Lat Pulldown': 'back',
  'Seated Cable Rows': 'back',
  Pullups: 'back',
  'Chin-Up': 'back',
  'Leverage High Row': 'back',
  'Straight-Arm Pulldown': 'back',

  'Barbell Shoulder Press': 'shoulders',
  'Dumbbell Shoulder Press': 'shoulders',
  'Kettlebell Thruster': 'shoulders',
  'Side Lateral Raise': 'shoulders',
  'Reverse Flyes': 'shoulders',
  'Dumbbell Shrug': 'shoulders',
  'Cable Rope Rear-Delt Rows': 'shoulders',

  Plank: 'core',
  'Russian Twist': 'core',
  'Mountain Climbers': 'core',
  'Cable Crunch': 'core',
  'Hanging Leg Raise': 'core',
  'Air Bike': 'core',
  'Pallof Press': 'core',
  'Standing Cable Wood Chop': 'core',

  'Barbell Curl': 'arms',
  'Hammer Curls': 'arms',
  'Triceps Pushdown': 'arms',
  'Standing Dumbbell Triceps Extension': 'arms',
  'Bench Dips': 'arms',
  'Push-Ups - Close Triceps Position': 'arms',
  'Dips - Triceps Version': 'arms',

  'Rowing, Stationary': 'cardio',
  'Running, Treadmill': 'cardio',
  'Bicycling, Stationary': 'cardio',
}

/** The strength places in order (U3.9): a routine takes the first n. */
export const PLACE_ORDER: Place[] = [
  'legs', 'back of the legs', 'chest', 'back', 'shoulders', 'core', 'arms',
  'legs', 'back', 'chest', 'back of the legs', 'shoulders', 'arms', 'core',
  'legs', 'back', 'chest', 'back of the legs', 'shoulders',
]

/** The cardio that opens every automatic routine. */
const OPENER_MINUTES = 5

/** The exercises of a place, in PLACE_OF's order. */
export const poolOf = (place: Place | 'cardio') => Object.keys(PLACE_OF).filter((name) => PLACE_OF[name] === place)

/**
 * A fresh automatic routine of Train's 30, 45 or 60 min as builder items for a gym with these stations: cardio at
 * 5 min, then one exercise per place, none twice. A place (or the cardio) the gym has nothing left for is left out, so
 * the routine is shorter. With `previous` (ROLL AGAIN) each draw avoids the exercises the list held, while its pool has
 * another unused one.
 */
export function createAutomatic(length: Duration, sets: Sets, stations: readonly Station[], previous: Item[] = [], random = Math.random): Item[] {
  const n = Math.min(PLACE_ORDER.length, Math.floor((length - OPENER_MINUTES) / (MIN_PER_SET * sets)))
  const before = new Set(previous.map((x) => x.name))
  const used = new Set<string>()
  const draw = (place: Place | 'cardio'): string | undefined => {
    const open = poolOf(place).filter((name) => canDo(stations, name) && !used.has(name))
    if (!open.length) return undefined
    const fresh = open.filter((name) => !before.has(name))
    const from = fresh.length ? fresh : open
    const name = from[Math.floor(random() * from.length)]
    used.add(name)
    return name
  }
  const items: Item[] = []
  const cardio = draw('cardio')
  if (cardio) items.push({ name: cardio, minutes: OPENER_MINUTES })
  for (const place of PLACE_ORDER.slice(0, n)) {
    const name = draw(place)
    if (name) items.push({ name })
  }
  return items
}
