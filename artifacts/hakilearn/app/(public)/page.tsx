import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Welcome' }

export default function PublicHomePage() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-24"
    >
      <div className="space-y-4 text-center max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">
          HakiLearn
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Literacy intelligence platform for Junior High Schools in Ghana.
          Diagnose, differentiate, and support every learner at the right level.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center max-w-xs">
        Access is by school invitation only. Contact your school administrator
        if you need an account.
      </p>
    </main>
  )
}
