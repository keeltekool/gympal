'use client'

import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Tile } from '@/components/ui/Tile'
import { cn } from '@/lib/cn'
import { formatDay, formatMonth } from '@/lib/time'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/**
 * The month grid (spec 4.5, like the owner's sauna app): visit days crossed out in red with the date readable on top,
 * today ringed in navy, future days muted and not tappable. The arrows and a sideways swipe change the month; a mostly
 * vertical move stays the page's scroll.
 */
export function MonthCalendar({ month, days, today, canPrev, canNext, onMove, onPick }: {
  month: string
  days: string[]
  today: string
  canPrev: boolean
  canNext: boolean
  onMove: (by: -1 | 1) => void
  onPick: (day: string, visit: boolean) => void
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const [y, m] = month.split('-').map(Number)
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7 // Monday first
  const visits = new Set(days)

  function swipeEnd(x: number, y: number) {
    const from = start.current
    start.current = null
    if (!from) return
    const dx = x - from.x
    if (Math.abs(dx) < 48 || Math.abs(dx) < 2 * Math.abs(y - from.y)) return
    swiped.current = true // the tap that ends a swipe is not a day pick
    onMove(dx < 0 ? 1 : -1) // the parent keeps the range
  }

  return (
    <Tile className="p-tile-wide">
      <div className="flex items-center justify-between gap-2">
        <Arrow label="Previous month" show={canPrev} onClick={() => onMove(-1)}>
          <ChevronLeft />
        </Arrow>
        <div className="text-center">
          <h2 className="text-title font-bold">{formatMonth(month, true)}</h2>
          <p className="text-body text-muted">
            Visits: <span className="font-bold text-ink tabular-nums">{days.length}</span>
          </p>
        </div>
        <Arrow label="Next month" show={canNext} onClick={() => onMove(1)}>
          <ChevronRight />
        </Arrow>
      </div>

      <div
        className="mt-4 touch-pan-y"
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY }
          swiped.current = false
        }}
        onPointerUp={(e) => swipeEnd(e.clientX, e.clientY)}
        onPointerCancel={() => (start.current = null)}
        onClickCapture={(e) => {
          if (swiped.current && e.detail) e.stopPropagation() // keyboard clicks have detail 0
        }}
      >
        <div className="grid grid-cols-7 text-center text-micro font-bold text-muted" aria-hidden="true">
          {WEEKDAYS.map((d, i) => <span key={i}>{d}</span>)}
        </div>
        <ol className="mt-1 grid grid-cols-7 gap-y-1">
          {Array.from({ length: lead }, (_, i) => <li key={`lead${i}`} aria-hidden="true" />)}
          {Array.from({ length: count }, (_, i) => {
            const n = i + 1
            const day = `${month}-${String(n).padStart(2, '0')}`
            const visit = visits.has(day)
            const isToday = day === today
            const face = (
              <span
                className={cn(
                  'relative grid size-10 place-items-center rounded-control bg-surface tabular-nums transition-colors group-hover:bg-sunken group-active:bg-sunken',
                  isToday && 'border-2 border-navy',
                )}
              >
                {visit ? (
                  // The X runs across the date; a halo in the cell's colour hugs the digits, so they stay readable on top
                  <svg viewBox="0 0 40 40" className="absolute inset-0 size-full" aria-hidden="true">
                    <path d="M6 6 34 34M34 6 6 34" className="stroke-brand" strokeWidth="3" strokeLinecap="round" />
                    <text
                      x="20"
                      y="20"
                      textAnchor="middle"
                      dominantBaseline="central"
                      paintOrder="stroke"
                      strokeWidth="4"
                      strokeLinejoin="round"
                      className="fill-ink stroke-surface transition-colors group-hover:stroke-sunken group-active:stroke-sunken"
                    >
                      {n}
                    </text>
                  </svg>
                ) : (
                  <span className="tabular-nums">{n}</span>
                )}
              </span>
            )
            return (
              <li key={day} className="grid place-items-center">
                {day > today ? (
                  <span className="text-body-lg text-muted">{face}</span>
                ) : (
                  <button
                    type="button"
                    aria-label={`${formatDay(day, true)}${visit ? ', visit' : ''}`}
                    aria-current={isToday ? 'date' : undefined}
                    onClick={() => onPick(day, visit)}
                    className="group focus-ring hit-area relative rounded-control text-body-lg font-bold"
                  >
                    {face}
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </Tile>
  )
}

function Arrow({ label, show, onClick, children }: { label: string; show: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!show}
      onClick={onClick}
      className={cn('focus-ring grid size-11 shrink-0 place-items-center rounded-control text-navy transition-colors hover:bg-sunken active:bg-sunken [&_svg]:size-6 [&_svg]:stroke-[1.75]', !show && 'invisible')}
    >
      {children}
    </button>
  )
}
