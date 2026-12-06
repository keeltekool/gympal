import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sessionClock } from './session-clock.ts'

const start = Date.parse('2026-12-07T15:02:11Z')
const at = (sec: number, planned = 30) => sessionClock('2026-12-07T15:02:11Z', planned, start + sec * 1000)

test('counts down from the pick', () => {
  assert.deepEqual(at(0), { state: 'left', text: '30:00', elapsed: 0 })
  assert.equal(at(0.4).text, '30:00')
  assert.equal(at(1).text, '29:59')
  assert.equal(at(347).text, '24:13')
  assert.equal(at(1799).text, '00:01')
  assert.equal(at(0, 60).text, '60:00')
})

test('then time over, past an hour with hours', () => {
  assert.deepEqual(at(1800), { state: 'over', text: '+00:00', elapsed: 1800 })
  assert.equal(at(1801).text, '+00:01')
  assert.equal(at(1800 + 4 * 60 + 12).text, '+04:12')
  assert.equal(at(1800 + 3600 + 4 * 60 + 12).text, '+1:04:12')
})

test('a phone clock behind the server never shows more than the pick', () => {
  assert.equal(sessionClock('2026-12-07T15:02:11Z', 30, start - 5000).text, '30:00')
})
