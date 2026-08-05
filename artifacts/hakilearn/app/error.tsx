'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { createLogger } from '@/lib/logger'

const logger = createLogger('error-boundary')

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Root-level error boundary for Next.js App Router.
 * Catches errors thrown during rendering in the route segment subtree.
 *
 * This component must be a Client Component.
 */
export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    logger.error('Unhandled route segment error', {
      message: error.message,
      digest: error.digest,
    })
  }, [error])

  return (
    <div
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 py-24"
    >
      <div className="text-center space-y-3 max-w-md">
        <h2 className="text-2xl font-semibold text-foreground">
          Something went wrong
        </h2>
        <p className="text-muted-foreground">
          An unexpected error occurred. Your progress has been preserved where
          possible.
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground font-mono">
            Reference: {error.digest}
          </p>
        )}
      </div>
      <Button onClick={reset} variant="outline">
        Try again
      </Button>
    </div>
  )
}
