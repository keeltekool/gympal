import { currentUser } from '@clerk/nextjs/server'
import { SettingsScreen } from '@/components/settings/SettingsScreen'
import { getSettings } from '@/lib/settings'
import { pageAccount } from '@/lib/account'

export const metadata = { title: 'Settings · GymPal 24/7' }

/** Read on the server, so the saved length, membership and gym show at once. `?open=membership` (read by the screen)
 *  opens the membership sheet; a valued parameter, as a bare `?membership` never arrives on Vercel. */
export default async function SettingsPage() {
  // pageAccount is read once per request (React cache); Clerk's read runs beside the account's
  const [account, settings, user] = await Promise.all([pageAccount(), pageAccount().then((a) => getSettings(a.id)), currentUser()])
  return <SettingsScreen settings={settings} gym={account.gym} email={user?.primaryEmailAddress?.emailAddress ?? null} userId={user?.id ?? ''} />
}
