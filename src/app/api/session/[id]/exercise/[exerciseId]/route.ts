import { badRequest, body, isId, json, notFound, requireAccount } from '@/lib/api'
import { changeExercise } from '@/lib/sessions'

/** Tick `{ completed }` or swap `{ swapTo: "<exercise name>" }` one exercise of the running session. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; exerciseId: string }> }) {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  const { id, exerciseId } = await params
  if (!isId(id) || !isId(exerciseId)) return notFound()
  const b = await body(req)
  const change = typeof b?.completed === 'boolean' ? { completed: b.completed }
    : typeof b?.swapTo === 'string' ? { swapTo: b.swapTo } : null
  if (!change) return badRequest('send { completed } or { swapTo }')
  const result = await changeExercise(accountId, id, exerciseId, change)
  if (result === 'invalid') return badRequest('not a swap for this exercise')
  return result ? json(result) : notFound()
}
