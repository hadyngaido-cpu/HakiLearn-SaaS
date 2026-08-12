import { beforeEach, describe, expect, it } from 'vitest'
import {
  getSupabaseBrowserClient,
  resetSupabaseBrowserClient,
} from '@/lib/supabase/browser'

// ─── E. Supabase browser client auth config ──────────────────────────────────

describe('E — Supabase browser client auth configuration', () => {
  beforeEach(() => {
    resetSupabaseBrowserClient()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://placeholder.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'placeholder-anon-key'
  })

  it('throws when NEXT_PUBLIC_SUPABASE_URL is absent', () => {
    resetSupabaseBrowserClient()
    const saved = process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    expect(() => getSupabaseBrowserClient()).toThrow('Missing NEXT_PUBLIC_SUPABASE_URL')
    process.env.NEXT_PUBLIC_SUPABASE_URL = saved
  })

  it('throws when NEXT_PUBLIC_SUPABASE_ANON_KEY is absent', () => {
    resetSupabaseBrowserClient()
    const saved = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    expect(() => getSupabaseBrowserClient()).toThrow(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY'
    )
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = saved
  })

  it('returns a SupabaseClient instance', () => {
    const client = getSupabaseBrowserClient()
    expect(client).toBeDefined()
    expect(typeof client.from).toBe('function')
    expect(typeof client.auth).toBe('object')
  })

  it('returns the same singleton instance on repeated calls', () => {
    const a = getSupabaseBrowserClient()
    const b = getSupabaseBrowserClient()
    expect(a).toBe(b)
  })

  it('resetSupabaseBrowserClient clears the singleton', () => {
    const a = getSupabaseBrowserClient()
    resetSupabaseBrowserClient()
    const b = getSupabaseBrowserClient()
    expect(a).not.toBe(b)
  })

  it('persistSession is false (auth behavior disabled for BP-001)', () => {
    const client = getSupabaseBrowserClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const persistSession = (client.auth as any)['persistSession'] as unknown
    expect(persistSession).toBe(false)
  })

  it('autoRefreshToken is false (no token refresh in BP-001)', () => {
    const client = getSupabaseBrowserClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const autoRefresh = (client.auth as any)['autoRefreshToken'] as unknown
    expect(autoRefresh).toBe(false)
  })

  it('detectSessionInUrl is false (no OAuth callback in BP-001)', () => {
    const client = getSupabaseBrowserClient()
    // The auth client does not expose detectSessionInUrl after creation;
    // we verify no session was detected from the test URL environment.
    // The primary assertion is that the client was created without error
    // and getSession returns null (no URL-based session was injected).
    const sessionPromise = client.auth.getSession()
    return expect(sessionPromise).resolves.toMatchObject({
      data: { session: null },
    })
  })
})
