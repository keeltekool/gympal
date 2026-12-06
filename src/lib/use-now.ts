'use client'

import { useSyncExternalStore } from 'react'

// One shared clock for the screen: updates every second and the moment the page becomes visible again (a woken
// phone shows the right time at once). The server snapshot is null, so nothing time-based is rendered on the server
// and hydration never disagrees (global STACK.md: React error 418).
let now = 0
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function tick() {
  if (document.hidden) return // nothing to show; the visibilitychange back to visible ticks at once
  now = Date.now()
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    now = Date.now() // React re-reads the snapshot after subscribing, so a stale value never lingers
    timer = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      now = 0
    }
  }
}

/** Milliseconds since the epoch, or null while rendering on the server. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, () => now || (now = Date.now()), () => null)
}
