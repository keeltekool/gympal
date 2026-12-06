'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { HeroTile, tileClass } from '@/components/ui/Tile'
import { cn } from '@/lib/cn'
import { formatDay, formatMonth } from '@/lib/time'
import type { LastSession } from '@/lib/visits'

const LENGTHS = [{ value: 30, label: '30 min' }, { value: 45, label: '45 min' }, { value: 60, label: '60 min' }] as const

/** Train (spec 4.2): this month's visits, the length picker, START SESSION (the check-in), the last session. */
export function TrainScreen({ month, monthVisits, lastSession, defaultMinutes }: {
  month: string
  monthVisits: number
  lastSession: LastSession | null
  defaultMinutes: 30 | 45 | 60
}) {
  const router = useRouter()
  const [minutes, setMinutes] = useState(defaultMinutes)
  const [starting, setStarting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function start() {
    setStarting(true)
    setFailed(false)
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ minutes }),
      })
      if (res.ok) return router.push('/workout') // stays "Starting…" until Session opens
    } catch {}
    setFailed(true)
    setStarting(false)
  }

  return (
    <div className="safe-top">
      <main className="mx-auto grid w-full max-w-5xl gap-3 px-4 pt-3 lg:grid-cols-2 lg:gap-4 lg:px-8 lg:pt-8">
        <h1 className="sr-only">Train</h1>
        <HeroTile className="lg:col-start-2 lg:row-start-1">
          <Logo variant="onNavy" className="h-8 lg:hidden" />
          <p className="mt-5 text-heading font-bold lg:mt-0 lg:text-title">
            {formatMonth(month)}: <span className="tabular-nums">{monthVisits}</span> {monthVisits === 1 ? 'visit' : 'visits'}
          </p>
        </HeroTile>

        <div className="grid content-start gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:rounded-tile lg:bg-surface lg:p-tile-wide">
          <Segmented label="Workout length" name="length" options={LENGTHS} value={minutes} onChange={setMinutes} onGround className="lg:bg-sunken" />
          <Button size="lg" full disabled={starting} onClick={start}>
            {starting ? 'Starting…' : 'Start session'}
          </Button>
          {failed && (
            <p role="alert" className="text-center text-small font-bold text-danger">Couldn&apos;t start. Check your connection.</p>
          )}
        </div>

        {lastSession && (
          <Link
            href={`/calendar?day=${lastSession.day}`}
            className={cn(tileClass, 'focus-ring flex items-center gap-3 transition-colors hover:bg-sunken lg:col-start-2')}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-small font-bold text-muted">Last session</span>
              <span className="mt-0.5 block text-body-lg font-bold">
                {formatDay(lastSession.day)} · {lastSession.minutes} min ·{' '}
                {lastSession.source === 'manual' ? 'added by hand' : `${lastSession.exercises} exercises`}
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
          </Link>
        )}
      </main>
    </div>
  )
}
