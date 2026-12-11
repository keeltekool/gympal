import Image from 'next/image'
import { cn } from '@/lib/cn'

export type Photo = { file: string; alt: string }

/**
 * One area of a gym (spec 4.3): its heading and text, then 1 to 6 photos. Phone: a row that snaps photo by photo, out to
 * the screen's edges. From lg: the text left, the photos right in a grid where nothing scrolls, 3 across for 3, 5 or 6
 * photos, else 2.
 */
export function Area({ heading, text, photos }: { heading: string; text: string; photos: readonly Photo[] }) {
  const three = photos.length === 3 || photos.length >= 5
  return (
    <section className="lg:grid lg:grid-cols-[1fr_2fr] lg:gap-6">
      <div>
        <h2 className="text-heading font-bold">{heading}</h2>
        <p className="mt-1 text-body">{text}</p>
      </div>
      <ul
        className={cn(
          '-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 lg:mx-0 lg:mt-0 lg:grid lg:overflow-visible lg:px-0',
          three ? 'lg:grid-cols-3' : 'lg:grid-cols-2',
        )}
      >
        {photos.map((p) => (
          <li key={p.file} className={cn('shrink-0 snap-start', photos.length > 1 ? 'basis-4/5 sm:basis-1/2' : 'basis-full')}>
            <Image
              src={p.file}
              alt={p.alt}
              width={1600}
              height={1067}
              sizes={`(min-width: 1024px) ${three ? 240 : 370}px, ${photos.length > 1 ? '(min-width: 640px) 50vw, 80vw' : '100vw'}`}
              className="aspect-3/2 h-auto w-full rounded-photo bg-sunken object-cover"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
