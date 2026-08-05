'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { createLogger } from '@/lib/logger'

const logger = createLogger('error-boundary')

interface ErrorBoundaryProps {
  children: ReactNode
  /** Custom fallback UI. Receives the error and a reset function. */
  fallback?: (props: { error: Error; reset: () => void }) => ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * React error boundary for use inside client component trees.
 *
 * Next.js App Router provides file-level error boundaries (error.tsx) for
 * route segments. Use this component for finer-grained protection of
 * individual widgets or panels.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Caught by ErrorBoundary', {
      message: error.message,
      componentStack: info.componentStack ?? undefined,
    })
  }

  reset = (): void => {
    this.setState({ hasError: false, error: null })
  }

  override render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback({ error: this.state.error, reset: this.reset })
      }

      return (
        <div
          role="alert"
          className="flex flex-col items-center gap-4 rounded-lg border border-destructive/20 bg-destructive/5 p-8"
        >
          <p className="text-sm font-medium text-foreground">
            Something went wrong loading this section.
          </p>
          <Button onClick={this.reset} variant="outline" size="sm">
            Try again
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}
