'use client'

import { cn } from '@/lib/cn'

/**
 * Picks one of 2-4 values (length 30 | 45 | 60, Month | Summary). Native radios underneath: arrow keys, focus and the
 * screen reader's "1 of 3" come with them. The chosen one is a navy pill.
 */
export function Segmented<T extends string | number>({ label, name, options, value, onChange, onGround = false, className }: {
  label: string
  name: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  /** On the page ground the track is white, inside a white tile it is sunken */
  onGround?: boolean
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex gap-1 rounded-control p-1', onGround ? 'bg-surface' : 'bg-sunken', className)}>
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
          <span className="flex h-10 items-center justify-center rounded-control px-3 text-small font-bold text-muted transition-colors peer-checked:bg-navy peer-checked:text-on-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
            {o.label}
          </span>
        </label>
      ))}
    </div>
  )
}
