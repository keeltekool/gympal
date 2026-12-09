import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { IconButton, iconButtonClass } from '@/components/ui/IconButton'
import { cn } from '@/lib/cn'

/**
 * The top of every screen and overlay (DESIGN.md, the frame): on the phone a white sticky bar with a back arrow when
 * the view was pushed or opened over another, the title (or the logo on Train), at most one action; `children` is an
 * optional second row for a segmented control that must stay in view. From lg the bar is the page's static title row
 * on the ground, under the desktop navigation, so desktop compositions keep their display-size title.
 */
export function TopBar({ title, titleId, logo = false, heading: Heading = 'h1', back, action, children }: {
  title?: string
  titleId?: string
  /** Train: the logo in place of the title (the title stays for screen readers) */
  logo?: boolean
  /** h1 on a page, h2 in an overlay */
  heading?: 'h1' | 'h2'
  /** A pushed page goes back to a route; an overlay calls back */
  back?: { href: string } | { onClick: () => void }
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="safe-top sticky top-0 z-10 bg-surface lg:static lg:bg-transparent">
      <div className="mx-auto flex h-top-bar max-w-app items-center gap-1 px-2 lg:h-auto lg:px-7 lg:pt-8">
        {back && ('href' in back ? (
          <Link href={back.href} aria-label="Back" className={iconButtonClass()}><ArrowLeft /></Link>
        ) : (
          <IconButton label="Back" onClick={back.onClick}><ArrowLeft /></IconButton>
        ))}
        {logo && <Logo className="ml-2 h-7 lg:hidden" />}
        <Heading id={titleId} className={cn('min-w-0 flex-1 truncate text-title font-bold lg:text-display', !back && 'pl-2', logo && 'sr-only lg:not-sr-only')}>
          {title}
        </Heading>
        {action}
      </div>
      {children && <div className="mx-auto max-w-app px-4 pb-2.5 lg:px-8 lg:pt-4 lg:pb-0">{children}</div>}
    </header>
  )
}
