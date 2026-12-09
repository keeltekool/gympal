import { Check as CheckIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

/** The navy tick in a 28 px circle: a done exercise, an exercise already in the routine. Drawn, not a control. */
export function CheckMark({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-7 shrink-0 place-items-center rounded-control bg-navy text-on-navy', className)} aria-hidden="true">
      <CheckIcon className="size-4" strokeWidth={3} />
    </span>
  )
}

/** The round tick of a session row: a 44 px target around a 28 px circle, navy when done. A checkbox to the screen reader. */
export function Check({ label, checked, onChange, className }: { label: string; checked: boolean; onChange: () => void; className?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn('focus-ring grid size-11 shrink-0 place-items-center rounded-control', className)}
    >
      {checked ? <CheckMark /> : <span className="size-7 rounded-control border-2 border-line bg-surface" />}
    </button>
  )
}
