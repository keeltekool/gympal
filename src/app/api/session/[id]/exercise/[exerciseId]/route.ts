import { badRequest, body, isId, json, noGym, notFound, requireSignedIn } from '@/lib/api'
import { changeExercise } from '@/lib/sessions'

/** Tick `{ completed }` or swap `{ swapTo: "<exercise name>" }` (one the selected gym can do) one exercise of the
 *  running session. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; exerciseId: string }> }) {
  const account = await requireSignedIn()
  if (account instanceof Response) return account
  const { id, exerciseId } = await params
  if (!isId(id) || !isId(exerciseId)) return notFound()
  const b = await body(req)
  const change = typeof b?.completed === 'boolean' ? { completed: b.completed }
    : typeof b?.swapTo === 'string' ? { swapTo: b.swapTo } : null
  if (!change) return badRequest('send { completed } or { swapTo }')
  if ('swapTo' in change && !account.gym) return noGym() // a tick needs no gym
  const result = await changeExercise(account.id, id, exerciseId, change, account.gym?.stations ?? [])
  if (result === 'invalid') return badRequest('not a swap for this exercise')
  return result ? json(result) : notFound()
}
