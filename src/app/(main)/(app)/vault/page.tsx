import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { VaultScreen } from '@/components/vault/VaultScreen'
import { listVault } from '@/lib/vault'

export const metadata = { title: 'Vault · GymPal 24/7' }

/** Read on the server, so the saved workouts show at once. */
export default async function VaultPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return <VaultScreen workouts={await listVault(userId)} />
}
