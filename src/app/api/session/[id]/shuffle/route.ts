import { isId, json, notFound, requireUser } from '@/lib/api'
import { shuffleSession } from '@/lib/sessions'

/** A new set of exercises for the running session; ticks reset. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const { id } = await params
  const exercises = isId(id) ? await shuffleSession(userId, id) : null
  return exercises ? json(exercises) : notFound()
}
