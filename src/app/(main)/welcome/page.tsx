import { redirect } from 'next/navigation'
import { WelcomeScreen } from '@/components/gyms/WelcomeScreen'
import { signedInAccount } from '@/lib/account'
import { listGyms } from '@/lib/gyms/gyms'

export const metadata = { title: 'Where do you train? · GymPal 24/7' }

/**
 * Where do you train? (spec 4.4): after a first sign-in, and whenever the account has no gym (every app page sends
 * here). Outside the app's layout, so it has no navigation: nothing else opens before a gym is chosen. An account with
 * a gym goes to Train.
 */
export default async function WelcomePage() {
  const [account, gyms] = await Promise.all([signedInAccount(), listGyms()])
  if (account.gymId) redirect('/train')
  return <WelcomeScreen gyms={gyms} />
}
