import { cn } from '@/lib/cn'

/** A screen's frame: clears the phone's notch, centres the content up to 1200px with the app's side gutters. */
export function Screen({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className="safe-top">
      <main className={cn('mx-auto w-full max-w-app px-4 pt-3 lg:px-8 lg:pt-8', className)}>{children}</main>
    </div>
  )
}
