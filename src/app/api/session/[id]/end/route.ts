import { isId, json, notFound, requireUser } from '@/lib/api'
import { endSession } from '@/lib/sessions'

/** End: `{ saved: true, seconds }`, or `{ saved: false }` when it ran under 5 minutes (deleted). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const { id } = await params
  const result = isId(id) ? await endSession(userId, id) : null
  return result ? json(result) : notFound()
}
