'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

interface QueryProviderProps {
  children: ReactNode
}

/**
 * TanStack Query provider.
 *
 * A new QueryClient is created per browser session (not per render) to avoid
 * cache sharing across tabs while still enabling SSR hydration in the future.
 *
 * Default options are conservative for an offline-first product:
 *  - staleTime: 60s — data is fresh for one minute after fetching
 *  - retry: 1 — retry once on failure (network may be intermittent)
 *  - refetchOnWindowFocus: false — classrooms don't benefit from aggressive refetch
 */
export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
            // Do not throw by default — components handle error states explicitly
            throwOnError: false,
          },
          mutations: {
            retry: 0,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
