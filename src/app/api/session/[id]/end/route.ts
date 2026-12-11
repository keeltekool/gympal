import { isId, json, notFound, requireAccount } from '@/lib/api'
import { endSession } from '@/lib/sessions'

/** End: `{ saved: true, seconds }`, or `{ saved: false }` when it ran under 5 minutes (deleted). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const accountId = await requireAccount()
  if (typeof accountId !== 'string') return accountId
  const { id } = await params
  const result = isId(id) ? await endSession(accountId, id) : null
  return result ? json(result) : notFound()
}
