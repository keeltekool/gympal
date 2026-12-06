import type { ReactNode } from 'react'
import { Tile } from './Tile'

/** One number tile of the Summary: label, the number, what it counts. */
export function Stat({ label, value, caption, className }: {
  label: string
  value: ReactNode
  caption?: string
  className?: string
}) {
  return (
    <Tile className={className}>
      <p className="text-small font-bold text-muted">{label}</p>
      <p className="mt-1 text-stat font-bold tabular-nums">{value}</p>
      {caption && <p className="text-caption text-muted">{caption}</p>}
    </Tile>
  )
}
