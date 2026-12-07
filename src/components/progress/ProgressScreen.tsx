'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Screen } from '@/components/shell/Screen'
import { Segmented } from '@/components/ui/Segmented'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import type { Summary as SummaryData } from '@/lib/summary'
import { addMonths } from '@/lib/time'
import { useOpenOnce } from '@/lib/use-open-once'
import type { DayDetail } from '@/lib/visits'
import { DaySheet } from './DaySheet'
import { MonthCalendar } from './MonthCalendar'
import { Summary } from './Summary'

type Month = { month: string; days: string[] }
type Picked = { day: string; visit: boolean; detail?: DayDetail; open: boolean; n: number }
const VIEWS = [{ value: 'month', label: 'Month' }, { value: 'summary', label: 'Summary' }] as const

/**
 * Progress (spec 4.5-4.7): `Month | Summary` on the phone, side by side from lg. Months run from `first` to the current
 * month; a month change keeps the shown grid until the new one arrives. After a visit is added or removed the grid
 * redraws at once and the page is read again (router.refresh): a new Summary, and no stale page left for Back.
 */
export function ProgressScreen({ today, first, initial, summary, openDay }: {
  today: string
  first: string
  initial: Month
  summary: SummaryData
  openDay: DayDetail | null
}) {
  const router = useRouter()
  const current = today.slice(0, 7)
  const [view, setView] = useState<'month' | 'summary'>('month')
  const [shown, setShown] = useState(initial)
  const [loadFailed, setLoadFailed] = useState(false)
  const [dayAsked, openedDay] = useOpenOnce('day') // Train's last-session row; the page read that day's detail
  const [picked, setPicked] = useState<Picked | null>(
    openDay && dayAsked ? { day: openDay.date, visit: openDay.visit, detail: openDay, open: true, n: 0 } : null,
  )
  const wanted = useRef(initial.month) // the month asked for last; quick taps move on from it, not from the shown one
  const shownMonth = useRef(initial.month)

  async function move(by: -1 | 1) {
    const target = addMonths(wanted.current, by)
    if (target < first || target > current) return
    wanted.current = target
    setLoadFailed(false)
    try {
      const res = await api(`/api/visits?month=${target}`)
      if (res.ok) {
        const { month, days }: Month = await res.json()
        if (wanted.current === month) {
          shownMonth.current = month
          setShown({ month, days })
        }
        return
      }
    } catch {}
    if (wanted.current === target) {
      wanted.current = shownMonth.current
      setLoadFailed(true)
    }
  }

  function close() {
    setPicked((p) => p && { ...p, open: false })
    openedDay()
  }

  function changed(day: string, visit: boolean) {
    close()
    setShown((v) => (v.month !== day.slice(0, 7) ? v : {
      ...v,
      days: visit ? [...new Set([...v.days, day])].sort() : v.days.filter((d) => d !== day),
    }))
    router.refresh()
  }

  return (
    <Screen>
      <h1 className="sr-only">Progress</h1>
      <div className="lg:hidden">
        <Segmented label="Progress" name="progress" options={VIEWS} value={view} onChange={setView} />
      </div>
      <div className="mt-3 grid items-start gap-3 lg:mt-0 lg:grid-cols-2 lg:gap-6">
        <div className={cn(view !== 'month' && 'hidden lg:block')}>
          <MonthCalendar
            month={shown.month}
            days={shown.days}
            today={today}
            canPrev={shown.month > first}
            canNext={shown.month < current}
            onMove={move}
            onPick={(day, visit) => setPicked((p) => ({ day, visit, open: true, n: (p?.n ?? 0) + 1 }))}
          />
          {loadFailed && <ErrorLine className="mt-3 text-center">{OFFLINE.load}</ErrorLine>}
        </div>
        <div className={cn(view !== 'summary' && 'hidden lg:block')}>
          <Summary data={summary} month={current} />
        </div>
      </div>
      {picked && <DaySheet key={picked.n} day={picked.day} visit={picked.visit} loaded={picked.detail} open={picked.open} onClose={close} onChanged={changed} />}
    </Screen>
  )
}
