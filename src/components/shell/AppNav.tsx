'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bookmark, CalendarDays, Dumbbell, Settings, Zap } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'

// Progress opens the old calendar until Phase 2 builds /progress
const TABS = [
  { href: '/train', label: 'Train', icon: Zap },
  { href: '/calendar', label: 'Progress', icon: CalendarDays },
  { href: '/exercises', label: 'Exercises', icon: Dumbbell },
  { href: '/vault', label: 'Vault', icon: Bookmark },
  { href: '/settings', label: 'Settings', icon: Settings },
]

const useCurrent = () => {
  const path = usePathname()
  return (href: string) => (path.startsWith(href) ? ('page' as const) : undefined)
}

/** Desktop (lg): the logo and the five tabs (spec §4, Navigation). The Session route has no navigation at all. */
export function TopBar() {
  const current = useCurrent()
  return (
    <header className="sticky top-0 z-20 hidden bg-surface lg:block">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-8">
        <Link href="/train" className="focus-ring rounded-photo" aria-label="GymPal 24/7, Train">
          <Logo className="h-7" />
        </Link>
        <nav aria-label="Main" className="flex gap-1">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={current(t.href)}
              className="focus-ring flex h-10 items-center gap-2 rounded-control px-4 text-small font-bold text-muted transition-colors hover:bg-sunken hover:text-ink aria-[current=page]:bg-brand-tint aria-[current=page]:text-brand-text"
            >
              <t.icon className="size-4" strokeWidth={1.75} />
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}

/** Phone: the bottom tab bar, the active tab marked with a red pill. */
export function TabBar() {
  const current = useCurrent()
  return (
    <nav aria-label="Main" className="safe-bottom-bar fixed inset-x-0 bottom-0 z-20 bg-surface lg:hidden">
      <div className="grid h-tab-bar grid-cols-5">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} aria-current={current(t.href)} className="group focus-ring flex flex-col items-center justify-center gap-1">
            <span className="grid h-7 w-12 place-items-center rounded-control text-muted transition-colors group-aria-[current=page]:bg-brand-tint group-aria-[current=page]:text-brand-text">
              <t.icon className="size-5" strokeWidth={1.75} />
            </span>
            <span className="text-micro font-bold text-muted group-aria-[current=page]:text-ink">{t.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
