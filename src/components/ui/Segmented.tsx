'use client'

import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Picks one of 2-5 values (length 30 | 45 | 60, Month | Summary, the library's five tabs). Native radios underneath: arrow keys, focus and the
 * screen reader's "1 of 3" come with them. The chosen one is a navy pill; the track follows the surface (--inset).
 * A label may be a node (Exercises puts each group's count beside its name). `null`: nothing chosen yet (the builder's
 * Create automatically). The radios' group name is the component's own: two copies of one control on a page (the
 * builder's tabs in the bar and in the library) never share it, or the hidden copy takes the check (finish review R1).
 * `fit` sizes each cell to its label where equal cells cannot hold them (the library's five tabs, the builder's focus).
 */
export function Segmented<T extends string | number>({ label, name: given, options, value, onChange, fit = false, className }: {
  label: string
  name?: string
  options: readonly { value: T; label: ReactNode }[]
  value: T | null
  onChange: (value: T) => void
  fit?: boolean
  className?: string
}) {
  const own = useId()
  const name = given ?? own
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex gap-1 rounded-control bg-(--inset) p-1', className)}>
      {options.map((o) => (
        <label key={String(o.value)} className={cn('relative cursor-pointer hit-area', fit ? 'flex-auto' : 'flex-1')}>
          <input
            type="radio"
            name={name}
            value={String(o.value)}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
            className="peer sr-only"
          />
          <span className={cn('relative z-1 flex h-10 items-center justify-center gap-1.5 rounded-control text-small font-bold whitespace-nowrap text-muted transition-colors peer-checked:bg-navy peer-checked:text-on-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand', fit ? 'px-1.5' : 'px-2')}>
            {o.label}
          </span>
        </label>
      ))}
    </div>
  )
}
