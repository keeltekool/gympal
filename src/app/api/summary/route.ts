import { json, requireAccount } from '@/lib/api'
import { getSummary } from '@/lib/visits'

/** The Summary numbers (spec 4.7, §5). */
export async function GET() {
  const accountId = await requireAccount()
  if (typeof accountId !== 'string') return accountId
  return json(await getSummary(accountId))
}
