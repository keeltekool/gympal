import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const BASE =
  'relative focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold uppercase tracking-caps whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4'

const VARIANT = {
  // The main action of a view: START SESSION, END SESSION, SAVE
  primary: 'bg-brand text-on-brand hover:bg-brand-pressed active:bg-brand-pressed',
  // Beside a primary (Keep going, Cancel) or a lesser action (EDIT, ADD MEMBERSHIP); its fill follows the surface
  secondary: 'bg-(--inset) text-navy hover:bg-(--inset-pressed) active:bg-(--inset-pressed)',
  // No fill: low-stakes text actions (Save to Vault, Shuffle, Back)
  text: 'text-navy hover:bg-sunken active:bg-sunken',
  // No fill, red: destructive text actions (REMOVE VISIT)
  danger: 'text-brand-text hover:bg-brand-tint active:bg-brand-tint',
}
// sm: the same 44 px target with less side room, for a row of three actions on a phone (the Vault's EDIT, MAKE DEFAULT, Delete)
const SIZE = { sm: 'h-11 px-3 text-small', md: 'h-11 px-5 text-small', lg: 'h-14 px-8 text-body' }

export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof VARIANT
  size?: keyof typeof SIZE
  full?: boolean
}

/** A button's look, for a link that must look like one (the not-found page's way back, Train's BUILD A ROUTINE). */
export const buttonClass = (variant: keyof typeof VARIANT = 'primary', size: keyof typeof SIZE = 'md', full = false) =>
  cn(BASE, VARIANT[variant], SIZE[size], full && 'w-full')

/** Every labelled action. Labels are written in sentence case and shown in capitals (spec §4). */
export function Button({ variant = 'primary', size = 'md', full = false, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonClass(variant, size, full), className)} {...props} />
}
