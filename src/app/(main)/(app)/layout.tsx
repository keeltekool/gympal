import { DesktopNav, TabBar } from '@/components/shell/AppNav'
import { AppResume } from '@/components/shell/AppResume'

/** Every screen except Session (its own route group): the top bar on desktop, the tab bar on the phone. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppResume />
      <DesktopNav />
      <div className="clear-tab-bar lg:pb-12">{children}</div>
      <TabBar />
    </>
  )
}
