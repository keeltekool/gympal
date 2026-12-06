import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { ProgressScreen } from '@/components/progress/ProgressScreen'
import { isDay, today as todayIn } from '@/lib/time'
import { firstVisitDay, getSummary, monthVisitDays } from '@/lib/visits'

export const metadata = { title: 'Progress · GymPal 24/7' }

/** Read on the server: the month (this one, or the one of `?day=` from Train's last-session row), the Summary and the
 *  first month to offer (the earliest visit or the membership start). */
export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  const today = todayIn()
  const { day } = await searchParams
  const open = typeof day === 'string' && isDay(day) && day <= today ? day : null
  const month = (open ?? today).slice(0, 7)
  const [days, summary, firstDay] = await Promise.all([monthVisitDays(userId, month), getSummary(userId, today), firstVisitDay(userId)])
  const first = [month, firstDay, summary.membership?.start].flatMap((d) => (d ? [d.slice(0, 7)] : [])).sort()[0]
  return (
    <ProgressScreen
      today={today}
      first={first}
      initial={{ month, days }}
      summary={summary}
      openDay={open ? { day: open, visit: days.includes(open) } : null}
    />
  )
}
