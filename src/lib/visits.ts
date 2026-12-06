// Visit rules (spec §5), computed in SQL so every boundary is the database's clock and Tallinn's calendar.
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/db'
import { workoutSessions as s } from '@/db/schema'
import { addMonths, dayOf, monthOf, TZ } from './time'

// The zone as a literal, not a parameter: the same expression in SELECT DISTINCT and ORDER BY (or GROUP BY) must
// read identically, and two parameters never do (Postgres 42P10). A constant from this file, never user input.
const ZONE = sql.raw(`'${TZ}'`)

/** A session that counts: closed with 5 min or more, running for 5 min or more, or added by hand. */
export const COUNTED = sql`(${s.source} = 'manual'
  OR (${s.completedAt} IS NOT NULL AND ${s.actualDuration} >= 300)
  OR (${s.completedAt} IS NULL AND ${s.startedAt} <= now() - interval '5 minutes'))`

/** The Tallinn day of a session's start, as 'YYYY-MM-DD' text. */
export const DAY = sql<string>`to_char(${s.startedAt} AT TIME ZONE ${ZONE}, 'YYYY-MM-DD')`

/** Sessions starting inside a Tallinn month ('YYYY-MM'), as an index-friendly range. */
export const inMonth = (month: string) => sql`${s.startedAt} >= (${`${month}-01`}::timestamp AT TIME ZONE ${ZONE})
  AND ${s.startedAt} < (${`${addMonths(month, 1)}-01`}::timestamp AT TIME ZONE ${ZONE})`

/** A session left running 3 hours closes at its planned length (spec §5, "Left running"). */
export async function closeStale(userId: string) {
  await db
    .update(s)
    .set({ completedAt: sql`${s.startedAt} + make_interval(mins => ${s.duration})`, actualDuration: sql`${s.duration} * 60` })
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

/** Train's data (spec 4.2): this month's visits and the last finished session. */
export async function trainSummary(userId: string) {
  await closeStale(userId)
  const month = monthOf(Date.now())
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
