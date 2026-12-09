'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Bookmark, ChevronDown, ChevronRight, Dices, GripVertical, RefreshCw, X } from 'lucide-react'
import { BarText } from '@/components/shell/ActionBar'
import { Screen } from '@/components/shell/Screen'
import { ActionRow } from '@/components/ui/ActionRow'
import { Button } from '@/components/ui/Button'
import { Check } from '@/components/ui/Check'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Overlay, OverlayBody, type OverlayHandle } from '@/components/ui/Overlay'
import { Row } from '@/components/ui/Row'
import { Segmented } from '@/components/ui/Segmented'
import { Sheet } from '@/components/ui/Sheet'
import { Stat } from '@/components/ui/Stat'
import { Tag } from '@/components/ui/Tag'
import { HeroTile, Tile } from '@/components/ui/Tile'
import { ValueChip } from '@/components/ui/ValueChip'
import { getExerciseByName } from '@/lib/exercises'
import { CARDIO_MINUTES } from '@/lib/routine'

const MINUTES = CARDIO_MINUTES.map((m) => ({ value: m, label: `${m} min` }))
const LENGTHS = [{ value: 30, label: '30 min' }, { value: 45, label: '45 min' }, { value: 60, label: '60 min' }]
const MODES = [{ value: 'automatic', label: 'Automatic' }, { value: 'manual', label: 'Manual' }]
const photo = (name: string) => getExerciseByName(name)?.localImages[0] ?? ''

/** A specimen: the piece's name, then the piece in its states. */
function Specimen({ name, note, children }: { name: string; note?: string; children: React.ReactNode }) {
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

/**
 * The reference page (DESIGN.md, Checks): every piece of the system in every state, built from the pieces only.
 * `scripts/check-design-visual.mjs` screenshots it at 375 and 1440 and compares with the baseline; the `system` flow
 * clicks its openers. A new piece or state gets its specimen here before a screen uses it.
 */
export function SystemScreen() {
  const [length, setLength] = useState<number | null>(45)
  const [mode, setMode] = useState('automatic')
  const [minutes, setMinutes] = useState(10)
  const [checked, setChecked] = useState(true)
  const [sheet, setSheet] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [overlay, setOverlay] = useState(false)
  const overlayRef = useRef<OverlayHandle>(null)

  return (
    <Screen title="System" bar={<Segmented label="Mode" name="system-mode" options={MODES} value={mode} onChange={setMode} />} className="grid gap-10 pb-10 lg:grid-cols-2 lg:gap-x-8">
      <Specimen name="Button" note="md beside text or inside a tile; lg alone in a bar or a sheet. No other size.">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="text">Text</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
        </div>
        <Button size="lg" full>Large, full width</Button>
        <Tile className="flex flex-wrap items-center gap-2">
          <Button variant="secondary">On a tile</Button>
          <Button variant="text">Text</Button>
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

      <Specimen name="Segmented" note="2 to 4 values; the track follows the surface. null: nothing chosen yet.">
        <Segmented label="Length" name="system-length" options={LENGTHS} value={length} onChange={setLength} />
        <Tile>
          <Segmented label="Length on a tile" name="system-length-tile" options={LENGTHS} value={null} onChange={() => {}} />
        </Tile>
      </Specimen>

      <Specimen name="Tag and ActionRow" note="The one red word in a list. Equal cells; a cell that does not apply is disabled, never removed.">
        <div className="flex items-center gap-3">
          <Tag>Default</Tag>
          <span className="text-body-lg font-bold">Full body · 45 min</span>
        </div>
        <Tile className="grid gap-2">
          <Button full>Start session</Button>
          <ActionRow>
            <Button variant="text" full>Edit</Button>
            <Button variant="text" full disabled>Make default</Button>
            <Button variant="danger" full>Delete</Button>
          </ActionRow>
        </Tile>
      </Specimen>

      <Specimen name="Row" note="A tile that opens, picks or navigates: photo, one-line name, meta, trailing. flat inside a tile.">
        <ul className="grid gap-2">
          <li><Row title="Barbell Bench Press - Medium Grip" meta="Barbell" leading={<Image src={photo('Barbell Bench Press - Medium Grip')} alt="" width={56} height={56} className="size-14 shrink-0 rounded-photo bg-sunken object-cover" />} onClick={() => {}} /></li>
          <li><Row title={<>Full body · 45 min</>} meta="41 min · 7 exercises" trailing={<><Tag>Default</Tag><ChevronDown className="size-5 shrink-0 text-muted" strokeWidth={1.75} /></>} aria-expanded={false} onClick={() => {}} /></li>
          <li><Row as="link" href="/settings/club" title="Keila Vesiveski" meta="24/7 Fitness · Tallinna mnt 18" trailing={<ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />} /></li>
          <li><Row title="Disabled row" meta="20 reached" disabled onClick={() => {}} /></li>
        </ul>
      </Specimen>

      <Specimen name="List row with a ValueChip" note="A routine's rows: grip, 40 px photo, one-line name, meta; the minutes as a 32 px chip on the meta line.">
        <Tile className="py-2">
          <ul className="-ml-2 grid">
            <li className="flex items-center gap-2.5 py-2">
              <IconButton label="Move Rowing, Stationary" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
              <Image src={photo('Rowing, Stationary')} alt="" width={40} height={40} className="size-10 shrink-0 rounded-photo bg-sunken object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-lg font-bold">Rowing, Stationary</p>
                <p className="flex items-center gap-1.5 text-small text-muted"><ValueChip label="Minutes of Rowing, Stationary" options={MINUTES} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /><span className="capitalize">· machine</span></p>
              </div>
              <IconButton label="Remove Rowing, Stationary" tone="muted" size="row" className="-mr-2"><X /></IconButton>
            </li>
            <li className="flex items-center gap-2.5 py-2">
              <IconButton label="Move Hack Squat" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
              <Image src={photo('Hack Squat')} alt="" width={40} height={40} className="size-10 shrink-0 rounded-photo bg-sunken object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-lg font-bold">Hack Squat</p>
                <p className="text-small text-muted"><span className="tabular-nums">3 × 12</span><span className="capitalize"> · machine</span></p>
              </div>
              <IconButton label="Remove Hack Squat" tone="muted" size="row" className="-mr-2"><X /></IconButton>
            </li>
          </ul>
        </Tile>
      </Specimen>

      <Specimen name="Check" note="The session row's tick: 44 px target, 28 px circle.">
        <div className="flex items-center gap-2">
          <Check label="Done" checked={checked} onChange={() => setChecked((c) => !c)} />
          <Check label="Not done" checked={false} onChange={() => {}} />
        </div>
      </Specimen>

      <Specimen name="Field" note="The one place with a border.">
        <Field label="Name" defaultValue="Row and legs" />
        <Field label="Name" defaultValue="" error="Give it a name." />
      </Specimen>

      <Specimen name="Tiles and Stat" note="White on the ground, navy hero; never a tile in a tile.">
        <HeroTile>
          <p className="text-heading font-bold">December: 3 visits</p>
        </HeroTile>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Visits" value="12" caption="in this membership" />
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
          <BarText main="41 min" sub="7 exercises" />
          <Button>Save</Button>
        </Tile>
      </Specimen>

      <Specimen name="Sheet, ConfirmSheet, Overlay" note="A sheet for a box or a question; an Overlay is a whole view over the page, the page locked under it.">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setSheet(true)}>Open sheet</Button>
          <Button variant="secondary" onClick={() => setConfirm(true)}>Open question</Button>
          <Button variant="secondary" onClick={() => setOverlay(true)}>Open overlay</Button>
        </div>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Membership">
          <p className="mt-2 text-body text-muted">A sheet with a form or a detail.</p>
          <div className="mt-6 grid gap-2">
            <Button size="lg" full onClick={() => setSheet(false)}>Save</Button>
            <Button variant="secondary" size="lg" full onClick={() => setSheet(false)}>Cancel</Button>
          </div>
        </Sheet>
        <ConfirmSheet open={confirm} title="Discard this routine?" confirm="Discard" cancel="Keep editing" onConfirm={() => setConfirm(false)} onCancel={() => setConfirm(false)} />
        {overlay && (
          <Overlay
            ref={overlayRef}
            title="New routine"
            bar={<Segmented label="Mode" name="system-overlay-mode" options={MODES} value={mode} onChange={setMode} />}
            footer={<><BarText main="0 min" sub="0 exercises" live /><Button disabled>Save</Button></>}
            onBack={() => overlayRef.current?.close()}
            onClosed={() => setOverlay(false)}
          >
            <OverlayBody className="px-4 py-3 lg:px-6" role="region" aria-label="Routine">
              <Tile>
                <h3 className="text-small font-bold text-muted">Length</h3>
                <Segmented className="mt-3" label="Length" name="system-overlay-length" options={LENGTHS} value={null} onChange={() => {}} />
              </Tile>
              <p className="mt-4 text-body text-muted">No exercises yet.</p>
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
  )
}
