import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { SettingsScreen } from '@/components/settings/SettingsScreen'
import { getSettings } from '@/lib/settings'

export const metadata = { title: 'Settings · GymPal 24/7' }

/** Read on the server, so the saved length and membership show at once. `?open=membership` (read by the screen)
 *  opens the membership sheet; a valued parameter, as a bare `?membership` never arrives on Vercel. */
export default async function SettingsPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  const [settings, user] = await Promise.all([getSettings(userId), currentUser()])
  return <SettingsScreen settings={settings} email={user?.primaryEmailAddress?.emailAddress ?? null} />
}
