'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api-client'
import { today } from '@/lib/time'

/**
 * What the app's screens (all but Session) check when they are entered and when the phone shows them again:
 * a session is running (Back from Session to a kept screen, a start on another device) → the Session screen, the only
 * one shown while a session runs (spec §4); the day has changed since the screen was read (iOS resumes the home-screen
 * app as it was left) → read it again, so today is today.
 */
export function AppResume() {
  const router = useRouter()
  useEffect(() => {
    let day = today()
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      const running = await api('/api/session').then((res) => (res.ok ? res.json() : null), () => null)
      if (running) return router.replace('/workout')
      if (day !== today()) {
        day = today()
        router.refresh()
      }
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [router])
  return null
}
