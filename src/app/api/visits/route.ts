import { badRequest, json, requireUser } from '@/lib/api'
import { monthVisitDays } from '@/lib/visits'

/** A month's visit days: `?month=YYYY-MM` → `{ month, visits, days }` (spec 4.5). */
export async function GET(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const month = new URL(req.url).searchParams.get('month') ?? ''
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) return badRequest('month must be YYYY-MM')
  const days = await monthVisitDays(userId, month)
  return json({ month, visits: days.length, days })
}
