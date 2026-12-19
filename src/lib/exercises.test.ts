import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { exercises, PATTERN_OF } from './exercises.ts'

const catalog: { name: string; equipment: string }[] = JSON.parse(readFileSync(join(import.meta.dirname, 'exercise-catalog.json'), 'utf8'))

test('every catalog exercise has exactly one pattern, and nothing else has one (tenet 31)', () => {
  assert.deepEqual(Object.keys(PATTERN_OF).sort(), catalog.map((x) => x.name).sort())
  assert.equal(exercises.length, 78)
})

test('tabs hold Upper 34, Lower 19, Core 8, Cardio 3, Kettlebell 14 (spec §5.2)', () => {
  const count = (tab: string) => exercises.filter((x) => x.tab === tab).length
  assert.deepEqual(['upper', 'lower', 'core', 'cardio', 'kettlebell'].map(count), [34, 19, 8, 3, 14])
})

test('the tab is the equipment: every kettlebell exercise is in Kettlebell, in spec §5.3 order (tenet 33)', () => {
  for (const x of exercises) assert.equal(x.tab === 'kettlebell', x.equipment === 'kettlebells', x.name)
  assert.ok(exercises.filter((x) => x.pattern === 'combination').every((x) => x.tab === 'kettlebell'))
  assert.deepEqual(exercises.filter((x) => x.tab === 'kettlebell').map((x) => x.name), [
    'Two-Arm Kettlebell Swings', 'One-Arm Kettlebell Swings', 'Kettlebell One-Legged Deadlift', 'Goblet Squat',
    'Front Squats With Two Kettlebells', 'Two-Arm Kettlebell Military Press', 'One-Arm Kettlebell Push Press', 'One-Arm Kettlebell Row',
    'Alternating Renegade Row', 'Kettlebell Turkish Get-Up (Lunge style)', 'One-Arm Kettlebell Clean', 'One-Arm Kettlebell Snatch',
    'Kettlebell Thruster', 'Two-Arm Kettlebell Clean and Press',
  ])
})
