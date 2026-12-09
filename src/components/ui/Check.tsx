import { Check as CheckIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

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
      <span className={cn('grid size-7 place-items-center rounded-control border-2 transition-colors', checked ? 'border-navy bg-navy text-on-navy' : 'border-line bg-surface')}>
        {checked && <CheckIcon className="size-4" strokeWidth={3} />}
      </span>
    </button>
  )
}
