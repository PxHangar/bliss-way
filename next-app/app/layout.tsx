import type { Metadata } from 'next'
import './style.css'
import './experience.css'
import './community.css'
import './additions.css'

export const metadata: Metadata = {
  title: 'Bliss Way',
  description: 'Una via aperta di ricerca interiore.',
  icons: { icon: '/assets/symbol.svg' }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="it">
    <head><link rel="preload" href="/assets/fonts/dm-sans.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
    <body>{children}</body>
  </html>
}
