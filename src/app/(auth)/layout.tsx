import { Logo } from '@/components/brand/Logo'

/** Sign-in and sign-up (spec 4.1): the logo centred on the light ground, Clerk's card in a white tile under it. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="safe-top grid min-h-dvh place-items-center px-4 py-8">
      <div className="grid w-full max-w-sm justify-items-center gap-8">
        <Logo className="h-10" />
        <div className="on-surface grid min-h-48 w-full place-items-center rounded-tile bg-surface p-tile-wide">{children}</div>
      </div>
    </main>
  )
}
