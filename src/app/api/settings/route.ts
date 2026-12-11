import { badRequest, body, isId, json, notFound, requireAccount } from '@/lib/api'
import { isDuration } from '@/lib/durations'
import { getSettings, saveSettings } from '@/lib/settings'
import { isMonths, isPriceCents } from '@/lib/membership'
import { isSets } from '@/lib/routine'
import { isDay } from '@/lib/time'
import { isMine } from '@/lib/vault'

/** Default length, sets per exercise, the default workout and the membership. */
export async function GET() {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  return json(await getSettings(accountId))
}

const KINDS = ['defaultDuration', 'defaultSets', 'defaultVaultId', 'membershipStart'] as const

/**
 * One kind of change per request (spec 4.10, A1.8): `{ defaultDuration }`, `{ defaultSets }`, `{ defaultVaultId }`
 * (404 when that workout is not the account's) or `{ membershipStart, membershipMonths, membershipPriceCents }`.
 */
export async function PUT(req: Request) {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  const b = (await body(req)) ?? {}
  const kinds = KINDS.filter((k) => k in b)
  if (kinds.length !== 1) return badRequest('send one of defaultDuration, defaultSets, defaultVaultId or the membership')
  switch (kinds[0]) {
    case 'defaultDuration': {
      const minutes = b.defaultDuration
      return isDuration(minutes) ? json(await saveSettings(accountId, { defaultDuration: minutes })) : badRequest('defaultDuration must be 30, 45 or 60')
    }
    case 'defaultSets': {
      const sets = b.defaultSets
      return isSets(sets) ? json(await saveSettings(accountId, { defaultSets: sets })) : badRequest('defaultSets must be 1, 2 or 3')
    }
    case 'defaultVaultId': {
      const id = b.defaultVaultId
      if (!isId(id)) return badRequest('defaultVaultId must be a workout id')
      if (!(await isMine(accountId, id))) return notFound()
      return json(await saveSettings(accountId, { defaultVaultId: id }))
    }
  }
  const start = b.membershipStart
  const months = b.membershipMonths
  const price = b.membershipPriceCents ?? null
  if (typeof start !== 'string' || !isDay(start)) return badRequest('membershipStart must be YYYY-MM-DD')
  if (!isMonths(months)) return badRequest('membershipMonths must be 1 to 24')
  if (price !== null && !isPriceCents(price)) return badRequest('membershipPriceCents must be empty or 0 to 999999')
  return json(await saveSettings(accountId, { membershipStart: start, membershipMonths: months, membershipPriceCents: price }))
}
