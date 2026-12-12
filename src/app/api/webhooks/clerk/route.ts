import { verifyWebhook } from '@clerk/nextjs/webhooks'
import type { NextRequest } from 'next/server'
import { deleteAccount } from '@/lib/account'

/**
 * Clerk's signed events (spec §7, §8). `user.deleted`: a Clerk user deleted anywhere (the dashboard, or the delete
 * route's own last step) loses their account and every row it owns. Public in the proxy (every /api route answers for
 * itself); the signature (CLERK_WEBHOOK_SIGNING_SECRET) is the only way in.
 */
export async function POST(req: NextRequest) {
  let event
  try {
    event = await verifyWebhook(req)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }
  if (event.type === 'user.deleted' && event.data.id) await deleteAccount(event.data.id)
  return new Response(null, { status: 204 })
}
