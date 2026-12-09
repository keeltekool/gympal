import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * The white bar at the bottom of an overlay (SAVE, DONE) or of Session (END SESSION): a status text and one 44 px
 * button, or one 56 px button on its own (DESIGN.md, the ladder). `fixed` pins it to the screen's bottom edge on a
 * page; inside an Overlay it is the column's last row. The home bar's inset is inside it.
 */
export function ActionBar({ fixed = false, className, children }: { fixed?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn('safe-bottom-bar z-10 bg-surface', fixed ? 'fixed inset-x-0 bottom-0' : 'shrink-0', className)}>
      <div className="mx-auto flex max-w-app items-center justify-between gap-4 px-4 py-3 lg:px-8">{children}</div>
    </div>
  )
}

/** The status text of an ActionBar: the figure, and what it counts under it. */
export function BarText({ main, sub, live = false }: { main: ReactNode; sub?: ReactNode; live?: boolean }) {
  return (
    <p className="min-w-0 text-body-lg font-bold tabular-nums" aria-live={live ? 'polite' : undefined}>
      {main}
      {sub && <span className="block text-small font-normal text-muted">{sub}</span>}
    </p>
  )
}
