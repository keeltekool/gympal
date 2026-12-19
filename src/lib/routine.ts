// The time rule and limits of a routine (spec A1.5), shared by the server and the builder. Pure: the unit runner
// imports nothing from the catalog, so the builder and the server share it cheaply.

/** A set with its rest; a generated 30 min is 5 min of cardio and 4 exercises × 3 sets at this rate. */
export const MIN_PER_SET = 2
/** Reps of a built routine's strength exercise. */
export const ROUTINE_REPS = 12
/** A cardio exercise's minutes: 5 to 45 in steps of 5. */
export const CARDIO_MINUTES = [5, 10, 15, 20, 25, 30, 35, 40, 45] as const
/** What a cardio exercise is added at. */
export const CARDIO_DEFAULT = 10
/** Sets per exercise in Settings. */
export const SETS_OPTIONS = [1, 2, 3] as const
export type Sets = (typeof SETS_OPTIONS)[number]
export const MAX_EXERCISES = 20
export const MAX_NAME = 80
/** The forgotten-End rule closes a session after 3 hours at its planned length, so a routine stays under it. */
export const MAX_TOTAL = 180
/** Routines an account may keep (Spec update 5, §5.6: the owner's pick, 50); the API answers 409 past it */
export const MAX_ROUTINES = 50
/** What the builder and Save to Vault say at the cap (spec §5.6) */
export const VAULT_FULL = `You have ${MAX_ROUTINES} routines. Delete one to save another.`

/** One exercise of a workout: strength by sets × reps, cardio by minutes. Never both. */
export type Row = { name: string } & ({ sets: number; reps: number } | { minutes: number })
/** A built routine's exercise as stored and sent by the builder: cardio carries its minutes, strength nothing. */
export type Item = { name: string; minutes?: number }

/** A built routine's rows: strength at Settings' sets × 12 (the builder's total and the server's are one rule). */
export const toRows = (items: Item[], sets: Sets): Row[] =>
  items.map((x) => (x.minutes === undefined ? { name: x.name, sets, reps: ROUTINE_REPS } : { name: x.name, minutes: x.minutes }))

export const isCardioMinutes = (v: unknown): v is number => CARDIO_MINUTES.includes(v as (typeof CARDIO_MINUTES)[number])
export const isSets = (v: unknown): v is Sets => SETS_OPTIONS.includes(v as Sets)

/** Cardio: its minutes. Strength: 2 minutes a set. */
export const rowMinutes = (row: Row) => ('minutes' in row ? row.minutes : row.sets * MIN_PER_SET)
export const totalMinutes = (rows: Row[]) => rows.reduce((sum, row) => sum + rowMinutes(row), 0)
/** What a row shows: `15 min` or `3 × 12`. Any row: the Vault's, a session's (minutes null) or a phone's copy from
 *  before cardio existed (no minutes at all). */
export const rowLabel = (row: { minutes?: number | null; sets?: number | null; reps?: number | null }) =>
  row.minutes ? `${row.minutes} min` : `${row.sets} × ${row.reps}`

/** The default workout (A1.5): the chosen one if it is still in the Vault, else the oldest (the Vault lists newest
 *  first, so the last), else none. */
export function defaultId(newestFirstIds: string[], chosen: string | null): string | null {
  return chosen && newestFirstIds.includes(chosen) ? chosen : (newestFirstIds.at(-1) ?? null)
}

/** The minutes picker's choices (the builder's ValueChip and the system page). */
export const CARDIO_MINUTE_OPTIONS = CARDIO_MINUTES.map((m) => ({ value: m, label: `${m} min` }))
/** The builder's two modes, the Vault list a new routine lands in (spec U4.3). */
export type Mode = 'automatic' | 'manual'
export const MODE_OPTIONS: { value: Mode; label: string }[] = [{ value: 'automatic', label: 'Automatic' }, { value: 'manual', label: 'Manual' }]
