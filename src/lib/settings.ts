import { eq, sql } from 'drizzle-orm'
import { asAccount, db, oneAs } from '@/db'
import { accounts } from '@/db/schema'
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
  /** The selected gym (Spec update 5); changed only through selectGym (src/lib/gyms/gyms.ts) */
  gymId: string | null
}
export type SettingsChange =
  | { defaultDuration: Duration }
  | { defaultSets: Sets }
  | { defaultVaultId: string }
  | { membershipStart: string; membershipMonths: number; membershipPriceCents: number | null }

/** The account's row as the app reads it; out-of-range values read as the defaults (45 min, 3 sets). */
function fromRow(row?: typeof accounts.$inferSelect): Settings {
  const minutes = row?.defaultDuration
  const sets = row?.defaultSets
  return {
    defaultDuration: isDuration(minutes) ? minutes : 45,
    defaultSets: isSets(sets) ? sets : 3,
    defaultVaultId: row?.defaultVaultId ?? null,
    membershipStart: row?.membershipStart ?? null,
    membershipMonths: row?.membershipMonths ?? null,
    membershipPriceCents: row?.membershipPriceCents ?? null,
    gymId: row?.gymId ?? null,
  }
}

/** The account's settings. */
export async function getSettings(accountId: string): Promise<Settings> {
  const [row] = await oneAs(accountId, db.select().from(accounts).where(eq(accounts.id, accountId)))
  return fromRow(row)
}

/** Saves one kind of change (a new membership replaces the old; spec 4.10). The account row exists (ensureAccount). */
export async function saveSettings(accountId: string, change: SettingsChange): Promise<Settings> {
  const [[row]] = await asAccount(accountId, [
    db.update(accounts).set({ ...change, updatedAt: sql`now()` }).where(eq(accounts.id, accountId)).returning(),
  ])
  return fromRow(row)
}
