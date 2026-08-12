/**
 * H — getUserRole
 *
 * getUserRole reads the active role assignment from Supabase and returns
 * the role key, or null when the user is unauthenticated / has no role.
 *
 * @/lib/supabase/server is mocked so no real Supabase connection is needed.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/get-user-role'

const mockCreateClient = vi.mocked(createClient)

// ─── Helper ───────────────────────────────────────────────────────────────────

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
  mockCreateClient.mockResolvedValue(mockClient as any)
}

const FAKE_USER = { id: 'user-abc', email: 'test@example.com' }

// ─── H — getUserRole ──────────────────────────────────────────────────────────

describe('H — getUserRole', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null when there is no authenticated user', async () => {
    setupSupabaseMock(null)
    const role = await getUserRole()
    expect(role).toBeNull()
  })

  it('returns null when user has no active role assignment', async () => {
    setupSupabaseMock(FAKE_USER, undefined)
    const role = await getUserRole()
    expect(role).toBeNull()
  })

  it.each(['platform_admin', 'school_admin', 'teacher', 'learner'] as const)(
    'returns "%s" when the active assignment has that role key',
    async (roleKey) => {
      setupSupabaseMock(FAKE_USER, roleKey)
      const role = await getUserRole()
      expect(role).toBe(roleKey)
    }
  )

  it('skips the DB query entirely when there is no user', async () => {
    setupSupabaseMock(null)
    await getUserRole()
    // createClient is called but from() should never be reached
    const client = await mockCreateClient.mock.results[0]?.value
    expect(client?.from).not.toHaveBeenCalled()
  })
})
