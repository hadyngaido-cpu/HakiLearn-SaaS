import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Auth Shell' }

/**
 * Auth shell — BP-001 route scaffold only.
 *
 * This page confirms the (auth) route group is wired correctly.
 * No authentication UI, forms, or credential handling exist here.
 * Authentication is implemented in Build Pack 002.
 */
export default function AuthShellPage() {
  return (
    <main
      id="main-content"
      className="flex flex-col items-center justify-center gap-4 p-8"
    >
      <h1 className="text-xl font-semibold text-foreground">Auth shell</h1>
      <p className="text-sm text-muted-foreground">
        Route scaffold — authentication UI is added in Build Pack 002.
      </p>
    </main>
  )
}
