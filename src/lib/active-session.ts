// The running session on the phone (spec §7): a localStorage copy that survives iOS closing the app, plus the ticks
// and swaps not yet confirmed by the server. They are replayed over the server's state on open and sent in order
// whenever the connection allows. localStorage can throw (private mode, full); then the app runs on the server alone.
import { getExerciseByName } from './exercises'
import { api } from './api-client'
import type { Session } from './sessions'

const KEY = 'gympal.session'

export type Op = { exerciseId: string } & ({ completed: boolean } | { swapTo: string })
export type Local = { session: Session; pending: Op[]; saved: boolean }

export function readLocal(): Local | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
export function writeLocal(local: Local) {
  try {
    localStorage.setItem(KEY, JSON.stringify(local))
  } catch {}
}
export function clearLocal() {
  try {
    localStorage.removeItem(KEY)
  } catch {}
}

/** The session as the phone shows it after one tick or swap. */
export function applyOp(session: Session, op: Op): Session {
  return {
    ...session,
    exercises: session.exercises.map((x) => {
      if (x.id !== op.exerciseId) return x
      if ('completed' in op) return { ...x, completed: op.completed }
      const to = getExerciseByName(op.swapTo)
      return to ? { ...x, exerciseName: to.name, movementPattern: to.movementPattern, tier: to.tier, completed: false } : x
    }),
  }
}

/**
 * Sends one change. True when it is settled: stored, or refused for good by the route (400 invalid swap, 404 not the
 * user's running session). A 401 that survives a token refresh, a 5xx or no connection: not settled, try later.
 */
async function send(sessionId: string, op: Op): Promise<boolean> {
  try {
    const body = 'completed' in op ? { completed: op.completed } : { swapTo: op.swapTo }
    const res = await api(`/api/session/${sessionId}/exercise/${op.exerciseId}`, 'PATCH', body)
    return res.ok || res.status === 400 || res.status === 404
  } catch {
    return false
  }
}

let retry: ReturnType<typeof setTimeout> | undefined
async function sendPending() {
  for (let local = readLocal(); local?.pending.length; local = readLocal()) {
    if (!(await send(local.session.id, local.pending[0]))) {
      // Offline: the `online` event flushes again. Online (server error, token not back yet): try again shortly.
      clearTimeout(retry)
      if (navigator.onLine) retry = setTimeout(flush, 5000)
      return
    }
    const now = readLocal()
    if (now) writeLocal({ ...now, pending: now.pending.slice(1) })
  }
}

let flushing: Promise<void> | null = null
/** Sends the pending changes in order until one has to wait for the connection. One flush at a time. */
export function flush(): Promise<void> {
  // .finally runs after the assignment, so a flush with nothing to send never leaves a stale promise behind
  if (!flushing) flushing = sendPending().finally(() => { flushing = null })
  return flushing
}
