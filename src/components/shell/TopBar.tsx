import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { IconButton, iconButtonClass } from '@/components/ui/IconButton'
import { cn } from '@/lib/cn'

/**
 * The top of every screen and overlay (DESIGN.md, the frame): on the phone a white sticky bar with a back arrow when
 * the view was pushed or opened over another, the title (or the logo on Train), at most one action; `children` is an
 * optional second row for a segmented control that must stay in view (`barOn="phone"` when the desktop composition
 * shows that control elsewhere). From lg the bar is the page's static title row on the ground, under the desktop
 * navigation, the second row's control at the right of the title, so desktop compositions keep their display-size title.
 * With `logo` there is no row from lg: the navigation has the logo, the title is for screen readers only.
 */
export function TopBar({ title, titleId, subtitle, logo = false, heading: Heading = 'h1', wrapTitle = false, back, action, barOn = 'all', children }: {
  title?: string
  titleId?: string
  /** A line under the title (Exercises' count, desktop only); the screen sets its visibility */
  subtitle?: ReactNode
  /** Train: the logo in place of the title (the title stays for screen readers) */
  logo?: boolean
  /** h1 on a page, h2 in an overlay */
  heading?: 'h1' | 'h2'
  /** A title that may be long (an overlay's exercise name) wraps and the bar grows; a page title stays one line */
  wrapTitle?: boolean
  /** A pushed page goes back to a route; an overlay calls back */
  back?: { href: string } | { onClick: () => void }
  action?: ReactNode
  barOn?: 'phone' | 'all'
  children?: ReactNode
}) {
  return (
    <header className="safe-top sticky top-0 z-10 bg-surface lg:static lg:bg-transparent">
      <div className={cn('mx-auto max-w-app', logo ? 'lg:sr-only' : 'lg:flex lg:items-end lg:justify-between lg:gap-6 lg:px-8 lg:pt-8')}>
        <div className="flex min-h-top-bar items-center gap-1 px-2 lg:h-auto lg:min-w-0 lg:flex-1 lg:px-0">
          {back && ('href' in back ? (
            <Link href={back.href} aria-label="Back" className={cn(iconButtonClass, 'lg:-ml-3')}><ArrowLeft /></Link>
          ) : (
            <IconButton label="Back" onClick={back.onClick} className="lg:-ml-3"><ArrowLeft /></IconButton>
          ))}
          {logo && <Logo className="ml-2 h-7 lg:hidden" />}
          <div className={cn('min-w-0 flex-1', !back && 'pl-2 lg:pl-0')}>
            <Heading id={titleId} className={cn('text-title font-bold lg:text-display', wrapTitle ? 'py-2 wrap-anywhere' : 'truncate', logo && 'sr-only')}>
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
