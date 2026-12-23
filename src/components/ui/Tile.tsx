import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A white tile on the ground. Never a tile inside a tile: inside one, use bg-sunken. */
export const tileClass = 'on-surface rounded-tile bg-surface p-tile'

export function Tile({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(tileClass, className)} {...props} />
}

/**
 * The navy header tile (Train, the membership hero, Session). Text on it: on-navy, on-navy-muted. On Session it is
 * the screen's header: `title` is the page's h1 (the workout's name) and `action` sits at its right, on its line
 * (desktop's END).
 */
export function HeroTile({ title, action, className, children, ...props }: ComponentProps<'div'> & { title?: ReactNode; action?: ReactNode }) {
  return (
    <div className={cn('rounded-tile bg-navy p-tile-wide text-on-navy', className)} {...props}>
      {title && (
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-body-lg font-bold">{title}</h1>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}
