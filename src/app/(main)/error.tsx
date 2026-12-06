'use client'

import { LoadFailed } from '@/components/shell/Notice'

/** A screen of the app whose read failed. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return <LoadFailed retry={retry} />
}
