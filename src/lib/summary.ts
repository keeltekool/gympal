// Progress, Summary (spec 4.7, §5): monthly and overall numbers across the membership, never weekly. The database gives
// one row per visit day (getSummary in visits.ts); the arithmetic here is pure, so summary.test.ts checks every number.
import { membershipPeriod } from './membership.ts'
import { addMonths, daysBetween } from './time.ts'

export type VisitDay = { day: string; seconds: number }
export type Membership = { start: string; months: number; priceCents: number | null }
export type MembershipSummary = {
  start: string
  end: string
  dayN: number
  daysTotal: number
  daysLeft: number
  state: 'upcoming' | 'active' | 'ended'
  priceCents: number | null
}
export type Summary = {
  membership: MembershipSummary | null
  visits: number
  seconds: number
  averageSeconds: number
  costPerVisitCents: number | null
  daysSinceLastVisit: number | null
  months: { month: string; visits: number; seconds: number }[]
}

/** The Summary on `today` (Tallinn 'YYYY-MM-DD') from every visit day in order. With a membership, every number covers its
 *  period; without one, all time and no months. */
export function summarize(days: VisitDay[], membership: Membership | null, today: string): Summary {
  const period = membership && membershipPeriod(membership.start, membership.months)
  const counted = period ? days.filter((d) => d.day >= period.start && d.day <= period.last) : days
  const total = (list: VisitDay[]) => list.reduce((sum, d) => sum + d.seconds, 0)
  const visits = counted.length
  const seconds = total(counted)
  const last = counted.at(-1)?.day

  const months: Summary['months'] = []
  let state: MembershipSummary['state'] = 'active'
  let dayN = 0
  if (period) {
    for (let m = period.start.slice(0, 7); m <= period.last.slice(0, 7); m = addMonths(m, 1)) {
      const inMonth = counted.filter((d) => d.day.startsWith(m))
      months.push({ month: m, visits: inMonth.length, seconds: total(inMonth) })
    }
    state = today < period.start ? 'upcoming' : today > period.last ? 'ended' : 'active'
    dayN = state === 'upcoming' ? 0 : Math.min(daysBetween(period.start, today) + 1, period.days)
  }

  return {
    membership: period && {
      start: period.start, end: period.last, dayN, daysTotal: period.days, daysLeft: period.days - dayN, state,
      priceCents: membership.priceCents,
    },
    visits,
    seconds,
    averageSeconds: visits ? Math.round(seconds / visits) : 0,
    costPerVisitCents: membership?.priceCents != null && visits ? Math.round(membership.priceCents / visits) : null,
    daysSinceLastVisit: last ? daysBetween(last, today) : null,
    months,
  }
}
