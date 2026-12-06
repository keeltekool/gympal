'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { Screen } from '@/components/shell/Screen'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { plural } from '@/lib/time'
import type { VaultWorkout } from '@/lib/vault'

const meta = (w: VaultWorkout) => `${w.duration} min · ${plural(w.exercises.length, 'exercise')}`

/**
 * Vault (spec 4.9): saved workouts; USE THIS WORKOUT starts a session, Delete removes it. On the phone a row opens its
 * exercises under it; from lg the list sits left and the picked workout (the first until one is picked) right.
 */
export function VaultScreen({ workouts }: { workouts: VaultWorkout[] }) {
  const router = useRouter()
  const [expandedId, setExpandedId] = useState<string | null>(null) // the phone: the row open under itself
  const [selectedId, setSelectedId] = useState<string | null>(null) // desktop: the one shown on the right
  const [deleted, setDeleted] = useState<string[]>([]) // gone from the screen at once; the page is read again behind it
  const [busy, setBusy] = useState<'start' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const shown = workouts.filter((w) => !deleted.includes(w.id))
  const picked = shown.find((w) => w.id === selectedId) ?? shown[0]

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

  async function remove(id: string) {
    setBusy('delete')
    setError(null)
    const res = await api('/api/vault', 'DELETE', { id }).catch(() => null)
    if (res?.ok) {
      setDeleted((d) => [...d, id])
      router.refresh()
    } else setError(OFFLINE.save)
    setBusy(null)
  }

  const body = (w: VaultWorkout) => (
    <>
      <ol className="grid gap-2">
        {w.exercises.map((x, i) => (
          <li key={i} className="flex items-baseline justify-between gap-3 text-body">
            <span>{x.name}</span>
            <span className="shrink-0 text-small text-muted tabular-nums">{x.sets} × {x.reps}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex items-center gap-4">
        <Button className="flex-1 lg:flex-none" disabled={busy !== null} onClick={() => start(w.id)}>
          {busy === 'start' ? 'Starting…' : 'Use this workout'}
        </Button>
        <Button variant="danger" disabled={busy !== null} onClick={() => remove(w.id)}>Delete</Button>
      </div>
      {error && <ErrorLine className="mt-3">{error}</ErrorLine>}
    </>
  )

  return (
    <Screen>
      <h1 className="text-display font-bold">Vault</h1>
      {!picked ? (
        <p className="mt-2 text-body text-muted">No saved workouts. Save one from a session with Save to Vault.</p>
      ) : (
        <div className="mt-4 grid items-start gap-4 lg:mt-6 lg:grid-cols-[2fr_3fr]">
          <ul className="grid gap-2">
            {shown.map((w) => {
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
          <section aria-label="Workout" className="on-surface hidden rounded-tile bg-surface p-tile-wide lg:block">
            <h2 className="text-title font-bold wrap-anywhere">{picked.name}</h2>
            <p className="mb-4 text-small text-muted tabular-nums">{meta(picked)}</p>
            {body(picked)}
          </section>
        </div>
      )}
    </Screen>
  )
}
