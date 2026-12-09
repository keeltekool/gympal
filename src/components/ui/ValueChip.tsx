import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

/**
 * A value chosen inside a list row (the cardio minutes): a 32 px chip on the row's meta line, where a strength row
 * says 3 × 12. A native select underneath: a tap opens the phone's picker; its text stays 16 px, or iOS zooms the page.
 */
export function ValueChip({ label, options, className, ...props }: Omit<ComponentProps<'select'>, 'children'> & {
  label: string
  options: readonly { value: string | number; label: string }[]
}) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <select
        aria-label={label}
        className="focus-ring h-8 appearance-none rounded-control bg-(--inset) pr-7 pl-3 text-body-lg font-bold text-navy tabular-nums"
        {...props}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-navy" strokeWidth={2} aria-hidden="true" />
    </span>
  )
}
