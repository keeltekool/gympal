import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * A line that opens its text in place (Effort guidance), on a tile: a sunken box, the label, the chevron the Vault's rows
 * have. A native <details>, its 44 px summary the whole target.
 */
export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group rounded-tile bg-sunken">
      <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-tile px-4 text-small font-bold text-navy [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="size-5 shrink-0 text-muted group-open:rotate-180" strokeWidth={1.75} />
      </summary>
      <div className="px-4 pt-1 pb-3 text-body text-muted">{children}</div>
    </details>
  )
}
