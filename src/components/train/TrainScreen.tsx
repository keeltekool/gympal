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
import { formatDay, formatMonth, plural } from '@/lib/time'
import type { LastSession } from '@/lib/visits'

/** Train's picker (A1.4.5): Settings' three lengths, then Custom, the default workout. */
const LENGTHS = [...DURATION_OPTIONS, { value: 'custom' as const, label: 'Custom' }]

/**
 * Train (spec 4.2, A1.4.5; Spec update 6 §4.1): this month's visits, the length picker, the focus, START SESSION (the
 * check-in), the last session. It opens on the last start (Custom, or its length and focus). Custom starts the default
 * workout of the Vault, read on the server with the rest; with none it leads to the builder; the focus does not apply
 * to it. Kettlebell shows only at a gym with kettlebells.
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
    <Screen logo title="Train" className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <HeroTile className="lg:col-start-2 lg:row-start-1">
          <p className="text-heading font-bold lg:text-title">
            {formatMonth(month)}: <span className="tabular-nums">{monthVisits}</span> {monthVisits === 1 ? 'visit' : 'visits'}
          </p>
        </HeroTile>

        <div className="grid content-start gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:on-surface lg:rounded-tile lg:bg-surface lg:p-tile-wide">
          <Segmented label="Workout length" name="length" options={LENGTHS} value={length} onChange={setLength} />
          {length !== 'custom' && <Segmented label="Workout focus" name="focus" options={focuses} value={focus} onChange={setFocus} />}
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
