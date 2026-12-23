'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark, Check, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { RowList } from '@/components/ui/RowList'
import { HeroTile } from '@/components/ui/Tile'
import { Screen } from '@/components/shell/Screen'
import { ExerciseDetail } from '@/components/exercise-detail'
import { applyOp, clearLocal, flush, readLocal, REFUSED, writeLocal, type Op } from '@/lib/active-session'
import { getExerciseByName } from '@/lib/exercises'
import { api, OFFLINE } from '@/lib/api-client'
import { VAULT_FULL } from '@/lib/routine'
import type { Session, SessionExercise } from '@/lib/sessions'
import type { Station } from '@/lib/gyms/stations'
import { titleOf } from '@/lib/focus'
import { pickSwapExercise, swapCandidates } from '@/lib/generator'
import { EndSheet } from './EndSheet'
import { SessionClock } from './SessionClock'
import { ExerciseCard } from './ExerciseCard'

const allDone = (s: Session) => s.exercises.every((x) => x.completed)

/** The running visit (spec 4.3): clock, workout, End. Every change shows at once, is kept on the phone and sent. Swap
 *  draws from the selected gym's `stations` (Spec update 5, 4.5) inside the session's focus (Spec update 6, §5.6). */
export function SessionScreen({ initial, stations }: { initial: Session; stations: readonly Station[] }) {
  const router = useRouter()
  const [session, setSession] = useState(initial)
  const current = useRef(initial)
  const [saved, setSaved] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [endFailed, setEndFailed] = useState(false)
  const [shuffling, setShuffling] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  // Counts this phone's changes, so a server read that started before one is never drawn over it
  const changes = useRef(0)

  const show = useCallback((next: Session, pending: Op[], savedToVault: boolean) => {
    writeLocal({ session: next, pending, saved: savedToVault })
    current.current = next
    setSession(next)
    setSaved(savedToVault)
  }, [])

  /** The server's state with this phone's unsent changes on top; ended or closed elsewhere → Train. */
  const reconcile = useCallback(async () => {
    for (;;) {
      const before = changes.current
      let server: Session | null
      try {
        const res = await api('/api/session')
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
      // A change made during the read is newer than the read: send it, then read again, so the screen still ends on the
      // server's state (a refused swap undone; Finish ship, 12 Dec 2026)
      if (changes.current !== before) {
        await flush()
        continue
      }
      const local = readLocal()
      const mine = local?.session.id === server.id
      const pending = mine ? local.pending : []
      show(pending.reduce(applyOp, server), pending, mine ? local.saved : false)
      flush()
      return
    }
  }, [initial.id, router, show])

  useEffect(() => {
    // On open: send what an earlier visit left unsent, then show the server's state (which now holds it)
    flush().then(reconcile)
    const onVisible = () => document.visibilityState === 'visible' && reconcile()
    // iOS restores a page from its back/forward cache without loading it: check it is still running (review focus 3)
    const onPageShow = (e: PageTransitionEvent) => e.persisted && reconcile()
    const onOnline = () => flush()
    const onRefused = () => reconcile() // the server refused a change: show what the server has
    window.addEventListener(REFUSED, onRefused)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener(REFUSED, onRefused)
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
    changes.current++
    const before = current.current
    const next = applyOp(before, op)
    const local = readLocal()
    const mine = local?.session.id === next.id
    // `saved` may not be read back yet after a reopen; the phone's copy still knows
    show(next, [...(mine ? local.pending : []), op], saved || (mine && local.saved))
    flush()
    if (!allDone(before) && allDone(next)) openEnd()
  }

  const names = session.exercises.map((x) => x.exerciseName)
  const canSwap = (x: SessionExercise) => swapCandidates(x.exerciseName, names, session.focus, stations).length > 0
  function swap(x: SessionExercise) {
    const to = pickSwapExercise(x.exerciseName, names, session.focus, stations)
    if (to) change({ exerciseId: x.id, swapTo: to.name })
  }

  async function shuffle() {
    setShuffling(true)
    setActionError(null)
    await flush()
    const res = await api(`/api/session/${session.id}/shuffle`, 'POST').catch(() => null)
    if (res?.ok) {
      changes.current++
      show({ ...current.current, title: null, exercises: await res.json() }, [], saved) // a generated workout, not the Vault's
    } else setActionError(OFFLINE.shuffle)
    setShuffling(false)
  }

  async function saveToVault() {
    if (saved) return
    setActionError(null)
    const res = await api('/api/vault', 'POST', {
      name: title,
      duration: session.duration,
      exercises: session.exercises.map((x) => (x.minutes ? { name: x.exerciseName, minutes: x.minutes } : { name: x.exerciseName, sets: x.sets, reps: x.reps })),
    }).catch(() => null)
    if (!res?.ok) return setActionError(res?.status === 409 ? VAULT_FULL : OFFLINE.save)
    router.refresh() // a Vault page kept for Back must list it (Gate 3 review I1)
    changes.current++
    const local = readLocal()
    show(current.current, local?.session.id === session.id ? local.pending : [], true)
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
      const res = await api(`/api/session/${session.id}/end`, 'POST')
      if (res.ok || res.status === 404) {
        clearLocal()
        router.replace('/train')
        router.refresh() // Progress and Vault pages kept for Back are read again (Gate 3 review I1)
        return
      }
    } catch {}
    setEndFailed(true)
    setEnding(false)
  }

  const title = session.title ?? titleOf(session.focus, session.duration)
  const done = session.exercises.filter((x) => x.completed).length
  const total = session.exercises.length
  const nextIndex = session.exercises.findIndex((x) => !x.completed)
  const detail = session.exercises.find((x) => x.id === detailId)
  const info = detail && getExerciseByName(detail.exerciseName)

  return (
    <>
      <Screen className="pb-3 lg:pb-12" footer={<Button size="lg" full onClick={openEnd}>End session</Button>} footerOn="phone">
        <HeroTile title={title} action={<div className="hidden lg:block"><Button onClick={openEnd}>End session</Button></div>}>
          <SessionClock startedAt={session.startedAt} duration={session.duration} />
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-control bg-navy-track" aria-hidden="true">
              <div className="h-full rounded-control bg-on-navy" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
            </div>
            <p className="shrink-0 text-small text-on-navy-muted">{done} of {total} done</p>
          </div>
        </HeroTile>

        <div className="mt-2 flex items-center justify-between">
          <Button variant="text" bleed="start" onClick={saveToVault} aria-disabled={saved}>
            {saved ? <Check /> : <Bookmark />}
            {saved ? 'Saved' : 'Save to Vault'}
          </Button>
          <Button variant="text" bleed="end" onClick={shuffle} disabled={shuffling}>
            <RefreshCw />
            Shuffle
          </Button>
        </div>
        {actionError && <ErrorLine className="mb-2">{actionError}</ErrorLine>}

        <RowList className="lg:grid-cols-2">
          {session.exercises.map((x, i) => (
            <li key={x.id}>
              <ExerciseCard
                exercise={x}
                next={i === nextIndex}
                canSwap={canSwap(x)}
                onToggle={() => change({ exerciseId: x.id, completed: !x.completed })}
                onSwap={() => swap(x)}
                onOpen={() => setDetailId(x.id)}
              />
            </li>
          ))}
        </RowList>
      </Screen>

      <EndSheet
        open={endOpen}
        startedAt={session.startedAt}
        duration={session.duration}
        done={done}
        total={total}
        ending={ending}
        failed={endFailed}
        onEnd={end}
        onKeepGoing={() => setEndOpen(false)}
      />
      {detail && info && <ExerciseDetail exercise={{ ...info, sets: detail.sets ?? undefined, reps: detail.reps ?? undefined }} onClose={() => setDetailId(null)} />}
    </>
  )
}
