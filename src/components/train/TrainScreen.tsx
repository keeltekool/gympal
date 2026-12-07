'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { Button, buttonClass } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Segmented } from '@/components/ui/Segmented'
import { HeroTile, tileClass } from '@/components/ui/Tile'
import { Screen } from '@/components/shell/Screen'
import { cn } from '@/lib/cn'
import { DURATION_OPTIONS, type Duration } from '@/lib/durations'
import { api, OFFLINE } from '@/lib/api-client'
import { formatDay, formatMonth, plural } from '@/lib/time'
import type { LastSession } from '@/lib/visits'

/** Train's picker (A1.4.5): Settings' three lengths, then Custom, the default workout. */
const LENGTHS = [...DURATION_OPTIONS, { value: 'custom' as const, label: 'Custom' }]

/**
 * Train (spec 4.2, A1.4.5): this month's visits, the length picker, START SESSION (the check-in), the last session.
 * Custom starts the default workout of the Vault, read on the server with the rest; with none it leads to the builder.
 */
export function TrainScreen({ month, monthVisits, lastSession, defaultMinutes, custom }: {
  month: string
  monthVisits: number
  lastSession: LastSession | null
  defaultMinutes: Duration
  custom: { id: string; name: string; minutes: number } | null
}) {
  const router = useRouter()
  const [length, setLength] = useState<Duration | 'custom'>(defaultMinutes)
  const [starting, setStarting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function start() {
    setStarting(true)
    setFailed(false)
    try {
      const res = await api('/api/session', 'POST', length === 'custom' ? { vaultId: custom?.id } : { minutes: length })
      if (res.ok) return router.replace('/workout') // stays "Starting…" until Session opens; Back never returns here mid-session
      if (res.status === 404) router.refresh() // the default went on another device: read it again (A1.8)
    } catch {}
    setFailed(true)
    setStarting(false)
  }

  return (
    <Screen className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <h1 className="sr-only">Train</h1>
        <HeroTile className="lg:col-start-2 lg:row-start-1">
          <Logo variant="onNavy" className="h-8 lg:hidden" />
          <p className="mt-5 text-heading font-bold lg:mt-0 lg:text-title">
            {formatMonth(month)}: <span className="tabular-nums">{monthVisits}</span> {monthVisits === 1 ? 'visit' : 'visits'}
          </p>
        </HeroTile>

        <div className="grid content-start gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:on-surface lg:rounded-tile lg:bg-surface lg:p-tile-wide">
          <Segmented label="Workout length" name="length" options={LENGTHS} value={length} onChange={setLength} />
          {length === 'custom' && (
            <p className="text-center text-body text-muted tabular-nums wrap-anywhere">
              {custom ? `${custom.name} · ${custom.minutes} min` : 'No routine yet.'}
            </p>
          )}
          {length === 'custom' && !custom ? (
            <Link href="/vault?open=new" className={buttonClass('primary', 'lg', true)}>Build a routine</Link>
          ) : (
            <Button size="lg" full disabled={starting} onClick={start}>
              {starting ? 'Starting…' : 'Start session'}
            </Button>
          )}
          {failed && (
            <ErrorLine className="text-center">{OFFLINE.start}</ErrorLine>
          )}
        </div>

        {lastSession && (
          <Link
            href={`/progress?day=${lastSession.day}`}
            className={cn(tileClass, 'focus-ring flex items-center gap-3 transition-colors hover:bg-sunken lg:col-start-2')}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-small font-bold text-muted">Last session</span>
              <span className="mt-0.5 block text-body-lg font-bold">
                {formatDay(lastSession.day)} · {lastSession.minutes} min ·{' '}
                {lastSession.source === 'manual' ? 'added by hand' : plural(lastSession.exercises, 'exercise')}
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
          </Link>
        )}
    </Screen>
  )
}
