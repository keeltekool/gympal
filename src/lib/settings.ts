import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { userSettings } from '@/db/schema'
import { isDuration, type Duration } from './durations'

/** The user's settings; a user who never saved any gets the defaults (45 min, no membership). */
export async function getSettings(userId: string) {
  const [row] = await db.select().from(userSettings).where(eq(userSettings.clerkUserId, userId))
  const minutes = row?.defaultDuration
  return {
    defaultDuration: (isDuration(minutes) ? minutes : 45) as Duration,
    membershipStart: row?.membershipStart ?? null,
    membershipMonths: row?.membershipMonths ?? null,
    membershipPriceCents: row?.membershipPriceCents ?? null,
  }
}
