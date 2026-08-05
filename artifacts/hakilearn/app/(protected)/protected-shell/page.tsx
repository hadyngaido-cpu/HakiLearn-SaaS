import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Protected Shell' }

/**
 * Protected shell — BP-001 route scaffold only.
 *
 * This page confirms the (protected) route group is wired correctly.
 * No role-aware UI, user data, or dashboard content exists here.
 * Protected content is implemented progressively from Build Pack 003.
 */
export default function ProtectedShellPage() {
  return (
    <main
      id="main-content"
      className="flex flex-col items-center justify-center gap-4 p-8"
    >
      <h1 className="text-xl font-semibold text-foreground">Protected shell</h1>
      <p className="text-sm text-muted-foreground">
        Route scaffold — protected content is added from Build Pack 003.
      </p>
    </main>
  )
}
