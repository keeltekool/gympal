'use client'

import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button } from '../../components/actions'
import { cn } from '../../components/cn'
import { Field, Segmented } from '../../components/forms'
import { AppShell, Screen } from '../../components/frame'
import { Sheet } from '../../components/overlays'
import { Tile, tileClass } from '../../components/surfaces'
import { TABS } from '../page'

const heading = 'text-small font-bold text-muted'
const LENGTHS = [{ value: 30, label: '30 min' }, { value: 45, label: '45 min' }, { value: 60, label: '60 min' }] as const
const SETS = [{ value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }] as const

// Template: settings. Tiles with a small muted heading: a choice saved on tap (Segmented, "Saved" at the right while it
// shows), a record with a secondary button that opens a Sheet, a link tile with a chevron, the account. Two columns from lg.
export default function SettingsPage() {
  const [length, setLength] = useState<30 | 45 | 60>(45)
  const [sets, setSets] = useState<1 | 2 | 3>(3)
  const [saved, setSaved] = useState<string | null>(null)
  const [sheet, setSheet] = useState(false)
  const pick = (key: string, set: () => void) => { set(); setSaved(key); setTimeout(() => setSaved(null), 1500) }
  return (
    <AppShell tabs={TABS} current="/settings">
      <Screen title="Settings" className="grid content-start gap-3 lg:grid-cols-2 lg:gap-4">
        <Tile>
          <div className="flex h-5 items-baseline justify-between">
            <h2 className={heading}>Default length</h2>
            {saved === 'length' && <p role="status" className="text-small font-bold text-navy">Saved</p>}
          </div>
          <Segmented className="mt-3" label="Default length" name="length" options={LENGTHS} value={length} onChange={(v) => pick('length', () => setLength(v))} />
        </Tile>
        <Tile>
          <div className="flex h-5 items-baseline justify-between">
            <h2 className={heading}>Sets per item</h2>
            {saved === 'sets' && <p role="status" className="text-small font-bold text-navy">Saved</p>}
          </div>
          <Segmented className="mt-3" label="Sets per item" name="sets" options={SETS} value={sets} onChange={(v) => pick('sets', () => setSets(v))} />
        </Tile>

        <Tile>
          <h2 className={heading}>Membership</h2>
          <p className="mt-2 text-body-lg font-bold tabular-nums">1 Dec 2026 · 12 months · €420.00</p>
          <p className="text-body text-muted tabular-nums">Ends 30 Nov 2027</p>
          <div className="mt-4">
            <Button variant="secondary" onClick={() => setSheet(true)}>Edit</Button>
          </div>
        </Tile>

        <a href="/settings" className={cn(tileClass, 'focus-ring flex items-center gap-3 transition-colors hover:bg-sunken active:bg-sunken')}>
          <div className="min-w-0 flex-1">
            <h2 className={heading}>Your place</h2>
            <p className="mt-2 text-body-lg font-bold">Placeholder name</p>
            <p className="text-body text-muted">Placeholder line · Street 18</p>
          </div>
          <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
        </a>

        <Tile>
          <h2 className={heading}>Account</h2>
          <p className="mt-2 text-body-lg wrap-anywhere">name@example.com</p>
          <div className="mt-4">
            <Button variant="secondary">Sign out</Button>
          </div>
        </Tile>

        <Sheet open={sheet} onClose={() => setSheet(false)} title="Membership">
          <div className="mt-4 grid gap-4">
            <Field label="Start" type="date" defaultValue="2026-12-01" />
            <Field label="Months" type="number" defaultValue="12" />
            <Field label="Price" defaultValue="420" />
          </div>
          <div className="mt-6 grid gap-2">
            <Button size="lg" full onClick={() => setSheet(false)}>Save</Button>
            <Button variant="secondary" size="lg" full onClick={() => setSheet(false)}>Cancel</Button>
          </div>
        </Sheet>
      </Screen>
    </AppShell>
  )
}
