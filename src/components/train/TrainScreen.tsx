'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { Button, buttonClass } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Segmented } from '@/components/ui/Segmented'
import { Row } from '@/components/ui/Row'
import { HeroTile } from '@/components/ui/Tile'
import { Screen } from '@/components/shell/Screen'
import { DURATION_OPTIONS, type Duration } from '@/lib/durations'
import { FOCUS_OPTIONS, type Focus } from '@/lib/focus'
import type { LastStart } from '@/lib/sessions'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { formatDay, formatMonth, plural } from '@/lib/time'
import type { LastSession } from '@/lib/visits'

/** Train's picker (A1.4.5): Settings' three lengths, then Custom, the default workout. */
const LENGTHS = [...DURATION_OPTIONS, { value: 'custom' as const, label: 'Custom' }]

/**
 * Train (spec 4.2, A1.4.5; Spec update 6 §4.1): this month's visits, the length picker, the focus, START SESSION (the
 * check-in), the last session. It opens on the last start (Custom, or its length and focus). Custom starts the default
 * workout of the Vault, read on the server with the rest; with none it leads to the builder; the focus does not apply
 * to it. Kettlebell shows only at a gym with kettlebells.
 * Phone: the pickers, START and the last session sit at the bottom, in the thumb's reach. Custom's line and the error
 * line have their own room there, so nothing moves under the finger (DESIGN.md, tenet 6).
 */
export function TrainScreen({ month, monthVisits, lastSession, start: last, focuses: allowed, custom }: {
  month: string
  monthVisits: number
  lastSession: LastSession | null
  start: LastStart
  /** The focuses the selected gym can start (focusesAt) */
  focuses: Focus[]
  custom: { id: string; name: string; minutes: number } | null
}) {
  const router = useRouter()
  const [length, setLength] = useState<Duration | 'custom'>(last.kind === 'custom' ? 'custom' : last.minutes)
  const focuses = FOCUS_OPTIONS.filter((o) => allowed.includes(o.value))
  const [focus, setFocus] = useState<Focus>(allowed.includes(last.focus) ? last.focus : 'full-body')
  const [starting, setStarting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function start() {
    setStarting(true)
    setFailed(false)
    try {
      const res = await api('/api/session', 'POST', length === 'custom' ? { vaultId: custom?.id } : { minutes: length, focus })
      if (res.ok) return router.replace('/workout') // stays "Starting…" until Session opens; Back never returns here mid-session
      if (res.status === 404) router.refresh() // the default went on another device: read it again (A1.8)
    } catch {}
    setFailed(true)
    setStarting(false)
  }

  return (
    <Screen logo title="Train" className="flex flex-col max-lg:fill-phone lg:grid lg:grid-cols-[2fr_3fr] lg:grid-rows-[1fr_auto] lg:gap-x-8 lg:gap-y-4">
        <HeroTile className={cn('lg:col-start-2 lg:row-start-1 lg:grid lg:content-center', !lastSession && 'lg:row-span-2')}>
          <p className="text-body-lg font-bold text-on-navy-muted">
            {formatMonth(month)}: <span className="mx-0.5 text-display text-on-navy tabular-nums">{monthVisits}</span> {monthVisits === 1 ? 'visit' : 'visits'}
          </p>
        </HeroTile>

        <div className="grid content-start gap-3 max-lg:mt-auto max-lg:pt-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:gap-4">
          <Segmented label="Workout length" name="length" options={LENGTHS} value={length} onChange={setLength} />
          <div className="grid min-h-12 items-center">
            {length === 'custom' ? (
              <p className="text-center text-body text-muted tabular-nums wrap-anywhere">
                {custom ? `${custom.name} · ${custom.minutes} min` : 'No routine yet.'}
              </p>
            ) : (
              <Segmented label="Workout focus" name="focus" options={focuses} value={focus} onChange={setFocus} />
            )}
          </div>
          {length === 'custom' && !custom ? (
            <Link href="/vault?open=new" className={buttonClass('primary', 'lg', true)}>Build a routine</Link>
          ) : (
            <Button size="lg" full disabled={starting} onClick={start}>
              {starting ? 'Starting…' : 'Start session'}
            </Button>
          )}
          <div className={cn('max-lg:min-h-6', !failed && 'lg:hidden')}>
            {failed && <ErrorLine className="text-center">{OFFLINE.start}</ErrorLine>}
          </div>
        </div>

        {lastSession && (
          <Row
            as="link"
            href={`/progress?day=${lastSession.day}`}
            className="lg:col-start-2"
            label="Last session"
            title={<>{formatDay(lastSession.day)} · {lastSession.minutes} min · {lastSession.source === 'manual' ? 'added by hand' : plural(lastSession.exercises, 'exercise')}</>}
            trailing={<ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />}
          />
        )}
    </Screen>
  )
}
