import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** A name that opens something, set as text in the row it sits in (a session card's exercise name opens the detail). */
export function TextLink({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return <button type={type} className={cn('focus-ring rounded-photo text-left text-body-lg font-bold', className)} {...props} />
}
