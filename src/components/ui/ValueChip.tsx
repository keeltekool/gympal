import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

/**
 * A value chosen inside a list row (the cardio minutes): a 32 px chip on the row's meta line, where a strength row
 * says 3 × 12. A native select underneath: a tap opens the phone's picker; its text stays 16 px, or iOS zooms the page.
 * The select itself is 44 px tall (finish review R1: a finger's target) with a transparent 6 px border above and below
 * that the fill does not paint, so the chip draws at 32.
 */
export function ValueChip({ label, options, className, ...props }: Omit<ComponentProps<'select'>, 'children'> & {
  label: string
  options: readonly { value: string | number; label: string }[]
}) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <select
        aria-label={label}
        className="focus-ring h-11 appearance-none rounded-control border-y-6 border-transparent bg-(--inset) bg-clip-padding pr-7 pl-3 text-body-lg font-bold text-navy tabular-nums"
        {...props}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-navy" strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}
