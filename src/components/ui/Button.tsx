import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const BASE =
  'relative focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold uppercase tracking-caps whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4'

const VARIANT = {
  // The main action of a view: START SESSION, END SESSION, SAVE
  primary: 'bg-brand text-on-brand hover:bg-brand-pressed active:bg-brand-pressed',
  // Beside a primary (Keep going, Cancel) or a lesser action on a tile (EDIT, ADD MEMBERSHIP)
  secondary: 'bg-sunken text-navy hover:bg-sunken-pressed active:bg-sunken-pressed',
  // No fill: low-stakes or destructive text actions (REMOVE VISIT with `danger`)
  text: 'text-navy hover:bg-sunken active:bg-sunken',
}
const DANGER_TEXT = 'text-brand-text hover:bg-brand-tint active:bg-brand-tint'
const SECONDARY_ON_GROUND = 'bg-surface text-navy hover:bg-sunken active:bg-sunken'
const SIZE = { md: 'h-11 px-5 text-small', lg: 'h-14 px-8 text-body' }

export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof VARIANT
  size?: keyof typeof SIZE
  /** Red text (text variant) */
  danger?: boolean
  /** On the page ground a sunken fill would vanish: secondary turns white */
  onGround?: boolean
  full?: boolean
}

/** Every labelled action. Labels are written in sentence case and shown in capitals (spec §4). */
export function Button({ variant = 'primary', size = 'md', danger = false, onGround = false, full = false, className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        BASE,
        variant === 'text' && danger ? DANGER_TEXT : variant === 'secondary' && onGround ? SECONDARY_ON_GROUND : VARIANT[variant],
        SIZE[size],
        full && 'w-full',
        className,
      )}
      {...props}
    />
  )
}
