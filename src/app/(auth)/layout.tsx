import { ClerkProvider } from '@clerk/nextjs'
import { clerkAppearance } from '@/components/brand/clerk-appearance'
import { Logo } from '@/components/brand/Logo'
import { FreshLoad } from '@/components/shell/FreshLoad'

/**
 * Sign-in and sign-up (spec 4.1): the logo centred on the light ground, Clerk's card in a white tile under it.
 * The only pages that load Clerk's sign-in UI.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
        <div className="grid w-full max-w-sm justify-items-center gap-8">
          <Logo className="h-10" />
          <div className="on-surface grid min-h-48 w-full place-items-center rounded-tile bg-surface p-tile-wide">
            <FreshLoad>{children}</FreshLoad>
          </div>
        </div>
      </main>
    </ClerkProvider>
  )
}
