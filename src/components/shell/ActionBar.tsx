import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * The white bar at the bottom of an overlay (SAVE, DONE) or of Session (END SESSION): a status text and one 44 px
 * button, or one 56 px button on its own (DESIGN.md, the ladder). It stays in the flow after the content and sticks to
 * the screen's bottom edge while the content is longer than the screen, so nothing has to clear it. The home bar's
 * inset is inside it.
 */
export function ActionBar({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('safe-bottom-bar sticky bottom-0 z-10 shrink-0 bg-surface', className)}>
      <div className="mx-auto flex max-w-app items-center justify-between gap-4 px-4 py-3 lg:px-8">{children}</div>
    </div>
  )
}

/** The status text of an ActionBar: the figure, and what it counts under it (read aloud as one line, `41 min · 7 exercises`). */
export function BarText({ main, sub, live = false }: { main: ReactNode; sub?: ReactNode; live?: boolean }) {
  return (
    <p className="min-w-0 text-body-lg font-bold tabular-nums" aria-live={live ? 'polite' : undefined}>
      {main}
      {sub && (
        <>
          <span className="sr-only"> · </span>
          <span className="block text-small font-normal text-muted">{sub}</span>
        </>
      )}
    </p>
  )
}
