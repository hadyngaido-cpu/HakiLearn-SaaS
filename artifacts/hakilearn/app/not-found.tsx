import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'Page Not Found' }

/**
 * 404 page — shown when a route is not matched.
 * Kept deliberately minimal to avoid confusing learners on tablets.
 */
export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 py-24"
    >
      <div className="text-center space-y-3">
        <p className="text-6xl font-bold text-primary" aria-hidden="true">
          404
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Page not found
        </h1>
        <p className="text-muted-foreground max-w-sm">
          The page you are looking for does not exist or you may not have
          permission to view it.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Return home</Link>
      </Button>
    </main>
  )
}
