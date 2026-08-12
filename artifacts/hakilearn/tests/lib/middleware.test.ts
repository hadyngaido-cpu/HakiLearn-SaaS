/**
 * F — Middleware role-aware routing (updateSession)
 *
 * Tests the three routing decisions made in middleware.ts:
 *   1. Signed-out user on a protected route → redirect to /login
 *   2. Signed-in user on /login → redirect to their role home
 *   3. Any other request → pass through (NextResponse.next)
 *
 * @supabase/ssr is fully mocked so no real network calls are made.
 *
 * Uses the node environment because Next.js 15's NextResponse.next() performs
 * an `instanceof Headers` check that conflicts with jsdom's Headers polyfill.
 *
 * @vitest-environment node
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(),
}))

import { createServerClient } from '@supabase/ssr'
import { updateSession } from '@/lib/supabase/middleware'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FAKE_USER = { id: 'user-123', email: 'user@example.com' }

/** Build a mock Supabase client returned by createServerClient. */
function setupSupabaseMock(user: object | null, roleKey?: string) {
  const mockClient = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: roleKey ? { roles: { key: roleKey } } : null,
      }),
    }),
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  vi.mocked(createServerClient).mockReturnValue(mockClient as any)
}

/** Create a NextRequest for a given path. */
function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(path, 'http://localhost'))
}

/** Extract the pathname from a redirect response's Location header. */
function redirectPath(response: Response): string {
  const location = response.headers.get('location') ?? ''
  return new URL(location).pathname
}

// ─── F1. Signed-out users on protected routes ─────────────────────────────────

describe('F1 — signed-out user on protected route', () => {
  beforeEach(() => {
    setupSupabaseMock(null) // no user
  })

  it.each([
    '/dashboard',
    '/dashboard/admin',
    '/dashboard/teacher',
    '/dashboard/learner',
    '/protected-shell',
  ])('redirects %s → /login', async (path) => {
    const req = makeRequest(path)
    const res = await updateSession(req)
    expect(res.status).toBe(307)
    expect(redirectPath(res)).toBe('/login')
  })

  it('does NOT redirect / (public home) to /login', async () => {
    const req = makeRequest('/')
    const res = await updateSession(req)
    // The public home is not a protected route; middleware should pass through
    expect(res.status).not.toBe(307)
  })

  it('does NOT redirect /login itself when signed out', async () => {
    const req = makeRequest('/login')
    const res = await updateSession(req)
    expect(res.status).not.toBe(307)
  })
})

// ─── F2. Signed-in user on /login is redirected to role home ─────────────────

describe('F2 — signed-in user hitting /login', () => {
  it('platform_admin → /dashboard/admin', async () => {
    setupSupabaseMock(FAKE_USER, 'platform_admin')
    const res = await updateSession(makeRequest('/login'))
    expect(res.status).toBe(307)
    expect(redirectPath(res)).toBe('/dashboard/admin')
  })

  it('school_admin → /dashboard/admin', async () => {
    setupSupabaseMock(FAKE_USER, 'school_admin')
    const res = await updateSession(makeRequest('/login'))
    expect(res.status).toBe(307)
    expect(redirectPath(res)).toBe('/dashboard/admin')
  })

  it('teacher → /dashboard/teacher', async () => {
    setupSupabaseMock(FAKE_USER, 'teacher')
    const res = await updateSession(makeRequest('/login'))
    expect(res.status).toBe(307)
    expect(redirectPath(res)).toBe('/dashboard/teacher')
  })

  it('learner → /dashboard/learner', async () => {
    setupSupabaseMock(FAKE_USER, 'learner')
    const res = await updateSession(makeRequest('/login'))
    expect(res.status).toBe(307)
    expect(redirectPath(res)).toBe('/dashboard/learner')
  })

  it('user with no assigned role → /dashboard (dispatcher handles /login fallback)', async () => {
    setupSupabaseMock(FAKE_USER, undefined) // no role
    const res = await updateSession(makeRequest('/login'))
    expect(res.status).toBe(307)
    expect(redirectPath(res)).toBe('/dashboard')
  })
})

// ─── F3. Signed-in user on non-auth routes passes through ────────────────────

describe('F3 — signed-in user on non-/login route passes through', () => {
  beforeEach(() => {
    setupSupabaseMock(FAKE_USER, 'learner')
  })

  it('does not redirect /dashboard when signed in', async () => {
    const res = await updateSession(makeRequest('/dashboard'))
    expect(res.status).not.toBe(307)
  })

  it('does not redirect /dashboard/learner when signed in as learner', async () => {
    const res = await updateSession(makeRequest('/dashboard/learner'))
    expect(res.status).not.toBe(307)
  })
})
