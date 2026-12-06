'use client'

import { Notice } from '@/components/shell/Notice'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { OFFLINE } from '@/lib/api-client'
import './globals.css'

/** The same page for a failure in the root layout itself, which renders its own document. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Notice>
          <ErrorLine>{OFFLINE.load}</ErrorLine>
          <Button onClick={() => retry()}>Try again</Button>
        </Notice>
      </body>
    </html>
  )
}
