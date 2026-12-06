'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useClerk } from '@clerk/nextjs'
import { Screen } from '@/components/shell/Screen'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Segmented } from '@/components/ui/Segmented'
import { Tile } from '@/components/ui/Tile'
import { api, OFFLINE } from '@/lib/api-client'
import { DURATION_OPTIONS, type Duration } from '@/lib/durations'
import { formatEuros, membershipPeriod } from '@/lib/membership'
import type { Settings } from '@/lib/settings'
import { formatDate, plural } from '@/lib/time'
import { MembershipSheet } from './MembershipSheet'

const heading = 'text-small font-bold text-muted'

/** Settings (spec 4.10): default length (saved on tap), the membership tile and its sheet, the account. */
export function SettingsScreen({ settings: initial, email, openMembership }: {
  settings: Settings
  email: string | null
  openMembership: boolean
}) {
  const { signOut } = useClerk()
  const router = useRouter()
  const [settings, setSettings] = useState(initial)
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState(false)
  const [sheet, setSheet] = useState({ open: openMembership, n: 0 })
  const hideSaved = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function pick(defaultDuration: Duration) {
    const before = settings.defaultDuration
    setSettings((s) => ({ ...s, defaultDuration }))
    setSaved(false)
    setFailed(false)
    try {
      const res = await api('/api/settings', 'PUT', { defaultDuration })
      if (res.ok) {
        setSaved(true)
        clearTimeout(hideSaved.current)
        hideSaved.current = setTimeout(() => setSaved(false), 1500)
        router.refresh()
        return
      }
    } catch {}
    setSettings((s) => (s.defaultDuration === defaultDuration ? { ...s, defaultDuration: before } : s))
    setFailed(true)
  }

  function closeSheet() {
    setSheet((s) => ({ ...s, open: false }))
    if (location.search) history.replaceState(null, '', '/settings') // the Summary's ADD MEMBERSHIP opens it once
  }

  const { membershipStart: start, membershipMonths: months, membershipPriceCents: price } = settings

  return (
    <Screen className="grid content-start gap-3 lg:grid-cols-2 lg:gap-4">
      <h1 className="text-display font-bold lg:col-span-2">Settings</h1>

      <Tile>
        <div className="flex h-5 items-baseline justify-between">
          <h2 className={heading}>Default length</h2>
          {saved && <p role="status" className="text-small font-bold text-navy">Saved</p>}
        </div>
        <Segmented
          className="mt-3"
          label="Default length"
          name="default-length"
          options={DURATION_OPTIONS}
          value={settings.defaultDuration}
          onChange={pick}
        />
        {failed && <ErrorLine className="mt-3">{OFFLINE.save}</ErrorLine>}
      </Tile>

      <Tile>
        <h2 className={heading}>Membership</h2>
        {start && months ? (
          <>
            <p className="mt-2 text-body-lg font-bold tabular-nums">
              {formatDate(start)} · {plural(months, 'month')}
              {price !== null && ` · ${formatEuros(price)}`}
            </p>
            <p className="text-body text-muted tabular-nums">Ends {formatDate(membershipPeriod(start, months).last)}</p>
          </>
        ) : (
          <p className="mt-2 text-body text-muted">No membership yet.</p>
        )}
        <div className="mt-4">
          <Button variant="secondary" onClick={() => setSheet((s) => ({ open: true, n: s.n + 1 }))}>
            {start && months ? 'Edit' : 'Add membership'}
          </Button>
        </div>
      </Tile>

      <Tile>
        <h2 className={heading}>Account</h2>
        {email && <p className="mt-2 text-body-lg wrap-anywhere">{email}</p>}
        <div className="mt-4">
          <Button variant="secondary" onClick={() => signOut({ redirectUrl: '/sign-in' })}>Sign out</Button>
        </div>
      </Tile>

      <MembershipSheet
        key={sheet.n}
        open={sheet.open}
        current={settings}
        onClose={closeSheet}
        onSaved={(s) => {
          setSettings(s)
          closeSheet()
          router.refresh()
        }}
      />
    </Screen>
  )
}
