import type { Metadata, Viewport } from 'next'
import { Lato } from 'next/font/google'
import './globals.css'

// Lato 400 and 700 carry the whole interface. The variable sits on <html>: the tokens read it at the root (--font-sans).
const lato = Lato({ variable: '--font-lato', subsets: ['latin'], weight: ['400', '700'] })

export const metadata: Metadata = { title: 'GymPal starter', description: 'Livery starter: the GymPal design system' }

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lato.variable}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
