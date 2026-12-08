import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Screen } from '@/components/shell/Screen'
import { buttonClass } from '@/components/ui/Button'
import { Tile } from '@/components/ui/Tile'
import { cn } from '@/lib/cn'
import { CLUB } from '@/lib/club'

export const metadata = { title: 'Your club · GymPal 24/7' }

const heading = 'text-small font-bold text-muted' // the Settings tile heading
const link = 'focus-ring rounded-photo font-bold whitespace-nowrap text-navy underline underline-offset-2'

/**
 * Your club (Spec update 3, U3.4): the owner's home club, read-only, from CLUB. Phone: one column, each area's photos in
 * a row that scrolls sideways. From lg: the header photo beside the intro, Getting in beside Not at this club, each
 * area's text left of its photos.
 */
export default function ClubPage() {
  return (
    // lg:order-1 sends the areas and the closing line after the two tiles, so the tiles sit side by side on desktop
    <Screen className="grid content-start gap-8 lg:grid-cols-2 lg:gap-x-4 lg:gap-y-12">
      <div className="lg:col-span-2">
        <Link href="/settings" className={cn(buttonClass('text'), '-ml-3')}>
          <ArrowLeft />
          Back
        </Link>
        <h1 className="mt-1 text-display font-bold">{CLUB.title}</h1>
        <p className="text-body text-balance text-muted">{CLUB.subtitle}</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-6">
          <Image
            src={CLUB.hero.file}
            alt={CLUB.hero.alt}
            width={1600}
            height={1067}
            preload
            fetchPriority="high"
            sizes="(min-width: 1200px) 680px, (min-width: 1024px) 58vw, 100vw"
            className="aspect-video h-auto w-full rounded-photo bg-sunken object-cover"
          />
          <p className="text-body-lg">{CLUB.intro}</p>
        </div>
      </div>

      <Tile>
        <h2 className={heading}>Getting in</h2>
        <ul className="mt-2 grid gap-2 text-body">
          {CLUB.gettingIn.map((line) => <li key={line}>{line}</li>)}
          <li>
            <a href={`tel:${CLUB.phone.replaceAll(' ', '')}`} className={link}>{CLUB.phone}</a> {CLUB.phoneHours} ·{' '}
            <a href={`mailto:${CLUB.email}`} className={link}>{CLUB.email}</a>
          </li>
        </ul>
      </Tile>

      <div className="grid gap-8 lg:order-1 lg:col-span-2 lg:gap-12">
        {CLUB.areas.map((area) => (
          <section key={area.heading} className="lg:grid lg:grid-cols-[1fr_2fr] lg:gap-6">
            <div>
              <h2 className="text-heading font-bold">{area.heading}</h2>
              <p className="mt-1 text-body">{area.text}</p>
            </div>
            {/* Phone: a row that snaps photo by photo, out to the screen's edges. From lg: a grid, nothing scrolls */}
            <ul
              className={cn(
                '-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 lg:mx-0 lg:mt-0 lg:grid lg:overflow-visible lg:px-0',
                area.photos.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2',
              )}
            >
              {area.photos.map((p) => (
                <li key={p.file} className={cn('shrink-0 snap-start', area.photos.length > 1 ? 'basis-4/5 sm:basis-1/2' : 'basis-full')}>
                  <Image
                    src={p.file}
                    alt={p.alt}
                    width={1600}
                    height={1067}
                    sizes={`(min-width: 1024px) ${area.photos.length === 3 ? 240 : 370}px, ${area.photos.length > 1 ? '(min-width: 640px) 50vw, 80vw' : '100vw'}`}
                    className="aspect-3/2 h-auto w-full rounded-photo bg-sunken object-cover"
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Tile>
        <h2 className={heading}>Not at this club</h2>
        <p className="mt-2 text-body">{CLUB.notHere}</p>
      </Tile>

      <p className="text-body text-muted lg:order-1 lg:col-span-2">{CLUB.closing}</p>
    </Screen>
  )
}
