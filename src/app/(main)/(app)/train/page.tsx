import { redirect } from 'next/navigation'
import { TrainScreen } from '@/components/train/TrainScreen'
import { focusesAt } from '@/lib/focus'
import { getRunning, lastStart } from '@/lib/sessions'
import { getDefaultWorkout } from '@/lib/vault'
import { trainSummary } from '@/lib/visits'
import { pageAccount } from '@/lib/account'

export const metadata = { title: 'Train · GymPal 24/7' }

/** Read on the server: no loading state, and a running session (any device) opens Session instead. */
export default async function TrainPage() {
  const { id: accountId, gym } = await pageAccount()
  if (await getRunning(accountId)) redirect('/workout')
  const [summary, start, def] = await Promise.all([trainSummary(accountId), lastStart(accountId), getDefaultWorkout(accountId)])
  const custom = def && { id: def.id, name: def.name, minutes: def.minutes } // Custom's line and START (A1.4.5)
  return <TrainScreen {...summary} start={start} focuses={focusesAt(gym.stations)} custom={custom} />
}
