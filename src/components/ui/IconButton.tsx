import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const BASE = 'focus-ring relative grid shrink-0 place-items-center rounded-control transition-colors hover:bg-sunken active:bg-sunken disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-5 [&_svg]:stroke-[1.75]'
// md: a 44 px button (the top bar's back arrow, Session's swap). row: drawn at 36 px inside a list row, its target still 44 px.
const SIZE = { md: 'size-11', row: 'size-9 hit-area' }
const TONE = { muted: 'text-muted', navy: 'text-navy' }
// At the edge of a tile or bar the button cancels the room around its 20 px icon, so the icon lines up with the edge
const BLEED = { md: { start: '-ml-3', end: '-mr-3' }, row: { start: '-ml-2', end: '-mr-2' } }

/** The md navy class alone, for a link that must look like one (the top bar's back arrow to a route). */
export const iconButtonClass = cn(BASE, SIZE.md, TONE.navy)

/** An icon-only action. The label is what a screen reader says and is required; the icon is the child. */
export function IconButton({ label, size = 'md', tone = 'navy', bleed, className, type = 'button', ...props }: ComponentProps<'button'> & {
  label: string
  size?: keyof typeof SIZE
  tone?: keyof typeof TONE
  bleed?: 'start' | 'end'
}) {
  return <button type={type} aria-label={label} className={cn(BASE, SIZE[size], TONE[tone], bleed && BLEED[size][bleed], className)} {...props} />
}
