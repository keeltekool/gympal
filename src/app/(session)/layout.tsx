import { ClerkProvider } from '@clerk/nextjs'

/** The Session screen has no navigation (spec §4). Clerk loads without its sign-in UI, as in the app's other screens. */
export default function SessionLayout({ children }: { children: React.ReactNode }) {
  return <ClerkProvider prefetchUI={false}>{children}</ClerkProvider>
}
