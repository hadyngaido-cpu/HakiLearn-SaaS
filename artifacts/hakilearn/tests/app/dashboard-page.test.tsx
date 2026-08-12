/**
 * G — /dashboard dispatcher page (DashboardPage)
 *
 * DashboardPage reads the current user's role and redirects to the matching
 * role home. Tests verify every branch of that decision tree.
 *
 * Both next/navigation and @/lib/auth/get-user-role are mocked so no real
 * Supabase or Next.js runtime is needed.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}))

vi.mock('@/lib/auth/get-user-role', () => ({
  getUserRole: vi.fn(),
}))

import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'
import DashboardPage from '@/app/(protected)/dashboard/page'

const mockRedirect = vi.mocked(redirect)
const mockGetUserRole = vi.mocked(getUserRole)

// ─── G — Dashboard dispatcher routing ────────────────────────────────────────

describe('G — /dashboard dispatcher routes by role', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('platform_admin → /dashboard/admin', async () => {
    mockGetUserRole.mockResolvedValue('platform_admin')
    await DashboardPage()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard/admin')
  })

  it('school_admin → /dashboard/admin', async () => {
    mockGetUserRole.mockResolvedValue('school_admin')
    await DashboardPage()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard/admin')
  })

  it('teacher → /dashboard/teacher', async () => {
    mockGetUserRole.mockResolvedValue('teacher')
    await DashboardPage()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard/teacher')
  })

  it('learner → /dashboard/learner', async () => {
    mockGetUserRole.mockResolvedValue('learner')
    await DashboardPage()
    expect(mockRedirect).toHaveBeenCalledWith('/dashboard/learner')
  })

  it('null role (unauthenticated) → /login', async () => {
    mockGetUserRole.mockResolvedValue(null)
    await DashboardPage()
    expect(mockRedirect).toHaveBeenCalledWith('/login')
  })

  it('calls redirect exactly once per render', async () => {
    mockGetUserRole.mockResolvedValue('learner')
    await DashboardPage()
    expect(mockRedirect).toHaveBeenCalledTimes(1)
  })
})
