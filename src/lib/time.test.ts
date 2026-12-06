import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addMonths, dayOf, formatDay, monthOf } from './time.ts'

test('a session at 00:30 on 1 Jan in Tallinn counts in January (plan review focus 1)', () => {
  assert.equal(dayOf('2025-12-31T22:30:00Z'), '2026-01-01')
  assert.equal(monthOf('2025-12-31T22:30:00Z'), '2026-01')
  assert.equal(dayOf('2025-12-31T21:59:00Z'), '2025-12-31')
})

test('summer time is UTC+3', () => {
  assert.equal(dayOf('2026-06-30T21:30:00Z'), '2026-07-01')
  assert.equal(dayOf('2026-06-30T20:59:00Z'), '2026-06-30')
})

test('addMonths crosses years', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.equal(addMonths('2027-01', -1), '2026-12')
  assert.equal(addMonths('2026-11', 6), '2027-05')
})

test('addDays and isDay', async () => {
  const { addDays, isDay } = await import('./time.ts')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2028-03-01', -1), '2028-02-29')
  assert.ok(isDay('2028-02-29'))
  for (const bad of ['2027-02-29', '2026-13-01', '2026-12-32', '1999-12-31', '2026-1-01', '2026-12-01x']) assert.ok(!isDay(bad), bad)
})

test('formatDay', () => {
  assert.equal(formatDay('2026-12-03'), 'Thu 3 Dec')
  assert.equal(formatDay('2026-12-03', true), 'Thu 3 Dec 2026')
  assert.equal(formatDay('2026-09-05'), 'Sat 5 Sep') // never "Sept": the server and Safari must agree
})

test('formatDate, daysBetween, formatDuration', async () => {
  const { daysBetween, formatDate, formatDuration } = await import('./time.ts')
  assert.equal(formatDate('2026-11-29'), '29 Nov 2026')
  assert.equal(daysBetween('2026-11-29', '2026-12-07'), 8)
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2) // across the spring clock change
  assert.equal(formatDuration(2880), '48 min')
  assert.equal(formatDuration(11520), '3 h 12 min')
  assert.equal(formatDuration(10800), '3 h')
  assert.equal(formatDuration(59), '0 min')
})

test('formatMonth', async () => {
  const { formatMonth } = await import('./time.ts')
  assert.equal(formatMonth('2026-12'), 'December')
  assert.equal(formatMonth('2027-01', true), 'January 2027')
  assert.equal(formatMonth('2026-11', true, true), 'Nov 2026')
})
