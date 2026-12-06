'use client'

import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { OFFLINE } from '@/lib/api-client'
import { MIN_SECONDS, sessionClock } from '@/lib/session-clock'
import { useNow } from '@/lib/use-now'

/** The End sheet (spec 4.4). Under 5 minutes the session is discarded, so it says so and asks to END AND DISCARD. */
export function EndSheet({ open, startedAt, duration, done, total, ending, failed, onEnd, onKeepGoing }: {
  open: boolean
  startedAt: string
  duration: number
  done: number
  total: number
  ending: boolean
  failed: boolean
  onEnd: () => void
  onKeepGoing: () => void
}) {
  const now = useNow() // only this sheet re-renders each second, not the Session screen around it
  const elapsed = now === null ? 0 : sessionClock(startedAt, duration, now).elapsed
  const short = elapsed < MIN_SECONDS
  return (
    <Sheet open={open} onClose={onKeepGoing} dismissible={!ending} title={!short && total > 0 && done === total ? 'Workout complete' : 'End session?'}>
      {short ? (
        <p className="mt-2 text-body text-muted">Under 5 minutes, so it won&apos;t be saved.</p>
      ) : (
        <>
          <p className="mt-3 text-stat font-bold tabular-nums">{Math.floor(elapsed / 60)} min</p>
          <p className="text-body text-muted">{done} of {total} done</p>
        </>
      )}
      {failed && (
        <ErrorLine className="mt-3">{OFFLINE.end}</ErrorLine>
      )}
      <div className="mt-6 grid gap-2">
        <Button size="lg" full disabled={ending} onClick={onEnd}>
          {short ? 'End and discard' : 'End session'}
        </Button>
        <Button variant="secondary" size="lg" full disabled={ending} onClick={onKeepGoing}>
          Keep going
        </Button>
      </div>
    </Sheet>
  )
}
