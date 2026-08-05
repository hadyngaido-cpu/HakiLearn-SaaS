import type { ReactNode } from 'react'

interface ProtectedLayoutProps {
  children: ReactNode
}

/**
 * Protected layout shell.
 *
 * Authentication enforcement is implemented in Build Pack 002 via Next.js
 * middleware. At that point, unauthenticated requests to this route group
 * will be redirected to /login before any child component renders.
 *
 * Navigation and persistent shell UI is added in Build Pack 006.
 */
export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Shell nav added in Build Pack 006 */}
      <div className="flex min-h-screen flex-col">{children}</div>
    </div>
  )
}
