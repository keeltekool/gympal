import { badRequest, body, isId, json, notFound, requireUser } from '@/lib/api'
import { deleteFromVault, listVault, saveToVault, writeRoutine } from '@/lib/vault'

/** The user's Vault, newest first (A1.5, Vault list). */
export async function GET() {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  return json(await listVault(userId))
}

/**
 * Build a routine `{ custom: true, name, exercises: [{ name } | { name, minutes }], origin?: 'automatic' }` (any other or
 * no origin is manual), or Save to Vault `{ name, duration, exercises: [{ name, sets, reps } | { name, minutes }] }`,
 * stored as automatic; returns the workout (A1.8, U3.5).
 */
export async function POST(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const b = (await body(req)) ?? {}
  if (b.custom === true) {
    const built = await writeRoutine(userId, b)
    return built ? json(built) : badRequest('a name of 1 to 80, 1 to 20 catalog exercises each once, cardio in 5-minute steps, at most 180 minutes')
  }
  const saved = await saveToVault(userId, b)
  return saved ? json(saved) : badRequest('a name, a length of 5 to 180 and at least one catalog exercise')
}

/** Edit from the builder `{ id, name, exercises }` (an `origin` is ignored: the row keeps its list); 404 when the workout is not the user's. */
export async function PUT(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const b = (await body(req)) ?? {}
  if (!isId(b.id)) return notFound()
  const edited = await writeRoutine(userId, b, b.id)
  if (edited === undefined) return notFound()
  return edited ? json(edited) : badRequest('a name of 1 to 80, 1 to 20 catalog exercises each once, cardio in 5-minute steps, at most 180 minutes')
}

/** Delete `{ id }`: only the signed-in user's own row. */
export async function DELETE(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const id = (await body(req))?.id
  if (!isId(id)) return notFound()
  await deleteFromVault(userId, id)
  return json({ ok: true })
}
