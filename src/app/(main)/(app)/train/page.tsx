import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { TrainScreen } from '@/components/train/TrainScreen'
import { getRunning } from '@/lib/sessions'
import { getSettings } from '@/lib/settings'
import { trainSummary } from '@/lib/visits'

export const metadata = { title: 'Train · GymPal 24/7' }

/** Read on the server: no loading state, and a running session (any device) opens Session instead. */
export default async function TrainPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  if (await getRunning(userId)) redirect('/workout')
  const [summary, settings] = await Promise.all([trainSummary(userId), getSettings(userId)])
  return <TrainScreen {...summary} defaultMinutes={settings.defaultDuration} />
}
