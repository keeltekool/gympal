import { json, requireAccount } from '@/lib/api'
import { listGyms } from '@/lib/gyms/gyms'
import { getSettings } from '@/lib/settings'

/** Every gym (list fields) and which one the account has selected (spec §8). */
export async function GET() {
  const accountId = await requireAccount()
  if (typeof accountId !== 'string') return accountId
  const [gyms, settings] = await Promise.all([listGyms(), getSettings(accountId)])
  return json({ gyms, selected: settings.gymId })
}
