'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { api, OFFLINE } from '@/lib/api-client'
import type { GymRow } from '@/lib/gyms/gyms'
import { GymList } from './GymList'

/** Where do you train? (spec 4.4): the gym list without navigation; a tap selects that gym and opens Train. Offline:
 *  the app's line under the list, nothing moves. */
export function WelcomeScreen({ gyms }: { gyms: readonly GymRow[] }) {
  const router = useRouter()
  const busy = useRef(false)
  const [failed, setFailed] = useState(false)

  async function pick(gym: GymRow) {
    if (busy.current) return
    busy.current = true
    setFailed(false)
    try {
      const res = await api('/api/settings', 'PUT', { gymId: gym.id })
      if (res.ok) return router.replace('/train')
    } catch {}
    busy.current = false
    setFailed(true)
  }

  return (
    <GymList title="Where do you train?" gyms={gyms} selected={null} onPick={pick}>
      {failed && <ErrorLine>{OFFLINE.save}</ErrorLine>}
    </GymList>
  )
}
