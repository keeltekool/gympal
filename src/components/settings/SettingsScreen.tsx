'use client'

import { useRef, useState } from 'react'
import { useClerk } from '@clerk/nextjs'
import { Screen } from '@/components/shell/Screen'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { Tile } from '@/components/ui/Tile'
import { api } from '@/lib/api-client'
import { DURATIONS, type Duration } from '@/lib/durations'
import { formatEuros, membershipPeriod } from '@/lib/membership'
import type { Settings } from '@/lib/settings'
import { formatDate } from '@/lib/time'
import { MembershipSheet } from './MembershipSheet'

const LENGTHS = DURATIONS.map((value) => ({ value, label: `${value} min` }))
const heading = 'text-small font-bold text-muted'

/** Settings (spec 4.10): default length (saved on tap), the membership tile and its sheet, the account. */
export function SettingsScreen({ settings: initial, email, openMembership }: {
  settings: Settings
  email: string | null
  openMembership: boolean
}) {
  const { signOut } = useClerk()
  const [settings, setSettings] = useState(initial)
  const [minutes, setMinutes] = useState(initial.defaultDuration)
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState(false)
  const [sheet, setSheet] = useState({ open: openMembership, n: 0 })
  const hideSaved = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function pick(next: Duration) {
    const before = minutes
    setMinutes(next)
    setSaved(false)
    setFailed(false)
    try {
      const res = await api('/api/settings', 'PUT', { defaultDuration: next })
      if (res.ok) {
        setSaved(true)
        clearTimeout(hideSaved.current)
        hideSaved.current = setTimeout(() => setSaved(false), 1500)
        return
      }
    } catch {}
    setMinutes(before)
    setFailed(true)
  }

  function closeSheet() {
    setSheet((s) => ({ ...s, open: false }))
    if (location.search) history.replaceState(null, '', '/settings') // the Summary's ADD MEMBERSHIP opens it once
  }

  const { membershipStart: start, membershipMonths: months, membershipPriceCents: price } = settings
  const membership = start && months ? { start, months, last: membershipPeriod(start, months).last } : null

  return (
    <Screen className="grid content-start gap-3 lg:grid-cols-2 lg:gap-4">
      <h1 className="text-display font-bold lg:col-span-2">Settings</h1>

      <Tile>
        <div className="flex h-5 items-baseline justify-between">
          <h2 className={heading}>Default length</h2>
          {saved && <p role="status" className="text-small font-bold text-navy">Saved</p>}
        </div>
        <Segmented className="mt-3" label="Default length" name="default-length" options={LENGTHS} value={minutes} onChange={pick} />
        {failed && <p role="alert" className="mt-3 text-small font-bold text-danger">Couldn&apos;t save. Check your connection.</p>}
      </Tile>

      <Tile>
        <h2 className={heading}>Membership</h2>
        {membership ? (
          <>
            <p className="mt-2 text-body-lg font-bold tabular-nums">
              {formatDate(membership.start)} · {membership.months} {membership.months === 1 ? 'month' : 'months'}
              {price !== null && ` · ${formatEuros(price)}`}
            </p>
            <p className="text-body text-muted tabular-nums">Ends {formatDate(membership.last)}</p>
          </>
        ) : (
          <p className="mt-2 text-body text-muted">No membership yet.</p>
        )}
        <div className="mt-4">
          <Button variant="secondary" onClick={() => setSheet((s) => ({ open: true, n: s.n + 1 }))}>
            {membership ? 'Edit' : 'Add membership'}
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
        }}
      />
    </Screen>
  )
}
