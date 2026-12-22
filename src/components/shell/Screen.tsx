import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { ActionBar } from './ActionBar'
import { TopBar } from './TopBar'

/**
 * A screen's frame (DESIGN.md): the TopBar with its title (or Train's logo), then the content centred up to 1200 px
 * with the app's side gutters, scrolling on the ground. `back` makes it a pushed page (the gym list, a gym's view). `bar` is the
 * TopBar's second row (`barOn="phone"` when desktop shows that control in the content). Session passes no title: its
 * hero is the header, so no bar, and the content clears the notch itself. `footer` is an ActionBar after the content
 * (Session's END SESSION): the screen becomes a column as tall as the screen, so the bar sits at the bottom edge on a
 * short page too; `footerOn="phone"` when desktop shows that action elsewhere.
 */
export function Screen({ title, subtitle, logo = false, back, action, bar, barOn, footer, footerOn = 'all', className, children }: {
  title?: string
  subtitle?: ReactNode
  logo?: boolean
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
      {framed && <TopBar title={title} subtitle={subtitle} logo={logo} back={back ? { href: back } : undefined} action={action} barOn={barOn}>{bar}</TopBar>}
      <div className={cn(Boolean(footer) && 'flex-1', !framed && 'safe-top')}>
        <main className={cn('mx-auto w-full max-w-app px-4 pt-3 lg:px-8', framed && !logo ? 'lg:pt-4' : 'lg:pt-8', className)}>{children}</main>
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
