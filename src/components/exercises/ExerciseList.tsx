'use client'

import { useState } from 'react'
import Image from 'next/image'
import { CheckMark } from '@/components/ui/Check'
import { Row } from '@/components/ui/Row'
import { Segmented } from '@/components/ui/Segmented'
import { cn } from '@/lib/cn'
import { exercises, type Exercise, type Group } from '@/lib/exercises'

// Four tabs fit a phone only with one-word labels
const GROUPS: { value: Group; label: string }[] = [
  { value: 'upper', label: 'Upper' },
  { value: 'lower', label: 'Lower' },
  { value: 'core', label: 'Core' },
  { value: 'cardio', label: 'Cardio' },
]
/** Each group's exercises in the library's order: A tier first, the library-only ones last. */
const LISTS = Object.fromEntries(GROUPS.map((g) => [g.value, exercises.filter((x) => x.group === g.value)])) as Record<Group, Exercise[]>
const TABS = GROUPS.map((g) => ({
  value: g.value,
  label: <>{g.label}<span className="font-normal tabular-nums">{LISTS[g.value].length}</span></>,
}))

/** The library's tab: its own state, so the tabs can sit in a TopBar away from the list. */
export const useGroup = () => useState<Group>('upper')

/** The four tabs with their counts (spec A1.4.1). In a TopBar's second row on the phone; beside the title from lg. */
export function ExerciseTabs({ group, onChange }: { group: Group; onChange: (g: Group) => void }) {
  return <Segmented className="lg:w-md" label="Body group" name="body-group" options={TABS} value={group} onChange={onChange} />
}

/**
 * The library's rows for one tab (spec A1.4.1): photo, name, equipment. Exercises opens a row's detail; the routine
 * builder passes `marked` (the routine's names: a tick on each, a tap adds or removes) and `full` (20 reached:
 * nothing more is added).
 */
export function ExerciseList({ group, onPick, marked, full = false, className }: {
  group: Group
  onPick: (exercise: Exercise) => void
  marked?: string[]
  full?: boolean
  /** The list's columns */
  className?: string
}) {
  return (
    <ul className={cn('grid gap-2 lg:gap-3', className)}>
      {LISTS[group].map((x) => {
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
    </ul>
  )
}
