'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ExerciseDetail } from '@/components/exercise-detail'
import { Screen } from '@/components/shell/Screen'
import { Segmented } from '@/components/ui/Segmented'
import { tileClass } from '@/components/ui/Tile'
import { cn } from '@/lib/cn'
import { exercises, TIER_ORDER, type Exercise, type MovementPattern } from '@/lib/exercises'

type Group = 'upper' | 'lower' | 'core'
const GROUPS: { value: Group; label: string; patterns: MovementPattern[] }[] = [
  { value: 'upper', label: 'Upper body', patterns: ['push', 'pull'] },
  { value: 'lower', label: 'Lower body', patterns: ['squat', 'hinge', 'lunge'] },
  { value: 'core', label: 'Core', patterns: ['core'] },
]
/** Each group's exercises, A tier first (the catalog's own order within a tier). */
const LISTS = Object.fromEntries(
  GROUPS.map((g) => [g.value, exercises.filter((x) => g.patterns.includes(x.movementPattern)).sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier])]),
) as Record<Group, Exercise[]>
const TABS = GROUPS.map((g) => ({
  value: g.value,
  label: <>{g.label}<span className="font-normal tabular-nums">{LISTS[g.value].length}</span></>,
}))

/** Exercises (spec 4.8): the library by body group, A tier first; a row opens the exercise detail. */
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
