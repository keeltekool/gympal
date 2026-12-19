// The running visit (spec §3, §5): start, end, tick, swap, shuffle. Every statement filters on the account and runs
// as it (row-level security, src/db);
// ids from the phone are never trusted alone. Times come from the database (now()), never from a JS Date.
// Each call is one or two round trips to Neon: dependent statements go in one asAccount batch (one transaction, in order).
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { PgUpdateSetSource } from 'drizzle-orm/pg-core'
import { asAccount, db, oneAs } from '@/db'
import { workoutExercises as e, workoutSessions as s } from '@/db/schema'
import { toDuration, type Duration } from './durations'
import type { Focus } from './focus'
import { focusOf, generate, swapCandidates } from './generator'
import type { Station } from './gyms/stations'
import { MAX_TOTAL, toRows, type Row } from './routine'
import { MIN_SECONDS } from './session-clock'
import { getSettings } from './settings'
import { getVaultWorkout } from './vault'
import { closeStale } from './visits'

export type SessionExercise = {
  id: string
  exerciseName: string
  /** Strength: sets × reps; cardio: minutes. Never both */
  sets: number | null
  reps: number | null
  minutes: number | null
  orderIndex: number
  completed: boolean
}
export type Session = {
  id: string
  duration: number
  source: 'workout' | 'manual'
  title: string | null
  /** What Shuffle and Swap draw from (spec §5.5); null for a session from before Spec update 6: Full body */
  focus: Focus | null
  startedAt: string
  completedAt: string | null
  actualDuration: number | null
  exercises: SessionExercise[]
}
/** A generated workout draws its focus from the selected gym's stations; a Vault routine starts as saved ("a routine
 *  is a routine"). */
export type StartInput = { minutes: Duration; focus: Focus; stations: readonly Station[] } | { vaultId: string }

const EXERCISE = {
  id: e.id, exerciseName: e.exerciseName, sets: e.sets, reps: e.reps, minutes: e.minutes, orderIndex: e.orderIndex, completed: e.completed,
}
const mine = (accountId: string, id: string) => and(eq(s.id, id), eq(s.accountId, accountId))
const running = (accountId: string) => and(eq(s.accountId, accountId), isNull(s.completedAt))
const byOrder = (rows: SessionExercise[]) => rows.sort((a, b) => a.orderIndex - b.orderIndex)
const rowsOf = (sessionId: string, list: Row[]) =>
  list.map((x, i) => ({ sessionId, exerciseName: x.name, ...('minutes' in x ? { minutes: x.minutes } : { sets: x.sets, reps: x.reps }), orderIndex: i }))
/** Keeps completed_count in step with the rows (spec §5). */
const syncCount = (accountId: string, sessionId: string) =>
  db.update(s)
    .set({ completedCount: sql`(SELECT count(*)::int FROM ${e} WHERE ${e.sessionId} = ${sessionId} AND ${e.completed})` })
    .where(mine(accountId, sessionId))

function toSession(row: typeof s.$inferSelect, exercises: SessionExercise[]): Session {
  return {
    id: row.id, duration: row.duration, source: row.source, title: row.title, focus: row.focus,
    startedAt: row.startedAt.toISOString(), completedAt: null, actualDuration: null,
    exercises: byOrder(exercises),
  }
}

/** The user's running session with its exercises, after closing any left running 3 hours. One round trip. */
export async function getRunning(accountId: string): Promise<Session | null> {
  const [, [row], exercises] = await asAccount(accountId, [
    closeStale(accountId),
    db.select().from(s).where(running(accountId)).limit(1),
    db.select(EXERCISE).from(e).where(inArray(e.sessionId, db.select({ id: s.id }).from(s).where(running(accountId)))),
  ])
  return row ? toSession(row, exercises) : null
}

/** Exercise names of the last two workouts (a hand-added visit has none), so a new workout rotates (spec §5.4 rule 5). */
async function recentNames(accountId: string) {
  const last = db.select({ id: s.id }).from(s).where(and(eq(s.accountId, accountId), eq(s.source, 'workout'))).orderBy(desc(s.startedAt)).limit(2)
  return (await oneAs(accountId, db.select({ name: e.exerciseName }).from(e).where(inArray(e.sessionId, last)))).map((r) => r.name)
}

type Planned = { duration: number; title: string | null; focus: Focus; list: Row[] }
/** What a session starts with: the vault workout (the user's own, catalog exercises only) or a generated one (the
 *  focus at this length, Settings' sets × 12, away from the last two workouts). */
async function plan(accountId: string, input: StartInput): Promise<Planned | null> {
  if ('minutes' in input) {
    const [{ defaultSets }, recent] = await Promise.all([getSettings(accountId), recentNames(accountId)])
    const list = toRows(generate(input.focus, input.minutes, defaultSets, input.stations, recent), defaultSets)
    return { duration: input.minutes, title: null, focus: input.focus, list }
  }
  // Read through the catalog (vault.ts) as shown at this moment: a workout that is not the user's, or holds no usable
  // exercise, starts nothing; a built routine's length is its total (A1.5, "Starting a session from the Vault"), at most
  // 3 hours: a routine saved within the limit can read past it once Sets per exercise goes up, and the forgotten-End
  // rule must still close the session 3 hours in (Gate 2 review I1). Its focus comes from its exercises (§5.5)
  const vault = await getVaultWorkout(accountId, input.vaultId)
  if (!vault?.exercises.length) return null
  return { duration: Math.min(vault.minutes, MAX_TOTAL), title: vault.name, focus: focusOf(vault.exercises.map((x) => x.name)), list: vault.exercises }
}

/**
 * Starts a session (the check-in). A running one is returned instead of starting a second; the one-running index
 * settles a double tap or two devices. Returns null for a vault workout that is not the user's, or a workout the gym
 * can draw nothing for.
 */
export async function startSession(accountId: string, input: StartInput): Promise<Session | null> {
  const [current, planned] = await Promise.all([getRunning(accountId), plan(accountId, input)])
  if (current) return current
  if (!planned?.list.length) return null // nothing the gym can do: start nothing (an empty insert would fail)
  const id = crypto.randomUUID()
  try {
    const [[row], exercises] = await asAccount(accountId, [
      db.insert(s).values({ id, accountId, duration: planned.duration, title: planned.title, focus: planned.focus, exerciseCount: planned.list.length }).returning(),
      db.insert(e).values(rowsOf(id, planned.list)).returning(EXERCISE),
    ])
    return toSession(row, exercises)
  } catch (err) {
    // 23505: another start won the race (one-running index); return that one
    const { code, cause } = err as { code?: string; cause?: { code?: string } }
    if ((cause?.code ?? code) !== '23505') throw err
    return getRunning(accountId)
  }
}

/** What Train opens on (spec §4.1, tenet 36): the last session started (a hand-added visit is not one); a routine's
 *  (it has a title) → Custom; a generated one → its length. The focus row opens on the last generated session's focus,
 *  also after a Custom visit (Gate 2 review C1). A new account: 45, Full body. One round trip. */
export type LastStart = { kind: 'custom'; focus: Focus } | { kind: 'length'; minutes: Duration; focus: Focus }
export async function lastStart(accountId: string): Promise<LastStart> {
  const started = and(eq(s.accountId, accountId), eq(s.source, 'workout'))
  const [[last], [generatedLast]] = await asAccount(accountId, [
    db.select({ title: s.title, duration: s.duration }).from(s).where(started).orderBy(desc(s.startedAt)).limit(1),
    db.select({ focus: s.focus }).from(s).where(and(started, isNull(s.title))).orderBy(desc(s.startedAt)).limit(1),
  ])
  const focus = generatedLast?.focus ?? 'full-body'
  if (last?.title) return { kind: 'custom', focus }
  return { kind: 'length', minutes: last ? toDuration(last.duration) : 45, focus }
}

/**
 * Ends a session: under 5 minutes it is deleted with its exercises, otherwise it keeps its real time. Idempotent: an
 * End repeated after a lost reply returns the saved result. Null when the session is not the user's (or is gone).
 * One round trip: the statements run in order in one transaction, so at most one of delete and update applies.
 */
export async function endSession(accountId: string, id: string): Promise<{ saved: false } | { saved: true; seconds: number } | null> {
  const [, discarded, ended, [kept]] = await asAccount(accountId, [
    closeStale(accountId),
    db.delete(s)
      .where(and(mine(accountId, id), isNull(s.completedAt), sql`${s.startedAt} > now() - make_interval(secs => ${MIN_SECONDS})`))
      .returning({ id: s.id }),
    db.update(s)
      .set({ completedAt: sql`now()`, actualDuration: sql`extract(epoch FROM now() - ${s.startedAt})::int` })
      .where(and(mine(accountId, id), isNull(s.completedAt)))
      .returning({ seconds: s.actualDuration }),
    db.select({ seconds: s.actualDuration }).from(s).where(mine(accountId, id)),
  ])
  if (discarded.length) return { saved: false }
  const row = ended[0] ?? kept
  return row ? { saved: true, seconds: row.seconds ?? 0 } : null
}

export type ExerciseChange = { completed: boolean } | { swapTo: string }

/**
 * Ticks or swaps one exercise of the user's running session. A swap names its replacement (the phone picks it, so a
 * swap made offline shows at once); it must be one of swapCandidates in the session's focus at the selected gym, and
 * the row keeps its sets × reps or minutes.
 * Returns 'invalid' for a bad swap, null when the session or row is not the user's running one.
 */
export async function changeExercise(accountId: string, sessionId: string, exerciseId: string, change: ExerciseChange, stations: readonly Station[]): Promise<SessionExercise | 'invalid' | null> {
  let set: PgUpdateSetSource<typeof e>
  if ('completed' in change) set = { completed: change.completed, completedAt: change.completed ? sql`now()` : null }
  else {
    const rows = await oneAs(accountId, db
      .select({ id: e.id, name: e.exerciseName, focus: s.focus })
      .from(e)
      .innerJoin(s, eq(s.id, e.sessionId))
      .where(and(eq(e.sessionId, sessionId), running(accountId))))
    const current = rows.find((r) => r.id === exerciseId)
    if (!current) return null
    const to = swapCandidates(current.name, rows.map((r) => r.name), current.focus, stations).find((c) => c.name === change.swapTo)
    if (!to) return 'invalid'
    set = { exerciseName: to.name, completed: false, completedAt: null }
  }
  const owned = sql`EXISTS (SELECT 1 FROM ${s} WHERE ${s.id} = ${sessionId} AND ${s.accountId} = ${accountId} AND ${s.completedAt} IS NULL)`
  const [[updated]] = await asAccount(accountId, [
    db.update(e).set(set).where(and(eq(e.id, exerciseId), eq(e.sessionId, sessionId), owned)).returning(EXERCISE),
    syncCount(accountId, sessionId),
  ])
  return updated ?? null
}

/** A new workout in the session's focus (Full body before Spec update 6) and length from the selected gym's stations;
 *  ticks reset (spec 4.3, §5.5). Null when the session is not the user's running one. */
export async function shuffleSession(accountId: string, sessionId: string, stations: readonly Station[]): Promise<SessionExercise[] | null> {
  const [[session], { defaultSets }, recent] = await Promise.all([
    oneAs(accountId, db.select({ duration: s.duration, focus: s.focus }).from(s).where(and(mine(accountId, sessionId), isNull(s.completedAt)))),
    getSettings(accountId),
    recentNames(accountId),
  ])
  if (!session) return null
  const focus = session.focus ?? 'full-body'
  const length = toDuration(session.duration)
  const list = toRows(generate(focus, length, defaultSets, stations, recent), defaultSets)
  if (!list.length) return null // no strength exercise the gym can do in this focus: the session stays as it is
  const [, exercises] = await asAccount(accountId, [
    db.delete(e).where(eq(e.sessionId, sessionId)),
    db.insert(e).values(rowsOf(sessionId, list)).returning(EXERCISE),
    // generated now, not the Vault's: no title; the focus is kept (an old session's becomes Full body)
    // and the length on Train's scale, so the title reads Kettlebell · 30 min, not a routine's 17 min (finish review R3)
    db.update(s).set({ exerciseCount: list.length, completedCount: 0, title: null, focus, duration: length }).where(eq(s.id, sessionId)),
  ])
  return byOrder(exercises)
}
