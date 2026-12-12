import { redirect } from 'next/navigation'
import { SessionScreen } from '@/components/session/SessionScreen'
import { pageAccount } from '@/lib/account'
import { getRunning } from '@/lib/sessions'

export const metadata = { title: 'Session · GymPal 24/7' }

/** The running session, read on the server on every open, so a reopened app shows it as it is. None → Train. */
export default async function WorkoutPage() {
  const account = await pageAccount()
  const session = await getRunning(account.id)
  if (!session) redirect('/train')
  return <SessionScreen key={session.id} initial={session} stations={account.gym.stations} />
}
