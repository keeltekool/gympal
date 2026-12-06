// The membership (spec §5, 4.10): its period and its price as typed and shown. Pure: membership.test.ts checks it.
import { addDays, daysBetween } from './time.ts'

/**
 * `months` calendar months from `start` ('YYYY-MM-DD'); a start on the 31st lands on the target month's last day. The
 * last day is the day before that, and `days` counts both ends: 29 Nov 2026 + 6 → 28 May 2027, 181 days.
 */
export function membershipPeriod(start: string, months: number) {
  const [y, m, d] = start.split('-').map(Number)
  const lastOfTarget = new Date(Date.UTC(y, m + months, 0)).getUTCDate()
  const end = new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastOfTarget))).toISOString().slice(0, 10)
  return { start, last: addDays(end, -1), days: daysBetween(start, end) }
}

/** A membership length: whole months, 1 to 24 (spec 4.10). */
export const isMonths = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 24

/** A stored price: whole cents, 0 to 9999.99 €. */
export const isPriceCents = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 999_999

/** A typed price in euros ("120", "120.00", "120,5": iPhones in Estonia type a comma) as cents; '' is no price (null),
 *  anything else outside 0 to 9999.99 is undefined. */
export function parsePrice(text: string): number | null | undefined {
  const t = text.trim()
  if (!t) return null
  return /^\d{1,4}([.,]\d{1,2})?$/.test(t) ? Math.round(Number(t.replace(',', '.')) * 100) : undefined
}

/** Cents as shown: "€120.00", "€1,200.00". Written by hand, so the server and the phone print the same. */
export const formatEuros = (cents: number) => `€${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',')}`
