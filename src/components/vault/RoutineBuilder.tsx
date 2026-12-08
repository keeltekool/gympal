'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { DragDropProvider } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import { arrayMove } from '@dnd-kit/helpers'
import { ArrowLeft, ChevronDown, GripVertical, X } from 'lucide-react'
import { ExerciseList } from '@/components/exercises/ExerciseList'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Field } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { Tile } from '@/components/ui/Tile'
import { useBackdropClose } from '@/components/ui/useBackdropClose'
import { api, OFFLINE } from '@/lib/api-client'
import { createAutomatic } from '@/lib/automatic'
import { cn } from '@/lib/cn'
import { DURATION_OPTIONS, type Duration } from '@/lib/durations'
import { getExerciseByName, isCardio, type Exercise } from '@/lib/exercises'
import { CARDIO_DEFAULT, CARDIO_MINUTES, MAX_EXERCISES, MAX_NAME, MAX_TOTAL, ROUTINE_REPS, rowLabel, toRows, totalMinutes, type Item, type Row, type Sets } from '@/lib/routine'
import { plural } from '@/lib/time'
import type { VaultWorkout } from '@/lib/vault'

/** The name Create automatically fills in (the way Save to Vault names a session's workout). */
const fullBody = (length: number | null) => (length ? `Full body · ${length} min` : '')
const toItem = (row: Row): Item => ('minutes' in row ? { name: row.name, minutes: row.minutes } : { name: row.name })
/** A row's icon button (the grip, ✕): a 20 px icon on a 44 px target */
const iconButton = 'focus-ring grid size-11 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-sunken active:bg-sunken'

/**
 * A routine row that moves by its grip only (spec U2.4): a held touch on the phone, at once with the mouse, Space and the
 * arrows from the keyboard (dnd-kit's defaults). Lifted, it is a white tile with a navy outline, no shadow.
 */
function SortableRow({ name, index, disabled, children }: { name: string; index: number; disabled: boolean; children: ReactNode }) {
  const { ref, handleRef, isDragging } = useSortable({ id: name, index, disabled })
  return (
    <li ref={ref} className={cn('flex items-center gap-3 py-2', isDragging && 'rounded-tile bg-surface outline-2 outline-navy')}>
      <button ref={handleRef} type="button" aria-label={`Move ${name}`} className={cn(iconButton, 'cursor-grab')}>
        <GripVertical className="size-5" strokeWidth={1.75} />
      </button>
      {children}
    </li>
  )
}

/**
 * The routine builder (spec A1.4.4), over the Vault the way the exercise detail opens over Exercises: full screen on the
 * phone with two views (the routine, Add exercises), from lg a centred dialog with both side by side. The draft lives in
 * the page only; nothing is stored until SAVE. Back, Escape and a click beside it ask before dropping changes. A new
 * routine can be filled by Create automatically (U3.4): a length, then ROLL AGAIN for another draw; it is saved under
 * Automatic. One started with ADD EXERCISES hides that block and is saved under Manual. EDIT never offers it.
 */
export function RoutineBuilder({ workout, defaultSets, onClose, onSaved }: {
  /** EDIT: the workout to change; NEW ROUTINE: none */
  workout?: VaultWorkout
  defaultSets: Sets
  onClose: () => void
  onSaved: (saved: VaultWorkout) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [name, setName] = useState(workout?.name ?? '')
  const [items, setItems] = useState<Item[]>(() => workout?.exercises.map(toItem) ?? [])
  const [view, setView] = useState<'routine' | 'add'>('routine')
  const [nameMissing, setNameMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [initial] = useState(() => JSON.stringify([name, items]))
  // A new routine is automatic once a length is tapped (U3.4); one whose first exercise was added by hand is manual and
  // hides Create automatically for the rest of this visit
  const [length, setLength] = useState<Duration | null>(null)
  const [byHand, setByHand] = useState(false)

  const close = () => ref.current?.close() // the dialog's own close: focus goes back to the opener, then onClose
  const back = () => {
    if (saving) return
    if (JSON.stringify([name, items]) === initial) close()
    else setConfirming(true)
  }
  const backdrop = useBackdropClose(ref, back)

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])

  const total = totalMinutes(toRows(items, defaultSets))
  const over = total > MAX_TOTAL
  const names = items.map((x) => x.name)

  function toggle(x: Exercise) {
    setFailed(false)
    if (!length) setByHand(true)
    if (names.includes(x.name)) setItems((list) => list.filter((i) => i.name !== x.name))
    else if (items.length < MAX_EXERCISES) setItems((list) => [...list, isCardio(x) ? { name: x.name, minutes: CARDIO_DEFAULT } : { name: x.name }])
  }

  /** A fresh automatic routine of that length, replacing the list; ROLL AGAIN passes the list to draw away from. A name
   *  he typed stays; an empty one, or the one filled last, becomes "Full body · 45 min". */
  function create(next: Duration, previous?: Item[]) {
    setFailed(false)
    setLength(next)
    setItems(createAutomatic(next, defaultSets, previous))
    if (name.trim() && name !== fullBody(length)) return
    setName(fullBody(next))
    setNameMissing(false)
  }

  async function save() {
    if (!name.trim()) return setNameMissing(true)
    setSaving(true)
    setFailed(false)
    const exercises = items // the stored shape already: strength by name, cardio with its minutes
    const res = await api('/api/vault', workout ? 'PUT' : 'POST', workout ? { id: workout.id, name, exercises } : { custom: true, name, exercises, origin: length ? 'automatic' : 'manual' }).catch(() => null)
    if (res?.ok) {
      onSaved(await res.json())
      return close()
    }
    setFailed(true)
    setSaving(false)
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault() // Escape (and Android's Back) is Back: it asks first when there are changes
        back()
      }}
      aria-labelledby={titleId}
      {...backdrop}
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-ground p-0 text-ink backdrop:bg-backdrop lg:m-auto lg:h-[min(90dvh,48rem)] lg:max-w-5xl lg:rounded-sheet"
    >
      <div className="flex h-full flex-col">
        {/* `contents`: the fieldset only disables every control while saving; the column stays the dialog's */}
        <fieldset disabled={saving} className="contents">
          <div className="safe-top shrink-0">
            <div className="mx-auto max-w-3xl px-4 pt-3 pb-3 lg:max-w-none lg:px-6 lg:pt-4">
              <Button variant="text" onClick={back} className="-ml-3">
                <ArrowLeft />
                Back
              </Button>
              <h2 id={titleId} className="mt-1 text-display font-bold">{workout ? 'Edit routine' : 'New routine'}</h2>
            </div>
          </div>

          <div className="mx-auto min-h-0 w-full max-w-3xl flex-1 lg:grid lg:max-w-none lg:grid-cols-[2fr_3fr] lg:gap-6 lg:px-6">
            <section aria-label="Routine" className={cn(view === 'routine' ? 'block' : 'hidden', 'h-full overflow-y-auto overscroll-contain px-4 pb-4 lg:block lg:px-0')}>
              <Field
                label="Name"
                value={name}
                maxLength={MAX_NAME}
                autoComplete="off"
                error={nameMissing ? 'Give it a name.' : undefined}
                onChange={(e) => {
                  setName(e.target.value)
                  setNameMissing(false)
                }}
              />
              {!workout && !byHand && (
                <div className="mt-4 rounded-tile bg-sunken p-tile">
                  <h3 className="text-small font-bold text-muted">Create automatically</h3>
                  <Segmented className="mt-3" label="Length" name="automatic-length" options={DURATION_OPTIONS} value={length} onChange={(v) => create(v)} />
                </div>
              )}
              {items.length ? (
                <Tile className="mt-4 py-2">
                  <DragDropProvider
                    onDragEnd={({ canceled, operation: { source } }) => {
                      // a cancelled drag (Escape) is put back by the library; the list keeps its order
                      if (canceled || !isSortable(source) || source.index === source.initialIndex) return
                      const { initialIndex: from, index: to } = source
                      setFailed(false)
                      setItems((list) => arrayMove(list, from, to))
                    }}
                  >
                    {/* -ml-3: the grip's 44 px target reaches into the tile's padding, so its icon lines up with the tile's edge */}
                    <ul className="-ml-3">
                      {items.map((x, index) => {
                        const ex = getExerciseByName(x.name)
                        return (
                          <SortableRow key={x.name} name={x.name} index={index} disabled={saving}>
                            {ex && <Image src={ex.localImages[0]} alt="" width={48} height={48} className="size-12 shrink-0 rounded-photo bg-sunken object-cover" />}
                            <div className="min-w-0 flex-1">
                              <p className="text-body-lg font-bold">{x.name}</p>
                              {x.minutes === undefined ? (
                                <p className="text-small text-muted">
                                  <span className="tabular-nums">{rowLabel({ sets: defaultSets, reps: ROUTINE_REPS })}</span>
                                  {ex && <span className="capitalize"> · {ex.equipment}</span>}
                                </p>
                              ) : (
                                <div className="relative mt-1 w-fit">
                                  <select
                                    aria-label={`Minutes of ${x.name}`}
                                    value={x.minutes}
                                    onChange={(e) => {
                                      const minutes = Number(e.target.value)
                                      setItems((list) => list.map((i) => (i.name === x.name ? { ...i, minutes } : i)))
                                    }}
                                    // 16 px text, or iOS zooms the page into the picker; a 44 px target (finish review R1)
                                    className="focus-ring h-11 appearance-none rounded-control bg-(--inset) pr-8 pl-3 text-body-lg font-bold text-navy tabular-nums"
                                  >
                                    {CARDIO_MINUTES.map((m) => <option key={m} value={m}>{m} min</option>)}
                                  </select>
                                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-navy" strokeWidth={2} aria-hidden="true" />
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${x.name}`}
                              onClick={() => setItems((list) => list.filter((i) => i.name !== x.name))}
                              className={iconButton}
                            >
                              <X className="size-5" strokeWidth={1.75} />
                            </button>
                          </SortableRow>
                        )
                      })}
                    </ul>
                  </DragDropProvider>
                </Tile>
              ) : (
                <p className="mt-4 text-body text-muted">No exercises yet.</p>
              )}
              <div className={cn('mt-4 flex flex-wrap gap-2', !length && 'lg:hidden')}>
                {length && <Button variant="secondary" onClick={() => create(length, items)}>Roll again</Button>}
                <Button variant="secondary" className="lg:hidden" onClick={() => setView('add')}>Add exercises</Button>
              </div>
            </section>

            <section aria-label="Library" className={cn(view === 'add' ? 'block' : 'hidden', 'h-full overflow-y-auto overscroll-contain px-4 pb-4 lg:block lg:px-0')}>
              <ExerciseList onPick={toggle} marked={names} full={items.length >= MAX_EXERCISES} className="lg:mt-4 lg:grid-cols-2" />
            </section>
          </div>

          <div className="safe-bottom shrink-0">
            <div className="mx-auto max-w-3xl px-4 pt-3 pb-3 lg:max-w-none lg:px-6 lg:pb-6">
              {confirming ? (
                <div className="grid gap-3">
                  <p className="text-body-lg font-bold">{workout ? 'Discard your changes?' : 'Discard this routine?'}</p>
                  <div className="grid grid-cols-2 gap-2 lg:flex lg:justify-end">
                    <Button variant="secondary" size="lg" onClick={() => setConfirming(false)}>Keep editing</Button>
                    <Button size="lg" onClick={close}>Discard</Button>
                  </div>
                </div>
              ) : (
                <>
                  {over && <ErrorLine className="mb-2">Keep it under 3 hours.</ErrorLine>}
                  {failed && <ErrorLine className="mb-2">{OFFLINE.save}</ErrorLine>}
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-body-lg font-bold tabular-nums" aria-live="polite">{total} min · {plural(items.length, 'exercise')}</p>
                    {view === 'add' && <Button size="lg" className="lg:hidden" onClick={() => setView('routine')}>Done</Button>}
                    {/* On the phone the Add exercises view has DONE in its place; from lg both views show and SAVE stays */}
                    <Button size="lg" className={view === 'add' ? 'max-lg:hidden' : undefined} disabled={!items.length || over || saving} onClick={save}>
                      {saving ? 'Saving…' : 'Save'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </fieldset>
      </div>
    </dialog>
  )
}
