import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const BASE =
  'relative focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold uppercase tracking-caps whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:stroke-[1.75]'

const VARIANT = {
  // The main action of a view: START SESSION, END SESSION, SAVE
  primary: 'bg-brand text-on-brand hover:bg-brand-pressed active:bg-brand-pressed',
  // Beside a primary (Keep going, Cancel) or a lesser action (EDIT, ADD MEMBERSHIP); its fill follows the surface
  secondary: 'bg-(--inset) text-navy hover:bg-(--inset-pressed) active:bg-(--inset-pressed)',
  // No fill: low-stakes text actions (Save to Vault, Shuffle, the top bar's action)
  text: 'text-navy hover:bg-sunken active:bg-sunken',
  // No fill, red: destructive text actions (REMOVE VISIT, DELETE)
  danger: 'text-brand-text hover:bg-brand-tint active:bg-brand-tint',
}
// md beside text or inside a tile; lg alone in an ActionBar or a Sheet (DESIGN.md, the ladder)
const SIZE = { md: 'h-11 text-small', lg: 'h-14 px-8 text-body' }
// An md button's side room: 20 px inside a fill; 16 px without one, exactly what its bleed cancels
const ROOM = { primary: 'px-5', secondary: 'px-5', text: 'px-4', danger: 'px-4' }
// At a tile's or bar's edge a text button cancels its side room (as wide as a tile's padding and the page's phone gutter):
// the label sits on the content edge, the box stays inside the surface
const BLEED = { start: '-ml-4', end: '-mr-4' }

export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof VARIANT
  size?: keyof typeof SIZE
  full?: boolean
  bleed?: keyof typeof BLEED
}

/** A button's look, for a link that must look like one (the not-found page's way back, Train's BUILD A ROUTINE). */
export const buttonClass = (variant: keyof typeof VARIANT = 'primary', size: keyof typeof SIZE = 'md', full = false) =>
  cn(BASE, VARIANT[variant], SIZE[size], size === 'md' && ROOM[variant], full && 'w-full')

/** Every labelled action. Labels are written in sentence case and shown in capitals (spec §4). */
export function Button({ variant = 'primary', size = 'md', full = false, bleed, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonClass(variant, size, full), bleed && BLEED[bleed], className)} {...props} />
}
