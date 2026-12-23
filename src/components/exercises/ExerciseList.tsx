'use client'

import { useState } from 'react'
import Image from 'next/image'
import { CheckMark } from '@/components/ui/Check'
import { Row } from '@/components/ui/Row'
import { RowList } from '@/components/ui/RowList'
import { Segmented } from '@/components/ui/Segmented'
import { exercises, type Exercise, type Tab } from '@/lib/exercises'

// Five tabs fit a phone only with one-word labels, sized to their words and without their counts (Spec update 6, D8)
const GROUPS: { value: Tab; label: string }[] = [
  { value: 'upper', label: 'Upper' },
  { value: 'lower', label: 'Lower' },
  { value: 'core', label: 'Core' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'kettlebell', label: 'Kettlebell' },
]
/** Each tab's exercises in the library's order (PATTERN_OF). */
const LISTS = Object.fromEntries(GROUPS.map((g) => [g.value, exercises.filter((x) => x.tab === g.value)])) as Record<Tab, Exercise[]>
const TABS = GROUPS.map((g) => ({
  value: g.value,
  label: <>{g.label}<span className="font-normal tabular-nums max-lg:hidden">{LISTS[g.value].length}</span></>,
}))

/** The library's tab: its own state, so the tabs can sit in a TopBar away from the list. */
export const useTab = () => useState<Tab>('upper')

/** The five tabs, their counts from lg (spec A1.4.1, Spec update 6). In a TopBar's second row on the phone; beside the title from lg. */
export function ExerciseTabs({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return <Segmented className="lg:w-xl" label="Body group" options={TABS} value={tab} onChange={onChange} fit />
}

/**
 * The library's rows for one tab (spec A1.4.1): photo, name, equipment. Exercises opens a row's detail; the routine
 * builder passes `marked` (the routine's names: a tick on each, a tap adds or removes) and `full` (20 reached:
 * nothing more is added).
 */
export function ExerciseList({ tab, onPick, marked, full = false, className }: {
  tab: Tab
  onPick: (exercise: Exercise) => void
  marked?: string[]
  full?: boolean
  /** The list's columns */
  className?: string
}) {
  return (
    <RowList className={className}>
      {LISTS[tab].map((x) => {
        const added = marked?.includes(x.name)
        return (
          <li key={x.name}>
            <Row
              onClick={() => onPick(x)}
              aria-pressed={marked ? added : undefined}
              disabled={marked && !added && full}
              className="h-full"
              leading={<Image src={x.localImages[0]} alt="" width={56} height={56} className="size-14 shrink-0 rounded-photo bg-sunken object-cover" />}
              title={x.name}
              meta={<span className="capitalize">{x.equipment}</span>}
              trailing={added && <CheckMark />}
            />
          </li>
        )
      })}
    </RowList>
  )
}
