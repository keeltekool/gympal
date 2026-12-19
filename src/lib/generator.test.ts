import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DURATIONS, type Duration } from './durations.ts'
import { exercises, getExerciseByName, isCardio } from './exercises.ts'
import { FOCUS_IDS, FOCUSES, type Focus } from './focus.ts'
import { focusOf, generate, pickSwapExercise, strengthCount, swapCandidates } from './generator.ts'
import { DUMBBELLS, GYM_SETS, REAL_GYMS, seededStations } from './gyms/seed-stations.test-util.ts'
import { canDo } from './gyms/stations.ts'
import { MAX_EXERCISES, SETS_OPTIONS, type Sets } from './routine.ts'

const VESIVESKI = seededStations('keila-vesiveski')
const KESKUS = seededStations('keila-keskus')

/** A seeded random (mulberry32), so every run draws the same workouts. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1)
const CASES = FOCUS_IDS.flatMap((focus) => DURATIONS.flatMap((length) => SETS_OPTIONS.map((sets) => ({ focus, length, sets }))))
const ex = (name: string) => getExerciseByName(name)!

test('the orders are spec §5.4: 19, 19, 19 and 14 slots; combination only in Kettlebell; no arms slot (D10, D11)', () => {
  assert.deepEqual(FOCUS_IDS.map((f) => FOCUSES[f].order.length), [19, 19, 19, 14])
  for (const f of FOCUS_IDS) {
    assert.ok(!FOCUSES[f].order.includes('arms'), f)
    assert.equal(FOCUSES[f].order.includes('combination'), f === 'kettlebell', f)
  }
})

test('counts after the cardio per length × sets (spec §5.4 table)', () => {
  const want: Record<Sets, Record<Duration, number>> = { 3: { 30: 4, 45: 6, 60: 9 }, 2: { 30: 6, 45: 10, 60: 13 }, 1: { 30: 12, 45: 19, 60: 19 } }
  for (const { focus, length, sets } of CASES) {
    const n = focus === 'kettlebell' ? Math.min(14, want[sets][length]) : want[sets][length]
    assert.equal(strengthCount(focus, length, sets), n, `${focus} ${length}/${sets}`)
    assert.equal(generate(focus, length, sets, VESIVESKI, [], seeded(1)).length - 1, n, `${focus} ${length}/${sets} at Vesiveski`)
  }
})

test('cardio first at 5 min, then the order; only the focus tabs, compound only, each once, what the gym can do', () => {
  for (const [gym, stations] of GYM_SETS) {
    for (const { focus, length, sets } of CASES) {
      for (const seed of SEEDS.slice(0, 10)) {
        const items = generate(focus, length, sets, stations, [], seeded(seed))
        assert.equal(new Set(items.map((x) => x.name)).size, items.length)
        assert.ok(items.length <= MAX_EXERCISES)
        assert.ok(items.every((x) => canDo(stations, x.name)), gym)
        const [first] = items
        if (!first) continue // Kettlebell at a gym without kettlebells: nothing
        if (stations.some((s) => ['treadmill', 'bike', 'rower'].includes(s))) assert.ok(isCardio(ex(first.name)) && first.minutes === 5, `${gym} cardio first`)
        const strength = items.filter((x) => !isCardio(ex(x.name)))
        assert.equal(strength.length, items.length - (isCardio(ex(first.name)) ? 1 : 0))
        assert.ok(strength.every((x) => x.minutes === undefined && ex(x.name).mechanic === 'compound' && FOCUSES[focus].tabs.includes(ex(x.name).tab)), `${gym} ${focus}`)
        // The strength rows follow the order, slots it cannot fill left out
        let at = 0
        for (const x of strength) {
          while (at < FOCUSES[focus].order.length && FOCUSES[focus].order[at] !== ex(x.name).pattern) at++
          assert.ok(at++ < strengthCount(focus, length, sets), `${gym} ${focus} ${x.name} out of order`)
        }
        if (stations === REAL_GYMS[0][1]) assert.deepEqual(strength.map((x) => ex(x.name).pattern), FOCUSES[focus].order.slice(0, strength.length))
      }
    }
  }
})

test('every focus fills its count at both clubs at 3 and 2 sets; at 1 set Vesiveski (and Other gym, which holds its stations) fills all, Keskus Lower is one short', () => {
  for (const [gym, stations] of REAL_GYMS) {
    for (const { focus, length, sets } of CASES) {
      for (const seed of SEEDS) {
        const got = generate(focus, length, sets, stations, [], seeded(seed)).length - 1
        const want = strengthCount(focus, length, sets)
        if (sets > 1 || stations === VESIVESKI) assert.equal(got, want, `${gym} ${focus} ${length}/${sets} seed ${seed}`)
      }
    }
  }
  assert.equal(generate('lower', 60, 1, KESKUS, [], seeded(1)).length - 1, 18)
})

test('avoid: each slot draws outside it while its pool has another', () => {
  for (const [gym, stations] of REAL_GYMS) {
    for (const focus of FOCUS_IDS) {
      for (const seed of SEEDS.slice(0, 20)) {
        const first = generate(focus, 45, 3, stations, [], seeded(seed))
        const again = generate(focus, 45, 3, stations, first.map((x) => x.name), seeded(seed + 1000))
        assert.equal(again.length, first.length)
        // A pool with another exercise left gave another one
        for (const x of again) {
          if (!first.some((y) => y.name === x.name)) continue
          const e = ex(x.name)
          const others = exercises.filter((o) => o.name !== x.name && !first.some((y) => y.name === o.name) && canDo(stations, o.name)
            && (isCardio(e) ? isCardio(o) : o.pattern === e.pattern && o.mechanic === 'compound' && FOCUSES[focus].tabs.includes(o.tab)))
          assert.ok(others.every((o) => again.some((y) => y.name === o.name)), `${gym} ${focus} seed ${seed}: ${x.name} repeated with ${others.map((o) => o.name)} free`)
        }
      }
    }
  }
})

test('with dumbbells only the workout is shorter and has no cardio', () => {
  const items = generate('full-body', 45, 3, DUMBBELLS, [], seeded(1))
  assert.ok(items.length > 0 && items.length < 7 && items.every((x) => !isCardio(ex(x.name))))
  assert.deepEqual(generate('kettlebell', 45, 3, DUMBBELLS, [], seeded(1)), [])
})

test('a draw with no strength exercise is no workout, not the cardio opener alone (finish review R2)', () => {
  const noBells = VESIVESKI.filter((x) => x !== 'kettlebells')
  assert.deepEqual(generate('kettlebell', 45, 3, noBells, [], seeded(1)), [])
})

test('swap keeps the pattern inside the session focus (spec §5.6, tenet 34)', () => {
  const kb = swapCandidates('Two-Arm Kettlebell Swings', [], 'kettlebell', VESIVESKI).map((x) => x.name)
  assert.deepEqual(kb.sort(), ['Kettlebell One-Legged Deadlift', 'One-Arm Kettlebell Swings'])
  const full = swapCandidates('Two-Arm Kettlebell Swings', [], 'full-body', VESIVESKI).map((x) => x.name)
  assert.ok(full.includes('Romanian Deadlift') && full.includes('One-Arm Kettlebell Swings') && full.every((n) => ex(n).pattern === 'hinge'))
  // a session without a focus is Full body
  assert.deepEqual(swapCandidates('Two-Arm Kettlebell Swings', [], null, VESIVESKI), swapCandidates('Two-Arm Kettlebell Swings', [], 'full-body', VESIVESKI))
  // Upper: a press swaps to presses in Upper and Kettlebell, never the session's own
  const upper = swapCandidates('Barbell Shoulder Press', ['Dumbbell Shoulder Press'], 'upper', VESIVESKI).map((x) => x.name)
  assert.ok(upper.includes('Two-Arm Kettlebell Military Press') && !upper.includes('Dumbbell Shoulder Press') && upper.every((n) => ex(n).pattern === 'vertical-push'))
  // cardio to cardio, at the gym
  assert.deepEqual(swapCandidates('Rowing, Stationary', [], 'kettlebell', ['rower', 'bike']).map((x) => x.name), ['Bicycling, Stationary'])
  assert.deepEqual(swapCandidates('Two-Arm Kettlebell Swings', [], 'kettlebell', DUMBBELLS), [])
  assert.equal(pickSwapExercise('Goblet Squat', [], 'kettlebell', VESIVESKI, () => 0)?.name, 'Front Squats With Two Kettlebells')
  assert.equal(pickSwapExercise('Nope', [], 'kettlebell', VESIVESKI), null)
})

test("a routine's session focus (spec §5.5)", () => {
  const cases: [string[], Focus][] = [
    [['Rowing, Stationary', 'Goblet Squat', 'Kettlebell Thruster', 'Two-Arm Kettlebell Swings'], 'kettlebell'],
    [['Barbell Bench Press - Medium Grip', 'Pullups', 'Two-Arm Kettlebell Military Press', 'Barbell Curl'], 'upper'],
    [['Barbell Squat', 'Plank', 'Goblet Squat', 'Running, Treadmill'], 'lower'],
    [['Barbell Squat', 'Pullups'], 'full-body'],
    [['Barbell Bench Press - Medium Grip', 'Kettlebell Thruster'], 'full-body'],
    [['Rowing, Stationary', 'Running, Treadmill'], 'full-body'],
    [[], 'full-body'],
  ]
  for (const [names, want] of cases) assert.equal(focusOf(names), want, names.join())
})
