import { badRequest, body, isId, json, notFound, requireAccount } from '@/lib/api'
import { MAX_ROUTINES } from '@/lib/routine'
import { deleteFromVault, listVault, saveToVault, writeRoutine } from '@/lib/vault'

/** At the routine cap (spec §5.6): the builder shows its line. */
const full = () => json({ error: `at most ${MAX_ROUTINES} routines` }, { status: 409 })

/** The account's Vault, newest first (A1.5, Vault list). */
export async function GET() {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  return json(await listVault(accountId))
}

/**
 * Build a routine `{ custom: true, name, exercises: [{ name } | { name, minutes }], origin?: 'automatic' }` (any other or
 * no origin is manual), or Save to Vault `{ name, duration, exercises: [{ name, sets, reps } | { name, minutes }] }`,
 * stored as automatic; returns the workout (A1.8, U3.5).
 */
export async function POST(req: Request) {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  const b = (await body(req)) ?? {}
  if (b.custom === true) {
    const built = await writeRoutine(accountId, b)
    if (built === 'full') return full()
    return built ? json(built) : badRequest('a name of 1 to 80, 1 to 20 catalog exercises each once, cardio in 5-minute steps, at most 180 minutes')
  }
  const saved = await saveToVault(accountId, b)
  if (saved === 'full') return full()
  return saved ? json(saved) : badRequest('a name, a length of 5 to 180 and at least one catalog exercise')
}

/** Edit from the builder `{ id, name, exercises }` (an `origin` is ignored: the row keeps its list); 404 when the workout is not the account's. */
export async function PUT(req: Request) {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  const b = (await body(req)) ?? {}
  if (!isId(b.id)) return notFound()
  const edited = await writeRoutine(accountId, b, b.id)
  if (edited === undefined) return notFound()
  if (edited === 'full') return full()
  return edited ? json(edited) : badRequest('a name of 1 to 80, 1 to 20 catalog exercises each once, cardio in 5-minute steps, at most 180 minutes')
}

/** Delete `{ id }`: only the account's own row. */
export async function DELETE(req: Request) {
  const account = await requireAccount()
  if (account instanceof Response) return account
  const accountId = account.id
  const id = (await body(req))?.id
  if (!isId(id)) return notFound()
  await deleteFromVault(accountId, id)
  return json({ ok: true })
}
