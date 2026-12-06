import { badRequest, body, isId, json, notFound, requireUser } from '@/lib/api'
import { deleteFromVault, listVault, saveToVault } from '@/lib/vault'

/** The user's saved workouts, newest first. */
export async function GET() {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  return json(await listVault(userId))
}

/** Save to Vault: `{ name, duration, exercises: [{ name, sets, reps }] }`; returns the saved workout. */
export async function POST(req: Request) {
  const userId = await requireUser()
  if (typeof userId !== 'string') return userId
  const saved = await saveToVault(userId, (await body(req)) ?? {})
  return saved ? json(saved) : badRequest('a name, a duration of 30, 45 or 60 and at least one catalog exercise')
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
