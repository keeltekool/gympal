import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { TopBar } from './TopBar'

/**
 * A screen's frame (DESIGN.md): the TopBar with its title (or Train's logo), then the content centred up to 1200 px
 * with the app's side gutters, scrolling on the ground. `back` makes it a pushed page (Your club). `bar` is the
 * TopBar's second row. Session passes no title: no bar, the content clears the notch itself.
 */
export function Screen({ title, logo = false, back, action, bar, className, children }: {
  title?: string
  logo?: boolean
  back?: string
  action?: ReactNode
  bar?: ReactNode
  className?: string
  children: ReactNode
}) {
  const framed = Boolean(title || logo)
  return (
    <>
      {framed && <TopBar title={title} logo={logo} back={back ? { href: back } : undefined} action={action}>{bar}</TopBar>}
      <div className={cn(!framed && 'safe-top')}>
        <main className={cn('mx-auto w-full max-w-app px-4 pt-3 lg:px-8', framed ? 'lg:pt-4' : 'lg:pt-8', className)}>{children}</main>
      </div>
    </>
  )
}
