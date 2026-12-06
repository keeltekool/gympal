import { json, requireUser } from '@/lib/api'
import { getSummary } from '@/lib/visits'

/** The Summary numbers (spec 4.7, §5). */
export async function GET() {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  return json(await getSummary(userId))
}
