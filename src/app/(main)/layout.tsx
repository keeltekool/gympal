import { ClerkProvider } from '@clerk/nextjs'
import { Document } from '@/components/shell/Document'

export { metadata, viewport } from '@/components/shell/Document'

/**
 * The root layout of the app and Session. Clerk loads without its sign-in UI here (prefetchUI off: about 885 KB of
 * script no app screen draws). The auth pages have their own root layout with the UI, and Next loads the page in full
 * when a navigation crosses from one root layout to the other (sign out, a lapsed session), so the card always has it.
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <Document>
      <ClerkProvider prefetchUI={false}>{children}</ClerkProvider>
    </Document>
  )
}
