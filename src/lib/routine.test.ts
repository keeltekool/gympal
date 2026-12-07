import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultId, isCardioMinutes, isSets, rowLabel, toRows, totalMinutes, type Row } from './routine.ts'

const legs = (sets: number): Row[] => ['Barbell Squat', 'Leg Extensions', 'Lying Leg Curls', 'Standing Calf Raises'].map((name) => ({ name, sets, reps: 12 }))

test('total: rowing 15 plus four exercises is 39 at 3 sets, 31 at 2 (spec A1.3)', () => {
  assert.equal(totalMinutes([{ name: 'Rowing, Stationary', minutes: 15 }, ...legs(3)]), 39)
  assert.equal(totalMinutes([{ name: 'Rowing, Stationary', minutes: 15 }, ...legs(2)]), 31)
  assert.equal(totalMinutes([]), 0)
  assert.equal(totalMinutes(toRows([{ name: 'Rowing, Stationary', minutes: 15 }, { name: 'Barbell Squat' }], 2)), 19)
})

test('cardio minutes are 5 to 45 in steps of 5; sets are 1, 2 or 3', () => {
  assert.ok([5, 10, 45].every(isCardioMinutes))
  assert.ok(![12, 0, 50, '15', null].some(isCardioMinutes))
  assert.ok([1, 2, 3].every(isSets) && ![0, 4, '3'].some(isSets))
})

test('a row reads 15 min or 3 × 12', () => {
  assert.equal(rowLabel({ minutes: 15 }), '15 min')
  assert.equal(rowLabel({ sets: 3, reps: 12, minutes: null }), '3 × 12')
  assert.equal(rowLabel({ sets: 3, reps: 12 }), '3 × 12') // a phone's copy from before cardio: no minutes at all
})

test('default: the chosen one when listed, else the oldest, else none (spec A1.5)', () => {
  assert.equal(defaultId(['c', 'b', 'a'], 'b'), 'b')
  assert.equal(defaultId(['b', 'a'], 'gone'), 'a') // newest first: the oldest is last
  assert.equal(defaultId(['b', 'a'], null), 'a')
  assert.equal(defaultId([], 'gone'), null)
})
