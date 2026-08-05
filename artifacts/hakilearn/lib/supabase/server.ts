/**
 * Supabase server client — BP-001 foundation.
 *
 * Uses @supabase/supabase-js directly (not @supabase/ssr).
 * Creates a plain anonymous client for server-side use.
 *
 * SCOPE BOUNDARY:
 *   Cookie forwarding, session resolution, and token refresh are
 *   NOT implemented here. They are added in Build Pack 002 when the
 *   auth middleware is in place.
 *
 * SECURITY:
 *   - This file must remain server-only. Never import it in 'use client' code.
 *   - The service-role key must NEVER appear anywhere in this project.
 *   - This client uses the public anon key only. RLS enforces all access.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Return a server-side Supabase client using the public anon key.
 * No session, cookie, or token handling — added in Build Pack 002.
 */
export function getSupabaseServerClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
        'Check .env.example for required variables.'
    )
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
