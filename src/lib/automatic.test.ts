import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DURATIONS } from './durations.ts'
import { createAutomatic, PLACE_OF, PLACE_ORDER, poolOf, type Place } from './automatic.ts'
import { isCardioMinutes, MAX_EXERCISES, MAX_TOTAL, SETS_OPTIONS, toRows, totalMinutes } from './routine.ts'

// Keila Vesiveski lacks these (gyms/stations.test.ts proves its seeded stations say so); Phase 5 reads the gym's stations
const NOT_AT_CLUB = ['Leg Extensions', 'Lying Leg Curls', 'Standing Calf Raises', 'Hyperextensions (Back Extensions)', 'Dips - Triceps Version']

const catalog: { name: string; primaryMuscles: string[] }[] = JSON.parse(readFileSync(join(import.meta.dirname, 'exercise-catalog.json'), 'utf8'))
const CARDIO = ['Rowing, Stationary', 'Running, Treadmill', 'Bicycling, Stationary']

/** A seeded random (mulberry32), so every run draws the same routines. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)
const CASES = DURATIONS.flatMap((length) => SETS_OPTIONS.map((sets) => ({ length, sets })))

test('counts and totals for every length × sets (U3.9 table)', () => {
  const want: Record<string, [number, number]> = {
    '30/3': [4, 29], '45/3': [6, 41], '60/3': [9, 59],
    '30/2': [6, 29], '45/2': [10, 45], '60/2': [13, 57],
    '30/1': [12, 29], '45/1': [19, 43], '60/1': [19, 43],
  }
  for (const { length, sets } of CASES) {
    const items = createAutomatic(length, sets, [], seeded(1))
    assert.deepEqual([items.length - 1, totalMinutes(toRows(items, sets))], want[`${length}/${sets}`], `${length} min at ${sets} sets`)
  }
})

test('cardio first at 5 min, then the places in order, none twice, nothing the club lacks, within the limits', () => {
  for (const { length, sets } of CASES) {
    for (const seed of SEEDS) {
      const items = createAutomatic(length, sets, [], seeded(seed))
      const [cardio, ...strength] = items
      assert.ok(CARDIO.includes(cardio.name) && cardio.minutes === 5 && isCardioMinutes(cardio.minutes))
      assert.deepEqual(strength.map((x) => PLACE_OF[x.name]), PLACE_ORDER.slice(0, strength.length))
      assert.ok(strength.every((x) => x.minutes === undefined))
      assert.equal(new Set(items.map((x) => x.name)).size, items.length)
      assert.ok(!items.some((x) => NOT_AT_CLUB.includes(x.name)))
      const total = totalMinutes(toRows(items, sets))
      assert.ok(items.length <= MAX_EXERCISES && total <= length && total <= MAX_TOTAL)
    }
  }
})

test('PLACE_OF covers exactly the library minus NOT_AT_CLUB, each by its first primary muscle (U3.10)', () => {
  const eligible = catalog.filter((x) => !NOT_AT_CLUB.includes(x.name))
  assert.equal(eligible.length, 63)
  assert.deepEqual(Object.keys(PLACE_OF).sort(), eligible.map((x) => x.name).sort())
  assert.ok(NOT_AT_CLUB.every((name) => catalog.some((x) => x.name === name)))
  const BY_MUSCLE: Record<string, Place> = {
    quadriceps: 'legs', hamstrings: 'back of the legs', glutes: 'back of the legs', 'lower back': 'back of the legs', chest: 'chest',
    lats: 'back', 'middle back': 'back', shoulders: 'shoulders', traps: 'shoulders', abdominals: 'core', biceps: 'arms', triceps: 'arms',
  }
  for (const x of eligible) {
    const want = CARDIO.includes(x.name) ? 'cardio' : x.name === 'Mountain Climbers' ? 'core' : BY_MUSCLE[x.primaryMuscles[0]]
    assert.equal(PLACE_OF[x.name], want, x.name)
  }
})

test('every pool has at least 5 exercises; cardio has its 3', () => {
  for (const place of new Set(PLACE_ORDER)) assert.ok(poolOf(place).length >= 5, place)
  assert.deepEqual(poolOf('cardio'), CARDIO)
})

test('ROLL AGAIN: with previous, every place and the cardio change; the shape and total stay', () => {
  for (const { length, sets } of CASES) {
    for (const seed of SEEDS) {
      const first = createAutomatic(length, sets, [], seeded(seed))
      const again = createAutomatic(length, sets, first, seeded(seed + 1000))
      assert.equal(again.length, first.length)
      assert.ok(again.every((x, i) => x.name !== first[i].name), `${length}/${sets} seed ${seed}`)
      assert.equal(totalMinutes(toRows(again, sets)), totalMinutes(toRows(first, sets)))
      assert.deepEqual(again.slice(1).map((x) => PLACE_OF[x.name]), PLACE_ORDER.slice(0, again.length - 1))
    }
  }
})

test('ROLL AGAIN after hand edits: a list holding a whole pool still gives a full routine', () => {
  const legs = poolOf('legs').map((name) => ({ name }))
  const items = createAutomatic(60, 1, legs, seeded(7))
  assert.equal(items.length, 20)
  assert.equal(new Set(items.map((x) => x.name)).size, 20)
})
