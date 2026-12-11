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

/** SELECT THIS GYM (spec 4.3): back to the gym list with the mark moved; offline, the app's line under it. */
export function SelectGym({ gymId }: { gymId: string }) {
  const router = useRouter()
  const { select, failed } = useSelectGym(() => {
    router.replace('/settings/gyms')
    router.refresh() // Settings' gym tile, kept for Back (the phone's swipe), reads the new gym
  })
  return (
    <div>
      <Button size="lg" full onClick={() => select(gymId)}>Select this gym</Button>
      {failed && <ErrorLine className="mt-3">{OFFLINE.save}</ErrorLine>}
    </div>
  )
}
