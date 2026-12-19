import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DURATIONS } from './durations.ts'
import { createAutomatic, PLACE_OF, PLACE_ORDER, poolOf, type Place } from './automatic.ts'
import { DUMBBELLS, GYM_SETS, REAL_GYMS, seededStations } from './gyms/seed-stations.test-util.ts'
import { canDo } from './gyms/stations.ts'
import { isCardioMinutes, MAX_EXERCISES, MAX_TOTAL, SETS_OPTIONS, toRows, totalMinutes } from './routine.ts'

const catalog: { name: string; primaryMuscles: string[] }[] = JSON.parse(readFileSync(join(import.meta.dirname, 'exercise-catalog.json'), 'utf8'))
const CARDIO = ['Rowing, Stationary', 'Running, Treadmill', 'Bicycling, Stationary']
const VESIVESKI = seededStations('keila-vesiveski')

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

test('counts and totals for every length × sets at Keila Vesiveski (U3.9 table)', () => {
  const want: Record<string, [number, number]> = {
    '30/3': [4, 29], '45/3': [6, 41], '60/3': [9, 59],
    '30/2': [6, 29], '45/2': [10, 45], '60/2': [13, 57],
    '30/1': [12, 29], '45/1': [19, 43], '60/1': [19, 43],
  }
  for (const { length, sets } of CASES) {
    const items = createAutomatic(length, sets, VESIVESKI, [], seeded(1))
    assert.deepEqual([items.length - 1, totalMinutes(toRows(items, sets))], want[`${length}/${sets}`], `${length} min at ${sets} sets`)
  }
})

test('cardio first at 5 min, then the places in order, none twice, only what the gym can do, within the limits', () => {
  for (const [gym, stations] of GYM_SETS.filter(([, s]) => s.includes('treadmill'))) {
    for (const { length, sets } of CASES) {
      for (const seed of SEEDS) {
        const items = createAutomatic(length, sets, stations, [], seeded(seed))
        const [cardio, ...strength] = items
        assert.ok(CARDIO.includes(cardio.name) && cardio.minutes === 5 && isCardioMinutes(cardio.minutes), gym)
        assert.deepEqual(strength.map((x) => PLACE_OF[x.name]), PLACE_ORDER.slice(0, strength.length), gym)
        assert.ok(strength.every((x) => x.minutes === undefined))
        assert.equal(new Set(items.map((x) => x.name)).size, items.length)
        assert.ok(items.every((x) => canDo(stations, x.name)), `${gym}: ${items.map((x) => x.name)}`)
        const total = totalMinutes(toRows(items, sets))
        assert.ok(items.length <= MAX_EXERCISES && total <= length && total <= MAX_TOTAL)
      }
    }
  }
})

test('a gym that lacks a place or the cardio: it is left out, the routine is shorter (spec 4.5)', () => {
  for (const { length, sets } of CASES) {
    for (const seed of SEEDS) {
      const items = createAutomatic(length, sets, DUMBBELLS, [], seeded(seed))
      const full = createAutomatic(length, sets, VESIVESKI, [], seeded(seed))
      assert.ok(items.every((x) => canDo(DUMBBELLS, x.name) && x.minutes === undefined), `${items.map((x) => x.name)}`)
      assert.ok(items.length < full.length && new Set(items.map((x) => x.name)).size === items.length)
      // the places it fills keep the order; a place it cannot fill is skipped, never filled from another place
      let at = 0
      for (const x of items) {
        while (at < PLACE_ORDER.length && PLACE_ORDER[at] !== PLACE_OF[x.name]) at++
        assert.ok(at < PLACE_ORDER.length, `${x.name} out of place`)
        at++
      }
    }
  }
  assert.deepEqual(createAutomatic(60, 3, [], [], seeded(1)).map((x) => x.name).filter((n) => !canDo([], n)), [], 'no stations: bodyweight only')
})

// Spec update 6 Phase 1: the 10 new kettlebell exercises stay out of this generator until Phase 2 replaces it
const KETTLEBELL_NEW = ['Two-Arm Kettlebell Swings', 'Kettlebell One-Legged Deadlift', 'Front Squats With Two Kettlebells', 'Two-Arm Kettlebell Military Press',
  'One-Arm Kettlebell Push Press', 'One-Arm Kettlebell Row', 'Kettlebell Turkish Get-Up (Lunge style)', 'One-Arm Kettlebell Clean', 'One-Arm Kettlebell Snatch',
  'Two-Arm Kettlebell Clean and Press']

test('PLACE_OF covers exactly the library, each by its first primary muscle (U3.10)', () => {
  assert.deepEqual(Object.keys(PLACE_OF).sort(), catalog.map((x) => x.name).filter((n) => !KETTLEBELL_NEW.includes(n)).sort())
  const BY_MUSCLE: Record<string, Place> = {
    quadriceps: 'legs', calves: 'legs', hamstrings: 'back of the legs', glutes: 'back of the legs', 'lower back': 'back of the legs', chest: 'chest',
    lats: 'back', 'middle back': 'back', shoulders: 'shoulders', traps: 'shoulders', abdominals: 'core', biceps: 'arms', triceps: 'arms',
  }
  for (const x of catalog.filter((x) => !KETTLEBELL_NEW.includes(x.name))) {
    const want = CARDIO.includes(x.name) ? 'cardio' : x.name === 'Mountain Climbers' ? 'core' : BY_MUSCLE[x.primaryMuscles[0]]
    assert.equal(PLACE_OF[x.name], want, x.name)
  }
})

test('at both clubs every pool has at least 5 exercises; cardio has its 3', () => {
  for (const [gym, stations] of REAL_GYMS) {
    for (const place of new Set(PLACE_ORDER)) assert.ok(poolOf(place).filter((n) => canDo(stations, n)).length >= 5, `${gym} ${place}`)
    assert.deepEqual(poolOf('cardio').filter((n) => canDo(stations, n)), CARDIO, gym)
  }
})

test('ROLL AGAIN: with previous, every place and the cardio change; the shape and total stay', () => {
  for (const [gym, stations] of REAL_GYMS) {
    for (const { length, sets } of CASES) {
      for (const seed of SEEDS) {
        const first = createAutomatic(length, sets, stations, [], seeded(seed))
        const again = createAutomatic(length, sets, stations, first, seeded(seed + 1000))
        assert.equal(again.length, first.length)
        assert.ok(again.every((x, i) => x.name !== first[i].name), `${gym} ${length}/${sets} seed ${seed}`)
        assert.equal(totalMinutes(toRows(again, sets)), totalMinutes(toRows(first, sets)))
        assert.deepEqual(again.slice(1).map((x) => PLACE_OF[x.name]), PLACE_ORDER.slice(0, again.length - 1))
      }
    }
  }
})

test('ROLL AGAIN after hand edits: a list holding a whole pool still gives a full routine', () => {
  const legs = poolOf('legs').map((name) => ({ name }))
  const items = createAutomatic(60, 1, VESIVESKI, legs, seeded(7))
  assert.equal(items.length, 20)
  assert.equal(new Set(items.map((x) => x.name)).size, 20)
})
