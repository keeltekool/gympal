// Days and months in Estonian time (spec §7): a visit belongs to the Tallinn calendar day it started on.
// Pure and dependency-free so `node --test` runs its check (time.test.ts) without a build.
export const TZ = 'Europe/Tallinn'

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })

/** The Tallinn calendar day of an instant: 'YYYY-MM-DD'. */
export const dayOf = (t: Date | string | number) => DAY.format(new Date(t))

/** The Tallinn month of an instant: 'YYYY-MM'. */
export const monthOf = (t: Date | string | number) => dayOf(t).slice(0, 7)

/** Today in Tallinn: 'YYYY-MM-DD'. */
export const today = () => dayOf(Date.now())

/** 'YYYY-MM' moved by n months. */
export function addMonths(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** 'YYYY-MM-DD' moved by n days. */
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** A real calendar day 'YYYY-MM-DD' in 2000-2099 (what a URL may carry). */
export function isDay(v: string) {
  const t = Date.parse(`${v}T00:00:00Z`)
  return /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(v)
}

/** A real day up to today in Tallinn: a day that can hold a visit. */
export const isPastDay = (v: string) => isDay(v) && v <= today()

/** Whole days from day a to day b ('YYYY-MM-DD'); negative when b is earlier. */
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

// Names from fixed lists, not Intl: Node and Chrome write September "Sept" in en-GB, Safari "Sep", and a server-rendered
// date that differs on the phone breaks hydration.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** A 'YYYY-MM-DD' day as a date: "29 Nov 2026" (withYear false: "29 Nov"). */
export function formatDate(day: string, withYear = true) {
  const [y, m, d] = day.split('-').map(Number)
  return `${d} ${MONTHS[m - 1].slice(0, 3)}${withYear ? ` ${y}` : ''}`
}

/** A 'YYYY-MM-DD' day as shown in the app: "Thu 3 Dec" (withYear: "Thu 3 Dec 2026"). */
export const formatDay = (day: string, withYear = false) =>
  `${WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()]} ${formatDate(day, withYear)}`

/** 'YYYY-MM' as its month name: "December" (withYear: "December 2026"; short: "Dec 2026"). */
export function formatMonth(month: string, withYear = false, short = false) {
  const [y, m] = month.split('-').map(Number)
  const name = short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]
  return withYear ? `${name} ${y}` : name
}

/** "1 visit", "2 visits". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Counted time: "48 min", "3 h 12 min", "3 h" (whole minutes, rounded down). */
export function formatDuration(seconds: number) {
  const min = Math.floor(seconds / 60)
  const h = Math.floor(min / 60)
  return h ? `${h} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`
}
