import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { ensureAccount, type Account } from './account'

export const json = NextResponse.json
export const notFound = () => json({ error: 'Not found' }, { status: 404 })
export const badRequest = (error: string) => json({ error }, { status: 400 })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** An id from the URL or body: anything that is not a uuid is simply not found. */
export const isId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

/** The signed-in person's account with its gym (made on their first request), or a 401 response to return (signed out,
 *  or a session of a deleted user). The proxy leaves API routes to answer for themselves; this keeps every route honest. */
export async function requireSignedIn(): Promise<Account | NextResponse> {
  const { userId } = await auth()
  return (userId && (await ensureAccount(userId))) || json({ error: 'Unauthorized' }, { status: 401 })
}

/** The signed-in person's account id, or a 401 response to return. */
export async function requireAccount(): Promise<string | NextResponse> {
  const account = await requireSignedIn()
  return account instanceof Response ? account : account.id
}

/** What a route that draws a workout (a timed start, Shuffle, Swap) answers an account without a gym (spec 4.4: a gym
 *  decides every workout; the app's pages send such an account to Where do you train? first). */
export const noGym = () => json({ error: 'Choose a gym first' }, { status: 409 })

/** The request's JSON body, or null when it is not JSON. */
export async function body(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json()
    return b && typeof b === 'object' ? b : null
  } catch {
    return null
  }
}
