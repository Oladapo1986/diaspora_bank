// app/layout.tsx
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Inter } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { BRAND } from '@/config/brand'
import './global.css'

/*
  Inter is used to match the brand's visual identity.
  Subset to latin only — keeps the font bundle minimal.
  display: swap prevents invisible text during font load.
*/
const brandFont = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-brand',
})

export const metadata: Metadata = {
  title:       `${BRAND.name} — ${BRAND.tagline}`,
  description: BRAND.description,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={brandFont.variable}
        suppressHydrationWarning
      >
        <body className="font-sans antialiased">
          {children}
        </body>
      </html>
    </ClerkProvider>
  )
}