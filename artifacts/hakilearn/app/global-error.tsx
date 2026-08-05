'use client'

import { useEffect } from 'react'

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Global error boundary — catches errors in the root layout itself.
 * Must include <html> and <body> because it replaces the root layout.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('[GlobalError]', error.message, error.digest)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: 'system-ui, sans-serif',
          display: 'flex',
          minHeight: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '1.5rem',
          padding: '2rem',
          background: '#fff',
          color: '#0d1f38',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
          HakiLearn — Critical Error
        </h1>
        <p style={{ color: '#6b7280', textAlign: 'center', maxWidth: 400, margin: 0 }}>
          A critical error has occurred. Please refresh the page or contact support if the
          problem persists.
        </p>
        {error.digest && (
          <code style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
            Ref: {error.digest}
          </code>
        )}
        <button
          onClick={reset}
          style={{
            padding: '0.625rem 1.5rem',
            borderRadius: '0.5rem',
            border: '1px solid #d1d5db',
            background: '#fff',
            cursor: 'pointer',
            fontSize: '0.875rem',
            minHeight: '44px',
          }}
        >
          Reload
        </button>
      </body>
    </html>
  )
}
