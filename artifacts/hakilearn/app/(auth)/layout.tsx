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
    <div className="flex min-h-screen flex-col bg-muted/40">
      <header className="flex justify-center px-6 py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-sm text-xl font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="HakiLearn — return to home"
        >
          HakiLearn
        </Link>
      </header>
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 pb-12"
      >
        {children}
      </main>
    </div>
  )
}
