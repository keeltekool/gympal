'use client'

import { useRouter } from 'next/navigation'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { OFFLINE } from '@/lib/api-client'
import type { GymRow } from '@/lib/gyms/gyms'
import { GymList } from './GymList'
import { useSelectGym } from './SelectGym'

/** Where do you train? (spec 4.4): the gym list without navigation; a tap selects that gym and opens Train. Offline:
 *  the app's line under the list, nothing moves. */
export function WelcomeScreen({ gyms }: { gyms: readonly GymRow[] }) {
  const router = useRouter()
  const { select, failed } = useSelectGym(() => router.replace('/train'))
  return (
    <GymList title="Where do you train?" gyms={gyms} selected={null} onPick={(g) => select(g.id)}>
      {failed && <ErrorLine>{OFFLINE.save}</ErrorLine>}
    </GymList>
  )
}
