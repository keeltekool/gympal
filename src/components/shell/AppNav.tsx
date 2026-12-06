'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bookmark, CalendarDays, Dumbbell, Settings, Zap, type LucideIcon } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { cn } from '@/lib/cn'

// Progress opens the old calendar until Phase 2 builds /progress (plan Task 1.8)
const TABS: { href: string; label: string; icon: LucideIcon; also?: string }[] = [
  { href: '/train', label: 'Train', icon: Zap },
  { href: '/calendar', label: 'Progress', icon: CalendarDays, also: '/progress' },
  { href: '/exercises', label: 'Exercises', icon: Dumbbell },
  { href: '/vault', label: 'Vault', icon: Bookmark },
  { href: '/settings', label: 'Settings', icon: Settings },
]

/**
 * The app's frame (spec §4, Navigation): a bottom tab bar on the phone, a top bar with the logo from lg. While a
 * session runs there is no navigation, only the Session screen.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  if (path.startsWith('/workout')) return children
  const active = (t: (typeof TABS)[number]) => path.startsWith(t.href) || (!!t.also && path.startsWith(t.also))

  return (
    <>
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
                aria-current={active(t) ? 'page' : undefined}
                className={cn(
                  'focus-ring flex h-10 items-center gap-2 rounded-control px-4 text-small font-bold transition-colors',
                  active(t) ? 'bg-brand-tint text-brand-text' : 'text-muted hover:bg-sunken hover:text-ink',
                )}
              >
                <t.icon className="size-4" strokeWidth={1.75} />
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="clear-tab-bar lg:pb-12">{children}</div>

      <nav aria-label="Main" className="safe-bottom-bar fixed inset-x-0 bottom-0 z-20 bg-surface lg:hidden">
        <div className="grid h-tab-bar grid-cols-5">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t) ? 'page' : undefined}
              className="focus-ring flex flex-col items-center justify-center gap-1"
            >
              <span className={cn('grid h-7 w-12 place-items-center rounded-control transition-colors', active(t) ? 'bg-brand-tint text-brand-text' : 'text-muted')}>
                <t.icon className="size-5" strokeWidth={1.75} />
              </span>
              <span className={cn('text-micro font-bold', active(t) ? 'text-ink' : 'text-muted')}>{t.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  )
}
