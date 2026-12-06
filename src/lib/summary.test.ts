import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarize } from './summary.ts'

const membership = { start: '2026-11-29', months: 6, priceCents: 12000 }
// The spec §5 example: 4 visits, 3 h 12 min, the last one 2 days before 7 Dec; one visit before the membership started
const days = [
  { day: '2026-11-20', seconds: 3600 },
  { day: '2026-12-01', seconds: 2700 },
  { day: '2026-12-03', seconds: 2820 },
  { day: '2026-12-04', seconds: 3000 },
  { day: '2026-12-05', seconds: 3000 },
]

test('the spec example (§5)', () => {
  const s = summarize(days, membership, '2026-12-07')
  assert.deepEqual(s.membership, {
    start: '2026-11-29', end: '2027-05-28', dayN: 9, daysTotal: 181, daysLeft: 172, state: 'active', priceCents: 12000,
  })
  assert.equal(s.visits, 4)
  assert.equal(s.seconds, 11520)
  assert.equal(s.averageSeconds, 2880)
  assert.equal(s.costPerVisitCents, 3000)
  assert.equal(s.daysSinceLastVisit, 2)
  assert.deepEqual(s.months.map((m) => m.month), ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'])
  assert.deepEqual(s.months[0], { month: '2026-11', visits: 0, seconds: 0 }) // 20 Nov is before the start
  assert.deepEqual(s.months[1], { month: '2026-12', visits: 4, seconds: 11520 })
})

test('cost per visit drops with every visit; none without a price or a visit', () => {
  assert.equal(summarize(days.slice(0, 2), membership, '2026-12-07').costPerVisitCents, 12000)
  assert.equal(summarize(days.slice(0, 3), membership, '2026-12-07').costPerVisitCents, 6000)
  assert.equal(summarize([], membership, '2026-12-07').costPerVisitCents, null)
  assert.equal(summarize(days, { ...membership, priceCents: null }, '2026-12-07').costPerVisitCents, null)
  assert.equal(summarize(days.slice(0, 4), { ...membership, priceCents: 10000 }, '2026-12-07').costPerVisitCents, 3333)
})

test('no membership: all time, no months', () => {
  const s = summarize(days, null, '2026-12-07')
  assert.equal(s.membership, null)
  assert.equal(s.visits, 5)
  assert.equal(s.seconds, 15120)
  assert.equal(s.costPerVisitCents, null)
  assert.deepEqual(s.months, [])
})

test('not started yet: counts nothing', () => {
  const s = summarize(days, { start: '2027-01-01', months: 6, priceCents: 12000 }, '2026-12-07')
  assert.equal(s.membership?.state, 'upcoming')
  assert.equal(s.membership?.dayN, 0)
  assert.equal(s.membership?.daysLeft, 181)
  assert.equal(s.visits, 0)
  assert.equal(s.averageSeconds, 0)
  assert.equal(s.daysSinceLastVisit, null)
})

test('ended: the period stays, the bar is full', () => {
  const s = summarize(days, membership, '2027-06-10')
  assert.equal(s.membership?.state, 'ended')
  assert.equal(s.membership?.dayN, 181)
  assert.equal(s.membership?.daysLeft, 0)
  assert.equal(s.visits, 4)
  assert.equal(s.daysSinceLastVisit, 187)
})

test('first and last day of the period', () => {
  assert.equal(summarize(days, membership, '2026-11-29').membership?.dayN, 1)
  const last = summarize(days, membership, '2027-05-28').membership
  assert.equal(last?.state, 'active')
  assert.equal(last?.dayN, 181)
  assert.equal(summarize([{ day: '2026-12-07', seconds: 2700 }], membership, '2026-12-07').daysSinceLastVisit, 0)
})
