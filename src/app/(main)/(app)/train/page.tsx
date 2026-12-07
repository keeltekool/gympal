import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { TrainScreen } from '@/components/train/TrainScreen'
import { getRunning } from '@/lib/sessions'
import { getSettings } from '@/lib/settings'
import { getDefaultWorkout } from '@/lib/vault'
import { trainSummary } from '@/lib/visits'

export const metadata = { title: 'Train · GymPal 24/7' }

/** Read on the server: no loading state, and a running session (any device) opens Session instead. */
export default async function TrainPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  if (await getRunning(userId)) redirect('/workout')
  const [summary, settings, def] = await Promise.all([trainSummary(userId), getSettings(userId), getDefaultWorkout(userId)])
  const custom = def && { id: def.id, name: def.name, minutes: def.minutes } // Custom's line and START (A1.4.5)
  return <TrainScreen {...summary} defaultMinutes={settings.defaultDuration} custom={custom} />
}
