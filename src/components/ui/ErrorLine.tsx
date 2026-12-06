import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A failed action's line, under the control it belongs to: what went wrong and what to do (`OFFLINE` in api-client). */
export function ErrorLine({ className, children }: { className?: string; children: ReactNode }) {
  return <p role="alert" className={cn('text-small font-bold text-danger', className)}>{children}</p>
}
