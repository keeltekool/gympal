import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { VaultScreen } from '@/components/vault/VaultScreen'
import { readVault } from '@/lib/vault'

export const metadata = { title: 'Vault · GymPal 24/7' }

/** Read on the server, so the Vault shows at once. `?open=new` opens the builder (Train's BUILD A ROUTINE; a valued
 *  parameter: on Vercel a bare `?new` never reaches searchParams on a client navigation). */
export default async function VaultPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  const [{ workouts, sets }, params] = await Promise.all([readVault(userId), searchParams])
  return <VaultScreen workouts={workouts} defaultSets={sets} openNew={params.open === 'new'} />
}
