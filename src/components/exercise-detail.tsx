'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowLeft } from 'lucide-react'
import { Button } from './ui/Button'
import { Segmented } from './ui/Segmented'
import { Tile } from './ui/Tile'
import { useBackdropClose } from './ui/useBackdropClose'
import { cn } from '@/lib/cn'
import { isCardio, type Group } from '@/lib/exercises'

type ExerciseDetailData = {
  name: string
  localImages: [string, string]
  instructions: string[]
  primaryMuscles: string[]
  secondaryMuscles: string[]
  equipment: string
  level: string
  /** Cardio has no sets, so no effort guidance */
  group: Group
  /** From a session only: the library has no sets × reps */
  sets?: number
  reps?: number
}

const TABS = [{ value: 'howto', label: 'How to' }, { value: 'info', label: 'Info' }] as const

/**
 * One exercise over Session or Exercises (spec 4.8): both photos and the numbered steps; muscles, equipment, level,
 * sets × reps and the effort guidance. Full screen with `How to | Info` on the phone; from lg a centred dialog with
 * the two side by side (spec §10). A native modal dialog: Escape, Back and (on desktop) a click on the backdrop close
 * it, and focus returns to the card that opened it.
 */
export function ExerciseDetail({ exercise, onClose }: { exercise: ExerciseDetailData; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = () => ref.current?.close() // the dialog's own close: focus goes back to the opener, then onClose
  const backdrop = useBackdropClose(ref, close)
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('howto')
  const titleId = useId()

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      {...backdrop}
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-ground p-0 text-ink backdrop:bg-backdrop lg:m-auto lg:h-[min(90dvh,46rem)] lg:max-w-5xl lg:rounded-sheet"
    >
      <div className="flex h-full flex-col">
        <div className="safe-top shrink-0">
          <div className="mx-auto max-w-3xl px-4 pt-3 pb-3 lg:max-w-none lg:px-6 lg:pt-4">
            <Button variant="text" onClick={close} className="-ml-3">
              <ArrowLeft />
              Back
            </Button>
            <h2 id={titleId} className="mt-1 text-display font-bold">{exercise.name}</h2>
            <div className="mt-3 lg:hidden">
              <Segmented label="Show" name="exercise-detail" options={TABS} value={tab} onChange={setTab} />
            </div>
          </div>
        </div>
        <div className="selectable min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="safe-bottom mx-auto max-w-3xl px-4 lg:grid lg:max-w-none lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-4 lg:px-6 lg:pb-6">
            <div className={cn(tab === 'howto' ? 'grid' : 'hidden', 'gap-3 lg:grid')}>
              <div className="grid gap-3 sm:grid-cols-2">
                {exercise.localImages.map((src, i) => (
                  <figure key={src} className="overflow-hidden rounded-tile bg-surface">
                    <Image src={src} alt={`${exercise.name}, ${i ? 'end' : 'start'} position`} width={600} height={600} sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" className="h-auto w-full object-cover" />
                    <figcaption className="px-4 py-2 text-caption font-bold uppercase tracking-caps text-muted">
                      {i ? 'End position' : 'Start position'}
                    </figcaption>
                  </figure>
                ))}
              </div>
              <Tile>
                <ol className="grid gap-3">
                  {exercise.instructions.map((step, i) => (
                    <li key={i} className="flex gap-3 text-body">
                      <span className="w-5 shrink-0 font-bold text-brand-text tabular-nums">{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </Tile>
            </div>
            <Tile className={cn(tab === 'info' ? 'grid' : 'hidden', 'gap-5 lg:grid')}>
              <Muscles label="Primary muscles" list={exercise.primaryMuscles} />
              <Muscles label="Secondary muscles" list={exercise.secondaryMuscles} />
              <dl className="flex flex-wrap gap-x-10 gap-y-3">
                <Fact label="Equipment" value={exercise.equipment} />
                <Fact label="Level" value={exercise.level} />
                {exercise.sets && exercise.reps ? <Fact label="Sets × reps" value={`${exercise.sets} × ${exercise.reps}`} /> : null}
              </dl>
              {!isCardio(exercise) && (
                <details className="rounded-tile bg-sunken px-4 py-3">
                  <summary className="cursor-pointer text-small font-bold text-navy">Effort guidance</summary>
                  <p className="mt-2 text-body text-muted">
                    Aim for ~80% effort on each set. You should feel like you could do 2-3 more reps at the end of each set,
                    but not more. The last rep should feel challenging but achievable with good form. If form breaks down,
                    reduce the weight.
                  </p>
                </details>
              )}
            </Tile>
          </div>
        </div>
      </div>
    </dialog>
  )
}

function Muscles({ label, list }: { label: string; list: string[] }) {
  return (
    <div>
      <p className="text-small font-bold text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {list.length ? list.map((m) => (
          <span key={m} className="rounded-control bg-sunken px-3 py-1 text-small font-bold capitalize">{m}</span>
        )) : <span className="text-body text-muted">None</span>}
      </div>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-small font-bold text-muted">{label}</dt>
      <dd className="mt-1 text-body font-bold capitalize tabular-nums">{value}</dd>
    </div>
  )
}
