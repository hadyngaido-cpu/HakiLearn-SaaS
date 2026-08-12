/**
 * I — Per-route role guards on individual dashboard pages
 *
 * Each role dashboard (admin, teacher, learner) now enforces that only the
 * correct role(s) can render the page. Anyone else is bounced back to
 * /dashboard, which in turn redirects them to the right home or /login.
 *
 * Tests cover:
 *   - Correct role: page renders (redirect is NOT called)
 *   - Wrong role: redirect('/dashboard') is called
 *   - Null role (unauthenticated): redirect('/dashboard') is called
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}))

vi.mock('@/lib/auth/get-user-role', () => ({
  getUserRole: vi.fn(),
}))

// The admin dashboard also fetches stat counts after its role guard passes.
// Stub the server Supabase client so rendering outside a request scope
// (no cookies()) doesn't throw — guard behaviour is what's under test.
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: async () => ({ count: 0 }),
    }),
  })),
}))

import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'
import AdminDashboard from '@/app/(protected)/dashboard/admin/page'
import TeacherDashboard from '@/app/(protected)/dashboard/teacher/page'
import LearnerDashboard from '@/app/(protected)/dashboard/learner/page'

const mockRedirect = vi.mocked(redirect)
const mockGetUserRole = vi.mocked(getUserRole)

// ─── I1. Admin dashboard ───────────────────────────────────────────────────────

describe('I1 — /dashboard/admin role guard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('platform_admin can access the admin dashboard (no redirect)', async () => {
    mockGetUserRole.mockResolvedValue('platform_admin')
    await AdminDashboard()
    expect(mockRedirect).not.toHaveBeenCalled()
  })

  it('school_admin can access the admin dashboard (no redirect)', async () => {
    mockGetUserRole.mockResolvedValue('school_admin')
    await AdminDashboard()
    expect(mockRedirect).not.toHaveBeenCalled()
  })

  it('teacher is redirected away from /dashboard/admin', async () => {
    mockGetUserRole.mockResolvedValue('teacher')
    await AdminDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('learner is redirected away from /dashboard/admin', async () => {
    mockGetUserRole.mockResolvedValue('learner')
    await AdminDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('unauthenticated user (null role) is redirected away from /dashboard/admin', async () => {
    mockGetUserRole.mockResolvedValue(null)
    await AdminDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })
})

// ─── I2. Teacher dashboard ────────────────────────────────────────────────────

describe('I2 — /dashboard/teacher role guard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('teacher can access the teacher dashboard (no redirect)', async () => {
    mockGetUserRole.mockResolvedValue('teacher')
    await TeacherDashboard()
    expect(mockRedirect).not.toHaveBeenCalled()
  })

  it('platform_admin is redirected away from /dashboard/teacher', async () => {
    mockGetUserRole.mockResolvedValue('platform_admin')
    await TeacherDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('school_admin is redirected away from /dashboard/teacher', async () => {
    mockGetUserRole.mockResolvedValue('school_admin')
    await TeacherDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('learner is redirected away from /dashboard/teacher', async () => {
    mockGetUserRole.mockResolvedValue('learner')
    await TeacherDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('unauthenticated user (null role) is redirected away from /dashboard/teacher', async () => {
    mockGetUserRole.mockResolvedValue(null)
    await TeacherDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })
})

// ─── I3. Learner dashboard ────────────────────────────────────────────────────

describe('I3 — /dashboard/learner role guard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('learner can access the learner dashboard (no redirect)', async () => {
    mockGetUserRole.mockResolvedValue('learner')
    await LearnerDashboard()
    expect(mockRedirect).not.toHaveBeenCalled()
  })

  it('platform_admin is redirected away from /dashboard/learner', async () => {
    mockGetUserRole.mockResolvedValue('platform_admin')
    await LearnerDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('school_admin is redirected away from /dashboard/learner', async () => {
    mockGetUserRole.mockResolvedValue('school_admin')
    await LearnerDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('teacher is redirected away from /dashboard/learner', async () => {
    mockGetUserRole.mockResolvedValue('teacher')
    await LearnerDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })

  it('unauthenticated user (null role) is redirected away from /dashboard/learner', async () => {
    mockGetUserRole.mockResolvedValue(null)
    await LearnerDashboard()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard')
  })
})
