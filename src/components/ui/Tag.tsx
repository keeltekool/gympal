import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A short red mark on a row (DEFAULT in the Vault): the one red word in a list, so it reads from across the room.
 *  Its fill follows the row: tinted on white, white on a selected (tinted) row. */
export function Tag({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-control bg-(--mark) px-2.5 py-1 text-micro font-bold uppercase tracking-caps text-brand-text', className)}>
      {children}
    </span>
  )
}
