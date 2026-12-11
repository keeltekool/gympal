import type { ReactNode } from 'react'

/** The one line between the logo and the sign-in card, shown once (spec 4.7: `Your account is deleted.`). */
export function StatusLine({ children }: { children: ReactNode }) {
  return <p role="status" className="text-center text-body-lg font-bold">{children}</p>
}
