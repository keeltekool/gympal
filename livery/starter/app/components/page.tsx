'use client'

import { useState, type ReactNode } from 'react'
import { Bookmark, ChevronDown, ChevronRight, Dices, GripVertical, RefreshCw, X } from 'lucide-react'
import { ActionRow, Button, Check, IconButton, Tag } from '../../components/actions'
import { ErrorLine, Field, Segmented } from '../../components/forms'
import { AppShell, Screen } from '../../components/frame'
import { ConfirmSheet, Overlay, OverlayBody, Sheet } from '../../components/overlays'
import { BarText, HeroTile, ListRow, Photo, Row, Stat, Tile } from '../../components/surfaces'
import { TABS } from '../page'

const LENGTHS = [{ value: 30, label: '30 min' }, { value: 45, label: '45 min' }, { value: 60, label: '60 min' }] as const
const FIVE = ['Upper', 'Lower', 'Core', 'Cardio', 'Kettlebell'].map((label) => ({ value: label, label }))
const FOUR = ['Full body', 'Upper', 'Lower', 'Kettlebell'].map((label) => ({ value: label, label }))
const MODES = [{ value: 'automatic', label: 'Automatic' }, { value: 'manual', label: 'Manual' }] as const
const MINUTES = [5, 10, 15, 20, 25, 30, 35, 40, 45].map((m) => ({ value: m, label: `${m} min` }))

/** A specimen: the piece's name, then the piece in its states. */
function Specimen({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return (
    <section aria-label={name} className="grid gap-3">
      <div>
        <h2 className="text-heading font-bold">{name}</h2>
        {note && <p className="text-small text-muted">{note}</p>}
      </div>
      {children}
    </section>
  )
}

// Template: the reference page. Every piece in every state, built from the pieces only; a new piece or state gets its
// specimen here before a screen uses it. Two columns from lg.
export default function ComponentsPage() {
  const [length, setLength] = useState<number | null>(45)
  const [mode, setMode] = useState<string>('automatic')
  const [minutes, setMinutes] = useState(10)
  const [checked, setChecked] = useState(true)
  const [sheet, setSheet] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [overlay, setOverlay] = useState(false)

  return (
    <AppShell tabs={TABS} current="/components">
      <Screen title="System" bar={<Segmented label="Mode" name="system-mode" options={MODES} value={mode} onChange={setMode} />} className="grid gap-10 pb-10 lg:grid-cols-2 lg:gap-x-8">
        <Specimen name="Button" note="md beside text or inside a tile; lg alone in a bar or a sheet. No other size. bleed cancels the side room at a tile's edge. A tile's danger action beside its lesser action sits at the right edge.">
          <div className="flex flex-wrap items-center gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="text">Text</Button>
            <Button variant="danger">Danger</Button>
            <Button disabled>Disabled</Button>
          </div>
          <Button size="lg" full>Large, full width</Button>
          <Tile className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="text" bleed="start"><Bookmark />Bleed start</Button>
            <Button variant="secondary">On a tile</Button>
            <Button variant="text" bleed="end"><RefreshCw />Bleed end</Button>
          </Tile>
          <Tile className="flex items-center justify-between gap-2">
            <Button variant="secondary">Lesser action</Button>
            <Button variant="danger" bleed="end">Danger</Button>
          </Tile>
        </Specimen>

        <Specimen name="IconButton" note="A label is required. md is 44 px; row draws 36 px inside a list row with a 44 px target.">
          <div className="flex items-center gap-2">
            <IconButton label="Swap"><Dices /></IconButton>
            <IconButton label="Shuffle"><RefreshCw /></IconButton>
            <IconButton label="Move" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
            <IconButton label="Remove" tone="muted" size="row"><X /></IconButton>
            <IconButton label="Disabled" disabled><Dices /></IconButton>
          </div>
        </Specimen>

        <Specimen name="Segmented" note="2 to 5 values; the track follows the surface. null: nothing chosen yet. fit sizes cells to their labels where equal cells cannot hold them.">
          <Segmented label="Length" name="system-length" options={LENGTHS} value={length} onChange={setLength} />
          <Tile>
            <Segmented label="Length on a tile" name="system-length-tile" options={LENGTHS} value={null} onChange={() => {}} />
          </Tile>
          <Segmented label="Five tabs, fit" name="system-tabs" options={FIVE} value="Upper" onChange={() => {}} fit />
          <Tile>
            <Segmented label="Four on a tile, fit" name="system-four" options={FOUR} value="Full body" onChange={() => {}} fit />
          </Tile>
        </Specimen>

        <Specimen name="Tag and ActionRow" note="The one red word in a list. Equal cells; a cell that does not apply is disabled, never removed.">
          <div className="flex items-center gap-3">
            <Tag>Default</Tag>
            <span className="text-body-lg font-bold">Full body · 45 min</span>
          </div>
          <Tile className="grid gap-1">
            <Button full>Start</Button>
            <ActionRow>
              <Button variant="text" full>Edit</Button>
              <Button variant="text" full disabled>Make default</Button>
              <Button variant="danger" full>Delete</Button>
            </ActionRow>
          </Tile>
        </Specimen>

        <Specimen name="Row" note="A tile that opens, picks or navigates: photo, name, meta, trailing; a label above the name; selected from lg; flat inside a tile.">
          <ul className="grid gap-2">
            <li><Row title="Barbell Bench Press - Medium Grip" meta="Barbell" leading={<Photo />} onClick={() => {}} /></li>
            <li><Row title="Full body · 45 min" meta="41 min · 7 items" selected trailing={<><Tag>Default</Tag><ChevronDown className="size-5 shrink-0 text-muted" strokeWidth={1.75} /></>} aria-expanded={false} onClick={() => {}} /></li>
            <li><Row href="/progress" label="Last time" title="Mon 8 Dec · 41 min · 7 items" trailing={<ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />} /></li>
            <li><Row title="Disabled row" meta="20 reached" disabled onClick={() => {}} /></li>
          </ul>
        </Specimen>

        <Specimen name="ListRow with a ValueChip" note="An editable list's rows: grip, 40 px photo, one-line name, meta; a value as a chip drawn 32 px (a 44 px target) on the meta line.">
          <Tile className="py-2">
            <ul className="-ml-2 grid">
              <li className="flex items-center gap-2.5 py-2">
                <IconButton label="Move Rowing, Stationary" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
                <ListRow name="Rowing, Stationary" meta="· Machine" value={{ label: 'Minutes', options: MINUTES, current: minutes }} onValue={setMinutes} onRemove={() => {}} />
              </li>
              <li className="flex items-center gap-2.5 py-2">
                <IconButton label="Move Hack Squat" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
                <ListRow name="Hack Squat" meta="3 × 12 · Machine" onRemove={() => {}} />
              </li>
            </ul>
          </Tile>
        </Specimen>

        <Specimen name="Check" note="A list row's tick: 44 px target, 28 px circle. CheckMark alone marks a row already picked.">
          <div className="flex items-center gap-2">
            <Check label="Done" checked={checked} onChange={() => setChecked((c) => !c)} />
            <Check label="Not done" checked={false} onChange={() => {}} />
          </div>
        </Specimen>

        <Specimen name="Field" note="The one place with a border.">
          <Field label="Name" defaultValue="Row and legs" />
          <Field label="Name" defaultValue="" error="Give it a name." />
        </Specimen>

        <Specimen name="Tiles and Stat" note="White on the ground, navy hero (with a title and an action as a header); never a tile in a tile.">
          <HeroTile title="Full body · 45 min" action={<Button>End</Button>}>
            <p className="mt-2 text-heading font-bold">December: 3 visits</p>
          </HeroTile>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Visits" value="12" caption="in this period" />
            <Stat label="Average" value={<>41<span className="text-body-lg"> min</span></>} caption="per visit" />
          </div>
          <Tile>
            <h3 className="text-small font-bold text-muted">A heading on a tile</h3>
            <p className="mt-2 text-body-lg font-bold">Its line</p>
            <p className="text-body text-muted">Its muted line</p>
          </Tile>
        </Specimen>

        <Specimen name="ErrorLine and BarText" note="A failed action's line under its control; the ActionBar's status text.">
          <ErrorLine>Couldn&apos;t save. Check your connection.</ErrorLine>
          <Tile className="flex items-center justify-between gap-4">
            <BarText main="41 min" sub="7 items" />
            <Button>Save</Button>
          </Tile>
        </Specimen>

        <Specimen name="Sheet, ConfirmSheet, Overlay" note="A sheet for a box or a question; an Overlay is a whole view over the page, the page locked under it.">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setSheet(true)}>Open sheet</Button>
            <Button variant="secondary" onClick={() => setConfirm(true)}>Open question</Button>
            <Button variant="secondary" onClick={() => setOverlay(true)}>Open overlay</Button>
          </div>
          <Sheet open={sheet} onClose={() => setSheet(false)} title="A sheet">
            <p className="mt-2 text-body text-muted">A sheet with a form or a detail.</p>
            <div className="mt-6 grid gap-2">
              <Button size="lg" full onClick={() => setSheet(false)}>Save</Button>
              <Button variant="secondary" size="lg" full onClick={() => setSheet(false)}>Cancel</Button>
            </div>
          </Sheet>
          <ConfirmSheet open={confirm} title="Discard this item?" confirm="Discard" cancel="Keep editing" onConfirm={() => setConfirm(false)} onCancel={() => setConfirm(false)} />
          {overlay && (
            <Overlay
              title="New item"
              bar={<Segmented label="Mode" name="system-overlay-mode" options={MODES} value={mode} onChange={setMode} />}
              footer={<><BarText main="0 min" sub="0 items" live /><Button disabled>Save</Button></>}
              onClosed={() => setOverlay(false)}
            >
              <OverlayBody className="px-4 py-3 lg:px-8" role="region" aria-label="Item">
                <Tile>
                  <h3 className="text-small font-bold text-muted">Length</h3>
                  <Segmented className="mt-3" label="Length" name="system-overlay-length" options={LENGTHS} value={null} onChange={() => {}} />
                </Tile>
                <p className="mt-4 text-body text-muted">Nothing yet.</p>
                <div className="h-dvh" aria-hidden="true" />
                <p className="text-body text-muted">The end of the overlay&apos;s own scroll.</p>
              </OverlayBody>
            </Overlay>
          )}
        </Specimen>

        <Specimen name="Icons" note="lucide-react, stroke 1.75, 16 px with text, 20 px alone.">
          <div className="flex items-center gap-4 text-muted">
            <Bookmark className="size-5" strokeWidth={1.75} />
            <RefreshCw className="size-5" strokeWidth={1.75} />
            <Dices className="size-5" strokeWidth={1.75} />
            <ChevronDown className="size-5" strokeWidth={1.75} />
            <Button variant="text"><Bookmark />With text</Button>
          </div>
        </Specimen>
      </Screen>
    </AppShell>
  )
}
