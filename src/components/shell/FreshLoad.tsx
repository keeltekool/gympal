'use client'

import { useEffect, useSyncExternalStore, type ReactNode } from 'react'

const never = () => () => {}
/** Did this document start on an auth page? (The server render of one always did.) */
function startedOnAuthPage() {
  const first = performance.getEntriesByType('navigation')[0]?.name
  return !first || /^\/sign-(in|up)/.test(new URL(first).pathname)
}

/**
 * Clerk's sign-in UI is loaded only by a document that starts on an auth page (the app's screens skip it, see the
 * layouts). An auth page reached from inside the app (SIGN OUT, a lapsed session) holds the card back and loads itself
 * afresh, once: after the reload the document's first URL is the auth page.
 */
export function FreshLoad({ children }: { children: ReactNode }) {
  const fresh = useSyncExternalStore(never, startedOnAuthPage, () => true)
  useEffect(() => {
    if (!fresh) location.reload()
  }, [fresh])
  return fresh ? children : null
}
