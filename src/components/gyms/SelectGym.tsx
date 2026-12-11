'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { api, OFFLINE } from '@/lib/api-client'

/** Selecting a gym (spec 4.3, 4.4): saves it, then `done`; a tap while it saves does nothing; offline, `failed` and
 *  nothing moves. */
export function useSelectGym(done: () => void) {
  const busy = useRef(false)
  const [failed, setFailed] = useState(false)
  async function select(gymId: string) {
    if (busy.current) return
    busy.current = true
    setFailed(false)
    try {
      if ((await api('/api/settings', 'PUT', { gymId })).ok) return done()
    } catch {}
    busy.current = false
    setFailed(true)
  }
  return { select, failed }
}

/** The history entry before this one, where the browser tells (the Navigation API; null elsewhere). */
function previousPath(): string | null {
  const nav = (window as { navigation?: { currentEntry: { index: number } | null; entries: () => { url: string | null }[] } }).navigation
  const url = nav?.currentEntry && nav.entries()[nav.currentEntry.index - 1]?.url
  return url ? new URL(url).pathname : null
}

/**
 * SELECT THIS GYM (spec 4.3): back to the gym list with the mark moved; offline, the app's line under it. Opened from
 * the list, it goes back to that entry, so the phone's Back then reaches Settings (Gate 4 review I1); opened any other
 * way, the list replaces the view. The refresh empties Next's kept pages: the list and Settings read the new gym.
 */
export function SelectGym({ gymId }: { gymId: string }) {
  const router = useRouter()
  const { select, failed } = useSelectGym(() => {
    router.refresh()
    if (previousPath() === '/settings/gyms') router.back()
    else router.replace('/settings/gyms')
  })
  return (
    <div>
      <Button size="lg" full onClick={() => select(gymId)}>Select this gym</Button>
      {failed && <ErrorLine className="mt-3">{OFFLINE.save}</ErrorLine>}
    </div>
  )
}
