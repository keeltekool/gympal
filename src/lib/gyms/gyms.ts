// The gyms module's data (Spec update 5, tenets 26 and 27): every gym is a row of the central `gyms` table, which the
// app's role may only read (migration 0008, a policy open to every account: gyms are public material). Selecting one
// writes the account's gym_id, under the account's own row-level security.
import { and, asc, eq, exists, sql } from 'drizzle-orm'
import { asAccount, db } from '@/db'
import { accounts, gyms } from '@/db/schema'

export type Gym = typeof gyms.$inferSelect
/** A row of the gym list. */
export type GymRow = Pick<Gym, 'id' | 'slug' | 'kind' | 'brand' | 'name' | 'rowLine'>

/** Every gym, in list order: real gyms by sort, then the generic one (Other gym) last (spec 4.2). */
export async function listGyms(): Promise<GymRow[]> {
  return db
    .select({ id: gyms.id, slug: gyms.slug, kind: gyms.kind, brand: gyms.brand, name: gyms.name, rowLine: gyms.rowLine })
    .from(gyms)
    .orderBy(sql`${gyms.kind} = 'generic'`, asc(gyms.sort), asc(gyms.name))
}

/** One gym's whole record, or null. */
export async function getGym(slug: string): Promise<Gym | null> {
  const [gym] = await db.select().from(gyms).where(eq(gyms.slug, slug))
  return gym ?? null
}

/** Makes the gym the account's selected one; false when no such gym exists (the route answers 404). */
export async function selectGym(accountId: string, gymId: string): Promise<boolean> {
  const [rows] = await asAccount(accountId, [
    db
      .update(accounts)
      .set({ gymId, updatedAt: sql`now()` })
      .where(and(eq(accounts.id, accountId), exists(db.select({ id: gyms.id }).from(gyms).where(eq(gyms.id, gymId)))))
      .returning({ id: accounts.id }),
  ])
  return rows.length === 1
}
