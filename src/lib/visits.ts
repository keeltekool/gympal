// Visit rules (spec §5), computed in SQL so every boundary is the database's clock and Tallinn's calendar.
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/db'
import { userSettings, workoutExercises as e, workoutSessions as s } from '@/db/schema'
import { MIN_SECONDS } from './session-clock'
import { summarize, type Membership, type Summary, type VisitDay } from './summary'
import { addDays, addMonths, dayOf, today, TZ } from './time'

// The zone as a literal, not a parameter: the same expression in SELECT DISTINCT and ORDER BY (or GROUP BY) must
// read identically, and two parameters never do (Postgres 42P10). A constant from this file, never user input.
const ZONE = sql.raw(`'${TZ}'`)

/** A session that counts: closed with 5 min or more, running for 5 min or more, or added by hand. */
const COUNTED = sql`(${s.source} = 'manual'
  OR (${s.completedAt} IS NOT NULL AND ${s.actualDuration} >= ${MIN_SECONDS})
  OR (${s.completedAt} IS NULL AND ${s.startedAt} <= now() - make_interval(secs => ${MIN_SECONDS})))`

/** The Tallinn day of a session's start, as 'YYYY-MM-DD' text. */
const DAY = sql<string>`to_char(${s.startedAt} AT TIME ZONE ${ZONE}, 'YYYY-MM-DD')`

/** A session's counted seconds: its saved time, or the time so far while it runs. */
const SECONDS = sql<number>`coalesce(${s.actualDuration}, extract(epoch FROM now() - ${s.startedAt})::int)`

/** Sessions starting from Tallinn day `from` up to, not including, day `to` ('YYYY-MM-DD'): an index-friendly range. */
const startsBetween = (from: string, to: string) => sql`${s.startedAt} >= (${from}::timestamp AT TIME ZONE ${ZONE})
  AND ${s.startedAt} < (${to}::timestamp AT TIME ZONE ${ZONE})`

/** Sessions starting inside a Tallinn month ('YYYY-MM'). */
const inMonth = (month: string) => startsBetween(`${month}-01`, `${addMonths(month, 1)}-01`)

/** Sessions starting on a Tallinn day ('YYYY-MM-DD'). */
const onDay = (day: string) => startsBetween(day, addDays(day, 1))

/**
 * A session left running 3 hours closes at its planned length (spec §5, "Left running"), at least 5 min: it ran past
 * 5 min, so it stays the visit it already was (a routine can plan 2 min; finish review R5). Returns the statement, so
 * it runs on await or as the first step of a db.batch. Every read of the running session sweeps first (getRunning, End).
 */
export function closeStale(userId: string) {
  const seconds = sql`GREATEST(${s.duration} * 60, ${MIN_SECONDS})`
  return db
    .update(s)
    .set({ completedAt: sql`${s.startedAt} + make_interval(secs => ${seconds})`, actualDuration: seconds })
    .where(and(eq(s.clerkUserId, userId), isNull(s.completedAt), sql`${s.startedAt} <= now() - interval '3 hours'`))
}

/** The days of a month with a visit, in order. */
export async function monthVisitDays(userId: string, month: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({ day: DAY })
    .from(s)
    .where(and(eq(s.clerkUserId, userId), COUNTED, inMonth(month)))
    .orderBy(DAY)
  return rows.map((r) => r.day)
}

export type LastSession = { day: string; minutes: number; exercises: number; source: 'workout' | 'manual' }

/** Train's data (spec 4.2): this month's visits and the last finished session. The caller has swept (getRunning). */
export async function trainSummary(userId: string) {
  const month = today().slice(0, 7)
  const [days, [last]] = await Promise.all([
    monthVisitDays(userId, month),
    db
      .select({ startedAt: s.startedAt, seconds: s.actualDuration, exercises: s.exerciseCount, source: s.source })
      .from(s)
      .where(and(eq(s.clerkUserId, userId), isNotNull(s.completedAt), COUNTED))
      .orderBy(desc(s.startedAt))
      .limit(1),
  ])
  const lastSession: LastSession | null = last
    ? { day: dayOf(last.startedAt), minutes: Math.floor((last.seconds ?? 0) / 60), exercises: last.exercises, source: last.source }
    : null
  return { month, monthVisits: days.length, lastSession }
}

const countedOn = (userId: string, day: string) => and(eq(s.clerkUserId, userId), COUNTED, onDay(day))

export type DaySession = {
  source: 'workout' | 'manual'
  title: string | null
  duration: number
  minutes: number
  exercises: { exerciseName: string; sets: number | null; reps: number | null; minutes: number | null; completed: boolean }[]
}
export type DayDetail = { date: string; visit: boolean; minutes: number; source: 'workout' | 'manual' | null; sessions: DaySession[] }

/** One day (spec 4.6, §8): its counted sessions with their exercises, after the 3-hour sweep. One round trip. */
export async function dayDetail(userId: string, day: string): Promise<DayDetail> {
  const [, rows, exercises] = await db.batch([
    closeStale(userId),
    db.select({ id: s.id, source: s.source, title: s.title, duration: s.duration, seconds: SECONDS })
      .from(s).where(countedOn(userId, day)).orderBy(asc(s.startedAt)),
    db.select({ sessionId: e.sessionId, exerciseName: e.exerciseName, sets: e.sets, reps: e.reps, minutes: e.minutes, completed: e.completed })
      .from(e).where(inArray(e.sessionId, db.select({ id: s.id }).from(s).where(countedOn(userId, day)))).orderBy(asc(e.orderIndex)),
  ])
  const seconds = rows.reduce((sum, r) => sum + r.seconds, 0)
  return {
    date: day,
    visit: rows.length > 0,
    minutes: Math.floor(seconds / 60),
    source: rows.length ? (rows.every((r) => r.source === 'manual') ? 'manual' : 'workout') : null,
    sessions: rows.map((r) => ({
      source: r.source, title: r.title, duration: r.duration, minutes: Math.floor(r.seconds / 60),
      exercises: exercises.filter((x) => x.sessionId === r.id),
    })),
  }
}

/**
 * A visit added by hand (spec §5): 45 min from 12:00 Tallinn, no exercises. False when the day already has a visit.
 * One round trip; the per-user lock makes two adds at once (a double tap, two devices) add one visit, not 90 min.
 */
export async function addVisit(userId: string, day: string): Promise<boolean> {
  const noon = sql`(${day}::timestamp + interval '12 hours') AT TIME ZONE ${ZONE}`
  const [, added] = await db.batch([
    db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`),
    db.execute(sql`INSERT INTO ${s} (clerk_user_id, duration, exercise_count, source, started_at, completed_at, actual_duration)
      SELECT ${userId}, 45, 0, 'manual', t, t + interval '45 minutes', 2700 FROM (SELECT ${noon} AS t) v
      WHERE NOT EXISTS (SELECT 1 FROM ${s} WHERE ${countedOn(userId, day)}) RETURNING id`),
  ])
  return added.rows.length > 0
}

/** Removes a day's visit: every session that day, their exercises with them (foreign key cascade). */
export async function removeVisit(userId: string, day: string) {
  await db.delete(s).where(and(eq(s.clerkUserId, userId), onDay(day)))
}

/**
 * Every visit day with its counted seconds, and the membership, after the 3-hour sweep: one round trip. Progress takes
 * its month, its first month and the Summary from it; /api/summary the Summary.
 * ponytail: reads every visit day (a few hundred a year); sum per month in SQL if years of data make it slow.
 */
export async function visitHistory(userId: string): Promise<{ days: VisitDay[]; membership: Membership | null }> {
  const [, days, [m]] = await db.batch([
    closeStale(userId),
    db.select({ day: DAY, seconds: sql<number>`sum(${SECONDS})::int` })
      .from(s).where(and(eq(s.clerkUserId, userId), COUNTED)).groupBy(DAY).orderBy(DAY),
    db.select({ start: userSettings.membershipStart, months: userSettings.membershipMonths, priceCents: userSettings.membershipPriceCents })
      .from(userSettings).where(eq(userSettings.clerkUserId, userId)),
  ])
  return { days, membership: m?.start && m.months ? { start: m.start, months: m.months, priceCents: m.priceCents } : null }
}

/** Progress, Summary (spec 4.7). */
export async function getSummary(userId: string): Promise<Summary> {
  const { days, membership } = await visitHistory(userId)
  return summarize(days, membership, today())
}
