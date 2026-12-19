'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from './cn'

/**
 * Picks one of 2 to 4 values. Native radios underneath: arrow keys, focus and the screen reader's "1 of 3" come with
 * them. The chosen one is a navy pill; the track follows the surface (--inset: white on the ground, sunken on a tile).
 * A label may be a node (a count beside a name). `null`: nothing chosen yet. The radios' group name is the component's
 * own, so two copies of one control on a page (in a bar and in the content) never share it.
 */
export function Segmented<T extends string | number>({ label, name: given, options, value, onChange, fit = false, className }: {
  label: string
  name?: string
  options: readonly { value: T; label: ReactNode }[]
  value: T | null
  onChange: (value: T) => void
  /** Cells sized to their labels where equal cells cannot hold them (five tabs, a long word on a narrow tile) */
  fit?: boolean
  className?: string
}) {
  const own = useId()
  const name = given ?? own
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex gap-1 rounded-control bg-(--inset) p-1', className)}>
      {options.map((o) => (
        <label key={String(o.value)} className={cn('relative cursor-pointer', fit ? 'flex-auto' : 'flex-1')}>
          <input
            type="radio"
            name={name}
            value={String(o.value)}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
            className="peer sr-only"
          />
          <span className={cn('flex h-10 items-center justify-center gap-1.5 rounded-control text-small font-bold whitespace-nowrap text-muted transition-colors peer-checked:bg-navy peer-checked:text-on-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand', fit ? 'px-1.5' : 'px-2')}>
            {o.label}
          </span>
        </label>
      ))}
    </div>
  )
}

/** A labelled input with its error line under it. Inputs are the one place with a border. */
export function Field({ label, error, className, ...props }: ComponentProps<'input'> & { label: string; error?: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="text-small font-bold text-muted">{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          'focus-ring mt-1 block h-12 w-full min-w-0 appearance-none rounded-field border bg-surface px-4 text-left text-body-lg text-ink placeholder:text-muted',
          error ? 'border-danger' : 'border-line',
        )}
        {...props}
      />
      {error && <p id={`${id}-error`} className="mt-1 text-small font-bold text-danger">{error}</p>}
    </div>
  )
}

/** A failed action's line, under the control it belongs to: what went wrong and what to do. */
export function ErrorLine({ className, children }: { className?: string; children: ReactNode }) {
  return <p role="alert" className={cn('text-small font-bold text-danger', className)}>{children}</p>
}
