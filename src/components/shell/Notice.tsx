import { Logo } from '@/components/brand/Logo'

/** A page that stands alone under the logo: something failed to load, or the address is not a page of the app. */
export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
      <div className="grid justify-items-center gap-6 text-center">
        <Logo className="h-10" />
        {children}
      </div>
    </main>
  )
}
