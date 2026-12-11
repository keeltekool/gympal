import { currentUser } from '@clerk/nextjs/server'
import { SettingsScreen } from '@/components/settings/SettingsScreen'
import { getSettings } from '@/lib/settings'
import { pageAccount } from '@/lib/account'

export const metadata = { title: 'Settings · GymPal 24/7' }

/** Read on the server, so the saved length and membership show at once. `?open=membership` (read by the screen)
 *  opens the membership sheet; a valued parameter, as a bare `?membership` never arrives on Vercel. */
export default async function SettingsPage() {
  const [settings, user] = await Promise.all([pageAccount().then(getSettings), currentUser()])
  return <SettingsScreen settings={settings} email={user?.primaryEmailAddress?.emailAddress ?? null} />
}
