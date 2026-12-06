import { eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { userSettings } from '@/db/schema'
import { isDuration, type Duration } from './durations'

export type Settings = {
  defaultDuration: Duration
  membershipStart: string | null
  membershipMonths: number | null
  membershipPriceCents: number | null
}
export type SettingsChange =
  | { defaultDuration: Duration }
  | { membershipStart: string; membershipMonths: number; membershipPriceCents: number | null }

/** A row as the app reads it; no row is the defaults (45 min, no membership). */
function fromRow(row?: typeof userSettings.$inferSelect): Settings {
  const minutes = row?.defaultDuration
  return {
    defaultDuration: isDuration(minutes) ? minutes : 45,
    membershipStart: row?.membershipStart ?? null,
    membershipMonths: row?.membershipMonths ?? null,
    membershipPriceCents: row?.membershipPriceCents ?? null,
  }
}

/** The user's settings. */
export async function getSettings(userId: string): Promise<Settings> {
  const [row] = await db.select().from(userSettings).where(eq(userSettings.clerkUserId, userId))
  return fromRow(row)
}

/** Saves the default length or the membership (a new one replaces the old; spec 4.10). Creates the row on first save. */
export async function saveSettings(userId: string, change: SettingsChange): Promise<Settings> {
  const [row] = await db
    .insert(userSettings)
    .values({ clerkUserId: userId, ...change })
    .onConflictDoUpdate({ target: userSettings.clerkUserId, set: { ...change, updatedAt: sql`now()` } })
    .returning()
  return fromRow(row)
}
