import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { SystemScreen } from '@/components/system/SystemScreen'

export const metadata = { title: 'System · GymPal 24/7' }

/** The design system's reference page (DESIGN.md): every piece in every state, signed in, not in the tab bar. */
export default async function SystemPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return <SystemScreen />
}
