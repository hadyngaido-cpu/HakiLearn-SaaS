import Link from 'next/link'
import { Button } from '@/components/ui/button'

interface UnauthorizedProps {
  /**
   * User-facing message. Must not reveal internal permission details or
   * expose what data the user tried to access.
   */
  message?: string
  /** Optional: where to direct the user. Defaults to /login. */
  returnHref?: string
  returnLabel?: string
}

/**
 * Unauthorized state component.
 *
 * Shown when a user is authenticated but lacks the role or scope to access
 * a specific resource. The message must never expose what data was denied.
 *
 * Do not confuse with a 404: if revealing the existence of a resource is
 * itself a security risk, return a 404 instead of this component.
 */
export function Unauthorized({
  message = "You don't have permission to view this page.",
  returnHref = '/login',
  returnLabel = 'Return to login',
}: UnauthorizedProps) {
  return (
    <main
      id="main-content"
      role="alert"
      aria-live="assertive"
      className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 py-24"
    >
      <div className="max-w-sm space-y-3 text-center">
        <p
          className="select-none text-5xl font-bold text-muted-foreground/40"
          aria-hidden="true"
        >
          403
        </p>
        <h1 className="text-xl font-semibold text-foreground">Access Denied</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      <Button asChild variant="outline">
        <Link href={returnHref}>{returnLabel}</Link>
      </Button>
    </main>
  )
}
