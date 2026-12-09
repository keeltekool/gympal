import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { IconButton, iconButtonClass } from './actions'
import { cn } from './cn'

// ── Mark ──────────────────────────────────────────────────────────────────────

/** The brand's slot: a dashed box where the app's own mark goes (Livery stores no logos). */
export function Mark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-7 items-center rounded-photo border border-dashed border-line px-3 text-small font-bold text-muted', className)}>
      Mark
    </span>
  )
}

// ── TopBar ────────────────────────────────────────────────────────────────────

/**
 * The top of every screen and overlay: on the phone a white sticky bar (52 px plus the notch) with a back arrow when the
 * view was pushed or opened over another, the title (or the mark on the home screen), at most one action; `children` is
 * an optional second row for a Segmented control that must stay in view (`barOn="phone"` when the desktop composition
 * shows that control elsewhere). From lg the bar is the page's static title row on the ground, under the desktop
 * navigation, the second row's control at the right of the title.
 */
export function TopBar({ title, titleId, subtitle, mark = false, heading: Heading = 'h1', wrapTitle = false, back, action, barOn = 'all', children }: {
  title?: string
  titleId?: string
  /** A line under the title (desktop only, by the screen's choice) */
  subtitle?: ReactNode
  /** The home screen: the mark in place of the title (the title stays for screen readers) */
  mark?: boolean
  /** h1 on a page, h2 in an overlay */
  heading?: 'h1' | 'h2'
  /** A title that may be long (an overlay's item name) wraps and the bar grows; a page title stays one line */
  wrapTitle?: boolean
  /** A pushed page goes back to a route; an overlay calls back */
  back?: { href: string } | { onClick: () => void }
  action?: ReactNode
  barOn?: 'phone' | 'all'
  children?: ReactNode
}) {
  return (
    <header className="safe-top sticky top-0 z-10 bg-surface lg:static lg:bg-transparent">
      <div className="mx-auto max-w-app lg:flex lg:items-end lg:justify-between lg:gap-6 lg:px-8 lg:pt-8">
        <div className="flex min-h-top-bar items-center gap-1 px-2 lg:h-auto lg:min-w-0 lg:flex-1 lg:px-0">
          {back && ('href' in back ? (
            <a href={back.href} aria-label="Back" className={cn(iconButtonClass, 'lg:-ml-3')}><ArrowLeft /></a>
          ) : (
            <IconButton label="Back" onClick={back.onClick} className="lg:-ml-3"><ArrowLeft /></IconButton>
          ))}
          {mark && <Mark className="ml-2 lg:hidden" />}
          <div className={cn('min-w-0 flex-1', !back && 'pl-2 lg:pl-0')}>
            <Heading id={titleId} className={cn('text-title font-bold lg:text-display', wrapTitle ? 'py-2 wrap-anywhere' : 'truncate', mark && 'sr-only')}>
              {title}
            </Heading>
            {subtitle}
          </div>
          {action}
        </div>
        {children && <div className={cn('px-4 pb-2.5 lg:px-0 lg:pb-0', barOn === 'phone' && 'lg:hidden')}>{children}</div>}
      </div>
    </header>
  )
}

// ── ActionBar ─────────────────────────────────────────────────────────────────

/**
 * The white bar at the bottom of an overlay (SAVE, DONE) or of a screen without navigation: a status text and one md
 * Button, or one lg Button on its own. It stays in the flow after the content and sticks to the screen's bottom edge, so
 * nothing has to clear it. Screens get it through `Screen`'s `footer` and overlays through `Overlay`'s, which own the
 * screen-high column it needs. The home bar's inset is inside it.
 */
export function ActionBar({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('safe-bottom-bar sticky bottom-0 z-10 shrink-0 bg-surface', className)}>
      <div className="mx-auto flex max-w-app items-center justify-between gap-4 px-4 py-3 lg:px-8">{children}</div>
    </div>
  )
}

// ── Screen ────────────────────────────────────────────────────────────────────

/**
 * A screen's frame: the TopBar with its title (or the mark), then the content centred up to 1200 px with the app's side
 * gutters, scrolling on the ground. `back` makes it a pushed page. `bar` is the TopBar's second row. A screen that passes
 * no title has no bar (its hero tile is the header) and clears the notch itself. `footer` is an ActionBar after the
 * content: the screen becomes a column as tall as the screen, so the bar sits at the bottom edge on a short page too;
 * `footerOn="phone"` when desktop shows that action elsewhere.
 */
export function Screen({ title, subtitle, mark = false, back, action, bar, barOn, footer, footerOn = 'all', className, children }: {
  title?: string
  subtitle?: ReactNode
  mark?: boolean
  back?: string
  action?: ReactNode
  bar?: ReactNode
  barOn?: 'phone' | 'all'
  footer?: ReactNode
  footerOn?: 'phone' | 'all'
  className?: string
  children: ReactNode
}) {
  const framed = Boolean(title)
  const body = (
    <>
      {framed && <TopBar title={title} subtitle={subtitle} mark={mark} back={back ? { href: back } : undefined} action={action} barOn={barOn}>{bar}</TopBar>}
      <div className={cn(Boolean(footer) && 'flex-1', !framed && 'safe-top')}>
        <main className={cn('mx-auto w-full max-w-app px-4 pt-3 lg:px-8', framed ? 'lg:pt-4' : 'lg:pt-8', className)}>{children}</main>
      </div>
    </>
  )
  if (!footer) return body
  return (
    <div className="flex min-h-dvh flex-col">
      {body}
      <ActionBar className={cn(footerOn === 'phone' && 'lg:hidden')}>{footer}</ActionBar>
    </div>
  )
}

// ── Navigation ────────────────────────────────────────────────────────────────

export type Tab = { href: string; label: string; icon: ReactNode }

/** Desktop (lg): a 64 px white bar with the mark and the root tabs as pills; the current one in the brand tint. */
export function DesktopNav({ tabs, current }: { tabs: Tab[]; current: string }) {
  return (
    <header className="sticky top-0 z-20 hidden bg-surface lg:block">
      <div className="mx-auto flex h-16 max-w-app items-center justify-between px-8">
        <a href={tabs[0]?.href ?? '/'} className="focus-ring rounded-photo" aria-label="Home"><Mark /></a>
        <nav aria-label="Main" className="flex gap-1">
          {tabs.map((t) => (
            <a
              key={t.href}
              href={t.href}
              aria-current={t.href === current ? 'page' : undefined}
              className="focus-ring flex h-10 items-center gap-2 rounded-control px-4 text-small font-bold text-muted transition-colors hover:bg-sunken hover:text-ink aria-[current=page]:bg-brand-tint aria-[current=page]:text-brand-text [&_svg]:size-4"
            >
              {t.icon}
              {t.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

/** Phone: the fixed 60 px white bottom tab bar, the current tab marked with a tint pill behind its icon. */
export function TabBar({ tabs, current }: { tabs: Tab[]; current: string }) {
  return (
    <nav aria-label="Main" className="safe-bottom-bar fixed inset-x-0 bottom-0 z-20 bg-surface lg:hidden">
      <div className="grid h-tab-bar grid-cols-5">
        {tabs.map((t) => (
          <a key={t.href} href={t.href} aria-current={t.href === current ? 'page' : undefined} className="group focus-ring flex flex-col items-center justify-center gap-1">
            <span className="grid h-7 w-12 place-items-center rounded-control text-muted transition-colors group-aria-[current=page]:bg-brand-tint group-aria-[current=page]:text-brand-text [&_svg]:size-5">
              {t.icon}
            </span>
            <span className="text-micro font-bold text-muted group-aria-[current=page]:text-ink">{t.label}</span>
          </a>
        ))}
      </div>
    </nav>
  )
}

/** A root screen's shell: the desktop nav, the content clearing the phone's tab bar, the tab bar. */
export function AppShell({ tabs, current, children }: { tabs: Tab[]; current: string; children: ReactNode }) {
  return (
    <>
      <DesktopNav tabs={tabs} current={current} />
      <div className="clear-tab-bar lg:pb-12">{children}</div>
      <TabBar tabs={tabs} current={current} />
    </>
  )
}
