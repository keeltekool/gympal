'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Stat } from '@/components/ui/Stat'
import { HeroTile, Tile } from '@/components/ui/Tile'
import { cn } from '@/lib/cn'
import { formatEuros } from '@/lib/membership'
import type { Summary as SummaryData } from '@/lib/summary'
import { formatDate, formatDuration, formatMonth } from '@/lib/time'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const NO_VISITS = <span className="text-body-lg">No visits yet</span>

/**
 * Progress, Summary (spec 4.7, like the sauna app's number cards): the membership hero, the overall tiles and one row
 * per month the membership touches. Without a membership: the add tile and all-time numbers. Monthly and overall only.
 */
export function Summary({ data, month }: { data: SummaryData; month: string }) {
  const router = useRouter()
  const m = data.membership
  const addMembership = (
    <Button variant="secondary" onClick={() => router.push('/settings?membership')}>Add membership</Button>
  )
  const busiest = Math.max(12, ...data.months.map((r) => r.visits)) // one visit is never a full bar

  return (
    <section aria-label="Summary" className="grid gap-3">
      {m ? (
        <HeroTile>
          <p className="text-display font-bold tabular-nums">
            {m.state === 'upcoming' ? `Starts ${formatDate(m.start)}` : m.state === 'ended' ? `Ended ${formatDate(m.end)}` : `Day ${m.dayN} of ${m.daysTotal}`}
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-control bg-navy-track" aria-hidden="true">
            <div className="h-full rounded-control bg-on-navy" style={{ width: `${(m.dayN / m.daysTotal) * 100}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-small text-on-navy-muted">
            {m.state === 'active' && <span className="font-bold text-on-navy tabular-nums">{plural(m.daysLeft, 'day')} left</span>}
            <span className="tabular-nums">{formatDate(m.start)} to {formatDate(m.end)}</span>
          </div>
        </HeroTile>
      ) : (
        <Tile className="grid justify-items-start gap-4">
          <p className="text-body-lg font-bold">Add your membership to see how much of it you use.</p>
          {addMembership}
        </Tile>
      )}
      {m?.state === 'ended' && <div>{addMembership}</div>}

      <h2 className="mt-3 text-heading font-bold">Overall</h2>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Visits" value={String(data.visits)} caption={m ? 'in this membership' : 'in total'} />
        <Stat label="Gym time" value={formatDuration(data.seconds)} caption="in total" />
        <Stat label="Average" value={formatDuration(data.averageSeconds)} caption="per visit" />
        {m?.priceCents != null && (
          <Stat label="Cost per visit" value={data.costPerVisitCents === null ? NO_VISITS : formatEuros(data.costPerVisitCents)} />
        )}
        {m && (
          <Stat
            label="Last visit"
            className={cn(m.priceCents != null && 'col-span-2')}
            value={data.daysSinceLastVisit === null ? NO_VISITS : data.daysSinceLastVisit === 0 ? 'Today' : `${plural(data.daysSinceLastVisit, 'day')} ago`}
          />
        )}
      </div>

      {m && (
        <>
          <h2 className="mt-3 text-heading font-bold">By month</h2>
          <Tile className="grid gap-4">
            {data.months.map((r) => {
              const future = r.month > month
              const now = r.month === month
              return (
                <div key={r.month}>
                  <div className="flex items-baseline justify-between gap-3 text-small">
                    <span className={cn('font-bold', now && 'text-brand-text')}>{formatMonth(r.month, true, true)}</span>
                    {!future && <span className="text-muted tabular-nums">{plural(r.visits, 'visit')} · {formatDuration(r.seconds)}</span>}
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-control bg-sunken" aria-hidden="true">
                    {!future && (
                      <div className={cn('h-full rounded-control', now ? 'bg-brand' : 'bg-navy')} style={{ width: `${(r.visits / busiest) * 100}%` }} />
                    )}
                  </div>
                </div>
              )
            })}
          </Tile>
        </>
      )}
    </section>
  )
}
