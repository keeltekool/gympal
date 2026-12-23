'use client'

import { useEffect, useState } from 'react'
import { Check, Circle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Sheet } from '@/components/ui/Sheet'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { titleOf } from '@/lib/focus'
import { rowLabel } from '@/lib/routine'
import { formatDay } from '@/lib/time'
import type { DayDetail } from '@/lib/visits'


/** What REMOVE deletes, in the confirm step (spec 4.6). */
function removes({ sessions, source, minutes }: DayDetail) {
  if (sessions.length > 1) return `Its ${sessions.length} sessions and ${minutes} min are deleted.`
  return source === 'manual' ? `Its ${minutes} min are deleted.` : `Its session and ${minutes} min are deleted.`
}

/**
 * A tapped day (spec 4.6): a visit with its sessions and REMOVE VISIT, confirmed inside the sheet; or "No visit." with
 * ADD VISIT. One sheet per opening (the parent keys it), so nothing carries over from the last day.
 */
export function DaySheet({ day, visit, loaded, open, onClose, onChanged }: {
  day: string
  visit: boolean
  /** The detail when the page read it already (Train's ?day= link) */
  loaded?: DayDetail
  open: boolean
  onClose: () => void
  onChanged: (day: string, visit: boolean) => void
}) {
  const [detail, setDetail] = useState<DayDetail | null>(loaded ?? null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!visit || loaded) return
    let live = true
    api(`/api/visits/${day}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: DayDetail) => live && setDetail(d), () => live && setError(OFFLINE.load))
    return () => {
      live = false
    }
  }, [day, visit, loaded])

  async function save(method: 'POST' | 'DELETE') {
    setBusy(true)
    setError(null)
    try {
      const res = await api(`/api/visits/${day}`, method)
      // 409: the day got a visit meanwhile (another device), which is what ADD VISIT wanted
      if (res.ok || res.status === 409) return onChanged(day, method === 'POST')
    } catch {}
    setError(OFFLINE.save)
    setBusy(false)
  }

  const errorLine = error && <ErrorLine className="mt-3">{error}</ErrorLine>
  const multi = (detail?.sessions.length ?? 0) > 1

  return (
    <Sheet open={open} onClose={onClose} title={formatDay(day, true)} dismissible={!busy}>
      {!visit ? (
        <>
          <p className="mt-2 text-body text-muted">No visit.</p>
          <div className="mt-6 grid gap-2">
            <Button size="lg" full disabled={busy} onClick={() => save('POST')}>Add visit</Button>
            <p className="text-center text-small text-muted">Counts as 45 min.</p>
          </div>
          {errorLine}
        </>
      ) : confirming && detail ? (
        <>
          <p className="mt-2 text-body text-muted">Remove this visit? {removes(detail)}</p>
          <div className="mt-6 grid gap-2">
            <Button size="lg" full disabled={busy} onClick={() => save('DELETE')}>Remove</Button>
            <Button variant="secondary" size="lg" full disabled={busy} onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
          {errorLine}
        </>
      ) : (
        <div className="min-h-40">
          {detail && (
            <>
              <p className="mt-2 tabular-nums">
                <span className="text-stat font-bold">{detail.minutes} min</span>
                {detail.source === 'manual' && <span className="text-body-lg text-muted"> · added by hand</span>}
              </p>
              {detail.sessions.map((x, i) => {
                const done = x.exercises.filter((e) => e.completed).length
                if (x.source === 'manual') return multi && <p key={i} className="mt-4 text-body font-bold">{x.minutes} min · added by hand</p>
                return (
                  <section key={i} className="mt-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="min-w-0 text-body font-bold">{x.title ?? titleOf(x.focus, x.duration)}</h3>
                      <p className="shrink-0 text-small text-muted tabular-nums">
                        {multi && `${x.minutes} min · `}{done} of {x.exercises.length} done
                      </p>
                    </div>
                    <ul className="mt-1">
                      {x.exercises.map((e, j) => (
                        <li key={j} className="flex items-center gap-3 py-1.5">
                          {e.completed ? (
                            <span className="grid size-5 shrink-0 place-items-center rounded-control bg-navy text-on-navy" aria-hidden="true">
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          ) : (
                            <Circle className="size-5 shrink-0 text-line" strokeWidth={2} aria-hidden="true" />
                          )}
                          <span className={cn('min-w-0 flex-1 text-body', !e.completed && 'text-muted')}>
                            {e.exerciseName}
                            <span className="sr-only">{e.completed ? ', done' : ', not done'}</span>
                          </span>
                          <span className="shrink-0 text-small text-muted tabular-nums">{rowLabel(e)}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              })}
              <div className="mt-4">
                <Button variant="danger" size="lg" full onClick={() => setConfirming(true)}>Remove visit</Button>
              </div>
            </>
          )}
          {errorLine}
        </div>
      )}
    </Sheet>
  )
}
