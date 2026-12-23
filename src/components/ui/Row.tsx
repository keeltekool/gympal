import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { tileClass } from './Tile'

type Parts = {
  /** A photo or an icon at the left */
  leading?: ReactNode
  /** A small muted line above the name (Train's "Last session") */
  label?: ReactNode
  /** The name */
  title: ReactNode
  /** The line under the name */
  meta?: ReactNode
  /** A chevron, a tick, a Tag */
  trailing?: ReactNode
  /** Inside a tile already (the Vault's open row): no fill of its own */
  flat?: boolean
  /** The one shown in the desktop panel (the Vault): tinted from lg */
  selected?: boolean
  className?: string
}
type ButtonRow = { as?: 'button'; href?: undefined } & Parts & Omit<ComponentProps<'button'>, 'title' | 'className'>
type LinkRow = { as: 'link'; href: string } & Parts & Omit<ComponentProps<typeof Link>, 'title' | 'className' | 'href'>

/**
 * A list row that is a tile (DESIGN.md): the Exercises rows, the Vault's rows, Train's last session. As a button it
 * opens or picks; as a link it navigates. Its title wraps when long (a library name is never cut) and its meta is the
 * small muted line; the fill lifts on hover and press. In a grid of rows pass `h-full` so they line up (never when the
 * list item holds anything else: a percentage height in a grid item then hides the sibling).
 */
export function Row({ as = 'button', leading, label, title, meta, trailing, flat = false, selected = false, className, ...rest }: ButtonRow | LinkRow) {
  const classes = cn(
    flat ? 'on-surface rounded-tile p-tile' : tileClass,
    'focus-ring flex w-full items-center gap-3 text-left transition-colors disabled:opacity-50',
    selected ? 'lg:on-tint lg:bg-brand-tint hover:bg-sunken lg:hover:bg-brand-tint active:bg-sunken' : 'hover:bg-sunken active:bg-sunken',
    className,
  )
  const body = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        {label && <span className="block text-small font-bold text-muted">{label}</span>}
        <span className={cn('block text-body-lg font-bold wrap-anywhere', label ? 'mt-0.5' : undefined)}>{title}</span>
        {meta && <span className="block text-small text-muted tabular-nums">{meta}</span>}
      </span>
      {trailing}
    </>
  )
  if (as === 'link') {
    const { href, ...link } = rest as Omit<LinkRow, keyof Parts | 'as'>
    return <Link href={href} className={classes} {...link}>{body}</Link>
  }
  const { type = 'button', ...button } = rest as Omit<ButtonRow, keyof Parts | 'as'>
  return <button type={type} className={classes} {...button}>{body}</button>
}
