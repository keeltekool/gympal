'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { Segmented } from '@/components/ui/Segmented'
import { tileClass } from '@/components/ui/Tile'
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

/**
 * The library by tab (spec A1.4.1): photo, name, equipment. Exercises opens a row's detail; the routine builder passes
 * `marked` (the routine's names: a tick on each, a tap adds or removes) and `full` (20 reached: nothing more is added).
 */
export function ExerciseList({ onPick, marked, full = false, header, className }: {
  onPick: (exercise: Exercise) => void
  marked?: string[]
  full?: boolean
  /** Beside the tabs from lg (the Exercises title) */
  header?: ReactNode
  /** The list's columns */
  className?: string
}) {
  const [group, setGroup] = useState<Group>('upper')
  return (
    <>
      <div className="grid gap-4 lg:flex lg:items-end lg:justify-between">
        {header}
        <Segmented className="lg:w-md" label="Body group" name="body-group" options={TABS} value={group} onChange={setGroup} />
      </div>
      <ul className={cn('mt-4 grid gap-2 lg:mt-6 lg:gap-3', className)}>
        {LISTS[group].map((x) => {
          const added = marked?.includes(x.name)
          return (
            <li key={x.name}>
              <button
                type="button"
                onClick={() => onPick(x)}
                aria-pressed={marked ? added : undefined}
                disabled={marked && !added && full}
                className={cn(tileClass, 'focus-ring flex h-full w-full items-center gap-3 text-left transition-colors hover:bg-sunken active:bg-sunken disabled:opacity-50')}
              >
                <Image src={x.localImages[0]} alt="" width={56} height={56} className="size-14 shrink-0 rounded-photo bg-sunken object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body-lg font-bold">{x.name}</span>
                  <span className="block text-small text-muted capitalize">{x.equipment}</span>
                </span>
                {added && (
                  <span className="grid size-7 shrink-0 place-items-center rounded-control bg-navy text-on-navy" aria-hidden="true">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
