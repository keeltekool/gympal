import { auth, clerkClient, reverificationErrorResponse } from '@clerk/nextjs/server'
import { isClerkAPIResponseError } from '@clerk/nextjs/errors'
import { deleteAccount } from '@/lib/account'
import { badRequest, body, json } from '@/lib/api'

/** A Google sign-in this recent counts as "it's you" (plan Task 2.2, S2: Clerk's reverification UI has no factor for a
 *  Google-only account, so the person signs in again and comes back). */
const FRESH = { level: 'first_factor', afterMinutes: 5 } as const

/**
 * Deletes the signed-in person's account (spec 4.6, §7): their rows (the cascade), then their Clerk user. Every step is
 * safe to repeat, so a delete that stopped halfway finishes when asked again. `{ expectedUserId }` is the account the
 * person asked to delete: a sign-in that came back as another account deletes nothing (ApplyKit finish review R1).
 */
export async function POST(req: Request) {
  const { userId, has } = await auth()
  if (!userId) return json({ error: 'Unauthorized' }, { status: 401 })
  const expected = (await body(req))?.expectedUserId
  if (typeof expected !== 'string') return badRequest('send expectedUserId')
  if (expected !== userId) return json({ error: 'Another account' }, { status: 409 })
  if (!has({ reverification: FRESH })) return reverificationErrorResponse(FRESH)

  await deleteAccount(userId)
  try {
    await (await clerkClient()).users.deleteUser(userId)
  } catch (e) {
    if (!(isClerkAPIResponseError(e) && e.status === 404)) throw e // gone already: done
  }
  // Once more: a request of this person's that made the account again before their Clerk user was gone (ensureAccount
  // refuses only after)
  await deleteAccount(userId)
  return json({ deleted: true })
}
