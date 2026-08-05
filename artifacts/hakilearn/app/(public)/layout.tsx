import type { ReactNode } from 'react'

interface PublicLayoutProps {
  children: ReactNode
}

/**
 * Layout for publicly accessible pages (landing, marketing).
 * No authentication required.
 */
export default function PublicLayout({ children }: PublicLayoutProps) {
  return <div className="min-h-screen bg-background">{children}</div>
}
