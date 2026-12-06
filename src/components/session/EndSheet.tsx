'use client'

import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'

/** The End sheet (spec 4.4). Under 5 minutes the session is discarded, so it says so and asks to END AND DISCARD. */
export function EndSheet({ open, elapsed, done, total, ending, failed, onEnd, onKeepGoing }: {
  open: boolean
  /** Seconds since Start */
  elapsed: number
  done: number
  total: number
  ending: boolean
  failed: boolean
  onEnd: () => void
  onKeepGoing: () => void
}) {
  const short = elapsed < 300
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
        <p role="alert" className="mt-3 text-small font-bold text-danger">
          Couldn&apos;t end the session. Check your connection.
        </p>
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
