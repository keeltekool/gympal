import type { ComponentProps, ReactNode } from 'react'
import { Check as CheckIcon, ChevronDown } from 'lucide-react'
import { cn } from './cn'

// ── Button ────────────────────────────────────────────────────────────────────

const BASE =
  'relative focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold uppercase tracking-caps whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4'

const VARIANT = {
  // The main action of a view
  primary: 'bg-brand text-on-brand hover:bg-brand-pressed active:bg-brand-pressed',
  // Beside a primary, or a tile's lesser action; its fill follows the surface (--inset)
  secondary: 'bg-(--inset) text-navy hover:bg-(--inset-pressed) active:bg-(--inset-pressed)',
  // No fill: low-stakes text actions, the top bar's action
  text: 'text-navy hover:bg-sunken active:bg-sunken',
  // No fill, red: destructive text actions
  danger: 'text-brand-text hover:bg-brand-tint active:bg-brand-tint',
}
// md beside text or inside a tile; lg alone in an ActionBar or a Sheet (the ladder). No other size.
const SIZE = { md: 'h-11 px-5 text-small', lg: 'h-14 px-8 text-body' }
// A text button at the edge of a tile or bar cancels 16 px of its side room (a tile's padding, the page's phone gutter), so
// its box stays inside the surface and its label sits 4 px in from the content edge
const BLEED = { start: '-ml-4', end: '-mr-4' }

export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof VARIANT
  size?: keyof typeof SIZE
  full?: boolean
  bleed?: keyof typeof BLEED
}

/** A button's look, for a link that must look like one. */
export const buttonClass = (variant: keyof typeof VARIANT = 'primary', size: keyof typeof SIZE = 'md', full = false) =>
  cn(BASE, VARIANT[variant], SIZE[size], full && 'w-full')

/** Every labelled action. Labels are written in sentence case and shown in capitals. */
export function Button({ variant = 'primary', size = 'md', full = false, bleed, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonClass(variant, size, full), bleed && BLEED[bleed], className)} {...props} />
}

// ── IconButton ────────────────────────────────────────────────────────────────

const ICON_BASE =
  'focus-ring relative grid shrink-0 place-items-center rounded-control transition-colors hover:bg-sunken active:bg-sunken disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-5'
// md: a 44 px button (the top bar's back arrow). row: drawn at 36 px inside a list row, its target still 44 px.
const ICON_SIZE = { md: 'size-11', row: 'size-9 hit-area' }
const ICON_TONE = { muted: 'text-muted', navy: 'text-navy' }
// At the edge of a tile or bar the button cancels the room around its 20 px icon, so the icon lines up with the edge
const ICON_BLEED = { md: { start: '-ml-3', end: '-mr-3' }, row: { start: '-ml-2', end: '-mr-2' } }

/** The md navy class alone, for a link that must look like one (a back arrow to a route). */
export const iconButtonClass = cn(ICON_BASE, ICON_SIZE.md, ICON_TONE.navy)

/** An icon-only action. The label is what a screen reader says and is required; the icon is the child. */
export function IconButton({ label, size = 'md', tone = 'navy', bleed, className, type = 'button', ...props }: ComponentProps<'button'> & {
  label: string
  size?: keyof typeof ICON_SIZE
  tone?: keyof typeof ICON_TONE
  bleed?: 'start' | 'end'
}) {
  return <button type={type} aria-label={label} className={cn(ICON_BASE, ICON_SIZE[size], ICON_TONE[tone], bleed && ICON_BLEED[size][bleed], className)} {...props} />
}

// ── TextLink, ActionRow, Tag ──────────────────────────────────────────────────

/** A name that opens something, set as text in the row it sits in. */
export function TextLink({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return <button type={type} className={cn('focus-ring rounded-photo text-left text-body-lg font-bold', className)} {...props} />
}

/**
 * A row of two or three lesser actions in equal cells: every cell the same width and height, whatever the labels.
 * Children are text or danger Buttons with `full`; a cell that does not apply is disabled, never removed.
 */
export function ActionRow({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('grid auto-cols-fr grid-flow-col', className)}>{children}</div>
}

/** A short red mark on a row: the one red word in a list, so it reads from across the room. */
export function Tag({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-control bg-brand-tint px-2.5 py-1 text-micro font-bold uppercase tracking-caps text-brand-text', className)}>
      {children}
    </span>
  )
}

// ── ValueChip ─────────────────────────────────────────────────────────────────

/**
 * A value chosen inside a list row: a 32 px chip on the row's meta line. A native select underneath: a tap opens the
 * phone's picker; its text stays 16 px, or iOS zooms the page. The select itself is 44 px tall (a finger's target) with
 * a transparent 6 px border above and below that the fill does not paint, so the chip draws at 32.
 */
export function ValueChip({ label, options, className, ...props }: Omit<ComponentProps<'select'>, 'children'> & {
  label: string
  options: readonly { value: string | number; label: string }[]
}) {
  return (
    <span className={cn('relative inline-flex', className)}>
      <select
        aria-label={label}
        className="focus-ring h-11 appearance-none rounded-control border-y-6 border-transparent bg-(--inset) bg-clip-padding pr-7 pl-3 text-body-lg font-bold text-navy tabular-nums"
        {...props}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-navy" strokeWidth={2} aria-hidden="true" />
    </span>
  )
}

// ── Check ─────────────────────────────────────────────────────────────────────

/** The navy tick in a 28 px circle: a done item, an item already picked. Drawn, not a control. */
export function CheckMark({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-7 shrink-0 place-items-center rounded-control bg-navy text-on-navy', className)} aria-hidden="true">
      <CheckIcon className="size-4" strokeWidth={3} />
    </span>
  )
}

/** The round tick of a list row: a 44 px target around a 28 px circle, navy when done. A checkbox to the screen reader. */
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
