'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { inviteUser } from '@/lib/actions/invite-user'
import type { RoleKey } from '@/lib/database/types'

type School = { id: string; name: string }

interface InviteFormProps {
  callerRole: 'platform_admin' | 'school_admin'
  /** Schools the caller may assign users to. */
  schools: School[]
  /** Pre-selected school (for school_admin who only manages one school). */
  defaultSchoolId?: string
}

const ROLE_LABELS: Record<RoleKey, string> = {
  platform_admin: 'Platform admin',
  school_admin: 'School admin',
  teacher: 'Teacher',
  learner: 'Learner',
}

const SCHOOL_ROLES: RoleKey[] = ['teacher', 'learner']
const ALL_ROLES: RoleKey[] = ['platform_admin', 'school_admin', 'teacher', 'learner']

/** Roles that require a school to be selected. */
const SCHOOL_REQUIRED_ROLES: RoleKey[] = ['school_admin', 'teacher', 'learner']

export function InviteForm({ callerRole, schools, defaultSchoolId }: InviteFormProps) {
  const availableRoles = callerRole === 'platform_admin' ? ALL_ROLES : SCHOOL_ROLES

  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<RoleKey>(availableRoles[0]!)
  const [schoolId, setSchoolId] = useState(defaultSchoolId ?? '')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [result, setResult] = useState<{ success?: true; error?: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const schoolRequired = SCHOOL_REQUIRED_ROLES.includes(role)

  function validate(): string | null {
    if (!email.trim()) return 'Email is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return 'Enter a valid email address.'
    if (!fullName.trim()) return 'Full name is required.'
    if (schoolRequired && !schoolId) return 'School is required for this role.'
    if (!schoolRequired && schoolId)
      return 'Platform admins must not be assigned to a school.'
    return null
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setResult(null)

    const err = validate()
    if (err) {
      setValidationError(err)
      return
    }
    setValidationError(null)

    startTransition(async () => {
      const res = await inviteUser({
        email: email.trim(),
        fullName: fullName.trim(),
        role,
        schoolId: schoolRequired ? schoolId : undefined,
      })
      // Normalise: the action returns `{ success: boolean }` but our state uses `{ success?: true }`
      const normalised: { success?: true; error?: string } = res.error
        ? { error: res.error }
        : { success: true }
      setResult(normalised)
      if (res.success) {
        setEmail('')
        setFullName('')
        setRole(availableRoles[0]!)
        setSchoolId(defaultSchoolId ?? '')
      }
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 max-w-lg rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
      noValidate
    >
      <h2 className="text-lg font-semibold text-gray-900">Invite a user</h2>
      <p className="mt-1 text-sm text-gray-500">
        They'll receive an email with a link to set their password.
      </p>

      <div className="mt-6 flex flex-col gap-5">
        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            type="email"
            autoComplete="off"
            placeholder="name@school.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isPending}
            required
          />
        </div>

        {/* Full name */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-name">Full name</Label>
          <Input
            id="invite-name"
            type="text"
            autoComplete="off"
            placeholder="Jane Doe"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={isPending}
            required
          />
        </div>

        {/* Role */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-role">Role</Label>
          <select
            id="invite-role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as RoleKey)
              // Clear school when switching to platform_admin
              if (e.target.value === 'platform_admin') setSchoolId('')
            }}
            disabled={isPending}
            className="flex h-12 w-full rounded-md border border-input bg-background px-4 py-3 text-base
              ring-offset-background focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-ring focus-visible:ring-offset-2
              disabled:cursor-not-allowed disabled:opacity-50"
          >
            {availableRoles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        {/* School — only shown when the selected role requires one */}
        {schoolRequired && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-school">School</Label>
            {/* School admins manage exactly one school → read-only display */}
            {callerRole === 'school_admin' ? (
              <Input
                id="invite-school"
                type="text"
                value={schools.find((s) => s.id === schoolId)?.name ?? ''}
                disabled
              />
            ) : (
              <select
                id="invite-school"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                disabled={isPending}
                className="flex h-12 w-full rounded-md border border-input bg-background px-4 py-3 text-base
                  ring-offset-background focus-visible:outline-none focus-visible:ring-2
                  focus-visible:ring-ring focus-visible:ring-offset-2
                  disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Select a school…</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Validation error */}
      {validationError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {validationError}
        </p>
      )}

      {/* Server response */}
      {result?.error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {result.error}
        </p>
      )}
      {result?.success && (
        <p role="status" className="mt-4 text-sm text-green-700">
          Invite sent! The user will receive an email shortly.
        </p>
      )}

      <Button type="submit" className="mt-6 w-full" disabled={isPending}>
        {isPending ? 'Sending invite…' : 'Send invite'}
      </Button>
    </form>
  )
}
