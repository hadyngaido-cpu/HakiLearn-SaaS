import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Dashboard' }

/**
 * Dashboard scaffold.
 *
 * This page establishes the /dashboard route inside the protected group.
 * Actual dashboard content is implemented in Build Pack 006 (teacher workflow)
 * after the diagnostic engine and learner profile are complete.
 */
export default function DashboardPage() {
  return (
    <main id="main-content" className="flex-1 p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-primary">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Build Pack 001 scaffold — dashboard content arrives in Build Pack 006.
        </p>
      </header>

      <div
        className="rounded-lg border border-dashed border-border p-12 text-center"
        role="region"
        aria-label="Placeholder content"
      >
        <p className="text-muted-foreground text-sm">
          Teacher workspace modules are implemented progressively from Build Pack 004.
        </p>
      </div>
    </main>
  )
}
