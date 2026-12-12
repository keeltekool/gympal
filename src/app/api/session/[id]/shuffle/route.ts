import { isId, json, noGym, notFound, requireSignedIn } from '@/lib/api'
import { shuffleSession } from '@/lib/sessions'

/** A new set of exercises for the running session, from the selected gym's stations; ticks reset. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const account = await requireSignedIn()
  if (account instanceof Response) return account
  if (!account.gym) return noGym()
  const { id } = await params
  const exercises = isId(id) ? await shuffleSession(account.id, id, account.gym.stations) : null
  return exercises ? json(exercises) : notFound()
}
