import { AppShell } from '@/components/shell/AppNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
