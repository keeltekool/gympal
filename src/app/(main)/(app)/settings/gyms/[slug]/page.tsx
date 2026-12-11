import { notFound } from 'next/navigation'
import { cache } from 'react'
import { GymView } from '@/components/gyms/GymView'
import { pageAccount } from '@/lib/account'
import { getGym } from '@/lib/gyms/gyms'

const gymOf = cache(getGym) // the title and the page read it once

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const gym = await gymOf((await params).slug)
  return { title: `${gym?.name ?? 'Gym'} · GymPal 24/7` }
}

/** A gym's view (spec 4.3), from its record. An unknown slug is the app's not-found page. */
export default async function GymPage({ params }: Props) {
  const [account, gym] = await Promise.all([pageAccount(), params.then((p) => gymOf(p.slug))])
  if (!gym) notFound()
  return <GymView gym={gym} selected={gym.id === account.gym.id} />
}
