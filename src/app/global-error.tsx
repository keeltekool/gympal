'use client'

import { LoadFailed } from '@/components/shell/Notice'
import './globals.css'

/** The same page for a failure in a root layout itself, which renders its own document. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <LoadFailed retry={retry} />
      </body>
    </html>
  )
}
