import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { VaultScreen } from '@/components/vault/VaultScreen'
import { readVault } from '@/lib/vault'

export const metadata = { title: 'Vault · GymPal 24/7' }

/** Read on the server, so the Vault shows at once. `?open=new` (read by the screen) opens the builder. */
export default async function VaultPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  const { workouts, sets } = await readVault(userId)
  return <VaultScreen workouts={workouts} defaultSets={sets} />
}
