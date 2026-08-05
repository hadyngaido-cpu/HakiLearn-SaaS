import { describe, it, expect } from 'vitest'
import {
  AppError,
  AuthenticationError,
  AuthorizationError,
  TenantIsolationError,
  NotFoundError,
  ValidationError,
  ConflictError,
  InsufficientEvidenceError,
  toAppError,
  getUserMessage,
  isAppError,
} from '@/lib/errors'

describe('AppError', () => {
  it('carries code, statusCode, and message', () => {
    const err = new AppError('Something failed', 'TEST_ERROR', 422)
    expect(err.message).toBe('Something failed')
    expect(err.code).toBe('TEST_ERROR')
    expect(err.statusCode).toBe(422)
    expect(err.name).toBe('AppError')
  })

  it('is an instance of Error', () => {
    expect(new AppError('msg', 'CODE')).toBeInstanceOf(Error)
  })

  it('defaults statusCode to 500', () => {
    expect(new AppError('msg', 'CODE').statusCode).toBe(500)
  })

  it('stores optional context', () => {
    const err = new AppError('msg', 'CODE', 400, { field: 'email' })
    expect(err.context).toEqual({ field: 'email' })
  })
})

describe('AuthenticationError', () => {
  it('has statusCode 401 and code AUTHENTICATION_ERROR', () => {
    const err = new AuthenticationError()
    expect(err.statusCode).toBe(401)
    expect(err.code).toBe('AUTHENTICATION_ERROR')
  })
})

describe('AuthorizationError', () => {
  it('has statusCode 403 and code AUTHORIZATION_ERROR', () => {
    const err = new AuthorizationError()
    expect(err.statusCode).toBe(403)
    expect(err.code).toBe('AUTHORIZATION_ERROR')
  })
})

describe('TenantIsolationError', () => {
  it('has statusCode 403 and code TENANT_ISOLATION_VIOLATION', () => {
    const err = new TenantIsolationError()
    expect(err.statusCode).toBe(403)
    expect(err.code).toBe('TENANT_ISOLATION_VIOLATION')
  })
})

describe('NotFoundError', () => {
  it('embeds the resource name in the message', () => {
    const err = new NotFoundError('Learner')
    expect(err.message).toBe('Learner not found.')
    expect(err.statusCode).toBe(404)
    expect(err.code).toBe('NOT_FOUND')
  })
})

describe('ValidationError', () => {
  it('has statusCode 400 and accepts context', () => {
    const err = new ValidationError('Invalid email', { field: 'email' })
    expect(err.statusCode).toBe(400)
    expect(err.code).toBe('VALIDATION_ERROR')
    expect(err.context).toEqual({ field: 'email' })
  })
})

describe('ConflictError', () => {
  it('has statusCode 409', () => {
    expect(new ConflictError('Already exists').statusCode).toBe(409)
  })
})

describe('InsufficientEvidenceError', () => {
  it('has statusCode 422 and code INSUFFICIENT_EVIDENCE', () => {
    const err = new InsufficientEvidenceError()
    expect(err.statusCode).toBe(422)
    expect(err.code).toBe('INSUFFICIENT_EVIDENCE')
  })
})

describe('toAppError', () => {
  it('returns AppError instances unchanged', () => {
    const err = new ValidationError('bad input')
    expect(toAppError(err)).toBe(err)
  })

  it('wraps a plain Error in AppError', () => {
    const wrapped = toAppError(new Error('network failure'))
    expect(wrapped).toBeInstanceOf(AppError)
    expect(wrapped.message).toBe('network failure')
    expect(wrapped.code).toBe('INTERNAL_ERROR')
  })

  it('wraps unknown values (string, null, object)', () => {
    const fromString = toAppError('oops')
    expect(fromString).toBeInstanceOf(AppError)
    expect(fromString.message).toBe('An unexpected error occurred.')

    const fromNull = toAppError(null)
    expect(fromNull).toBeInstanceOf(AppError)
  })
})

describe('getUserMessage', () => {
  it('returns AppError.message directly', () => {
    const err = new AuthorizationError('You cannot do that.')
    expect(getUserMessage(err)).toBe('You cannot do that.')
  })

  it('returns a generic message for unknown errors', () => {
    expect(getUserMessage(new Error('raw internal detail'))).toBe(
      'An unexpected error occurred. Please try again.'
    )
    expect(getUserMessage('string error')).toBe(
      'An unexpected error occurred. Please try again.'
    )
  })
})

describe('isAppError', () => {
  it('returns true for AppError and subclasses', () => {
    expect(isAppError(new AppError('', 'X'))).toBe(true)
    expect(isAppError(new TenantIsolationError())).toBe(true)
  })

  it('returns false for plain errors and non-errors', () => {
    expect(isAppError(new Error('plain'))).toBe(false)
    expect(isAppError(null)).toBe(false)
    expect(isAppError('string')).toBe(false)
  })
})
