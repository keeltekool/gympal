'use client'

import { useState } from 'react'
import { Segmented } from '../../components/forms'
import { AppShell, Screen } from '../../components/frame'
import { Overlay, OverlayBody } from '../../components/overlays'
import { Photo, Row, Tile } from '../../components/surfaces'
import { TABS } from '../page'

type Group = 'upper' | 'lower' | 'core' | 'cardio' | 'kettlebell'
const COUNTS: Record<Group, number> = { upper: 34, lower: 19, core: 8, cardio: 3, kettlebell: 14 }
// Five tabs fit a phone only sized to their words (fit), the counts from lg
const GROUP_TABS = (['upper', 'lower', 'core', 'cardio', 'kettlebell'] as Group[]).map((g) => ({
  value: g,
  label: <>{g[0].toUpperCase() + g.slice(1)}<span className="font-normal tabular-nums max-lg:hidden">{COUNTS[g]}</span></>,
}))
const NAMES = ['Barbell Bench Press - Medium Grip', 'Barbell Shoulder Press', 'Bent Over Barbell Row', 'Pullups', 'Incline Dumbbell Press', 'One-Arm Dumbbell Row', 'Side Lateral Raise', 'Hammer Curls', 'Triceps Pushdown']
const EQUIPMENT = ['Barbell', 'Barbell', 'Barbell', 'Body only', 'Dumbbell', 'Dumbbell', 'Dumbbell', 'Dumbbell', 'Cable']
const VIEWS = [{ value: 'howto', label: 'How to' }, { value: 'info', label: 'Info' }] as const

// Template: a library. The tabs sit in the top bar's second row on the phone and beside the title from lg, so they stay
// while the rows scroll; the count line shows from lg only. A row opens its detail as an Overlay with its own tabs.
export default function LibraryPage() {
  const [group, setGroup] = useState<Group>('upper')
  const [detail, setDetail] = useState<string | null>(null)
  const [view, setView] = useState<'howto' | 'info'>('howto')
  const rows = NAMES.slice(0, Math.min(NAMES.length, COUNTS[group]))
  return (
    <AppShell tabs={TABS} current="/library">
      <Screen
        title="Library"
        subtitle={<p className="hidden text-body text-muted lg:block">78 items in the library</p>}
        bar={<Segmented className="lg:w-xl" label="Group" name="group" options={GROUP_TABS} value={group} onChange={setGroup} fit />}
      >
        <ul className="grid gap-2 lg:grid-cols-3 lg:gap-3">
          {rows.map((name, i) => (
            <li key={name}>
              <Row className="h-full" onClick={() => setDetail(name)} leading={<Photo />} title={name} meta={EQUIPMENT[i]} />
            </li>
          ))}
        </ul>
        {detail && (
          <Overlay
            title={detail}
            bar={<Segmented label="Show" name="show" options={VIEWS} value={view} onChange={setView} />}
            barOn="phone"
            onClosed={() => setDetail(null)}
          >
            <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col lg:grid lg:max-w-none lg:grid-cols-2 lg:grid-rows-1 lg:gap-6 lg:px-8">
              <OverlayBody className={view === 'howto' ? 'block px-4 py-3 lg:block lg:px-0' : 'hidden px-4 py-3 lg:block lg:px-0'}>
                <div className="grid grid-cols-2 gap-2">
                  <Photo className="aspect-square size-auto w-full" />
                  <Photo className="aspect-square size-auto w-full" />
                </div>
                <ol className="mt-4 grid gap-3 text-body">
                  {[1, 2, 3, 4].map((n) => <li key={n} className="flex gap-3"><span className="w-5 shrink-0 font-bold text-muted tabular-nums">{n}</span>Placeholder step: one plain sentence that says what to do.</li>)}
                </ol>
              </OverlayBody>
              <OverlayBody className={view === 'info' ? 'block px-4 py-3 lg:block lg:px-0' : 'hidden px-4 py-3 lg:block lg:px-0'}>
                <Tile className="grid gap-3">
                  {[['Equipment', 'Barbell'], ['Level', 'Beginner'], ['Primary muscles', 'Chest'], ['Secondary muscles', 'Shoulders, triceps']].map(([k, v]) => (
                    <div key={k}>
                      <p className="text-small font-bold text-muted">{k}</p>
                      <p className="text-body-lg font-bold">{v}</p>
                    </div>
                  ))}
                </Tile>
              </OverlayBody>
            </div>
          </Overlay>
        )}
      </Screen>
    </AppShell>
  )
}
