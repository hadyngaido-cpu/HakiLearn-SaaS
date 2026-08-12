/**
 * J — inviteUser server action authorization
 *
 * Verifies that the action enforces caller identity, role scope, and
 * org/school tenancy boundaries server-side — never trusting client-supplied
 * values.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

// ─── Module mocks ──────────────────────────────────────────────────────────────

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(),
}))

import { createClient as createServerClient } from '@/lib/supabase/server'
import { createClient as createSupabaseJs } from '@supabase/supabase-js'
import { inviteUser } from '@/lib/actions/invite-user'

const mockCreateServerClient = vi.mocked(createServerClient)
const mockCreateSupabaseJs = vi.mocked(createSupabaseJs)

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Creates a chainable Supabase query builder that resolves to { data, error }. */
function makeQueryChain(data: unknown) {
  const chain: Record<string, unknown> = {}
  for (const method of ['select', 'eq', 'is', 'order', 'limit', 'single']) {
    chain[method] = vi.fn().mockReturnValue(chain)
  }
  // Make the chain itself awaitable
  chain['then'] = (
    onFulfilled: (v: unknown) => unknown,
    onRejected?: (e: unknown) => unknown
  ) => Promise.resolve({ data, error: null }).then(onFulfilled, onRejected)
  return chain
}

type FakeRoleAssignment = {
  roles: { key: string }
  organization_id: string
  school_id: string | null
}

function makeSupabaseClient(
  userId: string | null,
  assignments: FakeRoleAssignment[] | null
) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: userId ? { id: userId } : null },
        error: null,
      }),
    },
    from: vi.fn().mockReturnValue(makeQueryChain(assignments)),
  }
}

function makeAdminClient(inviteError: string | null = null) {
  return {
    auth: {
      admin: {
        inviteUserByEmail: vi
          .fn()
          .mockResolvedValue({ error: inviteError ? { message: inviteError } : null }),
      },
    },
  }
}

// ─── J1. Authentication ────────────────────────────────────────────────────────

describe('J1 — inviteUser authentication', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns Unauthenticated when no session exists', async () => {
    mockCreateServerClient.mockResolvedValue(makeSupabaseClient(null, null) as never)
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'teacher', schoolId: 's1' })
    expect(result).toEqual({ error: 'Unauthenticated' })
  })
})

// ─── J2. Authorization ─────────────────────────────────────────────────────────

describe('J2 — inviteUser authorization', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns Unauthorized when caller has no admin role', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'teacher' }, organization_id: 'org-1', school_id: 's1' },
      ]) as never
    )
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'teacher', schoolId: 's1' })
    expect(result).toEqual({ error: 'Unauthorized' })
  })

  it('returns Unauthorized when school_admin tries to invite into a different school', async () => {
    // Caller is school_admin for school-1, but payload targets school-2
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'school_admin' }, organization_id: 'org-1', school_id: 'school-1' },
      ]) as never
    )
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'teacher', schoolId: 'school-2' })
    expect(result).toEqual({ error: 'Unauthorized' })
  })

  it('blocks school_admin from inviting with an elevated role (platform_admin)', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'school_admin' }, organization_id: 'org-1', school_id: 'school-1' },
      ]) as never
    )
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'platform_admin', schoolId: 'school-1' })
    expect(result).toEqual({ error: 'School admins may only invite teachers and learners' })
  })

  it('blocks school_admin from inviting with an elevated role (school_admin)', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'school_admin' }, organization_id: 'org-1', school_id: 'school-1' },
      ]) as never
    )
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'school_admin', schoolId: 'school-1' })
    expect(result).toEqual({ error: 'School admins may only invite teachers and learners' })
  })
})

// ─── J3. Payload validation ────────────────────────────────────────────────────

describe('J3 — inviteUser payload validation', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires schoolId when role is teacher', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'platform_admin' }, organization_id: 'org-1', school_id: null },
      ]) as never
    )
    // No schoolId provided
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'teacher' })
    expect(result).toEqual({ error: 'school_id is required for this role' })
  })

  it('requires schoolId when role is learner', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'platform_admin' }, organization_id: 'org-1', school_id: null },
      ]) as never
    )
    const result = await inviteUser({ email: 'x@x.com', fullName: 'X', role: 'learner' })
    expect(result).toEqual({ error: 'school_id is required for this role' })
  })
})

// ─── J4. Successful invite ─────────────────────────────────────────────────────

describe('J4 — inviteUser success', () => {
  beforeEach(() => vi.clearAllMocks())

  it('school_admin can invite a teacher to their authorized school', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u1', [
        { roles: { key: 'school_admin' }, organization_id: 'org-1', school_id: 'school-1' },
      ]) as never
    )
    mockCreateSupabaseJs.mockReturnValue(makeAdminClient(null) as never)

    const result = await inviteUser({ email: 'teacher@school.org', fullName: 'Jane', role: 'teacher', schoolId: 'school-1' })
    expect(result).toEqual({ success: true })
  })

  it('platform_admin can invite a teacher (org derived from their assignment)', async () => {
    mockCreateServerClient.mockResolvedValue(
      makeSupabaseClient('u2', [
        { roles: { key: 'platform_admin' }, organization_id: 'org-1', school_id: null },
      ]) as never
    )
    mockCreateSupabaseJs.mockReturnValue(makeAdminClient(null) as never)

    const result = await inviteUser({ email: 'teacher@school.org', fullName: 'Bob', role: 'teacher', schoolId: 'school-1' })
    expect(result).toEqual({ success: true })
  })
})
