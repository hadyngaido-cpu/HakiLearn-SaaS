import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  /** Accessible label read by screen readers */
  label?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

const sizeMap: Record<NonNullable<LoadingSpinnerProps['size']>, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-4',
  lg: 'h-12 w-12 border-4',
}

/**
 * Animated loading spinner with an accessible status role.
 *
 * The visible spinner is aria-hidden; the label is visually hidden (sr-only).
 * This avoids screen readers announcing "loading spinner" as literal text.
 */
export function LoadingSpinner({
  label = 'Loading\u2026',
  className,
  size = 'md',
}: LoadingSpinnerProps) {
  return (
    <div role="status" className={cn('inline-flex items-center gap-3', className)}>
      <div
        className={cn(
          'animate-spin rounded-full border-primary border-t-transparent',
          sizeMap[size]
        )}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </div>
  )
}
