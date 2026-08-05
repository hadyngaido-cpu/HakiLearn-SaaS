/**
 * Environment variable validation.
 *
 * Import this module only in server-side code (Server Components, Route
 * Handlers, domain services). Do NOT import it in 'use client' files —
 * server-only environment variables will be undefined in the browser bundle.
 *
 * For client-side Supabase access, read NEXT_PUBLIC_* vars directly from
 * process.env in lib/supabase/browser.ts.
 */
import { z } from 'zod'

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY must not be empty'),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
})

function validateEnv() {
  const result = envSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NODE_ENV: process.env.NODE_ENV,
  })

  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors
    const message =
      '❌ Invalid environment variables:\n' +
      JSON.stringify(fieldErrors, null, 2) +
      '\n\nCheck .env.example for the required variables.'

    if (process.env.NODE_ENV === 'production') {
      throw new Error(message)
    }

    // In development/test: warn but return a safe fallback so the process
    // can still start and surface the error in the UI.
    // eslint-disable-next-line no-console
    console.warn(message)
  }

  // Return validated data or a safe fallback
  return (
    result.data ?? {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY:
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
      NODE_ENV: (process.env.NODE_ENV ?? 'development') as
        | 'development'
        | 'test'
        | 'production',
    }
  )
}

export const env = validateEnv()
export type Env = typeof env
