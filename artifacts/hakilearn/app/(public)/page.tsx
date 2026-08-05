import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Welcome' }

/**
 * Public home page — BP-001 scaffold.
 *
 * Static shell only. No authentication links or role-aware content.
 * Navigation and sign-in entry points are added in Build Pack 002.
 */
export default function PublicHomePage() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-24"
    >
      <div className="max-w-2xl space-y-4 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">
          HakiLearn
        </h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          Literacy intelligence platform for Junior High Schools in Ghana. Diagnose,
          differentiate, and support every learner at the right level.
        </p>
      </div>

      <p className="max-w-xs text-center text-xs text-muted-foreground">
        Access is by school invitation only. Sign-in is added in Build Pack 002.
      </p>
    </main>
  )
}
