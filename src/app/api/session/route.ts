import { badRequest, body, isId, json, noGym, notFound, requireAccount, requireSignedIn } from '@/lib/api'
import { isDuration } from '@/lib/durations'
import { focusesAt, isFocus } from '@/lib/focus'
import { getRunning, startSession } from '@/lib/sessions'

/** The running session (after closing any left running 3 hours), or null. */
export async function GET() {
  const accountId = await requireAccount()
  if (typeof accountId !== 'string') return accountId
  return json(await getRunning(accountId))
}

/** Start: `{ minutes: 30 | 45 | 60, focus }` (drawn from the selected gym's stations; Kettlebell only where it has
 *  kettlebells) or `{ vaultId }` (as saved). A running session is returned instead of a second one. */
export async function POST(req: Request) {
  const account = await requireSignedIn()
  if (account instanceof Response) return account
  const b = await body(req)
  if (b && isId(b.vaultId)) {
    const session = await startSession(account.id, { vaultId: b.vaultId })
    return session ? json(session) : notFound()
  }
  const minutes = b?.minutes
  if (!isDuration(minutes)) return badRequest('minutes must be 30, 45 or 60')
  // A Train still on the build before Spec update 6 (the home-screen app kept in memory) sends no focus: Full body
  const focus = b?.focus ?? 'full-body'
  if (!isFocus(focus)) return badRequest('focus must be full-body, upper, lower or kettlebell')
  if (!account.gym) return noGym()
  if (!focusesAt(account.gym.stations).includes(focus)) return badRequest('this gym has no kettlebells')
  const session = await startSession(account.id, { minutes, focus, stations: account.gym.stations })
  return session ? json(session) : badRequest('this gym has nothing for that workout')
}
