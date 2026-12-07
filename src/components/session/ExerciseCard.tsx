'use client'

import Image from 'next/image'
import { Check, Dices } from 'lucide-react'
import { cn } from '@/lib/cn'
import { getExerciseByName } from '@/lib/exercises'
import { rowLabel } from '@/lib/routine'
import type { SessionExercise } from '@/lib/sessions'

/** One exercise of the running session: photos, name (opens the detail), sets × reps or minutes, swap, tick. */
export function ExerciseCard({ exercise, next, canSwap, onToggle, onSwap, onOpen }: {
  exercise: SessionExercise
  /** The first unticked one, tinted */
  next: boolean
  canSwap: boolean
  onToggle: () => void
  onSwap: () => void
  onOpen: () => void
}) {
  const info = getExerciseByName(exercise.exerciseName)
  const done = exercise.completed
  const name = exercise.exerciseName
  return (
    <div className={cn('flex items-center gap-3 rounded-tile p-3 transition-colors', next ? 'bg-brand-tint' : 'bg-surface')}>
      {info && (
        <div className={cn('relative size-16 shrink-0 overflow-hidden rounded-photo bg-sunken', done && 'opacity-50')}>
          <Image src={info.localImages[0]} alt={`${name}, start position`} width={64} height={64} className="absolute inset-0 size-full object-cover" />
          <Image
            src={info.localImages[1]}
            alt={`${name}, end position`}
            width={64}
            height={64}
            className={cn('absolute inset-0 size-full object-cover', done ? 'opacity-0' : 'photo-swap')}
          />
        </div>
      )}
      <div className={cn('min-w-0 flex-1', done && 'opacity-50')}>
        <button type="button" onClick={onOpen} className="focus-ring rounded-photo text-left text-body-lg font-bold">
          {name}
        </button>
        <p className="text-small text-muted">
          <span className="tabular-nums">{rowLabel(exercise)}</span>
          {info && <span className="capitalize"> · {info.equipment}</span>}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Swap ${name}`}
        title="Swap"
        disabled={!canSwap}
        onClick={onSwap}
        className="focus-ring grid size-11 shrink-0 place-items-center rounded-control text-navy transition-colors hover:bg-sunken active:bg-sunken disabled:opacity-30"
      >
        <Dices className="size-5" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={name}
        onClick={onToggle}
        className="focus-ring grid size-11 shrink-0 place-items-center rounded-control"
      >
        <span className={cn('grid size-7 place-items-center rounded-control border-2 transition-colors', done ? 'border-navy bg-navy text-on-navy' : 'border-line bg-surface')}>
          {done && <Check className="size-4" strokeWidth={3} />}
        </span>
      </button>
    </div>
  )
}
