import { redirect } from 'next/navigation'
import { pageAccount } from '@/lib/account'

/** The old Your club address (Spec update 3) opens the selected gym's view (Spec update 5, §7). */
export default async function ClubPage() {
  redirect(`/settings/gyms/${(await pageAccount()).gym.slug}`)
}
