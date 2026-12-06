import { badRequest, body, json, requireUser } from '@/lib/api'
import { isDuration } from '@/lib/durations'
import { getSettings, saveSettings } from '@/lib/settings'
import { isDay } from '@/lib/time'

/** Default length and membership. */
export async function GET() {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  return json(await getSettings(userId))
}

/** `{ defaultDuration }` or `{ membershipStart, membershipMonths, membershipPriceCents }` (spec 4.10); returns the settings. */
export async function PUT(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const b = await body(req)
  if (b && 'defaultDuration' in b) {
    const minutes = b.defaultDuration
    if (!isDuration(minutes)) return badRequest('defaultDuration must be 30, 45 or 60')
    return json(await saveSettings(userId, { defaultDuration: minutes }))
  }
  const start = b?.membershipStart
  const months = b?.membershipMonths
  const price = b?.membershipPriceCents ?? null
  if (typeof start !== 'string' || !isDay(start)) return badRequest('membershipStart must be YYYY-MM-DD')
  if (!Number.isInteger(months) || (months as number) < 1 || (months as number) > 24) return badRequest('membershipMonths must be 1 to 24')
  if (price !== null && !(Number.isInteger(price) && (price as number) >= 0 && (price as number) <= 999_999)) {
    return badRequest('membershipPriceCents must be empty or 0 to 999999')
  }
  return json(await saveSettings(userId, { membershipStart: start, membershipMonths: months as number, membershipPriceCents: price as number | null }))
}
