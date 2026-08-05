import type { Metadata, Viewport } from 'next'
import { QueryProvider } from '@/lib/query/provider'
import { SkipToContent } from '@/components/layout/skip-to-content'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'HakiLearn',
    template: '%s | HakiLearn',
  },
  description:
    'Literacy intelligence platform for Junior High Schools in Ghana. ' +
    'Diagnose, differentiate, and support learner literacy at scale.',
  robots: {
    // Keep private until the product is ready for public access
    index: false,
    follow: false,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Prevent auto-zoom on input focus — important for tablet UX
  maximumScale: 1,
  userScalable: false,
}

interface RootLayoutProps {
  children: React.ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-background text-foreground antialiased">
        {/* Accessibility: keyboard users can skip repeated navigation */}
        <SkipToContent />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  )
}
