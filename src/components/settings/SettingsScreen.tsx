'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useClerk } from '@clerk/nextjs'
import { ChevronRight } from 'lucide-react'
import { Screen } from '@/components/shell/Screen'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Segmented } from '@/components/ui/Segmented'
import { Tile, tileClass } from '@/components/ui/Tile'
import { api, OFFLINE } from '@/lib/api-client'
import { cn } from '@/lib/cn'
import { DURATION_OPTIONS } from '@/lib/durations'
import { formatEuros, membershipPeriod } from '@/lib/membership'
import { SETS_OPTIONS } from '@/lib/routine'
import type { Settings } from '@/lib/settings'
import { formatDate, plural } from '@/lib/time'
import { useOpenOnce } from '@/lib/use-open-once'
import { MembershipSheet } from './MembershipSheet'

const heading = 'text-small font-bold text-muted'
const SETS = SETS_OPTIONS.map((value) => ({ value, label: String(value) }))
/** The settings saved on tap. */
type Choice = 'defaultDuration' | 'defaultSets'

/** Settings (spec 4.10): default length (saved on tap), the membership tile and its sheet, the gym tile (Spec update 5,
 *  4.1: the selected gym, opening the gym list), the account. */
export function SettingsScreen({ settings: initial, gym, email }: {
  settings: Settings
  gym: { name: string; rowLine: string | null }
  email: string | null
}) {
  const { signOut } = useClerk()
  const router = useRouter()
  const [settings, setSettings] = useState(initial)
  const [status, setStatus] = useState<{ key: Choice; saved: boolean } | null>(null)
  const [openMembership, openedMembership] = useOpenOnce('open', 'membership') // the Summary's ADD MEMBERSHIP
  const [sheet, setSheet] = useState({ open: openMembership, n: 0 })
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
