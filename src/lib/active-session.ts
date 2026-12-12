// The running session on the phone (spec §7): a localStorage copy that survives iOS closing the app, plus the ticks
// and swaps not yet confirmed by the server. They are replayed over the server's state on open and sent in order
// whenever the connection allows. localStorage can refuse (private mode, full): the copy is then kept in memory, so
// changes are still sent; only surviving a closed app is lost.
import { getExerciseByName, patternOf } from './exercises'
import { api } from './api-client'
import type { Session } from './sessions'

const KEY = 'gympal.session'

export type Op = { exerciseId: string } & ({ completed: boolean } | { swapTo: string })
export type Local = { session: Session; pending: Op[]; saved: boolean }

let memory: Local | null = null // the copy, only while localStorage refuses to hold it

export function readLocal(): Local | null {
  if (memory) return memory
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
export function writeLocal(local: Local) {
  try {
    localStorage.setItem(KEY, JSON.stringify(local))
    memory = null
  } catch {
    memory = local
  }
}
export function clearLocal() {
  memory = null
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
      return getExerciseByName(op.swapTo) ? { ...x, exerciseName: op.swapTo, ...patternOf(op.swapTo), completed: false } : x
    }),
  }
}

/**
 * Sends one change: 'stored', 'refused' for good by the route (400 invalid swap, 404 not the user's running session,
 * 409 a swap with no gym selected: the gym was removed meanwhile; finish review R1), or 'later' (a 401 that survives a
 * token refresh, a 5xx, no connection or no answer).
 */
async function send(sessionId: string, op: Op): Promise<'stored' | 'refused' | 'later'> {
  try {
    const body = 'completed' in op ? { completed: op.completed } : { swapTo: op.swapTo }
    const res = await api(`/api/session/${sessionId}/exercise/${op.exerciseId}`, 'PATCH', body)
    return res.ok ? 'stored' : [400, 404, 409].includes(res.status) ? 'refused' : 'later'
  } catch {
    return 'later'
  }
}

/** Fired on window when the server refused a change: the phone shows something the server does not have, so the
 *  Session screen reads the server again (whichever path sent it: a tap, the retry timer, the connection returning). */
export const REFUSED = 'gympal:refused'

let retry: ReturnType<typeof setTimeout> | undefined
async function sendPending() {
  for (let local = readLocal(); local?.pending.length; local = readLocal()) {
    const op = local.pending[0]
    const result = await send(local.session.id, op)
    if (result === 'later') {
      // Offline: the `online` event flushes again. Online (server error, token not back yet): try again shortly.
      clearTimeout(retry)
      if (navigator.onLine) retry = setTimeout(flush, 5000)
      return
    }
    // Remove it only if it still heads the queue: a shuffle empties the queue while a change is on its way, and a
    // change made after that must not be dropped in its place (finish review R4)
    const now = readLocal()
    if (now && JSON.stringify(now.pending[0]) === JSON.stringify(op)) writeLocal({ ...now, pending: now.pending.slice(1) })
    if (result === 'refused') window.dispatchEvent(new Event(REFUSED))
  }
}

let flushing: Promise<void> | null = null
/** Sends the pending changes in order until one has to wait for the connection. One flush at a time. */
export function flush(): Promise<void> {
  // .finally runs after the assignment, so a flush with nothing to send never leaves a stale promise behind
  if (!flushing) flushing = sendPending().finally(() => { flushing = null })
  return flushing
}
