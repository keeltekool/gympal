import { currentUser } from '@clerk/nextjs/server'
import { SettingsScreen } from '@/components/settings/SettingsScreen'
import { getSettings } from '@/lib/settings'
import { pageAccount } from '@/lib/account'
import { listGyms } from '@/lib/gyms/gyms'

export const metadata = { title: 'Settings · GymPal 24/7' }

/** Read on the server, so the saved length, membership and gym show at once. `?open=membership` (read by the screen)
 *  opens the membership sheet; a valued parameter, as a bare `?membership` never arrives on Vercel. */
export default async function SettingsPage() {
  const account = await pageAccount()
  const [settings, gyms, user] = await Promise.all([getSettings(account.id), listGyms(), currentUser()])
  const gym = gyms.find((g) => g.id === account.gymId)!
  return <SettingsScreen settings={settings} gym={{ name: gym.name, rowLine: gym.rowLine }} email={user?.primaryEmailAddress?.emailAddress ?? null} />
}
