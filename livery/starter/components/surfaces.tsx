import type { ComponentProps, ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton, ValueChip } from './actions'
import { cn } from './cn'

// ── Tiles ─────────────────────────────────────────────────────────────────────

/** A white tile on the ground. Never a tile inside a tile: inside one, use bg-sunken. */
export const tileClass = 'on-surface rounded-tile bg-surface p-tile'

export function Tile({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(tileClass, className)} {...props} />
}

/**
 * The navy header tile. Text on it: on-navy, on-navy-muted. As a screen's header its `title` is the page's h1 and
 * `action` sits at its right (desktop's one action).
 */
export function HeroTile({ title, action, className, children, ...props }: ComponentProps<'div'> & { title?: ReactNode; action?: ReactNode }) {
  return (
    <div className={cn('rounded-tile bg-navy p-tile-wide text-on-navy', className)} {...props}>
      {title && (
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-body-lg font-bold">{title}</h1>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

/** One number tile: label, the number, what it counts. */
export function Stat({ label, value, caption, className }: { label: string; value: ReactNode; caption?: string; className?: string }) {
  return (
    <Tile className={className}>
      <p className="text-small font-bold text-muted">{label}</p>
      <p className="mt-1 text-stat font-bold tabular-nums">{value}</p>
      {caption && <p className="text-caption text-muted">{caption}</p>}
    </Tile>
  )
}

/** A photo's place in a row: a sunken square with the photo radius. The app puts its image here. */
export function Photo({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const SIZE = { sm: 'size-10', md: 'size-14', lg: 'size-16' }
  return <span className={cn('block shrink-0 rounded-photo bg-sunken', SIZE[size], className)} aria-hidden="true" />
}

// ── Row ───────────────────────────────────────────────────────────────────────

type Parts = {
  /** A photo or an icon at the left */
  leading?: ReactNode
  /** A small muted line above the name */
  label?: ReactNode
  /** The name */
  title: ReactNode
  /** The line under the name */
  meta?: ReactNode
  /** A chevron, a tick, a Tag */
  trailing?: ReactNode
  /** Inside a tile already (an open row): no fill of its own */
  flat?: boolean
  /** The one shown in the desktop panel: tinted from lg */
  selected?: boolean
  className?: string
}
type ButtonRow = { href?: undefined } & Parts & Omit<ComponentProps<'button'>, 'title' | 'className'>
type LinkRow = { href: string } & Parts & Omit<ComponentProps<'a'>, 'title' | 'className' | 'href'>

/**
 * A list row that is a tile: a photo, an optional label, the name, a meta line, a trailing mark. As a button it opens
 * or picks; with `href` it navigates (a plain anchor; the app wraps its own router link). Its title wraps when long (a
 * name is never cut) and its meta is the small muted line; the fill lifts on hover and press. In a grid of rows pass
 * `h-full` so they line up (never when the list item holds anything else: a percentage height then hides the sibling).
 */
export function Row({ leading, label, title, meta, trailing, flat = false, selected = false, className, ...rest }: ButtonRow | LinkRow) {
  const classes = cn(
    flat ? 'on-surface rounded-tile p-tile' : tileClass,
    'focus-ring flex w-full items-center gap-3 text-left transition-colors disabled:opacity-50',
    selected ? 'lg:bg-brand-tint hover:bg-sunken lg:hover:bg-brand-tint active:bg-sunken' : 'hover:bg-sunken active:bg-sunken',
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
  if (rest.href !== undefined) {
    const { href, ...link } = rest as Omit<LinkRow, keyof Parts>
    return <a href={href} className={classes} {...link}>{body}</a>
  }
  const { type = 'button', ...button } = rest as Omit<ButtonRow, keyof Parts>
  return <button type={type} className={classes} {...button}>{body}</button>
}

/**
 * A row of an editable list inside a tile (the parent `<li>` holds the grip): a 40 px photo, the name on one line, the
 * meta line with a plain figure or a ValueChip, and ✕. Spacing goes on the parent list, never on the `<li>`.
 */
export function ListRow({ name, meta, value, onValue, onRemove }: {
  name: string
  meta?: ReactNode
  /** A value chosen in the row, drawn as a ValueChip where other rows show their figure */
  value?: { label: string; options: readonly { value: number; label: string }[]; current: number }
  onValue?: (value: number) => void
  onRemove: () => void
}) {
  return (
    <>
      <Photo size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-lg font-bold">{name}</p>
        <p className="flex items-center gap-1.5 text-small text-muted">
          {value ? (
            <ValueChip label={`${value.label} of ${name}`} options={value.options} value={value.current} onChange={(e) => onValue?.(Number(e.target.value))} />
          ) : null}
          {meta && <span>{meta}</span>}
        </p>
      </div>
      <IconButton label={`Remove ${name}`} tone="muted" size="row" bleed="end" onClick={onRemove}><X /></IconButton>
    </>
  )
}

/** The status text of an ActionBar: the figure, and what it counts under it (read aloud as one line). */
export function BarText({ main, sub, live = false }: { main: ReactNode; sub?: ReactNode; live?: boolean }) {
  return (
    <p className="min-w-0 text-body-lg font-bold tabular-nums" aria-live={live ? 'polite' : undefined}>
      {main}
      {sub && (
        <>
          <span className="sr-only"> · </span>
          <span className="block text-small font-normal text-muted">{sub}</span>
        </>
      )}
    </p>
  )
}

/** A thin progress line on a navy hero (`onNavy`) or on a white tile. */
export function ProgressLine({ fraction, onNavy = false, className }: { fraction: number; onNavy?: boolean; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-control', onNavy ? 'bg-navy-track' : 'bg-sunken', className)} aria-hidden="true">
      <div className={cn('h-full rounded-control', onNavy ? 'bg-on-navy' : 'bg-navy')} style={{ width: `${Math.round(fraction * 100)}%` }} />
    </div>
  )
}
