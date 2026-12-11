import Image from 'next/image'
import { Screen } from '@/components/shell/Screen'
import { Area } from '@/components/ui/Area'
import { StationList } from '@/components/ui/StationList'
import { Tile } from '@/components/ui/Tile'
import type { Gym } from '@/lib/gyms/gyms'
import { equipment } from '@/lib/gyms/stations'
import { SelectGym } from './SelectGym'

const heading = 'text-small font-bold text-muted' // the Settings tile heading
const link = 'focus-ring rounded-photo font-bold whitespace-nowrap text-navy underline underline-offset-2'

/**
 * The gym view (spec 4.3): any gym from its record, each section only when the record has data for it, SELECT THIS GYM
 * when it is not the selected one. Other gym is blank: its name and the button. Phone: one column, each area's photos
 * a row that scrolls sideways. From lg: the hero beside the about text, Getting in beside Equipment, each area's text
 * left of its photos (lg:order-1 sends the areas and the closing line after the two tiles).
 */
export function GymView({ gym, selected }: { gym: Gym; selected: boolean }) {
  const select = !selected && <SelectGym gymId={gym.id} />

  if (gym.kind === 'generic') {
    return (
      <Screen title={gym.name} back="/settings/gyms" className="grid content-start">
        {select && <div className="lg:max-w-md">{select}</div>}
      </Screen>
    )
  }

  const { groups, missing } = equipment(gym.stations)
  return (
    <Screen title={gym.name} back="/settings/gyms" className="grid content-start gap-8 lg:grid-cols-2 lg:gap-x-4 lg:gap-y-12">
      <div className="lg:col-span-2">
        {gym.placeLine && <p className="text-body text-balance text-muted">{[gym.brand, gym.placeLine].filter(Boolean).join(' · ')}</p>}
        <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-6">
          {gym.hero && (
            <Image
              src={gym.hero.file}
              alt={gym.hero.alt}
              width={1600}
              height={1067}
              preload
              fetchPriority="high"
              sizes="(min-width: 1200px) 680px, (min-width: 1024px) 58vw, 100vw"
              className="aspect-video h-auto w-full rounded-photo bg-sunken object-cover"
            />
          )}
          <div className="grid gap-4 lg:gap-6">
            {gym.about && <p className="text-body-lg">{gym.about}</p>}
            {select}
          </div>
        </div>
      </div>

      {(gym.gettingIn.length > 0 || gym.phone || gym.email) && (
        <Tile>
          <h2 className={heading}>Getting in</h2>
          <ul className="mt-2 grid gap-2 text-body">
            {gym.gettingIn.map((line) => <li key={line}>{line}</li>)}
            {(gym.phone || gym.email) && (
              <li>
                {gym.phone && <><a href={`tel:${gym.phone.replaceAll(' ', '')}`} className={link}>{gym.phone}</a>{gym.phoneHours && ` ${gym.phoneHours}`}</>}
                {gym.phone && gym.email && ' · '}
                {gym.email && <a href={`mailto:${gym.email}`} className={link}>{gym.email}</a>}
              </li>
            )}
          </ul>
        </Tile>
      )}

      {gym.areas.length > 0 && (
        <div className="grid gap-8 lg:order-1 lg:col-span-2 lg:gap-12">
          {gym.areas.map((a) => <Area key={a.heading} heading={a.heading} text={a.text} photos={a.photos} />)}
        </div>
      )}

      <StationList title="Equipment" groups={groups} missing={missing} />

      <p className="text-body text-muted lg:order-1 lg:col-span-2">GymPal picks your workouts from this equipment.</p>
    </Screen>
  )
}
