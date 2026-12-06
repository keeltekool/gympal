import type { Metadata, Viewport } from 'next'
import { Lato } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { clerkAppearance } from '@/components/brand/clerk-appearance'
import { THEME_COLOR } from '@/components/brand/theme'
import './globals.css'

const lato = Lato({ variable: '--font-lato', subsets: ['latin'], weight: ['400', '700'] })

export const metadata: Metadata = {
  title: 'GymPal 24/7',
  description: 'Your gym visits, minutes and membership, two taps per visit.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'GymPal' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: THEME_COLOR,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The font variable sits on <html>: tokens.css reads it at the root (--font-sans), where a variable set on <body> is unknown
    <html lang="en" className={lato.variable}>
      <body className="antialiased">
        <ClerkProvider appearance={clerkAppearance}>{children}</ClerkProvider>
      </body>
    </html>
  )
}
