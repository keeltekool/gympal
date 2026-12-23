import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * A list of rows (Exercises, the Vault, the gyms, a session's cards): its children are <li>, 8 px apart on the phone and
 * 12 px from lg, down and across. `className` gives the columns.
 */
export function RowList({ className, children }: { className?: string; children: ReactNode }) {
  return <ul className={cn('grid gap-2 lg:gap-3', className)}>{children}</ul>
}
