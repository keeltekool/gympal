import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { userSettings } from '@/db/schema'

/** The user's settings; a user who never saved any gets the defaults (45 min, no membership). */
export async function getSettings(userId: string) {
  const [row] = await db.select().from(userSettings).where(eq(userSettings.clerkUserId, userId))
  return {
    defaultDuration: (row?.defaultDuration ?? 45) as 30 | 45 | 60,
    membershipStart: row?.membershipStart ?? null,
    membershipMonths: row?.membershipMonths ?? null,
    membershipPriceCents: row?.membershipPriceCents ?? null,
  }
}
