import { SignIn } from '@clerk/nextjs'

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
 * before a delete, a Google account Clerk does not know is not signed up: only an existing account can come back, and
 * another one is refused at the sheet (Gate 6 review I1). Keyed on `redirect_url`, the one parameter Clerk carries to
 * its callback (measured: `?again=delete` is dropped there).
 */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ redirect_url?: string }> }) {
  const { redirect_url } = await searchParams
  return <SignIn transferable={!backToDelete(redirect_url)} />
}
