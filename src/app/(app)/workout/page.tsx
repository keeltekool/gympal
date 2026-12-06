import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { SessionScreen } from '@/components/session/SessionScreen'
import { getRunning } from '@/lib/sessions'

export const metadata = { title: 'Session · GymPal 24/7' }

/** The running session, read on the server on every open, so a reopened app shows it as it is. None → Train. */
export default async function WorkoutPage() {
  const { userId } = await auth()
  const session = userId ? await getRunning(userId) : null
  if (!session) redirect('/train')
  return <SessionScreen key={session.id} initial={session} />
}
