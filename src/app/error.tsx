'use client'

import { Notice } from '@/components/shell/Notice'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { OFFLINE } from '@/lib/api-client'

/** A screen whose read failed (the database or Clerk did not answer): the app's line and a way to try again. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Notice>
      <ErrorLine>{OFFLINE.load}</ErrorLine>
      <Button onClick={() => retry()}>Try again</Button>
    </Notice>
  )
}
