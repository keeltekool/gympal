import { badRequest, body, isId, json, notFound, requireUser } from '@/lib/api'
import { isDuration } from '@/lib/durations'
import { getSettings, saveSettings } from '@/lib/settings'
import { isMonths, isPriceCents } from '@/lib/membership'
import { isSets } from '@/lib/routine'
import { isDay } from '@/lib/time'
import { isMine } from '@/lib/vault'

/** Default length, sets per exercise, the default workout and the membership. */
export async function GET() {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  return json(await getSettings(userId))
}

const KINDS = ['defaultDuration', 'defaultSets', 'defaultVaultId', 'membershipStart'] as const

/**
 * One kind of change per request (spec 4.10, A1.8): `{ defaultDuration }`, `{ defaultSets }`, `{ defaultVaultId }`
 * (404 when that workout is not the user's) or `{ membershipStart, membershipMonths, membershipPriceCents }`.
 */
export async function PUT(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const b = (await body(req)) ?? {}
  const kinds = KINDS.filter((k) => k in b)
  if (kinds.length !== 1) return badRequest('send one of defaultDuration, defaultSets, defaultVaultId or the membership')
  switch (kinds[0]) {
    case 'defaultDuration': {
      const minutes = b.defaultDuration
      return isDuration(minutes) ? json(await saveSettings(userId, { defaultDuration: minutes })) : badRequest('defaultDuration must be 30, 45 or 60')
    }
    case 'defaultSets': {
      const sets = b.defaultSets
      return isSets(sets) ? json(await saveSettings(userId, { defaultSets: sets })) : badRequest('defaultSets must be 1, 2 or 3')
    }
    case 'defaultVaultId': {
      const id = b.defaultVaultId
      if (!isId(id)) return badRequest('defaultVaultId must be a workout id')
      if (!(await isMine(userId, id))) return notFound()
      return json(await saveSettings(userId, { defaultVaultId: id }))
    }
  }
  const start = b.membershipStart
  const months = b.membershipMonths
  const price = b.membershipPriceCents ?? null
  if (typeof start !== 'string' || !isDay(start)) return badRequest('membershipStart must be YYYY-MM-DD')
  if (!isMonths(months)) return badRequest('membershipMonths must be 1 to 24')
  if (price !== null && !isPriceCents(price)) return badRequest('membershipPriceCents must be empty or 0 to 999999')
  return json(await saveSettings(userId, { membershipStart: start, membershipMonths: months, membershipPriceCents: price }))
}
