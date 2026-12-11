import { ProgressScreen } from '@/components/progress/ProgressScreen'
import { summarize } from '@/lib/summary'
import { isPastDay, today as todayIn } from '@/lib/time'
import { dayDetail, visitHistory } from '@/lib/visits'
import { pageAccount } from '@/lib/account'

export const metadata = { title: 'Progress · GymPal 24/7' }

/**
 * Read on the server in one round trip: every visit day and the membership give the month (this one, or the one of
 * `?day=` from Train's last-session row), the first month to offer (the earliest visit or the membership start) and the
 * Summary. With `?day=`, that day's detail is read alongside, so its sheet opens filled.
 */
export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { id: accountId } = await pageAccount()
  const today = todayIn()
  const { day } = await searchParams
  const open = typeof day === 'string' && isPastDay(day) ? day : null
  const month = (open ?? today).slice(0, 7)
  const [{ days, membership }, detail] = await Promise.all([visitHistory(accountId), open ? dayDetail(accountId, open) : null])
  const first = [month, days[0]?.day, membership?.start].flatMap((d) => (d ? [d.slice(0, 7)] : [])).sort()[0]
  return (
    <ProgressScreen
      today={today}
      first={first}
      initial={{ month, days: days.flatMap((d) => (d.day.startsWith(month) ? [d.day] : [])) }}
      summary={summarize(days, membership, today)}
      openDay={detail}
    />
  )
}
