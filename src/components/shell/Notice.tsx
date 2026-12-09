import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/Button'
import { ErrorLine } from '@/components/ui/ErrorLine'
import { OFFLINE } from '@/lib/api-client'

/** A page that stands alone under the logo: something failed to load, or the address is not a page of the app. */
export function Notice({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
      <div className="grid justify-items-center gap-6 text-center">
        <Logo className="h-10" />
        {title && <h1 className="text-title font-bold">{title}</h1>}
        {children}
      </div>
    </main>
  )
}

/** A screen whose read failed (the database or Clerk did not answer): the app's line and a way to read it again. */
export function LoadFailed({ retry }: { retry: () => void }) {
  return (
    <Notice>
      <ErrorLine>{OFFLINE.load}</ErrorLine>
      <Button onClick={retry}>Try again</Button>
    </Notice>
  )
}
