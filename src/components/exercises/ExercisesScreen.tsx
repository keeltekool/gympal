'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ExerciseDetail } from '@/components/exercise-detail'
import { Screen } from '@/components/shell/Screen'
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

/** Exercises (spec 4.8): the library by body group plus cardio, A tier first; a row opens the exercise detail. */
export function ExercisesScreen() {
  const [group, setGroup] = useState<Group>('upper')
  const [detail, setDetail] = useState<Exercise | null>(null)

  return (
    <Screen>
      <div className="grid gap-4 lg:flex lg:items-end lg:justify-between">
        <div>
          <h1 className="text-display font-bold">Exercises</h1>
          <p className="text-body text-muted">{exercises.length} exercises in the library</p>
        </div>
        <Segmented className="lg:w-md" label="Body group" name="body-group" options={TABS} value={group} onChange={setGroup} />
      </div>

      <ul className="mt-4 grid gap-2 lg:mt-6 lg:grid-cols-3 lg:gap-3">
        {LISTS[group].map((x) => (
          <li key={x.name}>
            <button
              type="button"
              onClick={() => setDetail(x)}
              className={cn(tileClass, 'focus-ring flex h-full w-full items-center gap-3 text-left transition-colors hover:bg-sunken active:bg-sunken')}
            >
              <Image src={x.localImages[0]} alt="" width={56} height={56} className="size-14 shrink-0 rounded-photo bg-sunken object-cover" />
              <span className="min-w-0">
                <span className="block text-body-lg font-bold">{x.name}</span>
                <span className="block text-small text-muted capitalize">{x.equipment}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
    </Screen>
  )
}
