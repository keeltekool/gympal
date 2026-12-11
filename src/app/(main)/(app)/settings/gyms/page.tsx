import { GymList } from '@/components/gyms/GymList'
import { pageAccount } from '@/lib/account'
import { listGyms } from '@/lib/gyms/gyms'

export const metadata = { title: 'Gyms · GymPal 24/7' }

/** The gym list (spec 4.2), opened from Settings' gym tile: every gym, the selected one marked; a row opens its view. */
export default async function GymsPage() {
  const [account, gyms] = await Promise.all([pageAccount(), listGyms()])
  return <GymList title="Gyms" back="/settings" gyms={gyms} selected={account.gym.id} href={(slug) => `/settings/gyms/${slug}`} />
}
