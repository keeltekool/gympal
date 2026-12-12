import { Suspense } from 'react'
import { ClerkProvider } from '@clerk/nextjs'
import { clerkAppearance } from '@/components/brand/clerk-appearance'
import { Logo } from '@/components/brand/Logo'
import { Document } from '@/components/shell/Document'
import { SignInStatus } from './SignInStatus'

export { metadata, viewport } from '@/components/shell/Document'

/**
 * The root layout of sign-in and sign-up (spec 4.1), the only pages that load Clerk's sign-in UI: the logo centred on
 * the light ground, at most one status line (4.7), Clerk's card in a white tile under it.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Document>
      <ClerkProvider appearance={clerkAppearance}>
        <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
          <div className="grid w-full max-w-sm justify-items-center gap-8">
            <Logo className="h-10" />
            <Suspense>
              <SignInStatus />
            </Suspense>
            <div className="on-surface grid min-h-48 w-full place-items-center rounded-tile bg-surface p-tile-wide">{children}</div>
          </div>
        </main>
      </ClerkProvider>
    </Document>
  )
}
