import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatEuros, membershipPeriod, parsePrice } from './membership.ts'

test('membership period: months from the start, last day the day before (plan review focus 4)', () => {
  assert.deepEqual(membershipPeriod('2026-11-29', 6), { start: '2026-11-29', last: '2027-05-28', days: 181 })
  assert.deepEqual(membershipPeriod('2027-01-31', 1), { start: '2027-01-31', last: '2027-02-27', days: 28 })
  assert.deepEqual(membershipPeriod('2028-01-31', 1), { start: '2028-01-31', last: '2028-02-28', days: 29 }) // leap year
  assert.deepEqual(membershipPeriod('2026-08-31', 1), { start: '2026-08-31', last: '2026-09-29', days: 30 })
  assert.equal(membershipPeriod('2027-01-01', 12).last, '2027-12-31')
  assert.equal(membershipPeriod('2028-01-01', 12).days, 366)
  assert.equal(membershipPeriod('2028-02-29', 12).last, '2029-02-27')
  assert.equal(membershipPeriod('2026-12-15', 24).last, '2028-12-14')
})

test('price as typed', () => {
  assert.equal(parsePrice('120'), 12000)
  assert.equal(parsePrice('120.00'), 12000)
  assert.equal(parsePrice(' 120,5 '), 12050)
  assert.equal(parsePrice('0'), 0)
  assert.equal(parsePrice('9999.99'), 999999)
  assert.equal(parsePrice(''), null)
  for (const bad of ['10000', '1.234', 'abc', '-1', '12.', '1e3']) assert.equal(parsePrice(bad), undefined, bad)
})

test('euros as shown', () => {
  assert.equal(formatEuros(12000), '€120.00')
  assert.equal(formatEuros(3000), '€30.00')
  assert.equal(formatEuros(1714), '€17.14')
  assert.equal(formatEuros(999999), '€9,999.99')
  assert.equal(formatEuros(0), '€0.00')
})
