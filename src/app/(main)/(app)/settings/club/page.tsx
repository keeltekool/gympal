import { redirect } from 'next/navigation'
import { pageAccount } from '@/lib/account'
import { listGyms } from '@/lib/gyms/gyms'

/** The old Your club address (Spec update 3) opens the selected gym's view (Spec update 5, §7). */
export default async function ClubPage() {
  const [account, gyms] = await Promise.all([pageAccount(), listGyms()])
  const gym = gyms.find((g) => g.id === account.gymId)
  redirect(gym ? `/settings/gyms/${gym.slug}` : '/settings/gyms')
}
