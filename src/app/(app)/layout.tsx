import { ClerkProvider } from '@clerk/nextjs'
import { TabBar, TopBar } from '@/components/shell/AppNav'
import { AppResume } from '@/components/shell/AppResume'

/**
 * Every screen except Session (its own route group): the top bar on desktop, the tab bar on the phone.
 * Clerk loads without its sign-in UI here (prefetchUI off): no app screen draws a Clerk component.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider prefetchUI={false}>
      <AppResume />
      <TopBar />
      <div className="clear-tab-bar lg:pb-12">{children}</div>
      <TabBar />
    </ClerkProvider>
  )
}
