'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { Screen } from '@/components/shell/Screen'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { defaultId, rowLabel, type Sets } from '@/lib/routine'
import { plural } from '@/lib/time'
import { useOpenOnce } from '@/lib/use-open-once'
import type { Origin, VaultWorkout } from '@/lib/vault'
import { RoutineBuilder } from './RoutineBuilder'

const ORIGINS: Origin[] = ['automatic', 'manual']
const HEADING: Record<Origin, string> = { automatic: 'Automatic', manual: 'Manual' }

/**
 * Vault (spec 4.9, A1.4.3, U3.4): two lists, Automatic (made by the app: Create automatically, Save to Vault) above
 * Manual (built by hand), each newest first, one default across both. A workout starts a session, opens in the builder
 * (EDIT), becomes the default Custom starts, or goes. On the phone a row opens under itself; from lg the lists sit left
 * and the picked workout (the first on screen until one is picked) right.
 */
export function VaultScreen({ workouts, defaultSets }: { workouts: VaultWorkout[]; defaultSets: Sets }) {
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
  const meta = (w: VaultWorkout) => `${w.id === def ? 'Default · ' : ''}${w.minutes} min · ${plural(w.exercises.length, 'exercise')}`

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
      <div className="mt-4 grid gap-2 lg:flex lg:items-center">
        <Button disabled={busy !== null} onClick={() => start(w.id)}>
          {busy === 'start' ? 'Starting…' : 'Use this workout'}
        </Button>
        <div className="flex items-center gap-1 lg:flex-1">
          <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => setBuilder((b) => ({ workout: w, n: (b?.n ?? 0) + 1 }))}>Edit</Button>
          {w.id !== def && (
            <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => change('default', w.id)}>Make default</Button>
          )}
          <Button variant="danger" size="sm" disabled={busy !== null} onClick={() => change('delete', w.id)} className="ml-auto">Delete</Button>
        </div>
      </div>
      {error && <ErrorLine className="mt-3">{error}</ErrorLine>}
    </>
  )

  return (
    <Screen>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-display font-bold">Vault</h1>
        {/* The main action of an empty Vault; beside a workout's USE THIS WORKOUT it steps back */}
        <Button variant={picked ? 'secondary' : 'primary'} onClick={() => setBuilder((b) => ({ n: (b?.n ?? 0) + 1 }))}>New routine</Button>
      </div>
      {!picked ? (
        <p className="mt-2 text-body text-muted">No routines yet. Build one, or save a session with Save to Vault.</p>
      ) : (
        <div className="mt-4 grid items-start gap-4 lg:mt-6 lg:grid-cols-[2fr_3fr]">
          <div className="grid gap-6">
            {lists.map(({ origin, rows }) => (
              <section key={origin}>
                <h2 className="text-small font-bold text-muted">{HEADING[origin]}</h2>
                <ul className="mt-2 grid gap-2">
                  {rows.map((w) => {
                    const open = expandedId === w.id
                    return (
                      <li key={w.id} className="on-surface rounded-tile bg-surface">
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => pick(w.id)}
                          className={cn(
                            'focus-ring flex w-full items-center gap-3 rounded-tile p-tile text-left transition-colors',
                            !open && 'hover:bg-sunken', // an open row is one tile with its exercises
                            w.id === picked.id && 'lg:bg-brand-tint lg:hover:bg-brand-tint', // the one shown on the right
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-body-lg font-bold wrap-anywhere">{w.name}</span>
                            <span className="block text-small text-muted tabular-nums">{meta(w)}</span>
                          </span>
                          <ChevronDown className={cn('size-5 shrink-0 text-muted transition-transform lg:hidden', open && 'rotate-180')} strokeWidth={1.75} />
                        </button>
                        {open && <div className="px-tile pb-tile lg:hidden">{body(w)}</div>}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
          <section aria-label="Workout" className="on-surface hidden rounded-tile bg-surface p-tile-wide lg:block">
            <h2 className="text-title font-bold wrap-anywhere">{picked.name}</h2>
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
