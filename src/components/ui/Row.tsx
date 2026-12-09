import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { tileClass } from './Tile'

type Parts = {
  /** A photo or an icon at the left */
  leading?: ReactNode
  /** The name; a Tag may sit in it */
  title: ReactNode
  /** The line under the name */
  meta?: ReactNode
  /** A chevron, a tick, a Tag */
  trailing?: ReactNode
  /** Inside a tile already (the Vault's open row): no fill of its own */
  flat?: boolean
  className?: string
}
type ButtonRow = { as?: 'button'; href?: undefined } & Parts & Omit<ComponentProps<'button'>, 'title' | 'className'>
type LinkRow = { as: 'link'; href: string } & Parts & Omit<ComponentProps<typeof Link>, 'title' | 'className' | 'href'>

/**
 * A list row that is a tile (DESIGN.md): the Exercises rows, the Vault's rows, Train's last session, Settings' club.
 * As a button it opens or picks; as a link it navigates. Its title is one line (names are short) and its meta the
 * small muted line; the fill lifts on hover and press.
 */
export function Row({ as = 'button', leading, title, meta, trailing, flat = false, className, ...rest }: ButtonRow | LinkRow) {
  const classes = cn(
    flat ? 'on-surface rounded-tile p-tile' : tileClass,
    'focus-ring flex w-full items-center gap-3 text-left transition-colors hover:bg-sunken active:bg-sunken disabled:opacity-50',
    className,
  )
  const body = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block text-body-lg font-bold wrap-anywhere">{title}</span>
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
