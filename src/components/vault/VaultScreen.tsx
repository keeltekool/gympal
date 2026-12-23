'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { Screen } from '@/components/shell/Screen'
import { ActionRow } from '@/components/ui/ActionRow'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Row } from '@/components/ui/Row'
import { RowList } from '@/components/ui/RowList'
import { Tag } from '@/components/ui/Tag'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { defaultId, rowLabel, type Sets } from '@/lib/routine'
import { plural } from '@/lib/time'
import { useOpenOnce } from '@/lib/use-open-once'
import type { Origin, VaultWorkout } from '@/lib/vault'
import type { Station } from '@/lib/gyms/stations'
import { RoutineBuilder } from './RoutineBuilder'

const ORIGINS: Origin[] = ['automatic', 'manual']
const HEADING: Record<Origin, string> = { automatic: 'Automatic', manual: 'Manual' }

/**
 * Vault (spec 4.9, A1.4.3, U3.4; UI repair 9 Dec 2026): two lists, Automatic (made by the app: Create automatically,
 * Save to Vault) above Manual (built by hand), each newest first, one default across both, marked with the red
 * DEFAULT tag. A workout starts a session, opens in the builder (EDIT), becomes the default Custom starts, or goes.
 * On the phone a row opens under itself; from lg the lists sit left and the picked workout (the first on screen until
 * one is picked) right. NEW ROUTINE is the top bar's action; the one primary is the open row's START SESSION.
 */
export function VaultScreen({ workouts, defaultSets, stations }: { workouts: VaultWorkout[]; defaultSets: Sets; stations: readonly Station[] }) {
  const router = useRouter()
  const [openNew, openedNew] = useOpenOnce('open', 'new') // Train's BUILD A ROUTINE
  const [expandedId, setExpandedId] = useState<string | null>(null) // the phone: the row open under itself
  const [selectedId, setSelectedId] = useState<string | null>(null) // desktop: the one shown on the right
  const [deleted, setDeleted] = useState<string[]>([]) // gone from the screen at once; the page is read again behind it
  // MAKE DEFAULT saved, shown until the page is read again; then the server's mark wins (another device may have moved it)
  const [madeDefault, setMadeDefault] = useState<{ id: string; on: VaultWorkout[] } | null>(null)
  const [busy, setBusy] = useState<'start' | 'delete' | 'default' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [builder, setBuilder] = useState<{ workout?: VaultWorkout; n: number } | null>(openNew ? { n: 0 } : null)
  const shown = workouts.filter((w) => !deleted.includes(w.id))
  // Two lists (U3.4): Automatic above Manual, each newest first; a list without rows has no heading
  const lists = ORIGINS.map((origin) => ({ origin, rows: shown.filter((w) => w.origin === origin) })).filter((l) => l.rows.length)
  const onScreen = lists.flatMap((l) => l.rows)
  const picked = onScreen.find((w) => w.id === selectedId) ?? onScreen[0] // desktop: the first row on screen until one is picked
  // The server's rule on what is on screen, so the mark moves at once on MAKE DEFAULT and on deleting the default
  const chosen = madeDefault?.on === workouts ? madeDefault.id : (workouts.find((w) => w.isDefault)?.id ?? null)
  const def = defaultId(shown.map((w) => w.id), chosen)
  const meta = (w: VaultWorkout) => `${w.minutes} min · ${plural(w.exercises.length, 'exercise')}`

  function pick(id: string) {
    setExpandedId((open) => (open === id ? null : id)) // a second tap closes the row
    setSelectedId(id)
    setError(null)
  }

  async function start(id: string) {
    setBusy('start')
    setError(null)
    const res = await api('/api/session', 'POST', { vaultId: id }).catch(() => null)
    if (res?.ok) return router.replace('/workout') // stays "Starting…" until Session opens
    setError(OFFLINE.start)
    setBusy(null)
  }

  /** A change another screen shows: saved, then this page and those kept for Back are read again. */
  async function change(kind: 'delete' | 'default', id: string) {
    setBusy(kind)
    setError(null)
    const res = await (kind === 'delete' ? api('/api/vault', 'DELETE', { id }) : api('/api/settings', 'PUT', { defaultVaultId: id })).catch(() => null)
    if (res?.ok) {
      if (kind === 'delete') setDeleted((d) => [...d, id])
      else setMadeDefault({ id, on: workouts })
      router.refresh()
    } else setError(OFFLINE.save)
    setBusy(null)
  }

  function closeBuilder() {
    setBuilder(null)
    openedNew()
  }

  /** The open workout: its exercises, START SESSION, then EDIT · MAKE DEFAULT · DELETE in equal cells. */
  const body = (w: VaultWorkout) => (
    <>
      <ol className="grid gap-2">
        {w.exercises.map((x, i) => (
          <li key={i} className="flex items-baseline justify-between gap-3 text-body">
            <span>{x.name}</span>
            <span className="shrink-0 text-small text-muted tabular-nums">{rowLabel(x)}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 grid gap-1">
        <Button full disabled={busy !== null} onClick={() => start(w.id)}>
          {busy === 'start' ? 'Starting…' : 'Start session'}
        </Button>
        <ActionRow>
          <Button variant="text" full disabled={busy !== null} onClick={() => setBuilder((b) => ({ workout: w, n: (b?.n ?? 0) + 1 }))}>Edit</Button>
          <Button variant="text" full disabled={busy !== null || w.id === def} onClick={() => change('default', w.id)}>Make default</Button>
          <Button variant="danger" full disabled={busy !== null} onClick={() => change('delete', w.id)}>Delete</Button>
        </ActionRow>
      </div>
      {error && <ErrorLine className="mt-3">{error}</ErrorLine>}
    </>
  )

  return (
    <Screen title="Vault" action={<Button variant="text" onClick={() => setBuilder((b) => ({ n: (b?.n ?? 0) + 1 }))}>New routine</Button>}>
      {!picked ? (
        <p className="text-body text-muted">No routines yet. Build one, or save a session with Save to Vault.</p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
          <div className="grid gap-6">
            {lists.map(({ origin, rows }) => (
              <section key={origin}>
                <h2 className="text-small font-bold text-muted">{HEADING[origin]}</h2>
                <RowList className="mt-2">
                  {rows.map((w) => {
                    const open = expandedId === w.id
                    return (
                      <li key={w.id} className="on-surface rounded-tile bg-surface">
                        <Row
                          flat
                          aria-expanded={open}
                          onClick={() => pick(w.id)}
                          selected={w.id === picked.id} // the one shown on the right from lg
                          title={w.name}
                          meta={meta(w)}
                          trailing={
                            <>
                              {w.id === def && <Tag>Default</Tag>}
                              <ChevronDown className={cn('size-5 shrink-0 text-muted lg:hidden', open && 'rotate-180')} strokeWidth={1.75} />
                            </>
                          }
                        />
                        {open && <div className="px-tile pb-tile lg:hidden">{body(w)}</div>}
                      </li>
                    )
                  })}
                </RowList>
              </section>
            ))}
          </div>
          <section aria-label="Workout" className="on-surface hidden rounded-tile bg-surface p-tile-wide lg:block">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-title font-bold wrap-anywhere">{picked.name}</h2>
              {picked.id === def && <Tag className="mt-1.5">Default</Tag>}
            </div>
            <p className="mb-4 text-small text-muted tabular-nums">{meta(picked)}</p>
            {body(picked)}
          </section>
        </div>
      )}

      {builder && (
        <RoutineBuilder
          key={builder.n}
          workout={builder.workout}
          defaultSets={defaultSets}
          stations={stations}
          onClose={closeBuilder}
          onSaved={(saved) => {
            setSelectedId(saved.id)
            router.refresh() // the list, Train's Custom line and every page kept for Back
          }}
        />
      )}
    </Screen>
  )
}
