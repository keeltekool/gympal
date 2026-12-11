import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { ensureAccount, type Account } from './account'

export const json = NextResponse.json
export const notFound = () => json({ error: 'Not found' }, { status: 404 })
export const badRequest = (error: string) => json({ error }, { status: 400 })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** An id from the URL or body: anything that is not a uuid is simply not found. */
export const isId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

/** The signed-in person's account (made on their first request), or a 401 response to return. The proxy leaves API
 *  routes to answer for themselves; this keeps every route honest. */
export async function requireAccount(): Promise<Account | NextResponse> {
  const { userId } = await auth()
  return userId ? ensureAccount(userId) : json({ error: 'Unauthorized' }, { status: 401 })
}

/** The request's JSON body, or null when it is not JSON. */
export async function body(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json()
    return b && typeof b === 'object' ? b : null
  } catch {
    return null
  }
}
