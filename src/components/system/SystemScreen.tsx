'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Bookmark, ChevronDown, ChevronRight, Dices, GripVertical, RefreshCw, X } from 'lucide-react'
import { BarText } from '@/components/shell/ActionBar'
import { Screen } from '@/components/shell/Screen'
import { StatusLine } from '@/components/shell/StatusLine'
import { ActionRow } from '@/components/ui/ActionRow'
import { Area } from '@/components/ui/Area'
import { Button } from '@/components/ui/Button'
import { Check } from '@/components/ui/Check'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { Disclosure } from '@/components/ui/Disclosure'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Overlay, OverlayBody } from '@/components/ui/Overlay'
import { Row } from '@/components/ui/Row'
import { RowList } from '@/components/ui/RowList'
import { Segmented } from '@/components/ui/Segmented'
import { Sheet } from '@/components/ui/Sheet'
import { Stat } from '@/components/ui/Stat'
import { StationList } from '@/components/ui/StationList'
import { Tag } from '@/components/ui/Tag'
import { HeroTile, Tile } from '@/components/ui/Tile'
import { RoutineRow } from '@/components/vault/RoutineBuilder'
import { DURATION_OPTIONS } from '@/lib/durations'
import { getExerciseByName } from '@/lib/exercises'
import { MODE_OPTIONS } from '@/lib/routine'

const BENCH = getExerciseByName('Barbell Bench Press - Medium Grip')!.localImages[0]
const AREA = ['Barbell Bench Press - Medium Grip', 'Hack Squat', 'Rowing, Stationary'].map((name) => ({ file: getExerciseByName(name)!.localImages[0], alt: name }))
const PHOTO = 'size-14 shrink-0 rounded-photo bg-sunken object-cover'
const TABS = ['Upper', 'Lower', 'Core', 'Cardio', 'Kettlebell'].map((label) => ({ value: label, label }))
const FOCUS = ['Full body', 'Upper', 'Lower', 'Kettlebell'].map((label) => ({ value: label, label }))

/** A specimen: the piece's name, then the piece in its states. */
function Specimen({ name, note, children }: { name: string; note?: string; children: React.ReactNode }) {
  return (
    <section aria-label={name} className="grid content-start gap-3 lg:gap-4">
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
  const [tab, setTab] = useState('Kettlebell')
  const [focus, setFocus] = useState('Full body')
  const [minutes, setMinutes] = useState(10)
  const [checked, setChecked] = useState(true)
  const [sheet, setSheet] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [question, setQuestion] = useState<'open' | 'working' | 'failed' | null>(null)
  const [overlay, setOverlay] = useState(false)

  return (
    <Screen title="System" bar={<Segmented className="lg:w-xs" label="Mode" name="system-mode" options={MODE_OPTIONS} value={mode} onChange={setMode} />} className="grid gap-10 pb-10 lg:grid-cols-2 lg:gap-x-8">
      <Specimen name="Button" note="md beside text or inside a tile; lg alone in a bar or a sheet. No other size. bleed cancels the side room at a tile's edge, so the label stands on it. A tile's danger action beside its lesser action sits at the right edge.">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="text">Text</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
        </div>
        <Button size="lg" full>Large, full width</Button>
        <Tile className="flex items-center justify-between gap-2">
          <Button variant="text" bleed="start"><Bookmark />Bleed start</Button>
          <Button variant="text" bleed="end"><RefreshCw />Bleed end</Button>
        </Tile>
        <Tile className="flex items-center justify-between gap-2">
          <Button variant="secondary">Lesser action</Button>
          <Button variant="danger" bleed="end">Danger</Button>
        </Tile>
      </Specimen>

      <Specimen name="IconButton" note="A label is required. md is 44 px; row draws 36 px inside a list row with a 44 px target.">
        <div className="flex items-center gap-2">
          <IconButton label="Swap" bleed="start"><Dices /></IconButton>
          <IconButton label="Shuffle"><RefreshCw /></IconButton>
          <IconButton label="Move" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
          <IconButton label="Remove" tone="muted" size="row"><X /></IconButton>
          <IconButton label="Disabled" disabled><Dices /></IconButton>
        </div>
      </Specimen>

      <Specimen name="Segmented" note="2 to 5 values; the track follows the surface. null: nothing chosen yet. fit sizes cells to their labels where equal cells cannot hold them.">
        <Segmented label="Length" name="system-length" options={DURATION_OPTIONS} value={length} onChange={setLength} />
        <Tile>
          <Segmented label="Length on a tile" name="system-length-tile" options={DURATION_OPTIONS} value={null} onChange={() => {}} />
        </Tile>
        <Segmented label="Five tabs, fit" name="system-tabs" options={TABS} value={tab} onChange={setTab} fit />
        <Tile>
          <Segmented label="Focus on a tile, fit" name="system-focus" options={FOCUS} value={focus} onChange={setFocus} fit />
        </Tile>
      </Specimen>

      <Specimen name="Tag and ActionRow" note="The one red word in a list. Equal cells; a cell that does not apply is disabled, never removed.">
        <div className="flex items-center gap-3">
          <Tag>Default</Tag>
          <span className="text-body-lg font-bold">Full body · 45 min</span>
        </div>
        <Tile className="grid gap-1">
          <Button full>Start session</Button>
          <ActionRow>
            <Button variant="text" full>Edit</Button>
            <Button variant="text" full disabled>Make default</Button>
            <Button variant="danger" full>Delete</Button>
          </ActionRow>
        </Tile>
      </Specimen>

      <Specimen name="Row" note="A tile that opens, picks or navigates: photo, name, meta, trailing; a label above the name; selected from lg; flat inside a tile. In a RowList: 8 px apart, 12 from lg.">
        <RowList>
          <li><Row title="Barbell Bench Press - Medium Grip" meta="Barbell" leading={<Image src={BENCH} alt="" width={56} height={56} className={PHOTO} />} onClick={() => {}} /></li>
          <li><Row title="Full body · 45 min" meta="41 min · 7 exercises" selected trailing={<><Tag>Default</Tag><ChevronDown className="size-5 shrink-0 text-muted" strokeWidth={1.75} /></>} aria-expanded={false} onClick={() => {}} /></li>
          <li><Row as="link" href="/progress" label="Last session" title="Mon 8 Dec · 41 min · 7 exercises" trailing={<ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />} /></li>
          <li><Row title="Disabled row" meta="20 reached" disabled onClick={() => {}} /></li>
        </RowList>
      </Specimen>

      <Specimen name="RoutineRow with a ValueChip" note="A routine's rows: grip, 40 px photo, one-line name, meta; the minutes as a chip drawn 32 px (a 44 px target) on the meta line.">
        <Tile className="py-2">
          <ul className="-ml-2 grid">
            <li className="flex items-center gap-2.5 py-2">
              <IconButton label="Move Rowing, Stationary" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
              <RoutineRow item={{ name: 'Rowing, Stationary', minutes }} sets={3} onMinutes={setMinutes} onRemove={() => {}} />
            </li>
            <li className="flex items-center gap-2.5 py-2">
              <IconButton label="Move Hack Squat" tone="muted" size="row" className="cursor-grab"><GripVertical /></IconButton>
              <RoutineRow item={{ name: 'Hack Squat' }} sets={3} onMinutes={() => {}} onRemove={() => {}} />
            </li>
          </ul>
        </Tile>
      </Specimen>

      <Specimen name="Check" note="The session row's tick: 44 px target, 28 px circle; bleed stands the circle on the edge. CheckMark alone marks a library row already in the routine.">
        <div className="flex items-center gap-2">
          <Check label="Done" bleed="start" checked={checked} onChange={() => setChecked((c) => !c)} />
          <Check label="Not done" checked={false} onChange={() => {}} />
        </div>
      </Specimen>

      <Specimen name="Field" note="The one place with a border.">
        <Field label="Name" defaultValue="Row and legs" />
        <Field label="Name" defaultValue="" error="Give it a name." />
      </Specimen>

      <Specimen name="Tiles and Stat" note="White on the ground, navy hero (with a title and an action on Session); never a tile in a tile.">
        <HeroTile title="Full body · 45 min" action={<Button>End session</Button>}>
          <p className="mt-2 text-heading font-bold">December: 3 visits</p>
        </HeroTile>
        <div className="grid grid-cols-2 gap-3 lg:gap-4">
          <Stat label="Visits" value="12" caption="in this membership" />
          <Stat label="Average" value={<>41<span className="text-body-lg"> min</span></>} caption="per visit" />
        </div>
        <Tile>
          <h3 className="text-small font-bold text-muted">A heading on a tile</h3>
          <p className="mt-2 text-body-lg font-bold">Its line</p>
          <p className="text-body text-muted">Its muted line</p>
        </Tile>
      </Specimen>

      <Specimen name="Area" note="A gym's area: heading, text, 1 to 6 photos. Phone: a row that snaps sideways. From lg: text left, photos right, 3 across for 3, 5 or 6.">
        <Area heading="Free weights" text="Two power racks on lifting platforms, Olympic benches, dumbbells and kettlebells." photos={AREA} />
      </Specimen>

      <Specimen name="StationList" note="A tile of grouped stations, then Not here: in grey. An empty group draws nothing.">
        <StationList
          title="Equipment"
          groups={[
            { name: 'Free weights', items: ['Barbells and a squat rack', 'Dumbbells', 'Kettlebells'] },
            { name: 'Bars and benches', items: [] },
            { name: 'Machines', items: ['Cable station with a lat pulldown', 'Leg press'] },
          ]}
          missing={['Smith machine', 'Dip bars']}
        />
      </Specimen>

      <Specimen name="Disclosure" note="A line on a tile that opens its text in place; the Vault's chevron, a 44 px target.">
        <Tile>
          <Disclosure label="Effort guidance">Aim for ~80% effort on each set.</Disclosure>
        </Tile>
      </Specimen>

      <Specimen name="StatusLine" note="The one line above the sign-in card, shown once.">
        <StatusLine>Your account is deleted.</StatusLine>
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
          <Button variant="secondary" onClick={() => setQuestion('open')}>Open question with a line</Button>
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
        {/* The answer works for a second, then fails: the line, the working label and the error line */}
        <ConfirmSheet
          open={question !== null}
          title="Delete your account?"
          line="Your visits, routines, membership and settings are deleted. This can't be undone."
          confirm="Delete account"
          cancel="Keep my account"
          working={question === 'working' ? 'Deleting…' : undefined}
          error={question === 'failed' ? "Couldn't delete. Check your connection." : undefined}
          onConfirm={() => {
            setQuestion('working')
            setTimeout(() => setQuestion('failed'), 1000)
          }}
          onCancel={() => setQuestion(null)}
        />
        {overlay && (
          <Overlay
            title="New routine"
            bar={<Segmented className="lg:w-xs" label="Mode" name="system-overlay-mode" options={MODE_OPTIONS} value={mode} onChange={setMode} />}
            footer={<><BarText main="0 min" sub="0 exercises" live /><Button disabled>Save</Button></>}
            onClosed={() => setOverlay(false)}
          >
            <OverlayBody className="px-4 py-3 lg:px-8" role="region" aria-label="Routine">
              <Tile>
                <h3 className="text-small font-bold text-muted">Length</h3>
                <Segmented className="mt-3" label="Length" name="system-overlay-length" options={DURATION_OPTIONS} value={null} onChange={() => {}} />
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
