import { exercises, getExerciseByName, getExercisesByPattern, getPatternExercise, isCardio, TIER_ORDER, type Exercise, type MovementPattern, type PatternExercise } from './exercises.ts'
import type { Duration } from './durations.ts'
import { canDo, type Station } from './gyms/stations.ts'

export interface GeneratedExercise {
  name: string
  movementPattern: MovementPattern
  tier: string
  sets: number
  reps: number
}


/** The movement pattern slots per duration. */
export function getSlots(duration: Duration): MovementPattern[] {
  switch (duration) {
    case 30:
      return ['squat', 'hinge', 'push', 'pull', 'core']
    case 45:
      return ['squat', 'hinge', 'push', 'pull', 'core', 'lunge']
    case 60:
      return ['squat', 'hinge', 'push', 'pull', 'core', 'lunge', 'push']
  }
}

// Sets/reps per duration
function getSetsReps(duration: Duration): { sets: number; reps: number } {
  switch (duration) {
    case 30:
      return { sets: 3, reps: 12 }
    case 45:
      return { sets: 3, reps: 12 }
    case 60:
      return { sets: 4, reps: 10 }
  }
}

// Pick best exercise for a pattern the gym can do, avoiding recently used ones; none it can do: null
function pickExercise(
  pattern: MovementPattern,
  recentExercises: string[],
  alreadyPicked: string[],
  stations: readonly Station[],
): PatternExercise | null {
  const candidates = getExercisesByPattern(pattern).filter((e) => canDo(stations, e.name))

  // Sort by tier: A first, then B, then C
  const sorted = candidates.sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier])

  // Try to find one not recently used and not already picked this session
  const fresh = sorted.find(
    e => !recentExercises.includes(e.name) && !alreadyPicked.includes(e.name)
  )
  if (fresh) return fresh

  // All were recent — pick highest tier not already in this session
  const notPicked = sorted.find(e => !alreadyPicked.includes(e.name))
  if (notPicked) return notPicked

  // The gym can do none, or every one it can is already in this session (60 min's second push): left out
  return null
}

/** Train's workout for the selected gym (spec 4.5): one exercise per movement slot from what its stations allow; a
 *  slot it cannot fill is left out, so the workout is shorter. */
export function generateWorkout(params: {
  duration: Duration
  recentExercises: string[]
  stations: readonly Station[]
}): GeneratedExercise[] {
  const { duration, recentExercises, stations } = params
  const { sets, reps } = getSetsReps(duration)
  const alreadyPicked: string[] = []

  return getSlots(duration).flatMap((pattern) => {
    const exercise = pickExercise(pattern, recentExercises, alreadyPicked, stations)
    if (!exercise) return []
    alreadyPicked.push(exercise.name)
    return [{ name: exercise.name, movementPattern: exercise.movementPattern, tier: exercise.tier, sets, reps }]
  })
}

/**
 * The exercises one could swap in (spec A1.4.6), never the current one or one already in the session, and only ones
 * the selected gym can do (spec 4.5): for one of the 36, the same movement pattern among the 36; for cardio, the other
 * cardio; for any other, a library exercise with the same first primary muscle, cardio excluded.
 */
export function swapCandidates(currentName: string, sessionNames: string[], stations: readonly Station[]): Exercise[] {
  const current = getExerciseByName(currentName)
  if (!current) return []
  const pattern = getPatternExercise(currentName)?.movementPattern
  const pool = pattern ? getExercisesByPattern(pattern)
    : isCardio(current) ? exercises.filter(isCardio)
      : exercises.filter((e) => !isCardio(e) && e.primaryMuscles[0] === current.primaryMuscles[0])
  return pool.filter((e) => e.name !== currentName && !sessionNames.includes(e.name) && canDo(stations, e.name))
}

/**
 * A replacement for one exercise, picked at random from swapCandidates. Only the exercise is chosen; the row keeps its
 * own sets × reps or minutes (spec 4.3, A1.4.6, finding C10).
 */
export function pickSwapExercise(currentName: string, sessionNames: string[], stations: readonly Station[]): Exercise | null {
  const candidates = swapCandidates(currentName, sessionNames, stations)
  return candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null
}
