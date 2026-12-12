// One account per person (Spec update 5, tenet 24, §7 "One data layer"): every route and page resolves the signed-in
// Clerk user to their account first, then reads and writes only through functions that take that account's id.
import { auth, clerkClient } from '@clerk/nextjs/server'
import { isClerkAPIResponseError } from '@clerk/nextjs/errors'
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
 * Null when the login's Clerk user is gone: a session token outlives its deleted user by up to a minute, and a request
 * in that minute must not make the account again (Gate 6, measured: Clerk's sign-out after a delete posts a server
 * action that re-rendered Settings and made a new account). Only a newly made account costs the Clerk call.
 */
export async function ensureAccount(clerkUserId: string): Promise<Account | null> {
  const [made, [row]] = await asLogin(clerkUserId, [
    db.insert(accounts).values({ clerkUserId }).onConflictDoNothing({ target: accounts.clerkUserId }).returning({ id: accounts.id }),
    db
      .select({ id: accounts.id, gym: { id: gyms.id, slug: gyms.slug, name: gyms.name, rowLine: gyms.rowLine, stations: gyms.stations } })
      .from(accounts)
      .leftJoin(gyms, eq(gyms.id, accounts.gymId))
      .where(eq(accounts.clerkUserId, clerkUserId)),
  ])
  if (made.length && !(await clerkUserExists(clerkUserId))) {
    await deleteAccount(clerkUserId)
    return null
  }
  return row
}

/** Clerk's answer for a user that does not exist (any more). */
const gone = (e: unknown) => isClerkAPIResponseError(e) && e.status === 404

async function clerkUserExists(clerkUserId: string) {
  try {
    await (await clerkClient()).users.getUser(clerkUserId)
    return true
  } catch (e) {
    if (gone(e)) return false
    throw e
  }
}

/** Deletes the person's Clerk user, their login; one already gone counts as done (tenet 29). */
export async function deleteClerkUser(clerkUserId: string) {
  try {
    await (await clerkClient()).users.deleteUser(clerkUserId)
  } catch (e) {
    if (!gone(e)) throw e
  }
}

/**
 * Deletes the person's account by their login, and with it, by cascade, every row it owns (tenet 29: complete, safe
 * to repeat; an account already gone deletes nothing). By login, not by id: the delete route must not make the
 * account its request resolves, and the Clerk webhook has no signed-in person at all.
 */
export async function deleteAccount(clerkUserId: string) {
  await asLogin(clerkUserId, [db.delete(accounts).where(eq(accounts.clerkUserId, clerkUserId))])
}

/** A server page's account, gym or not (Where do you train?); signed out (or deleted) goes to sign-in. Once per request. */
export const signedInAccount = cache(async (): Promise<Account> => {
  const { userId } = await auth()
  const account = userId && (await ensureAccount(userId))
  if (!account) redirect('/sign-in')
  return account
})

/** An app page's account: one without a selected gym goes to Where do you train? first (spec 4.4: a gym decides every
 *  workout, no skip). */
export const pageAccount = cache(async (): Promise<Account & { gym: AccountGym }> => {
  const account = await signedInAccount()
  if (!account.gym) redirect('/welcome')
  return { ...account, gym: account.gym }
})
