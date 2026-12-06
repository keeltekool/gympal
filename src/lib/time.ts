// Days and months in Estonian time (spec §7): a visit belongs to the Tallinn calendar day it started on.
// Pure and dependency-free so `node --test` runs its check (time.test.ts) without a build.
export const TZ = 'Europe/Tallinn'

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })

/** The Tallinn calendar day of an instant: 'YYYY-MM-DD'. */
export const dayOf = (t: Date | string | number) => DAY.format(new Date(t))

/** The Tallinn month of an instant: 'YYYY-MM'. */
export const monthOf = (t: Date | string | number) => dayOf(t).slice(0, 7)

/** 'YYYY-MM' moved by n months. */
export function addMonths(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** A 'YYYY-MM-DD' day as shown in the app: "Thu 3 Dec" (withYear: "Thu 3 Dec 2026"). */
export function formatDay(day: string, withYear = false) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', ...(withYear && { year: 'numeric' }),
  }).replace(',', '')
}

/** 'YYYY-MM' as its month name: "December" (withYear: "December 2026"). */
export function formatMonth(month: string, withYear = false) {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', ...(withYear && { year: 'numeric' }) })
}
