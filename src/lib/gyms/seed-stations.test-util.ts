// Tests only: a gym's stations as migration 0008 seeds them, so unit tests check the pickers against the real gyms.
// Other gym holds Keila Vesiveski's (stations.test.ts proves 0008 copies them), so it is not a case of its own.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Station } from './stations.ts'

export const SEED = readFileSync(join(import.meta.dirname, '../../../drizzle/migrations/0008_gyms.sql'), 'utf8')

/** The last ARRAY of the gym's INSERT in 0008. */
export function seededStations(slug: string): Station[] {
  const insert = SEED.split('INSERT INTO gyms').find((s) => s.includes(`$t$${slug}$t$`))
  assert.ok(insert, `0008 seeds ${slug}`)
  const arrays = [...insert.matchAll(/ARRAY\[([^\]]*)\]::text\[\]/g)]
  return arrays.at(-1)![1].split(',').map((s) => s.trim().replace(/^\$t\$|\$t\$$/g, '')) as Station[]
}

/** The two clubs, as seeded. */
export const REAL_GYMS: [string, Station[]][] = [
  ['Keila Vesiveski', seededStations('keila-vesiveski')],
  ['Keila Keskus', seededStations('keila-keskus')],
]
/** A gym with dumbbells only: places, slots and the cardio it cannot fill. */
export const DUMBBELLS: Station[] = ['dumbbells']
/** Every station set the pickers are tested over. */
export const GYM_SETS: [string, Station[]][] = [...REAL_GYMS, ['dumbbells only', DUMBBELLS]]
