'use client'

import Image from 'next/image'
import { Dices } from 'lucide-react'
import { Check } from '@/components/ui/Check'
import { IconButton } from '@/components/ui/IconButton'
import { TextLink } from '@/components/ui/TextLink'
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
        <TextLink onClick={onOpen}>{name}</TextLink>
        <p className="text-small text-muted">
          <span className="tabular-nums">{rowLabel(exercise)}</span>
          {info && <span className="capitalize"> · {info.equipment}</span>}
        </p>
      </div>
      <IconButton label={`Swap ${name}`} title="Swap" disabled={!canSwap} onClick={onSwap}><Dices strokeWidth={1.75} /></IconButton>
      <Check label={name} checked={done} bleed="end" onChange={onToggle} />
    </div>
  )
}
