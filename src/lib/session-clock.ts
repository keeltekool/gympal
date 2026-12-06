// The session clock (spec 4.3, tenet 2): computed from the saved start, never counted, so a sleeping phone cannot
// make it wrong. Counts down from the planned length, then shows time over. Pure: session-clock.test.ts checks it.
const pad = (n: number) => String(n).padStart(2, '0')

/** A session shorter than this is discarded on End and does not count as a visit (spec §5). */
export const MIN_SECONDS = 300

export type Clock = { state: 'left' | 'over'; text: string; elapsed: number }

/** `30:00` … `00:01` left, then `+00:00`, `+00:01` … over; past an hour over `+1:04:12`. `elapsed` in whole seconds. */
export function sessionClock(startedAt: string | number, plannedMin: number, now: number): Clock {
  const elapsedMs = Math.max(0, now - new Date(startedAt).getTime())
  const elapsed = Math.floor(elapsedMs / 1000)
  const left = Math.ceil((plannedMin * 60_000 - elapsedMs) / 1000)
  if (left > 0) return { state: 'left', text: `${pad(Math.floor(left / 60))}:${pad(left % 60)}`, elapsed }
  const over = elapsed - plannedMin * 60
  const h = Math.floor(over / 3600)
  const ms = `${pad(Math.floor((over % 3600) / 60))}:${pad(over % 60)}`
  return { state: 'over', text: `+${h ? `${h}:${ms}` : ms}`, elapsed }
}
