'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Picks one of 2-4 values (length 30 | 45 | 60, Month | Summary). Native radios underneath: arrow keys, focus and the
 * screen reader's "1 of 3" come with them. The chosen one is a navy pill; the track follows the surface (--inset).
 * A label may be a node (Exercises puts each group's count beside its name). `null`: nothing chosen yet (the builder's
 * Create automatically).
 */
export function Segmented<T extends string | number>({ label, name, options, value, onChange, className }: {
  label: string
  name: string
  options: readonly { value: T; label: ReactNode }[]
  value: T | null
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex gap-1 rounded-control bg-(--inset) p-1', className)}>
      {options.map((o) => (
        <label key={String(o.value)} className="relative flex-1 cursor-pointer">
          <input
            type="radio"
            name={name}
            value={String(o.value)}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
            className="peer sr-only"
          />
          <span className="flex h-10 items-center justify-center gap-1.5 rounded-control px-2 text-small font-bold whitespace-nowrap text-muted transition-colors peer-checked:bg-navy peer-checked:text-on-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
            {o.label}
          </span>
        </label>
      ))}
    </div>
  )
}
