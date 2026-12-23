'use client'

import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Field } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { api, OFFLINE } from '@/lib/api-client'
import { isMonths, membershipPeriod, parsePrice } from '@/lib/membership'
import type { Settings } from '@/lib/settings'
import { formatDate, isDay } from '@/lib/time'

type Errors = { start?: string; months?: string; price?: string }

/**
 * The membership box (spec 4.10): start date, length 1-24 months (6 to begin with), optional price; the end date
 * follows the fields. SAVE replaces the membership; visits are never touched. The parent keys it per opening.
 */
export function MembershipSheet({ open, current, onClose, onSaved }: {
  open: boolean
  current: Settings
  onClose: () => void
  onSaved: (settings: Settings) => void
}) {
  const [start, setStart] = useState(current.membershipStart ?? '')
  const [months, setMonths] = useState(String(current.membershipMonths ?? 6))
  const [price, setPrice] = useState(current.membershipPriceCents === null ? '' : (current.membershipPriceCents / 100).toFixed(2))
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  /** A field's change also clears its error line; SAVE checks again. */
  const edit = (field: keyof Errors, set: (v: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
    set(e.target.value)
    setErrors((x) => ({ ...x, [field]: undefined }))
  }
  const n = /^\d{1,2}$/.test(months.trim()) ? Number(months) : 0
  const monthsOk = isMonths(n)
  const ends = isDay(start) && monthsOk ? membershipPeriod(start, n).last : null

  async function save(e: FormEvent) {
    e.preventDefault()
    const cents = parsePrice(price)
    const found: Errors = {
      start: isDay(start) ? undefined : 'Pick a start date.',
      months: monthsOk ? undefined : '1 to 24 months.',
      price: cents === undefined ? 'Enter an amount like 120.00.' : undefined,
    }
    setErrors(found)
    if (found.start || found.months || found.price) return
    setBusy(true)
    setFailed(false)
    try {
      const res = await api('/api/settings', 'PUT', { membershipStart: start, membershipMonths: n, membershipPriceCents: cents })
      if (res.ok) return onSaved(await res.json())
    } catch {}
    setFailed(true)
    setBusy(false)
  }

  return (
    <Sheet open={open} onClose={onClose} dismissible={!busy} title="Membership">
      <form onSubmit={save} noValidate className="mt-4 grid gap-4">
        <Field label="Start date" type="date" value={start} onChange={edit('start', setStart)} error={errors.start} />
        <div className="grid grid-cols-2 items-start gap-3">
          <Field
            label="Length (months)"
            inputMode="numeric"
            value={months}
            onChange={edit('months', setMonths)}
            error={errors.months}
          />
          <Field
            label="Price (€)"
            inputMode="decimal"
            placeholder="Optional"
            value={price}
            onChange={edit('price', setPrice)}
            error={errors.price}
          />
        </div>
        <p className="min-h-6 text-body text-muted tabular-nums">{ends && `Ends ${formatDate(ends)}`}</p>
        <div>
          <div className="grid gap-2">
            <Button type="submit" size="lg" full disabled={busy}>Save</Button>
            <Button variant="secondary" size="lg" full disabled={busy} onClick={onClose}>Cancel</Button>
          </div>
          {failed && <ErrorLine className="mt-3">{OFFLINE.save}</ErrorLine>}
        </div>
      </form>
    </Sheet>
  )
}
