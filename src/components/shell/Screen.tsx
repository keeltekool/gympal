import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { TopBar } from './TopBar'

/**
 * A screen's frame (DESIGN.md): the TopBar with its title (or Train's logo), then the content centred up to 1200 px
 * with the app's side gutters, scrolling on the ground. `back` makes it a pushed page (Your club). `bar` is the
 * TopBar's second row (`barOn="phone"` when desktop shows that control in the content). Session passes no title: its
 * hero is the header, so no bar, and the content clears the notch itself.
 */
export function Screen({ title, subtitle, logo = false, back, action, bar, barOn, className, children }: {
  title?: string
  subtitle?: ReactNode
  logo?: boolean
  back?: string
  action?: ReactNode
  bar?: ReactNode
  barOn?: 'phone' | 'all'
  className?: string
  children: ReactNode
}) {
  const framed = Boolean(title)
  return (
    <>
      {framed && <TopBar title={title} subtitle={subtitle} logo={logo} back={back ? { href: back } : undefined} action={action} barOn={barOn}>{bar}</TopBar>}
      <div className={cn(!framed && 'safe-top')}>
        <main className={cn('mx-auto w-full max-w-app px-4 pt-3 lg:px-8', framed ? 'lg:pt-4' : 'lg:pt-8', className)}>{children}</main>
      </div>
    </>
  )
}
