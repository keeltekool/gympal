import { badRequest, body, isId, json, notFound, requireUser } from '@/lib/api'
import { isDuration } from '@/lib/durations'
import { getRunning, startSession } from '@/lib/sessions'

/** The running session (after closing any left running 3 hours), or null. */
export async function GET() {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  return json(await getRunning(userId))
}

/** Start: `{ minutes: 30 | 45 | 60 }` or `{ vaultId }`. A running session is returned instead of a second one. */
export async function POST(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const b = await body(req)
  if (b && isId(b.vaultId)) {
    const session = await startSession(userId, { vaultId: b.vaultId })
    return session ? json(session) : notFound()
  }
  const minutes = b?.minutes
  if (!isDuration(minutes)) return badRequest('minutes must be 30, 45 or 60')
  return json(await startSession(userId, { minutes }))
}
