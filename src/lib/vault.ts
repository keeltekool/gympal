// The Vault (spec 4.9, A1.4.3, A1.5): workouts saved from a session and routines built by hand. Every statement
// filters on the account and runs as it (row-level security, src/db). What a row stores came from a phone, so it is
// read through the catalog: only an exercise's name, a cardio row's minutes and a saved row's sets × reps are taken,
// each checked against its range.
import { and, desc, eq, sql } from 'drizzle-orm'
import { asAccount, db, lockAccount, oneAs } from '@/db'
import { accounts, vaultWorkouts as v } from '@/db/schema'
import { getExerciseByName, isCardio } from './exercises'
import {
  CARDIO_DEFAULT, defaultId, isCardioMinutes, isSets, MAX_EXERCISES, MAX_NAME, MAX_ROUTINES, MAX_TOTAL, toRows, totalMinutes,
  type Item, type Row, type Sets,
} from './routine'

/** Which of the Vault's two lists a workout sits in (Spec update 3, U3.5). */
export type Origin = (typeof v.$inferSelect)['origin']
export type VaultWorkout = { id: string; name: string; custom: boolean; origin: Origin; isDefault: boolean; minutes: number; exercises: Row[] }

/** A whole number from 1 to max, or undefined. */
const whole = (n: unknown, max: number) => (Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max ? (n as number) : undefined)

/**
 * A stored exercise list as the app uses it: catalog exercises only; cardio by its minutes (10 when they are not a
 * step); strength in a built routine (`sets` given) at Settings' sets × 12, in a saved workout (`sets` null) at its own
 * sane sets × reps (3 × 12 when not).
 */
function readRows(stored: unknown, sets: Sets | null): Row[] {
  if (!Array.isArray(stored)) return []
  return stored.slice(0, MAX_EXERCISES).flatMap((x): Row[] => {
    const { name, sets: s, reps, minutes } = (x ?? {}) as Record<string, unknown>
    const ex = typeof name === 'string' ? getExerciseByName(name) : undefined
    if (!ex) return []
    if (isCardio(ex)) return [{ name: ex.name, minutes: isCardioMinutes(minutes) ? minutes : CARDIO_DEFAULT }]
    return sets ? toRows([{ name: ex.name }], sets) : [{ name: ex.name, sets: whole(s, 10) ?? 3, reps: whole(reps, 50) ?? 12 }]
  })
}

const mine = (accountId: string, id: string) => and(eq(v.id, id), eq(v.accountId, accountId))
/** Under the cap, read behind the lock so two saves at once cannot pass it. */
/** The saved workout, or 'full' when the cap refused it, or null. */
const atCap = (found: VaultWorkout | undefined, rows: unknown[]) => found ?? (rows.length >= MAX_ROUTINES ? 'full' as const : null)
const roomFor = (accountId: string) => sql`(SELECT count(*) FROM ${v} WHERE ${v.accountId} = ${accountId}) < ${MAX_ROUTINES}`
// Newest first; the id breaks a tie, so "the oldest" is always the same row
const workoutsOf = (accountId: string) => db.select().from(v).where(eq(v.accountId, accountId)).orderBy(desc(v.createdAt), desc(v.id))
const settingsOf = (accountId: string) =>
  db.select({ sets: accounts.defaultSets, vaultId: accounts.defaultVaultId }).from(accounts).where(eq(accounts.id, accountId))
type SettingsRow = Awaited<ReturnType<typeof settingsOf>>[number] | undefined

const setsOf = (st: SettingsRow): Sets => (isSets(st?.sets) ? st.sets : 3)

/** The Vault as shown: rows read through the catalog, a built routine's total computed, the default marked. */
function toList(rows: (typeof v.$inferSelect)[], st: SettingsRow): VaultWorkout[] {
  const sets = setsOf(st)
  const def = defaultId(rows.map((r) => r.id), st?.vaultId ?? null)
  return rows.map((row) => {
    const exercises = readRows(row.exercises, row.custom ? sets : null)
    return { id: row.id, name: row.name, custom: row.custom, origin: row.origin, isDefault: row.id === def, minutes: row.custom ? totalMinutes(exercises) : row.duration, exercises }
  })
}

/** The user's Vault, newest first, and the Sets per exercise it was read with: one round trip. */
export async function readVault(accountId: string): Promise<{ workouts: VaultWorkout[]; sets: Sets }> {
  const [rows, [st]] = await asAccount(accountId, [workoutsOf(accountId), settingsOf(accountId)])
  return { workouts: toList(rows, st), sets: setsOf(st) }
}

/** The user's Vault, newest first. */
export const listVault = async (accountId: string) => (await readVault(accountId)).workouts

/** One of the account's workouts as shown; undefined when it is not theirs. */
export async function getVaultWorkout(accountId: string, id: string): Promise<VaultWorkout | undefined> {
  return (await listVault(accountId)).find((w) => w.id === id)
}

/** Whether the workout is the account's (MAKE DEFAULT on a workout deleted elsewhere, or someone else's, is not found). */
export const isMine = async (accountId: string, id: string) => (await oneAs(accountId, db.select({ id: v.id }).from(v).where(mine(accountId, id)))).length > 0

/** The workout Custom on Train starts (A1.5, "Default workout"); null for an empty Vault. */
export async function getDefaultWorkout(accountId: string): Promise<VaultWorkout | null> {
  return (await listVault(accountId)).find((w) => w.isDefault) ?? null
}

/**
 * A routine from the builder: `{ name, exercises: [{ name } | { name, minutes }] }`. Null when a limit of A1.5 breaks:
 * a name of 1 to 80, 1 to 20 catalog exercises each once, cardio with a minutes step, strength without minutes, a
 * total of at most 180 at the account's sets. Returns what to store (names and cardio minutes: its sets follow Settings).
 */
function routineInput(input: Record<string, unknown>, sets: Sets) {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const list = input.exercises
  if (!name || name.length > MAX_NAME || !Array.isArray(list) || list.length < 1 || list.length > MAX_EXERCISES) return null
  const items: Item[] = []
  for (const x of list) {
    const { name: n, minutes } = (x ?? {}) as Record<string, unknown>
    const ex = typeof n === 'string' ? getExerciseByName(n) : undefined
    if (!ex || items.some((i) => i.name === ex.name)) return null
    if (isCardio(ex) ? !isCardioMinutes(minutes) : minutes !== undefined) return null
    items.push(isCardio(ex) ? { name: ex.name, minutes: minutes as number } : { name: ex.name })
  }
  const total = totalMinutes(toRows(items, sets))
  return total > MAX_TOTAL ? null : { name, items, total, stored: JSON.stringify(items) }
}

/**
 * Builds a routine (no `id`) or replaces a workout's name and list from the builder (`id`; it becomes a built routine,
 * A1.5 "Editing"). Null for input that breaks a limit, undefined when the id is not the account's (deleted on another
 * device, or someone else's). A new routine's list is `origin: 'automatic'` (Create automatically) or else manual; an
 * edit never changes it (U3.5). Building a routine the Vault already holds with that name, list and origin returns that
 * one (SAVE again after a lost reply; finish review R4); behind the per-account lock, as Save to Vault. Two round trips: the
 * limit depends on the account's sets.
 */
export async function writeRoutine(accountId: string, input: Record<string, unknown>, id?: string): Promise<VaultWorkout | 'full' | null | undefined> {
  const [st] = await oneAs(accountId, settingsOf(accountId))
  const routine = routineInput(input, setsOf(st))
  if (!routine) return null
  const { name, items, total, stored } = routine
  const origin: Origin = input.origin === 'automatic' ? 'automatic' : 'manual'
  const values = { name, duration: total, exercises: sql`${stored}::json`, custom: true }
  const twin = and(eq(v.accountId, accountId), eq(v.name, name), eq(v.custom, true), eq(v.origin, origin), sql`${v.exercises}::jsonb = ${stored}::jsonb`)
  const [, , rows, [after]] = await asAccount(accountId, [
    lockAccount(accountId),
    id
      ? db.update(v).set(values).where(mine(accountId, id))
      : db.execute(sql`INSERT INTO ${v} (account_id, name, duration, exercises, custom, origin)
          SELECT ${accountId}, ${name}, ${total}, ${stored}::json, true, ${origin} WHERE NOT EXISTS (SELECT 1 FROM ${v} WHERE ${twin}) AND ${roomFor(accountId)}`),
    workoutsOf(accountId),
    settingsOf(accountId),
  ])
  // The edited workout, or the newest built one with this name, list and origin (the one just added, or its twin)
  const want = JSON.stringify(toRows(items, setsOf(after)))
  const same = (w: VaultWorkout) => w.custom && w.origin === origin && w.name === name && JSON.stringify(w.exercises) === want
  const list = toList(rows, after)
  return id ? list.find((w) => w.id === id) : atCap(list.find(same), rows)
}

/**
 * Save to Vault (A1.5): what the session shows, as a fixed workout: a name, a length of 5 to 180 and at least one
 * catalog exercise. Null when the input is not that. A workout of that name that would start with exactly these rows
 * and length is returned instead of a new one (a retry after a lost reply, a second device, a routine saved from its
 * own session); the insert re-checks the same snapshot behind the per-account lock, so two saves at once add one row.
 */
export async function saveToVault(accountId: string, input: Record<string, unknown>): Promise<VaultWorkout | 'full' | null> {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const duration = whole(input.duration, MAX_TOTAL)
  const rows = readRows(input.exercises, null)
  if (!name || name.length > MAX_NAME || !duration || !rows.length) return null
  const same = (w: VaultWorkout) => w.name === name && w.minutes === duration && JSON.stringify(w.exercises) === JSON.stringify(rows)
  const existing = (await listVault(accountId)).find(same)
  // A routine's own session counts as saved whatever its length (a 2-minute one too; Gate 2 review m1); a new snapshot is 5 min or more
  if (existing) return existing
  if (duration < 5) return null
  const stored = JSON.stringify(rows)
  const snapshot = and(eq(v.accountId, accountId), eq(v.name, name), eq(v.duration, duration), eq(v.custom, false), sql`${v.exercises}::jsonb = ${stored}::jsonb`)
  const [, , rowsAfter, [st]] = await asAccount(accountId, [
    lockAccount(accountId),
    // Made by the app, so it sits under Automatic (U3.5)
    db.execute(sql`INSERT INTO ${v} (account_id, name, duration, exercises, origin)
      SELECT ${accountId}, ${name}, ${duration}, ${stored}::json, 'automatic' WHERE NOT EXISTS (SELECT 1 FROM ${v} WHERE ${snapshot}) AND ${roomFor(accountId)}`),
    workoutsOf(accountId),
    settingsOf(accountId),
  ])
  return atCap(toList(rowsAfter, st).find(same), rowsAfter)
}

/** Deletes one of the account's saved workouts; another user's id changes nothing (spec §9, finding C7). */
export async function deleteFromVault(accountId: string, id: string) {
  await oneAs(accountId, db.delete(v).where(mine(accountId, id)))
}
