'use client'

import { cn } from '@/lib/cn'

/**
 * Picks one of 2-4 values (length 30 | 45 | 60, Month | Summary). Native radios underneath: arrow keys, focus and the
 * screen reader's "1 of 3" come with them. The chosen one is a navy pill; the track follows the surface (--inset).
 * An option's `note` is a count beside its label (Upper body 19), in the regular weight.
 */
export function Segmented<T extends string | number>({ label, name, options, value, onChange, className }: {
  label: string
  name: string
  options: readonly { value: T; label: string; note?: string }[]
  value: T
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
            {o.note && <span className="font-normal tabular-nums">{o.note}</span>}
          </span>
        </label>
      ))}
    </div>
  )
}
