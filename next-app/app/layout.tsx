import type { Metadata } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_ENV==='preview' && process.env.VERCEL_URL
    ? 'https://'+process.env.VERCEL_URL : 'https://www.blissway.it'),
  title: 'Bliss Way',
  description: 'Una via aperta di ricerca interiore.',
  icons: { icon: '/assets/bw.svg' }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="it">
    <head><link rel="preload" href="/assets/fonts/dm-sans.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
    <body>{children}</body>
  </html>
}
