'use client'

import { useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { DragDropProvider } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import { arrayMove } from '@dnd-kit/helpers'
import { GripVertical, Plus, RefreshCw, X } from 'lucide-react'
import { ExerciseList, ExerciseTabs, useTab } from '@/components/exercises/ExerciseList'
import { BarText } from '@/components/shell/ActionBar'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Overlay, OverlayBody, type OverlayHandle } from '@/components/ui/Overlay'
import { Segmented } from '@/components/ui/Segmented'
import { Tile } from '@/components/ui/Tile'
import { ValueChip } from '@/components/ui/ValueChip'
import { api, OFFLINE } from '@/lib/api-client'
import { FOCUS_OPTIONS, focusesAt, titleOf, type Focus } from '@/lib/focus'
import { generate } from '@/lib/generator'
import type { Station } from '@/lib/gyms/stations'
import { cn } from '@/lib/cn'
import { DURATION_OPTIONS, type Duration } from '@/lib/durations'
import { getExerciseByName, isCardio, type Exercise } from '@/lib/exercises'
import { CARDIO_DEFAULT, CARDIO_MINUTE_OPTIONS, MAX_EXERCISES, MAX_NAME, MAX_TOTAL, MODE_OPTIONS, VAULT_FULL, ROUTINE_REPS, rowLabel, toRows, totalMinutes, type Item, type Mode, type Row, type Sets } from '@/lib/routine'
import { plural } from '@/lib/time'
import type { VaultWorkout } from '@/lib/vault'

/** The name Create automatically fills in (the way Save to Vault names a session's workout). */
const filledName = (focus: Focus, length: number | null) => (length ? titleOf(focus, length) : '')
const toItem = (row: Row): Item => ('minutes' in row ? { name: row.name, minutes: row.minutes } : { name: row.name })

/**
 * One exercise of a routine, as the builder and the system page draw it: a 40 px photo, the name on one line, under it
 * `3 × 12 · barbell` or the minutes as a ValueChip, and ✕. The grip comes from the caller (SortableRow owns it).
 */
export function RoutineRow({ item, sets, onMinutes, onRemove }: {
  item: Item
  sets: Sets
  onMinutes: (minutes: number) => void
  onRemove: () => void
}) {
  const ex = getExerciseByName(item.name)
  return (
    <>
      {ex && <Image src={ex.localImages[0]} alt="" width={40} height={40} className="size-10 shrink-0 rounded-photo bg-sunken object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-lg font-bold">{item.name}</p>
        <p className="text-small text-muted">
          {item.minutes === undefined ? (
            <span className="tabular-nums">{rowLabel({ sets, reps: ROUTINE_REPS })}</span>
          ) : (
            <ValueChip className="mr-1 align-middle" label={`Minutes of ${item.name}`} options={CARDIO_MINUTE_OPTIONS} value={item.minutes} onChange={(e) => onMinutes(Number(e.target.value))} />
          )}
          {ex && <span className="capitalize"> · {ex.equipment}</span>}
        </p>
      </div>
      <IconButton label={`Remove ${item.name}`} tone="muted" size="row" bleed="end" onClick={onRemove}><X /></IconButton>
    </>
  )
}

/**
 * A routine row that moves by its grip only (spec U2.4): a held touch on the phone, at once with the mouse, Space and the
 * arrows from the keyboard (dnd-kit's defaults). Lifted, it is a white tile with a navy outline, no shadow.
 */
function SortableRow({ name, index, disabled, children }: { name: string; index: number; disabled: boolean; children: ReactNode }) {
  const { ref, handleRef, isDragging } = useSortable({ id: name, index, disabled })
  return (
    <li ref={ref} className={cn('flex items-center gap-2.5 py-2', isDragging && 'rounded-tile bg-surface outline-2 outline-navy')}>
      <IconButton ref={handleRef} label={`Move ${name}`} tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
      {children}
    </li>
  )
}

/**
 * The routine builder (spec A1.4.4, U2, U3.4, U4.3): an Overlay over the Vault. A new routine opens in a mode,
 * `Automatic | Manual` in the bar's second row, and the mode is the Vault list it lands in. Automatic: Name, the Length
 * tile (Focus, then 30 | 45 | 60 fills the list, ROLL AGAIN draws again in the focus), the list. Manual: Name, the list with ADD EXERCISES as its
 * last row. Switching never discards: only a length tap replaces the list; a hand-picked exercise turns the mode to
 * Manual. EDIT opens without the mode row and never changes a routine's list. The draft lives in the page only; nothing
 * is stored until SAVE. Back, Escape and a tap beside it ask before dropping changes, in a ConfirmSheet.
 */
export function RoutineBuilder({ workout, defaultSets, stations, onClose, onSaved }: {
  /** EDIT: the workout to change; NEW ROUTINE: none */
  workout?: VaultWorkout
  defaultSets: Sets
  /** The selected gym's: Create automatically draws from them (the Add view is not filtered: spec 4.5) */
  stations: readonly Station[]
  onClose: () => void
  onSaved: (saved: VaultWorkout) => void
}) {
  const overlay = useRef<OverlayHandle>(null)
  const [name, setName] = useState(workout?.name ?? '')
  const [items, setItems] = useState<Item[]>(() => workout?.exercises.map(toItem) ?? [])
  const [view, setView] = useState<'routine' | 'add'>('routine')
  const [tab, setTab] = useTab()
  const [mode, setMode] = useState<Mode>('automatic')
  const [focus, setFocus] = useState<Focus>('full-body')
  const [length, setLength] = useState<Duration | null>(null)
  const [nameMissing, setNameMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState<string | null>(null) // the line under SAVE: offline, or the routine cap
  const [confirming, setConfirming] = useState(false)
  const [initial] = useState(() => JSON.stringify([name, items]))
  const automatic = !workout && mode === 'automatic'

  const close = () => overlay.current?.close() // the dialog's own close: focus goes back to the opener, then onClose
  /** Back: the Add view goes back to the routine; the routine closes, asking first when there are changes. */
  const back = () => {
    if (saving) return
    if (view === 'add') return setView('routine')
    if (JSON.stringify([name, items]) === initial) close()
    else setConfirming(true)
  }

  const total = totalMinutes(toRows(items, defaultSets))
  const over = total > MAX_TOTAL
  const names = items.map((x) => x.name)
  const focusesHere = focusesAt(stations)
  const focusOptions = FOCUS_OPTIONS.filter((o) => focusesHere.includes(o.value)) // Kettlebell only where the gym has kettlebells, as on Train

  /** A tap in the library adds or removes. Adding by hand makes a new routine Manual (from lg the library is always
   *  beside the routine), so the mode row always says the list the routine lands in. */
  function toggle(x: Exercise) {
    setFailed(null)
    if (names.includes(x.name)) return setItems((list) => list.filter((i) => i.name !== x.name))
    if (items.length >= MAX_EXERCISES) return
    setItems((list) => [...list, isCardio(x) ? { name: x.name, minutes: CARDIO_DEFAULT } : { name: x.name }])
    if (!workout) setMode('manual')
  }

  /** A fresh automatic routine of that focus and length, replacing the list; ROLL AGAIN passes the list to draw away
   *  from. A name he typed stays; an empty one, or the one filled last, becomes "Kettlebell · 45 min" (spec §4.4). */
  function create(nextFocus: Focus, next: Duration, previous?: Item[]) {
    setFailed(null)
    setFocus(nextFocus)
    setLength(next)
    setItems(generate(nextFocus, next, defaultSets, stations, previous?.map((x) => x.name)))
    if (name.trim() && name !== filledName(focus, length)) return
    setName(filledName(nextFocus, next))
    setNameMissing(false)
  }

  async function save() {
    if (!name.trim()) return setNameMissing(true)
    setSaving(true)
    setFailed(null)
    const origin: Mode = automatic ? 'automatic' : 'manual' // the mode decides the list (U3.4); in Automatic SAVE waits for a length
    const res = await api('/api/vault', workout ? 'PUT' : 'POST', workout ? { id: workout.id, name, exercises: items } : { custom: true, name, exercises: items, origin }).catch(() => null)
    if (res?.ok) {
      onSaved(await res.json())
      return close()
    }
    setFailed(res?.status === 409 ? VAULT_FULL : OFFLINE.save)
    setSaving(false)
  }

  /** The routine and the library: one at a time on the phone, side by side from lg (the pane keeps its own display) */
  const pane = (shown: boolean) => cn(!shown && 'max-lg:hidden', 'h-full px-4 lg:px-0')
  const addExercises = (
    <div className="mt-1 lg:hidden">
      <Button variant="text" bleed="start" onClick={() => setView('add')}><Plus />Add exercises</Button>
    </div>
  )
  const empty = <p className="text-body text-muted">No exercises yet.</p>

  return (
    <Overlay
      ref={overlay}
      title={view === 'add' ? 'Add exercises' : workout ? 'Edit routine' : 'New routine'}
      bar={view === 'add' ? <ExerciseTabs tab={tab} onChange={setTab} /> : !workout ? <Segmented className="lg:w-xs" label="Mode" name="routine-mode" options={MODE_OPTIONS} value={mode} onChange={setMode} /> : undefined}
      barOn={view === 'add' ? 'phone' : 'all'}
      footer={
        <div className="grid flex-1 gap-2">
          {over && <ErrorLine>Keep it under 3 hours.</ErrorLine>}
          {failed && <ErrorLine>{failed}</ErrorLine>}
          <div className="flex items-center justify-between gap-4">
            <BarText main={`${total} min`} sub={plural(items.length, 'exercise')} live />
            {view === 'add' && <Button className="lg:hidden" disabled={saving} onClick={() => setView('routine')}>Done</Button>}
            {/* On the phone the Add view has DONE in its place; from lg both views show and SAVE stays */}
            {/* In Automatic the list is the generated one: SAVE waits for a length (UI repair finish review R3) */}
            <Button className={view === 'add' ? 'max-lg:hidden' : undefined} disabled={!items.length || over || saving || (automatic && !length)} onClick={save}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      }
      onBack={back}
      onClosed={onClose}
    >
      {/* `contents`: the fieldset only disables every control while saving; the column stays the dialog's */}
      <fieldset disabled={saving} className="contents">
        <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col lg:grid lg:max-w-none lg:grid-cols-[2fr_3fr] lg:grid-rows-1 lg:gap-6 lg:px-8">
          <OverlayBody role="region" aria-label="Routine" className={cn(pane(view === 'routine'), 'py-3')}>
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
            {automatic && (
              <Tile className="mt-3 lg:mt-4">
                <h3 className="text-small font-bold text-muted">Focus</h3>
                <Segmented fit className="mt-3" label="Focus" name="automatic-focus" options={focusOptions} value={focus} onChange={(v) => (length ? create(v, length) : setFocus(v))} />
                <h3 className="mt-4 text-small font-bold text-muted">Length</h3>
                <Segmented className="mt-3" label="Length" name="automatic-length" options={DURATION_OPTIONS} value={length} onChange={(v) => create(focus, v)} />
                {length && (
                  <div className="mt-2 flex justify-end">
                    <Button variant="text" bleed="end" onClick={() => create(focus, length, items)}><RefreshCw />Roll again</Button>
                  </div>
                )}
              </Tile>
            )}
            {items.length ? (
              <Tile className="mt-3 py-2 lg:mt-4">
                <DragDropProvider
                  onDragEnd={({ canceled, operation: { source } }) => {
                    // a cancelled drag (Escape) is put back by the library; the list keeps its order
                    if (canceled || !isSortable(source) || source.index === source.initialIndex) return
                    const { initialIndex: from, index: to } = source
                    setFailed(null)
                    setItems((list) => arrayMove(list, from, to))
                  }}
                >
                  {/* -ml-2: the grip's icon lines up with the tile's edge; its 44 px target reaches into the padding */}
                  <ul className="-ml-2">
                    {items.map((x, index) => (
                      <SortableRow key={x.name} name={x.name} index={index} disabled={saving}>
                        <RoutineRow
                          item={x}
                          sets={defaultSets}
                          onMinutes={(minutes) => setItems((list) => list.map((i) => (i.name === x.name ? { ...i, minutes } : i)))}
                          onRemove={() => setItems((list) => list.filter((i) => i.name !== x.name))}
                        />
                      </SortableRow>
                    ))}
                  </ul>
                </DragDropProvider>
                {!automatic && addExercises}
              </Tile>
            ) : automatic ? (
              <div className="mt-3 lg:mt-4">{empty}</div>
            ) : (
              <Tile className="mt-3 lg:mt-4">
                {empty}
                {addExercises}
              </Tile>
            )}
          </OverlayBody>

          {/* From lg the tabs sit above the library's scroller, so they stay while it scrolls (finish review R6) */}
          <OverlayBody role="region" aria-label="Library" className={pane(view === 'add')} head={<div className="hidden pt-3 pb-4 lg:block"><ExerciseTabs tab={tab} onChange={setTab} /></div>}>
            <ExerciseList tab={tab} onPick={toggle} marked={names} full={items.length >= MAX_EXERCISES} className="lg:grid-cols-2" />
          </OverlayBody>
        </div>
      </fieldset>
      <ConfirmSheet
        open={confirming}
        title={workout ? 'Discard your changes?' : 'Discard this routine?'}
        confirm="Discard"
        cancel="Keep editing"
        onConfirm={close}
        onCancel={() => setConfirming(false)}
      />
    </Overlay>
  )
}
