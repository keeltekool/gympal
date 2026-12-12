import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DURATIONS } from './durations.ts'
import { exercises, getPatternExercise, isCardio } from './exercises.ts'
import { DUMBBELLS, GYM_SETS, REAL_GYMS } from './gyms/seed-stations.test-util.ts'
import { canDo } from './gyms/stations.ts'
import { generateWorkout, getSlots, pickSwapExercise, swapCandidates } from './workout-generator.ts'

test("Train's generator gives only exercises the gym can do, each once, at most one per slot (spec 4.5)", () => {
  for (const [gym, stations] of GYM_SETS) {
    for (const duration of DURATIONS) {
      // recent: nothing, then every exercise (the generator falls back to recent ones, never to one the gym lacks)
      for (const recent of [[], exercises.map((e) => e.name)]) {
        const list = generateWorkout({ duration, recentExercises: recent, stations })
        assert.ok(list.every((x) => canDo(stations, x.name)), `${gym} ${duration}: ${list.map((x) => x.name)}`)
        assert.equal(new Set(list.map((x) => x.name)).size, list.length)
        assert.ok(list.length <= getSlots(duration).length)
      }
    }
  }
})

test('at both clubs every slot fills; with dumbbells only, slots are left out and the workout is shorter', () => {
  for (const duration of DURATIONS) {
    for (const [gym, stations] of REAL_GYMS) assert.equal(generateWorkout({ duration, recentExercises: [], stations }).length, getSlots(duration).length, `${gym} ${duration}`)
    const short = generateWorkout({ duration, recentExercises: [], stations: DUMBBELLS })
    assert.ok(short.length > 0 && short.length < getSlots(duration).length, `dumbbells ${duration}: ${short.map((x) => x.name)}`)
  }
})

test('Swap offers only exercises the gym can do, never one in the session', () => {
  for (const [gym, stations] of GYM_SETS) {
    for (const e of exercises) {
      const session = [e.name, 'Plank']
      const pool = swapCandidates(e.name, session, stations)
      assert.ok(pool.every((c) => canDo(stations, c.name) && !session.includes(c.name)), `${gym} ${e.name}`)
      for (let i = 0; i < 10; i++) {
        const to = pickSwapExercise(e.name, session, stations)
        assert.ok(pool.length ? to && pool.some((c) => c.name === to.name) : to === null, `${gym} ${e.name}`)
      }
    }
  }
})

test('Swap keeps its rules within what the gym has: same pattern for one of the 36, cardio for cardio', () => {
  for (const [gym, stations] of GYM_SETS) {
    for (const e of exercises) {
      const pattern = getPatternExercise(e.name)?.movementPattern
      const pool = swapCandidates(e.name, [e.name], stations)
      if (pattern) assert.ok(pool.every((c) => getPatternExercise(c.name)?.movementPattern === pattern), `${gym} ${e.name}`)
      else assert.ok(pool.every((c) => isCardio(c) === isCardio(e)), `${gym} ${e.name}`)
    }
  }
})
