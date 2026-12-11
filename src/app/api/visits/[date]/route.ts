import { badRequest, json, requireAccount } from '@/lib/api'
import { isPastDay } from '@/lib/time'
import { addVisit, dayDetail, removeVisit } from '@/lib/visits'

type Params = { params: Promise<{ date: string }> }

/** The signed-in user and a real day up to today in Tallinn, or the response to return. */
async function userAndDay({ params }: Params): Promise<[string, string] | Response> {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  const { date } = await params
  if (!isPastDay(date)) return badRequest('date must be a day up to today, YYYY-MM-DD')
  return [accountId, date]
}

/** The day's detail: `{ date, visit, minutes, source, sessions }`. */
export async function GET(_req: Request, ctx: Params) {
  const r = await userAndDay(ctx)
  return Array.isArray(r) ? json(await dayDetail(...r)) : r
}

/** Adds a visit by hand (45 min); 409 when the day already has one. */
export async function POST(_req: Request, ctx: Params) {
  const r = await userAndDay(ctx)
  if (!Array.isArray(r)) return r
  return (await addVisit(...r)) ? json({ ok: true }) : json({ error: 'The day already has a visit' }, { status: 409 })
}

/** Removes the day's visit: every session that day. */
export async function DELETE(_req: Request, ctx: Params) {
  const r = await userAndDay(ctx)
  if (!Array.isArray(r)) return r
  await removeVisit(...r)
  return json({ ok: true })
}
