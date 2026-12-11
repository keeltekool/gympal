'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { api, OFFLINE } from '@/lib/api-client'

/** SELECT THIS GYM (spec 4.3): makes it the selected gym and returns to the gym list with the mark moved. Offline: the
 *  app's line under it, nothing moves. */
export function SelectGym({ gymId }: { gymId: string }) {
  const router = useRouter()
  const busy = useRef(false)
  const [failed, setFailed] = useState(false)

  async function select() {
    if (busy.current) return
    busy.current = true
    setFailed(false)
    try {
      const res = await api('/api/settings', 'PUT', { gymId })
      if (res.ok) {
        router.replace('/settings/gyms')
        router.refresh() // Settings' gym tile, kept for Back, reads the new gym
        return
      }
    } catch {}
    busy.current = false
    setFailed(true)
  }

  return (
    <div>
      <Button size="lg" full onClick={select}>Select this gym</Button>
      {failed && <ErrorLine className="mt-3">{OFFLINE.save}</ErrorLine>}
    </div>
  )
}
