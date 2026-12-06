'use client'

import { cn } from '@/lib/cn'
import { sessionClock } from '@/lib/session-clock'
import { useNow } from '@/lib/use-now'

/**
 * The big clock on the navy header (spec 4.3): `24:13 left`, then `+04:12` in red with `over` (the small label stays in the readable muted tone). Its own component, so only
 * the clock re-renders each second, not the exercise list. Invisible until the first tick on the phone (no server
 * time is rendered).
 */
export function SessionClock({ startedAt, duration }: { startedAt: string; duration: number }) {
  const now = useNow()
  const clock = now === null ? null : sessionClock(startedAt, duration, now)
  const over = clock?.state === 'over'
  return (
    <div role="timer" aria-label="Session time" className={cn('mt-1 flex items-baseline justify-end gap-2', !clock && 'invisible')}>
      <span className={cn('text-clock font-bold tabular-nums', over ? 'text-brand-on-navy' : 'text-on-navy')}>{clock?.text ?? '00:00'}</span>
      <span className="text-small font-bold uppercase tracking-caps text-on-navy-muted">{over ? 'over' : 'left'}</span>
    </div>
  )
}
