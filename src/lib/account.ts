// One account per person (Spec update 5, tenet 24, §7 "One data layer"): every route and page resolves the signed-in
// Clerk user to their account first, then reads and writes only through functions that take that account's id.
import { auth } from '@clerk/nextjs/server'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { asLogin, db } from '@/db'
import { accounts, gyms } from '@/db/schema'
import type { Station } from './gyms/stations'

/** The selected gym as the account carries it: Settings' tile, the list's mark, the old address, and the stations
 *  Train's generator, Swap and Create automatically pick from (tenet 28). */
export type AccountGym = { id: string; slug: string; name: string; rowLine: string | null; stations: Station[] }
/** The account and its selected gym (none yet on a first sign-in, or after a gym was removed centrally). */
export type Account = { id: string; gym: AccountGym | null }

/**
 * The person's account with its gym, made on their first request: an idempotent insert, then the row, in one
 * transaction. Two first requests at once (or with the Clerk webhook) make one row: the unique clerk_user_id makes the
 * second insert wait for the first and do nothing, and its select then sees the committed row.
 */
export async function ensureAccount(clerkUserId: string): Promise<Account> {
  const [, [row]] = await asLogin(clerkUserId, [
    db.insert(accounts).values({ clerkUserId }).onConflictDoNothing({ target: accounts.clerkUserId }),
    db
      .select({ id: accounts.id, gym: { id: gyms.id, slug: gyms.slug, name: gyms.name, rowLine: gyms.rowLine, stations: gyms.stations } })
      .from(accounts)
      .leftJoin(gyms, eq(gyms.id, accounts.gymId))
      .where(eq(accounts.clerkUserId, clerkUserId)),
  ])
  return row
}

/** A server page's account, gym or not (Where do you train?); signed out goes to sign-in. Once per request. */
export const signedInAccount = cache(async (): Promise<Account> => {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return ensureAccount(userId)
})

/** An app page's account: one without a selected gym goes to Where do you train? first (spec 4.4: a gym decides every
 *  workout, no skip). */
export const pageAccount = cache(async (): Promise<Account & { gym: AccountGym }> => {
  const account = await signedInAccount()
  if (!account.gym) redirect('/welcome')
  return { ...account, gym: account.gym }
})
