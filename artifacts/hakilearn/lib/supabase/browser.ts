'use client'

/**
 * Supabase browser client — BP-001 foundation.
 *
 * Uses @supabase/supabase-js directly (not @supabase/ssr).
 * The client is a singleton per browser tab — do not call createClient
 * inside a render cycle.
 *
 * AUTH BEHAVIOR — DISABLED FOR BP-001:
 *   persistSession, autoRefreshToken, and detectSessionInUrl are all false.
 *   Authentication behavior is explicitly introduced in Build Pack 003.
 *   Do not enable these flags, add token refresh, cookies, sessions, callback
 *   handling, or auth middleware until that pack.
 *
 * SECURITY:
 *   - This file is client-only ('use client'). Never import it in Server
 *     Components or Route Handlers — use lib/supabase/server.ts there.
 *   - The service-role key must NEVER appear anywhere in this project.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | null = null

/**
 * Return the singleton Supabase browser client.
 * Throws if the required public environment variables are absent.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (_client) return _client

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
        'Check .env.example for required variables.'
    )
  }

  _client = createClient(url, key, {
    auth: {
      // Auth behavior is disabled for BP-001.
      // Enabled explicitly in Build Pack 003.
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  return _client
}

/**
 * Reset the client singleton.
 * Used in tests and after sign-out to ensure a clean state.
 */
export function resetSupabaseBrowserClient(): void {
  _client = null
}
