import { eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { userSettings } from '@/db/schema'
import { isDuration, type Duration } from './durations'
import { isSets, type Sets } from './routine'

export type Settings = {
  defaultDuration: Duration
  /** Sets of every strength exercise in a built routine (A1.4.7) */
  defaultSets: Sets
  /** The workout the owner made default; may be stale (deleted), which the Vault's default rule handles */
  defaultVaultId: string | null
  membershipStart: string | null
  membershipMonths: number | null
  membershipPriceCents: number | null
}
export type SettingsChange =
  | { defaultDuration: Duration }
  | { defaultSets: Sets }
  | { defaultVaultId: string }
  | { membershipStart: string; membershipMonths: number; membershipPriceCents: number | null }

/** A row as the app reads it; no row is the defaults (45 min, 3 sets, no default workout, no membership). */
function fromRow(row?: typeof userSettings.$inferSelect): Settings {
  const minutes = row?.defaultDuration
  const sets = row?.defaultSets
  return {
    defaultDuration: isDuration(minutes) ? minutes : 45,
    defaultSets: isSets(sets) ? sets : 3,
    defaultVaultId: row?.defaultVaultId ?? null,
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

/** Saves one kind of change (a new membership replaces the old; spec 4.10). Creates the row on first save. */
export async function saveSettings(userId: string, change: SettingsChange): Promise<Settings> {
  const [row] = await db
    .insert(userSettings)
    .values({ clerkUserId: userId, ...change })
    .onConflictDoUpdate({ target: userSettings.clerkUserId, set: { ...change, updatedAt: sql`now()` } })
    .returning()
  return fromRow(row)
}
