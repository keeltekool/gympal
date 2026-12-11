import { json, requireAccount } from '@/lib/api'
import { getSummary } from '@/lib/visits'

/** The Summary numbers (spec 4.7, §5). */
export async function GET() {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  return json(await getSummary(accountId))
}
