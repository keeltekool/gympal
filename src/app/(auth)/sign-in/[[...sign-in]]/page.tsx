import { SignIn } from '@clerk/nextjs'
import { clerkTripAppearance } from '@/components/brand/clerk-appearance'

export const metadata = { title: 'Sign in · GymPal 24/7' }

/** Whether this sign-in returns to the Delete account sheet (`/settings?delete=…`, plan Task 2.2). */
function backToDelete(redirectUrl?: string) {
  try {
    const url = new URL(redirectUrl ?? '', 'http://x')
    return url.pathname === '/settings' && url.searchParams.has('delete')
  } catch {
    return false
  }
}

/**
 * Clerk's sign-in, on `/sign-in` and its own steps (`/sign-in/sso-callback`, where Clerk decides). Signing in again
 * before a delete, nobody new is signed up: a Google account Clerk does not know is refused (Gate 6 review I1) and the
 * card's Sign up link is hidden (finish review R3), so only an existing account comes back, and another one is refused
 * at the sheet. Keyed on `redirect_url`, the one parameter Clerk carries to its callback (measured: `?again=delete` is
 * dropped there).
 */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ redirect_url?: string }> }) {
  const { redirect_url } = await searchParams
  const trip = backToDelete(redirect_url)
  return <SignIn transferable={!trip} appearance={trip ? clerkTripAppearance : undefined} />
}
