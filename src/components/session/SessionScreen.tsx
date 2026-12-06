'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark, Check, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { HeroTile } from '@/components/ui/Tile'
import { ExerciseDetail } from '@/components/exercise-detail'
import { applyOp, clearLocal, flush, readLocal, writeLocal, type Op } from '@/lib/active-session'
import { cn } from '@/lib/cn'
import { getExerciseByName, getExercisesByPattern, type MovementPattern } from '@/lib/exercises'
import { sessionClock } from '@/lib/session-clock'
import type { Session, SessionExercise } from '@/lib/sessions'
import { useNow } from '@/lib/use-now'
import { pickSwapExercise } from '@/lib/workout-generator'
import { EndSheet } from './EndSheet'
import { ExerciseCard } from './ExerciseCard'

const allDone = (s: Session) => s.exercises.every((x) => x.completed)

/** The running visit (spec 4.3): clock, workout, End. Every change shows at once, is kept on the phone and sent. */
export function SessionScreen({ initial }: { initial: Session }) {
  const router = useRouter()
  const [session, setSession] = useState(initial)
  const current = useRef(initial)
  const [saved, setSaved] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [endFailed, setEndFailed] = useState(false)
  const [shuffling, setShuffling] = useState(false)
  const [detail, setDetail] = useState<SessionExercise | null>(null)
  const now = useNow()
  const clock = now === null ? null : sessionClock(session.startedAt, session.duration, now)

  const show = useCallback((next: Session, pending: Op[], savedToVault: boolean) => {
    writeLocal({ session: next, pending, saved: savedToVault })
    current.current = next
    setSession(next)
    setSaved(savedToVault)
  }, [])

  /** The server's state with this phone's unsent changes on top; ended or closed elsewhere → Train. */
  const reconcile = useCallback(async () => {
    let server: Session | null
    try {
      const res = await fetch('/api/session', { cache: 'no-store' })
      if (!res.ok) return
      server = await res.json()
    } catch {
      return // offline: keep showing what this phone has
    }
    if (server?.id !== initial.id) {
      clearLocal()
      if (server) router.refresh()
      else router.replace('/train')
      return
    }
    const local = readLocal()
    const mine = local?.session.id === server.id
    const pending = mine ? local.pending : []
    show(pending.reduce(applyOp, server), pending, mine ? local.saved : false)
    flush()
  }, [initial.id, router, show])

  useEffect(() => {
    // On open: send what an earlier visit left unsent, then show the server's state (which now holds it)
    flush().then(reconcile)
    const onVisible = () => document.visibilityState === 'visible' && reconcile()
    // iOS restores a page from its back/forward cache without loading it: check it is still running (review focus 3)
    const onPageShow = (e: PageTransitionEvent) => e.persisted && reconcile()
    const onOnline = () => flush()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('online', onOnline)
    }
  }, [reconcile])

  // Keep the screen awake while it is visible (iOS drops the lock when the page hides)
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = () => {
      if (document.visibilityState === 'visible' && 'wakeLock' in navigator) {
        navigator.wakeLock.request('screen').then((l) => { lock = l }, () => {})
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => {})
    }
  }, [])

  function change(op: Op) {
    const before = current.current
    const next = applyOp(before, op)
    const local = readLocal()
    show(next, [...(local?.session.id === next.id ? local.pending : []), op], saved)
    flush()
    if (!allDone(before) && allDone(next)) openEnd()
  }

  const names = session.exercises.map((x) => x.exerciseName)
  const canSwap = (x: SessionExercise) => getExercisesByPattern(x.movementPattern as MovementPattern).some((c) => !names.includes(c.name))
  function swap(x: SessionExercise) {
    const to = pickSwapExercise(x.exerciseName, x.movementPattern as MovementPattern, names)
    if (to) change({ exerciseId: x.id, swapTo: to.name })
  }

  async function shuffle() {
    setShuffling(true)
    await flush()
    try {
      const res = await fetch(`/api/session/${session.id}/shuffle`, { method: 'POST' })
      if (res.ok) show({ ...current.current, exercises: await res.json() }, [], saved)
    } catch {}
    setShuffling(false)
  }

  async function saveToVault() {
    if (saved) return
    const res = await fetch('/api/vault', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: title,
        duration: session.duration,
        exercises: session.exercises.map((x) => {
          const info = getExerciseByName(x.exerciseName)
          return { name: x.exerciseName, movementPattern: x.movementPattern, tier: x.tier, sets: x.sets, reps: x.reps, equipment: info?.equipment, localImages: info?.localImages }
        }),
      }),
    }).catch(() => null)
    if (res?.ok) {
      const local = readLocal()
      show(current.current, local?.session.id === session.id ? local.pending : [], true)
    }
  }

  function openEnd() {
    setEndFailed(false)
    setEndOpen(true)
  }

  async function end() {
    setEnding(true)
    setEndFailed(false)
    await flush()
    try {
      const res = await fetch(`/api/session/${session.id}/end`, { method: 'POST' })
      if (res.ok || res.status === 404) {
        clearLocal()
        router.replace('/train')
        return
      }
    } catch {}
    setEndFailed(true)
    setEnding(false)
  }

  const title = session.title ?? `Full body · ${session.duration} min`
  const done = session.exercises.filter((x) => x.completed).length
  const total = session.exercises.length
  const nextIndex = session.exercises.findIndex((x) => !x.completed)
  const over = clock?.state === 'over'
  const info = detail && getExerciseByName(detail.exerciseName)

  return (
    <div className="safe-top">
      <main className="mx-auto w-full max-w-5xl px-4 pt-3 pb-32 lg:px-8 lg:pt-8 lg:pb-12">
        <HeroTile>
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-body-lg font-bold">{title}</h1>
            <div className="hidden lg:block">
              <Button onClick={openEnd}>End session</Button>
            </div>
          </div>
          <div role="timer" aria-label="Session time" className={cn('mt-1 flex items-baseline justify-end gap-2', !clock && 'invisible')}>
            <span className={cn('text-clock font-bold tabular-nums', over ? 'text-brand-on-navy' : 'text-on-navy')}>{clock?.text ?? '00:00'}</span>
            <span className={cn('text-small font-bold uppercase tracking-caps', over ? 'text-brand-on-navy' : 'text-on-navy-muted')}>{over ? 'over' : 'left'}</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-control bg-navy-track" aria-hidden="true">
              <div className="h-full rounded-control bg-on-navy transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
            </div>
            <p className="shrink-0 text-small text-on-navy-muted">{done} of {total} done</p>
          </div>
        </HeroTile>

        <div className="mt-2 flex items-center justify-between">
          <Button variant="text" onClick={saveToVault} aria-disabled={saved} className="-ml-3">
            {saved ? <Check /> : <Bookmark />}
            {saved ? 'Saved' : 'Save to Vault'}
          </Button>
          <Button variant="text" onClick={shuffle} disabled={shuffling} className="-mr-3">
            <RefreshCw />
            Shuffle
          </Button>
        </div>

        <ul className="grid gap-2 lg:grid-cols-2 lg:gap-3">
          {session.exercises.map((x, i) => (
            <li key={x.id}>
              <ExerciseCard
                exercise={x}
                next={i === nextIndex}
                canSwap={canSwap(x)}
                onToggle={() => change({ exerciseId: x.id, completed: !x.completed })}
                onSwap={() => swap(x)}
                onOpen={() => setDetail(x)}
              />
            </li>
          ))}
        </ul>
      </main>

      <div className="safe-bottom fixed inset-x-0 bottom-0 bg-ground px-4 pt-3 lg:hidden">
        <Button size="lg" full onClick={openEnd}>End session</Button>
      </div>

      <EndSheet
        open={endOpen}
        elapsed={clock?.elapsed ?? 0}
        done={done}
        total={total}
        ending={ending}
        failed={endFailed}
        onEnd={end}
        onKeepGoing={() => setEndOpen(false)}
      />
      {detail && info && <ExerciseDetail exercise={{ ...info, sets: detail.sets, reps: detail.reps }} onClose={() => setDetail(null)} />}
    </div>
  )
}
