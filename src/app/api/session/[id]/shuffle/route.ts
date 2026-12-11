import { isId, json, notFound, requireAccount } from '@/lib/api'
import { shuffleSession } from '@/lib/sessions'

/** A new set of exercises for the running session; ticks reset. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const accountId = await requireAccount()
  if (typeof accountId !== 'string') return accountId
  const { id } = await params
  const exercises = isId(id) ? await shuffleSession(accountId, id) : null
  return exercises ? json(exercises) : notFound()
}
