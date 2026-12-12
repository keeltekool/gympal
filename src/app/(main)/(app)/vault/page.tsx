import { VaultScreen } from '@/components/vault/VaultScreen'
import { readVault } from '@/lib/vault'
import { pageAccount } from '@/lib/account'

export const metadata = { title: 'Vault · GymPal 24/7' }

/** Read on the server, so the Vault shows at once. `?open=new` (read by the screen) opens the builder. */
export default async function VaultPage() {
  const account = await pageAccount()
  const { workouts, sets } = await readVault(account.id)
  return <VaultScreen workouts={workouts} defaultSets={sets} stations={account.gym.stations} />
}
