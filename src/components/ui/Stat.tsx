import type { ReactNode } from 'react'
import { Tile } from './Tile'

/**
 * One number tile of the Summary: label, the number, what it counts. In a text value the numbers show at stat size and
 * the words around them smaller, like the sauna app's cards ("3 h 12 min", "€30.00", "2 days ago"); "Today" stays whole.
 */
export function Stat({ label, value, caption, className }: {
  label: string
  value: ReactNode
  caption?: string
  className?: string
}) {
  const parts = typeof value === 'string' && /\d/.test(value) ? value.split(/(\d[\d.,]*)/) : [value]
  return (
    <Tile className={className}>
      <p className="text-small font-bold text-muted">{label}</p>
      <p className="mt-1 text-stat font-bold tabular-nums">
        {parts.map((p, i) => (parts.length === 1 || i % 2 ? p : p && <span key={i} className="text-body-lg">{p}</span>))}
      </p>
      {caption && <p className="text-caption text-muted">{caption}</p>}
    </Tile>
  )
}
