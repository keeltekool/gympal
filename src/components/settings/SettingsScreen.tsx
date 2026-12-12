'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useClerk } from '@clerk/nextjs'
import { ChevronRight } from 'lucide-react'
import { Screen } from '@/components/shell/Screen'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Segmented } from '@/components/ui/Segmented'
import { Tile, tileClass } from '@/components/ui/Tile'
import { clearLocal } from '@/lib/active-session'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { DURATION_OPTIONS } from '@/lib/durations'
import { formatEuros, membershipPeriod } from '@/lib/membership'
import { SETS_OPTIONS } from '@/lib/routine'
import type { Settings } from '@/lib/settings'
import { formatDate, plural } from '@/lib/time'
import { DELETED, useOpenOnce } from '@/lib/use-open-once'
import { MembershipSheet } from './MembershipSheet'

const heading = 'text-small font-bold text-muted'
const SETS = SETS_OPTIONS.map((value) => ({ value, label: String(value) }))
/** The settings saved on tap. */
type Choice = 'defaultDuration' | 'defaultSets'
/** The Delete account sheet: the Clerk user it deletes, whether the delete runs, its failed answer's line. */
type Leave = { open: boolean; expected: string; working: boolean; error?: string }
/** A sign-in that came back as another account (plan Task 2.2; the owner's yes, 12 Dec 2026). */
const OTHER_ACCOUNT = 'That was another account. Nothing was deleted.'

/** Settings (spec 4.10): default length (saved on tap), the membership tile and its sheet, the gym tile (Spec update 5,
 *  4.1: the selected gym, opening the gym list), the account (4.6: sign out, delete). */
export function SettingsScreen({ settings: initial, gym, email, userId }: {
  settings: Settings
  gym: { name: string; rowLine: string | null }
  email: string | null
  userId: string
}) {
  const { signOut } = useClerk()
  const router = useRouter()
  const [settings, setSettings] = useState(initial)
  const [status, setStatus] = useState<{ key: Choice; saved: boolean } | null>(null)
  const [openMembership, openedMembership] = useOpenOnce('open', 'membership') // the Summary's ADD MEMBERSHIP
  const [sheet, setSheet] = useState({ open: openMembership, n: 0 })
  // Back from signing in again to delete (`?delete=<Clerk user>`): the sheet opens again for the account the person
  // asked to delete, whoever came back
  const [, closedTrip, tripUser] = useOpenOnce('delete')
  const [leave, setLeave] = useState<Leave>({ open: tripUser !== null, expected: tripUser ?? userId, working: false })
  const hideSaved = useRef<ReturnType<typeof setTimeout>>(undefined)

  /** A choice saved on tap: shown at once, "Saved" briefly; on failure it goes back and says so (spec 4.10, A1.4.7). */
  async function pick<K extends Choice>(key: K, value: Settings[K]) {
    const before = settings[key]
    setSettings((s) => ({ ...s, [key]: value }))
    setStatus(null)
    try {
      const res = await api('/api/settings', 'PUT', { [key]: value })
      if (res.ok) {
        setStatus({ key, saved: true })
        clearTimeout(hideSaved.current)
        hideSaved.current = setTimeout(() => setStatus((s) => (s?.saved ? null : s)), 1500)
        router.refresh()
        return
      }
    } catch {}
    setSettings((s) => (s[key] === value ? { ...s, [key]: before } : s))
    setStatus({ key, saved: false })
  }

  /** A tile with a choice saved on tap: its heading, "Saved", the control, the error line. */
  const choice = <K extends Choice>(key: K, title: string, options: readonly { value: Settings[K]; label: string }[]) => (
    <Tile>
      <div className="flex h-5 items-baseline justify-between">
        <h2 className={heading}>{title}</h2>
        {status?.key === key && status.saved && <p role="status" className="text-small font-bold text-navy">Saved</p>}
      </div>
      <Segmented className="mt-3" label={title} name={key} options={options} value={settings[key]} onChange={(v) => pick(key, v)} />
      {status?.key === key && !status.saved && <ErrorLine className="mt-3">{OFFLINE.save}</ErrorLine>}
    </Tile>
  )

  function closeSheet() {
    setSheet((s) => ({ ...s, open: false }))
    openedMembership()
  }

  /** Signing out leaves nothing of the running session on the phone (spec §5.5). */
  function leaveTo(redirectUrl: string) {
    clearLocal()
    return signOut({ redirectUrl }).catch(() => location.assign(redirectUrl)) // a Clerk user deleted a moment ago
  }

  function closeLeave() {
    setLeave((l) => ({ ...l, open: false, error: undefined }))
    closedTrip()
  }

  /** Spec 4.6 and plan Task 2.2: deleted → sign-in with the line; 403, the sign-in is older than 5 minutes → sign in
   *  again with Google and come back to this sheet; 409 → the sign-in came back as another account. */
  async function confirmLeave() {
    const { expected } = leave
    setLeave((l) => ({ ...l, working: true, error: undefined }))
    let error = OFFLINE.delete
    try {
      const res = await api('/api/account/delete', 'POST', { expectedUserId: expected })
      if (res.ok) {
        try {
          sessionStorage.setItem(DELETED, '1')
        } catch {} // no storage: sign-in without the line
        return await leaveTo('/sign-in')
      }
      if (res.status === 403) {
        const back = `${location.origin}/settings?delete=${encodeURIComponent(expected)}`
        return await leaveTo(`/sign-in?again=delete&redirect_url=${encodeURIComponent(back)}`)
      }
      if (res.status === 409) error = OTHER_ACCOUNT
    } catch {}
    setLeave((l) => ({ ...l, working: false, error }))
  }

  const { membershipStart: start, membershipMonths: months, membershipPriceCents: price } = settings

  return (
    <Screen title="Settings" className="grid content-start gap-3 lg:grid-cols-2 lg:gap-4">
      {choice('defaultDuration', 'Default length', DURATION_OPTIONS)}
      {choice('defaultSets', 'Sets per exercise', SETS)}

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

      <Link href="/settings/gyms" className={cn(tileClass, 'focus-ring flex items-center gap-3 transition-colors hover:bg-sunken active:bg-sunken')}>
        <div className="min-w-0 flex-1">
          <h2 className={heading}>Gym</h2>
          <p className="mt-2 text-body-lg font-bold">{gym.name}</p>
          {gym.rowLine && <p className="text-body text-muted">{gym.rowLine}</p>}
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
      </Link>

      <Tile>
        <h2 className={heading}>Account</h2>
        {email && <p className="mt-2 text-body-lg wrap-anywhere">{email}</p>}
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="secondary" onClick={() => leaveTo('/sign-in')}>Sign out</Button>
          <Button variant="danger" bleed="end" onClick={() => setLeave({ open: true, expected: userId, working: false })}>Delete account</Button>
        </div>
      </Tile>

      <ConfirmSheet
        open={leave.open}
        title="Delete your account?"
        line="Your visits, routines, membership and settings are deleted. This can't be undone."
        confirm="Delete account"
        cancel="Keep my account"
        working={leave.working ? 'Deleting…' : undefined}
        error={leave.error}
        onConfirm={confirmLeave}
        onCancel={closeLeave}
      />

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
