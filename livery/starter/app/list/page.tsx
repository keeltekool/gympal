'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ActionRow, Button, Tag } from '../../components/actions'
import { cn } from '../../components/cn'
import { AppShell, Screen } from '../../components/frame'
import { Row } from '../../components/surfaces'
import { TABS } from '../page'

type Item = { id: string; name: string; minutes: number; lines: [string, string][] }
const LISTS: { heading: string; items: Item[] }[] = [
  { heading: 'Automatic', items: [
    { id: 'a1', name: 'Full body · 45 min', minutes: 41, lines: [['Rowing, Stationary', '5 min'], ['Hack Squat', '3 × 12'], ['Leg Extensions', '3 × 12'], ['Barbell Bench Press - Medium Grip', '3 × 12'], ['Leverage High Row', '3 × 12'], ['Side Lateral Raise', '3 × 12'], ['Plank', '3 × 12']] },
    { id: 'a2', name: 'Full body · 30 min', minutes: 29, lines: [['Running, Treadmill', '5 min'], ['Goblet Squat', '3 × 12'], ['Pullups', '3 × 12'], ['Butterfly', '3 × 12']] },
  ] },
  { heading: 'Manual', items: [
    { id: 'm1', name: 'Row and legs', minutes: 39, lines: [['Rowing, Stationary', '15 min'], ['Barbell Squat', '3 × 12'], ['Leg Extensions', '3 × 12'], ['Lying Leg Curls', '3 × 12'], ['Standing Calf Raises', '3 × 12']] },
  ] },
]
const DEFAULT = 'a1'
const plural = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`

// Template: a list screen with two lists of opening rows. The top bar's text action adds one; the default row carries the
// Tag; an open row (the phone) or the panel (lg) shows its lines, the one primary full width, then three lesser actions in
// equal cells. Lists left, the picked item right from lg.
export default function ListPage() {
  const [expandedId, setExpandedId] = useState<string | null>('a1')
  const [selectedId, setSelectedId] = useState<string>('a1')
  const all = LISTS.flatMap((l) => l.items)
  const picked = all.find((w) => w.id === selectedId) ?? all[0]
  const meta = (w: Item) => `${w.minutes} min · ${plural(w.lines.length)}`

  const body = (w: Item) => (
    <>
      <ol className="grid gap-2">
        {w.lines.map(([name, figure]) => (
          <li key={name} className="flex items-baseline justify-between gap-3 text-body">
            <span>{name}</span>
            <span className="shrink-0 text-small text-muted tabular-nums">{figure}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 grid gap-1">
        <Button full>Start</Button>
        <ActionRow>
          <Button variant="text" full>Edit</Button>
          <Button variant="text" full disabled={w.id === DEFAULT}>Make default</Button>
          <Button variant="danger" full>Delete</Button>
        </ActionRow>
      </div>
    </>
  )

  return (
    <AppShell tabs={TABS} current="/list">
      <Screen title="Saved" action={<Button variant="text">New item</Button>}>
        <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
          <div className="grid gap-6">
            {LISTS.map(({ heading, items }) => (
              <section key={heading}>
                <h2 className="text-small font-bold text-muted">{heading}</h2>
                <ul className="mt-2 grid gap-2">
                  {items.map((w) => {
                    const open = expandedId === w.id
                    return (
                      <li key={w.id} className="on-surface rounded-tile bg-surface">
                        <Row
                          flat
                          aria-expanded={open}
                          onClick={() => { setExpandedId(open ? null : w.id); setSelectedId(w.id) }}
                          selected={w.id === picked.id}
                          title={w.name}
                          meta={meta(w)}
                          trailing={
                            <>
                              {w.id === DEFAULT && <Tag>Default</Tag>}
                              <ChevronDown className={cn('size-5 shrink-0 text-muted transition-transform lg:hidden', open && 'rotate-180')} strokeWidth={1.75} />
                            </>
                          }
                        />
                        {open && <div className="px-tile pb-tile lg:hidden">{body(w)}</div>}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
          <section aria-label="Item" className="on-surface hidden rounded-tile bg-surface p-tile-wide lg:block">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-title font-bold wrap-anywhere">{picked.name}</h2>
              {picked.id === DEFAULT && <Tag className="mt-1.5">Default</Tag>}
            </div>
            <p className="mb-4 text-small text-muted tabular-nums">{meta(picked)}</p>
            {body(picked)}
          </section>
        </div>
      </Screen>
    </AppShell>
  )
}
