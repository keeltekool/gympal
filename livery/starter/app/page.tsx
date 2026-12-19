'use client'

import { useState } from 'react'
import { Bookmark, CalendarDays, ChevronRight, LayoutGrid, Settings, Zap } from 'lucide-react'
import { Button } from '../components/actions'
import { Segmented } from '../components/forms'
import { AppShell, Screen, type Tab } from '../components/frame'
import { HeroTile, Row } from '../components/surfaces'

// The five root tabs every template shares. Icons as elements, so the list can cross a server boundary.
export const TABS: Tab[] = [
  { href: '/', label: 'Home', icon: <Zap strokeWidth={1.75} /> },
  { href: '/progress', label: 'Progress', icon: <CalendarDays strokeWidth={1.75} /> },
  { href: '/library', label: 'Library', icon: <LayoutGrid strokeWidth={1.75} /> },
  { href: '/list', label: 'Saved', icon: <Bookmark strokeWidth={1.75} /> },
  { href: '/settings', label: 'Settings', icon: <Settings strokeWidth={1.75} /> },
]

const LENGTHS = [
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '60 min' },
  { value: 'custom', label: 'Custom' },
] as const
const KINDS = ['Full body', 'Upper', 'Lower', 'Kettlebell'].map((label) => ({ value: label, label }))

// Template: the home screen. The mark in the top bar, a navy hero with one line, the picker and the one primary action
// (on desktop inside a white tile at the left), the last item as a Row. Two columns from lg. A second Segmented under
// the first refines the pick (equal cells, as the first) and hides when the pick does not use it.
export default function HomePage() {
  const [length, setLength] = useState<(typeof LENGTHS)[number]['value']>(45)
  const [kind, setKind] = useState('Full body')
  return (
    <AppShell tabs={TABS} current="/">
      <Screen mark title="Home" className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <HeroTile className="lg:col-start-2 lg:row-start-1">
          <p className="text-heading font-bold lg:text-title">
            December: <span className="tabular-nums">3</span> visits
          </p>
        </HeroTile>

        <div className="grid content-start gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:on-surface lg:rounded-tile lg:bg-surface lg:p-tile-wide">
          <Segmented label="Length" name="length" options={LENGTHS} value={length} onChange={setLength} />
          {length !== 'custom' && <Segmented label="Kind" name="kind" options={KINDS} value={kind} onChange={setKind} />}
          {length === 'custom' && <p className="text-center text-body text-muted tabular-nums">Placeholder item · 39 min</p>}
          <Button size="lg" full>Start</Button>
        </div>

        <Row
          href="/progress"
          className="lg:col-start-2"
          label="Last time"
          title="Mon 8 Dec · 41 min · 7 items"
          trailing={<ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />}
        />
      </Screen>
    </AppShell>
  )
}
