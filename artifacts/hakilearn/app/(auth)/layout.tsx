import type { ReactNode } from 'react'
import Link from 'next/link'

interface AuthLayoutProps {
  children: ReactNode
}

/**
 * Layout for authentication pages (login, forgot password, invite acceptance).
 * Provides a minimal branded shell. No navigation chrome.
 */
export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-muted/40 flex flex-col">
      <header className="px-6 py-5 flex justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-primary font-bold text-xl
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                     focus-visible:ring-offset-2 rounded-sm"
          aria-label="HakiLearn — return to home"
        >
          HakiLearn
        </Link>
      </header>
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 pb-12">
        {children}
      </main>
    </div>
  )
}
