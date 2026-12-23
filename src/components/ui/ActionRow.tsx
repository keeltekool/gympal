import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * A row of two or three lesser actions in equal cells (EDIT · MAKE DEFAULT · DELETE): every cell the same width and
 * height, whatever the labels. Children are text or danger Buttons with `full`; a cell that does not apply is disabled,
 * never removed, so the row keeps its shape. Like any text button at a tile's edge the row cancels the tile's 16 px, which
 * gives the longest label room on a phone.
 */
export function ActionRow({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('-mx-4 grid auto-cols-fr grid-flow-col', className)}>{children}</div>
}
