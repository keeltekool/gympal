// Saved workouts (spec 4.9). Every statement filters on the signed-in user. What a row stores came from a phone, so
// it is read through the catalog: only an exercise's name is trusted (Gate 1 review I5).
import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { vaultWorkouts as v } from '@/db/schema'
import { isDuration } from './durations'
import { getPatternExercise } from './exercises'

export type VaultExercise = { name: string; movementPattern: string; tier: string; sets: number; reps: number }
export type VaultWorkout = { id: string; name: string; duration: number; exercises: VaultExercise[] }

const MAX_EXERCISES = 20
const MAX_NAME = 80
/** A whole number from 1 to max, or undefined. */
const whole = (n: unknown, max: number) => (Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max ? (n as number) : undefined)

/** A stored exercise list as the app uses it: the 36 pattern exercises only, pattern and tier from the catalog, sane sets × reps. */
export function vaultExercises(stored: unknown): VaultExercise[] {
  if (!Array.isArray(stored)) return []
  return stored.slice(0, MAX_EXERCISES).flatMap((x): VaultExercise[] => {
    const { name, sets, reps } = (x ?? {}) as { name?: unknown; sets?: unknown; reps?: unknown }
    const ex = typeof name === 'string' ? getPatternExercise(name) : undefined
    return ex ? [{ name: ex.name, movementPattern: ex.movementPattern, tier: ex.tier, sets: whole(sets, 10) ?? 3, reps: whole(reps, 50) ?? 12 }] : []
  })
}

const toWorkout = (row: typeof v.$inferSelect): VaultWorkout => ({ id: row.id, name: row.name, duration: row.duration, exercises: vaultExercises(row.exercises) })
const mine = (userId: string, id: string) => and(eq(v.id, id), eq(v.clerkUserId, userId))

/** The user's saved workouts, newest first. */
export async function listVault(userId: string): Promise<VaultWorkout[]> {
  return (await db.select().from(v).where(eq(v.clerkUserId, userId)).orderBy(desc(v.createdAt))).map(toWorkout)
}

/** One of the user's saved workouts; undefined when it is not theirs. */
export async function getVaultWorkout(userId: string, id: string): Promise<VaultWorkout | undefined> {
  const [row] = await db.select().from(v).where(mine(userId, id))
  return row && toWorkout(row)
}

/**
 * Saves a workout: a name, a length of 30, 45 or 60 and at least one catalog exercise (name, sets, reps are what a
 * row keeps). Null when the input is not that. The same workout saved again (a retry after a lost reply, a second
 * device) is the row already there: one round trip, insert-if-absent then read, behind the per-user lock.
 */
export async function saveToVault(userId: string, input: Record<string, unknown>): Promise<VaultWorkout | null> {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const duration = input.duration
  const exercises = JSON.stringify(vaultExercises(input.exercises).map(({ name, sets, reps }) => ({ name, sets, reps })))
  if (!name || name.length > MAX_NAME || !isDuration(duration) || exercises === '[]') return null
  const same = and(eq(v.clerkUserId, userId), eq(v.name, name), eq(v.duration, duration), sql`${v.exercises}::jsonb = ${exercises}::jsonb`)
  const [, , [row]] = await db.batch([
    db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`),
    db.execute(sql`INSERT INTO ${v} (clerk_user_id, name, duration, exercises)
      SELECT ${userId}, ${name}, ${duration}, ${exercises}::json WHERE NOT EXISTS (SELECT 1 FROM ${v} WHERE ${same})`),
    db.select().from(v).where(same).limit(1),
  ])
  return toWorkout(row)
}

/** Deletes one of the user's saved workouts; another user's id changes nothing (spec §9, finding C7). */
export async function deleteFromVault(userId: string, id: string) {
  await db.delete(v).where(mine(userId, id))
}
