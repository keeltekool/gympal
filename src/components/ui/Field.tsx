import { useId, type ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** A labelled input with its error line under it (spec 4.10). Inputs are the one place with a border. */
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
