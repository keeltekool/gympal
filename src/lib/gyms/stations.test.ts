import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canDo, equipment, NEEDS, STATIONS, type Station } from './stations.ts'

const catalog: { name: string }[] = JSON.parse(readFileSync(join(import.meta.dirname, '../exercise-catalog.json'), 'utf8'))
const seed = readFileSync(join(import.meta.dirname, '../../../drizzle/migrations/0008_gyms.sql'), 'utf8')

/** A gym's stations as migration 0008 seeds them: the last ARRAY of its INSERT. */
function seeded(slug: string): Station[] {
  const insert = seed.split('INSERT INTO gyms').find((s) => s.includes(`$t$${slug}$t$`))
  assert.ok(insert, `0008 seeds ${slug}`)
  const arrays = [...insert.matchAll(/ARRAY\[([^\]]*)\]::text\[\]/g)]
  return arrays.at(-1)![1].split(',').map((s) => s.trim().replace(/^\$t\$|\$t\$$/g, '')) as Station[]
}
const cannot = (stations: Station[]) => catalog.map((x) => x.name).filter((name) => !canDo(stations, name)).sort()

test('every library exercise names its stations, and only library exercises are named', () => {
  assert.deepEqual(Object.keys(NEEDS).sort(), catalog.map((x) => x.name).sort())
  const ids = STATIONS.map((s) => s.id)
  assert.equal(new Set(ids).size, 20)
  for (const [name, needs] of Object.entries(NEEDS)) assert.ok(needs.every((s) => ids.includes(s)), name)
})

test("Keila Vesiveski's seeded stations reproduce what the club page said it lacks (today's NOT_AT_CLUB)", () => {
  assert.deepEqual(cannot(seeded('keila-vesiveski')), ['Dips - Triceps Version', 'Hyperextensions (Back Extensions)', 'Leg Extensions', 'Lying Leg Curls', 'Standing Calf Raises'])
})

test("Keila Keskus lacks what nobody saw there (spec 4.3)", () => {
  assert.deepEqual(cannot(seeded('keila-keskus')), ['Butterfly', 'Dips - Triceps Version', 'Hack Squat', 'Hyperextensions (Back Extensions)', 'Smith Machine Incline Bench Press', 'Smith Machine Squat', 'Standing Calf Raises'])
})

test("Other gym is Medium: 0008 copies Keila Vesiveski's stations into it", () => {
  const other = seed.split('INSERT INTO gyms').find((s) => s.includes("'other', 'generic'"))
  assert.match(other ?? '', /SELECT 'other', 'generic', 'Other gym', stations, \d+ FROM gyms WHERE slug = 'keila-vesiveski'/)
})

test("0008's CHECK allows exactly the code's 20 station ids", () => {
  const check = seed.match(/stations <@ ARRAY\[([^\]]*)\]::text\[\]/)
  assert.ok(check, '0008 checks the stations')
  assert.deepEqual(check[1].split(',').map((s) => s.trim().replace(/^\$t\$|\$t\$$/g, '')), STATIONS.map((s) => s.id))
})

test('canDo: bodyweight needs nothing, a missing station or an unknown name is a no', () => {
  assert.equal(canDo([], 'Pushups'), true)
  assert.equal(canDo(['barbell'], 'Barbell Bench Press - Medium Grip'), false)
  assert.equal(canDo(['barbell', 'bench'], 'Barbell Bench Press - Medium Grip'), true)
  assert.equal(canDo(STATIONS.map((s) => s.id), 'Unknown Exercise'), false)
})

test('equipment: groups in order with the labels it has, and what it lacks', () => {
  const e = equipment(['dumbbells', 'treadmill'])
  assert.deepEqual(e.groups.map((g) => [g.name, g.items]), [['Free weights', ['Dumbbells']], ['Bars and benches', []], ['Machines', []], ['Cardio', ['Treadmill']]])
  assert.equal(e.missing.length, 18)
})
