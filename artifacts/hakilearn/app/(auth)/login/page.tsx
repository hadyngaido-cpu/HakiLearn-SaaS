import type { Metadata } from 'next'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Sign in' }

/**
 * Login page scaffold.
 *
 * Authentication is implemented in Build Pack 002.
 * This page establishes the route, layout, and accessible form structure.
 * Form submission is disabled until auth is wired.
 */
export default function LoginPage() {
  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground">
          Enter your credentials to access HakiLearn.
        </p>
      </div>

      {/* Build Pack 002: replace with server action + Supabase Auth */}
      <form className="space-y-5" aria-label="Sign in form" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@school.edu.gh"
            autoComplete="email"
            disabled
            aria-describedby="login-notice"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            disabled
            aria-describedby="login-notice"
          />
        </div>

        <Button type="submit" className="w-full" disabled>
          Sign in
        </Button>

        <p
          id="login-notice"
          className="text-xs text-center text-muted-foreground"
          role="note"
        >
          Authentication is implemented in Build Pack 002.
        </p>
      </form>
    </div>
  )
}
