'use client'

import { useState } from 'react'
import { Bookmark, Dices, RefreshCw } from 'lucide-react'
import { Button, Check, IconButton, TextLink } from '../../components/actions'
import { cn } from '../../components/cn'
import { Screen } from '../../components/frame'
import { ConfirmSheet } from '../../components/overlays'
import { HeroTile, Photo, ProgressLine } from '../../components/surfaces'

const ITEMS = [
  ['Rowing, Stationary', '5 min · Machine'],
  ['Hack Squat', '3 × 12 · Machine'],
  ['Leg Extensions', '3 × 12 · Machine'],
  ['Barbell Bench Press - Medium Grip', '3 × 12 · Barbell'],
  ['Leverage High Row', '3 × 12 · Machine'],
  ['Side Lateral Raise', '3 × 12 · Dumbbell'],
  ['Plank', '3 × 12 · Body only'],
]

// Template: a running task with no navigation. The navy hero is the header (its title the page's h1, the big clock, a
// progress line); two text actions bleed to the edges; one card per item with a tick; the one primary as the Screen's
// footer on the phone (desktop keeps it in the hero). The question before ending is a ConfirmSheet.
export default function SessionPage() {
  const [done, setDone] = useState<boolean[]>([true, true, false, false, false, false, false])
  const [ending, setEnding] = useState(false)
  const count = done.filter(Boolean).length
  const next = done.findIndex((d) => !d)
  const end = <Button onClick={() => setEnding(true)}>End session</Button>
  return (
    <>
      <Screen className="pb-3 lg:pb-12" footer={<Button size="lg" full onClick={() => setEnding(true)}>End session</Button>} footerOn="phone">
        <HeroTile title="Full body · 45 min" action={<div className="hidden lg:block">{end}</div>}>
          <div className="mt-1 flex items-baseline justify-end gap-2" role="timer" aria-label="Time">
            <span className="text-clock font-bold text-on-navy tabular-nums">24:13</span>
            <span className="text-small font-bold uppercase tracking-caps text-on-navy-muted">left</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <ProgressLine fraction={count / ITEMS.length} onNavy className="flex-1" />
            <p className="shrink-0 text-small text-on-navy-muted">{count} of {ITEMS.length} done</p>
          </div>
        </HeroTile>

        <div className="mt-2 flex items-center justify-between">
          <Button variant="text" bleed="start"><Bookmark />Save</Button>
          <Button variant="text" bleed="end"><RefreshCw />Shuffle</Button>
        </div>

        <ul className="grid gap-2 lg:grid-cols-2 lg:gap-3">
          {ITEMS.map(([name, meta], i) => (
            <li key={name}>
              <div className={cn('flex items-center gap-3 rounded-tile p-3 transition-colors', i === next ? 'bg-brand-tint' : 'bg-surface')}>
                <Photo size="lg" className={cn(done[i] && 'opacity-50')} />
                <div className={cn('min-w-0 flex-1', done[i] && 'opacity-50')}>
                  <TextLink>{name}</TextLink>
                  <p className="text-small text-muted tabular-nums">{meta}</p>
                </div>
                <IconButton label={`Swap ${name}`}><Dices strokeWidth={1.75} /></IconButton>
                <Check label={name} checked={done[i]} onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} />
              </div>
            </li>
          ))}
        </ul>
      </Screen>

      <ConfirmSheet open={ending} title="End the session?" confirm="End session" cancel="Keep going" onConfirm={() => setEnding(false)} onCancel={() => setEnding(false)} />
    </>
  )
}
