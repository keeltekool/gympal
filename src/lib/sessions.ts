// The running visit (spec §3, §5): start, end, tick, swap, shuffle. Every statement filters on the signed-in user;
// ids from the phone are never trusted alone. Times come from the database (now()), never from a JS Date.
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { PgUpdateSetSource } from 'drizzle-orm/pg-core'
import { db } from '@/db'
import { vaultWorkouts, workoutExercises as e, workoutSessions as s } from '@/db/schema'
import { getExerciseByName, type MovementPattern } from './exercises'
import { generateWorkout, type Duration } from './workout-generator'
import { closeStale } from './visits'

export type SessionExercise = {
  id: string
  exerciseName: string
  movementPattern: string
  tier: string
  sets: number
  reps: number
  orderIndex: number
  completed: boolean
}
export type Session = {
  id: string
  duration: number
  source: 'workout' | 'manual'
  title: string | null
  startedAt: string
  completedAt: string | null
  actualDuration: number | null
  exercises: SessionExercise[]
}
export type StartInput = { minutes: Duration } | { vaultId: string }

const EXERCISE = {
  id: e.id, exerciseName: e.exerciseName, movementPattern: e.movementPattern, tier: e.tier,
  sets: e.sets, reps: e.reps, orderIndex: e.orderIndex, completed: e.completed,
}
const mine = (userId: string, id: string) => and(eq(s.id, id), eq(s.clerkUserId, userId))
const running = (userId: string) => and(eq(s.clerkUserId, userId), isNull(s.completedAt))
const exercisesOf = (sessionId: string) => db.select(EXERCISE).from(e).where(eq(e.sessionId, sessionId)).orderBy(asc(e.orderIndex))
/** Keeps completed_count in step with the rows (spec §5). */
const syncCount = (sessionId: string) =>
  db.update(s).set({ completedCount: sql`(SELECT count(*)::int FROM ${e} WHERE ${e.sessionId} = ${sessionId} AND ${e.completed})` }).where(eq(s.id, sessionId))

/** The user's running session with its exercises, after closing any left running 3 hours. */
export async function getRunning(userId: string): Promise<Session | null> {
  await closeStale(userId)
  const [row] = await db.select().from(s).where(running(userId)).limit(1)
  if (!row) return null
  return {
    id: row.id, duration: row.duration, source: row.source, title: row.title,
    startedAt: row.startedAt.toISOString(), completedAt: null, actualDuration: null,
    exercises: await exercisesOf(row.id),
  }
}

/** Exercise names of the last two sessions, so a new workout rotates (the generator's own rule). */
async function recentNames(userId: string) {
  const last = db.select({ id: s.id }).from(s).where(eq(s.clerkUserId, userId)).orderBy(sql`${s.startedAt} DESC`).limit(2)
  return (await db.select({ name: e.exerciseName }).from(e).where(inArray(e.sessionId, last))).map((r) => r.name)
}

const toDuration = (minutes: number): Duration => (minutes <= 30 ? 30 : minutes <= 45 ? 45 : 60)

/**
 * Starts a session (the check-in). A running one is returned instead of starting a second; the one-running index
 * settles a double tap or two devices. Returns null for a vault workout that is not the user's.
 */
export async function startSession(userId: string, input: StartInput): Promise<Session | null> {
  const current = await getRunning(userId)
  if (current) return current

  let duration: number
  let title: string | null = null
  let list: { name: string; movementPattern: string; tier: string; sets: number; reps: number }[]
  if ('vaultId' in input) {
    const [vault] = await db.select().from(vaultWorkouts).where(and(eq(vaultWorkouts.id, input.vaultId), eq(vaultWorkouts.clerkUserId, userId)))
    if (!vault) return null
    list = (vault.exercises as typeof list).filter((x) => getExerciseByName(x.name))
    if (!list.length) return null
    duration = vault.duration
    title = vault.name
  } else {
    duration = input.minutes
    list = generateWorkout({ duration: input.minutes, recentExercises: await recentNames(userId) })
  }

  const id = crypto.randomUUID()
  try {
    await db.batch([
      db.insert(s).values({ id, clerkUserId: userId, duration, title, exerciseCount: list.length }),
      db.insert(e).values(list.map((x, i) => ({
        sessionId: id, exerciseName: x.name, movementPattern: x.movementPattern, tier: x.tier, sets: x.sets, reps: x.reps, orderIndex: i,
      }))),
    ])
  } catch (err) {
    // 23505: another start won the race (one-running index); return that one
    const { code, cause } = err as { code?: string; cause?: { code?: string } }
    if ((cause?.code ?? code) !== '23505') throw err
  }
  return getRunning(userId)
}

/**
 * Ends a session: under 5 minutes it is deleted with its exercises, otherwise it keeps its real time. Idempotent: an
 * End repeated after a lost reply returns the saved result. Null when the session is not the user's (or is gone).
 */
export async function endSession(userId: string, id: string): Promise<{ saved: false } | { saved: true; seconds: number } | null> {
  await closeStale(userId)
  const [discarded] = await db
    .delete(s)
    .where(and(mine(userId, id), isNull(s.completedAt), sql`${s.startedAt} > now() - interval '5 minutes'`))
    .returning({ id: s.id })
  if (discarded) return { saved: false }
  const [ended] = await db
    .update(s)
    .set({ completedAt: sql`now()`, actualDuration: sql`extract(epoch FROM now() - ${s.startedAt})::int` })
    .where(and(mine(userId, id), isNull(s.completedAt)))
    .returning({ seconds: s.actualDuration })
  if (ended) return { saved: true, seconds: ended.seconds ?? 0 }
  const [done] = await db.select({ seconds: s.actualDuration }).from(s).where(mine(userId, id))
  return done ? { saved: true, seconds: done.seconds ?? 0 } : null
}

/** The session if it is the user's and still running. */
async function ownRunning(userId: string, id: string) {
  const [row] = await db.select({ id: s.id, duration: s.duration }).from(s).where(and(mine(userId, id), isNull(s.completedAt)))
  return row ?? null
}

export type ExerciseChange = { completed: boolean } | { swapTo: string }

/**
 * Ticks or swaps one exercise of the user's running session. A swap names its replacement (the phone picks it, so a
 * swap made offline shows at once); it must be the same movement pattern and not already in the session, and the
 * row keeps the session's sets × reps. Returns 'invalid' for a bad swap, null when the session or row is not found.
 */
export async function changeExercise(userId: string, sessionId: string, exerciseId: string, change: ExerciseChange): Promise<SessionExercise | 'invalid' | null> {
  if (!(await ownRunning(userId, sessionId))) return null
  const row = and(eq(e.id, exerciseId), eq(e.sessionId, sessionId))
  let set: PgUpdateSetSource<typeof e>
  if ('completed' in change) set = { completed: change.completed, completedAt: change.completed ? sql`now()` : null }
  else {
    const rows = await db.select({ id: e.id, name: e.exerciseName, pattern: e.movementPattern }).from(e).where(eq(e.sessionId, sessionId))
    const current = rows.find((r) => r.id === exerciseId)
    if (!current) return null
    const to = getExerciseByName(change.swapTo)
    if (!to || to.movementPattern !== (current.pattern as MovementPattern) || rows.some((r) => r.name === to.name)) return 'invalid'
    set = { exerciseName: to.name, movementPattern: to.movementPattern, tier: to.tier, completed: false, completedAt: null }
  }
  const [[updated]] = await db.batch([db.update(e).set(set).where(row).returning(EXERCISE), syncCount(sessionId)])
  return updated ?? null
}

/** New exercises for the same length; ticks reset (spec 4.3). Null when the session is not the user's running one. */
export async function shuffleSession(userId: string, sessionId: string): Promise<SessionExercise[] | null> {
  const session = await ownRunning(userId, sessionId)
  if (!session) return null
  const list = generateWorkout({ duration: toDuration(session.duration), recentExercises: await recentNames(userId) })
  await db.batch([
    db.delete(e).where(eq(e.sessionId, sessionId)),
    db.insert(e).values(list.map((x, i) => ({
      sessionId, exerciseName: x.name, movementPattern: x.movementPattern, tier: x.tier, sets: x.sets, reps: x.reps, orderIndex: i,
    }))),
    db.update(s).set({ exerciseCount: list.length, completedCount: 0 }).where(eq(s.id, sessionId)),
  ])
  return exercisesOf(sessionId)
}
