import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { SettingsScreen } from '@/components/settings/SettingsScreen'
import { getSettings } from '@/lib/settings'

export const metadata = { title: 'Settings · GymPal 24/7' }

/** Read on the server, so the saved length and membership show at once. `?open=membership` opens the membership sheet
 *  (a valued parameter: on Vercel a bare `?membership` never reaches searchParams on a client navigation). */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  const [settings, user, params] = await Promise.all([getSettings(userId), currentUser(), searchParams])
  return (
    <SettingsScreen
      settings={settings}
      email={user?.primaryEmailAddress?.emailAddress ?? null}
      openMembership={params.open === 'membership'}
    />
  )
}
