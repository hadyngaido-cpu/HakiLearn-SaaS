/**
 * Safe error utilities.
 *
 * All domain errors extend AppError. API boundaries convert unknown throws
 * via toAppError() before responding. Never expose raw Error.message from
 * internal dependencies to untrusted clients.
 */

// ─── Base ────────────────────────────────────────────────────────────────────

export class AppError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly context: Record<string, unknown> | undefined

  constructor(
    message: string,
    code: string,
    statusCode = 500,
    context?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = statusCode
    this.context = context
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, new.target)
    }
  }
}

// ─── Domain errors ───────────────────────────────────────────────────────────

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication is required.') {
    super(message, 'AUTHENTICATION_ERROR', 401)
    this.name = 'AuthenticationError'
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'You do not have permission to perform this action.') {
    super(message, 'AUTHORIZATION_ERROR', 403)
    this.name = 'AuthorizationError'
  }
}

/**
 * Thrown when a request attempts to read or write data belonging to a
 * different tenant. This is a hard security boundary — treat all occurrences
 * as potential security incidents and log them.
 */
export class TenantIsolationError extends AppError {
  constructor() {
    super(
      'Cross-tenant data access is not permitted.',
      'TENANT_ISOLATION_VIOLATION',
      403
    )
    this.name = 'TenantIsolationError'
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found.`, 'NOT_FOUND', 404)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'VALIDATION_ERROR', 400, context)
    this.name = 'ValidationError'
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409)
    this.name = 'ConflictError'
  }
}

export class InsufficientEvidenceError extends AppError {
  /**
   * Thrown when a mastery gate or recommendation engine cannot produce a
   * confident result because the evidence is insufficient or invalid.
   * The correct response is "more evidence needed", not a forced decision.
   */
  constructor(message = 'Insufficient evidence to make a reliable decision.') {
    super(message, 'INSUFFICIENT_EVIDENCE', 422)
    this.name = 'InsufficientEvidenceError'
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────

/**
 * Convert any thrown value to an AppError.
 * Use this at API boundaries and in error boundary catch clauses.
 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error
  if (error instanceof Error) {
    return new AppError(error.message, 'INTERNAL_ERROR', 500, {
      originalName: error.name,
    })
  }
  return new AppError(
    'An unexpected error occurred.',
    'INTERNAL_ERROR',
    500
  )
}

/**
 * Return a user-safe error message.
 * AppError messages are considered safe (they are written by us).
 * All other errors get a generic message to avoid leaking internals.
 */
export function getUserMessage(error: unknown): string {
  if (error instanceof AppError) return error.message
  return 'An unexpected error occurred. Please try again.'
}

/**
 * Type guard for AppError and its subclasses.
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError
}
