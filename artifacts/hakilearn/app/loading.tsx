import { LoadingSpinner } from '@/components/feedback/loading-spinner'

/**
 * Root-level loading UI.
 * Shown by Next.js during route transitions and initial page load.
 */
export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner size="lg" label="Loading HakiLearn…" />
    </div>
  )
}
