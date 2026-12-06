import { getExercisesByPattern, type Exercise, type MovementPattern } from './exercises'
import type { Duration } from './durations'

export interface GeneratedExercise {
  name: string
  movementPattern: MovementPattern
  tier: string
  sets: number
  reps: number
  equipment: string
  localImages: [string, string]
  instructions: string[]
  primaryMuscles: string[]
  secondaryMuscles: string[]
  level: string
}


// Movement pattern slots per duration
function getSlots(duration: Duration): MovementPattern[] {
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

// Pick best exercise for a pattern, avoiding recently used ones
function pickExercise(
  pattern: MovementPattern,
  recentExercises: string[],
  alreadyPicked: string[]
): Exercise {
  const candidates = getExercisesByPattern(pattern)

  // Sort by tier: A first, then B, then C
  const tierOrder = { A: 0, B: 1, C: 2 }
  const sorted = [...candidates].sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier])

  // Try to find one not recently used and not already picked this session
  const fresh = sorted.find(
    e => !recentExercises.includes(e.name) && !alreadyPicked.includes(e.name)
  )
  if (fresh) return fresh

  // All were recent — pick highest tier not already in this session
  const notPicked = sorted.find(e => !alreadyPicked.includes(e.name))
  if (notPicked) return notPicked

  // Fallback: just return first (shouldn't happen with 36 exercises)
  return sorted[0]
}

export function generateWorkout(params: {
  duration: Duration
  recentExercises: string[]
}): GeneratedExercise[] {
  const { duration, recentExercises } = params
  const slots = getSlots(duration)
  const { sets, reps } = getSetsReps(duration)
  const alreadyPicked: string[] = []

  return slots.map((pattern) => {
    const exercise = pickExercise(pattern, recentExercises, alreadyPicked)
    alreadyPicked.push(exercise.name)

    return {
      name: exercise.name,
      movementPattern: exercise.movementPattern,
      tier: exercise.tier,
      sets,
      reps,
      equipment: exercise.equipment,
      localImages: exercise.localImages,
      instructions: exercise.instructions,
      primaryMuscles: exercise.primaryMuscles,
      secondaryMuscles: exercise.secondaryMuscles,
      level: exercise.level,
    }
  })
}

/** The exercises one could swap in: same movement pattern, not already in the session. */
export function swapCandidates(currentName: string, pattern: MovementPattern, sessionExercises: string[]): Exercise[] {
  return getExercisesByPattern(pattern).filter((e) => e.name !== currentName && !sessionExercises.includes(e.name))
}

/**
 * A replacement for one exercise, picked at random from swapCandidates. Only the exercise is chosen; the session keeps
 * its own sets × reps (spec 4.3, finding C10).
 */
export function pickSwapExercise(currentName: string, pattern: MovementPattern, sessionExercises: string[]): Exercise | null {
  const candidates = swapCandidates(currentName, pattern, sessionExercises)
  return candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null
}
