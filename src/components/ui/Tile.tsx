import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** A white tile on the ground. Never a tile inside a tile: inside one, use bg-sunken. */
export const tileClass = 'on-surface rounded-tile bg-surface p-tile'

export function Tile({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(tileClass, className)} {...props} />
}

/** The navy header tile (Train, Session, the membership hero). Text on it: on-navy, on-navy-muted. */
export function HeroTile({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('rounded-tile bg-navy p-tile-wide text-on-navy', className)} {...props} />
}
