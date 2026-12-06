import Link from 'next/link'
import { Notice } from '@/components/shell/Notice'
import { buttonClass } from '@/components/ui/Button'

export const metadata = { title: 'Page not found · GymPal 24/7' }

/** An address that is no page of the app. */
export default function NotFound() {
  return (
    <Notice>
      <h1 className="text-title font-bold">Page not found</h1>
      <Link href="/train" className={buttonClass()}>Go to Train</Link>
    </Notice>
  )
}
