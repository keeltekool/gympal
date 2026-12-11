// One account per person (Spec update 5, tenet 24, §7 "One data layer"): every route and page resolves the signed-in
// Clerk user to their account first, then reads and writes only through functions that take that account's id.
import { auth } from '@clerk/nextjs/server'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { asLogin, db } from '@/db'
import { accounts } from '@/db/schema'

/**
 * The person's account id, made on their first request: an idempotent insert, then the row, in one transaction. Two first
 * requests at once (or with the Clerk webhook) make one row: the unique clerk_user_id makes the second insert wait for
 * the first and do nothing, and its select then sees the committed row.
 */
export async function ensureAccount(clerkUserId: string): Promise<string> {
  const [, [row]] = await asLogin(clerkUserId, [
    db.insert(accounts).values({ clerkUserId }).onConflictDoNothing({ target: accounts.clerkUserId }),
    db.select({ id: accounts.id }).from(accounts).where(eq(accounts.clerkUserId, clerkUserId)),
  ])
  return row.id
}

/** A server page's account id; signed out goes to sign-in. Once per request, however many components ask. */
export const pageAccount = cache(async (): Promise<string> => {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return ensureAccount(userId)
})
