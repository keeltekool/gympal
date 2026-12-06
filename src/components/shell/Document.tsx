import type { Metadata, Viewport } from 'next'
import { Lato } from 'next/font/google'
import { THEME_COLOR } from '@/components/brand/theme'
import '@/app/globals.css'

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

/**
 * The document both root layouts share. The font variable sits on <html>: tokens.css reads it at the root (--font-sans),
 * where a variable set on <body> is unknown.
 */
export function Document({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lato.variable}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
