import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { isFeatureEnabled, getAllFlags, type FeatureFlag } from '@/lib/feature-flags'

/**
 * Helpers to safely set / restore environment variables in tests.
 * We mutate process.env — vitest isolates modules per test file by default
 * with `isolate: true`, so this is safe.
 */
function setEnvFlag(flag: FeatureFlag, value: 'true' | 'false' | undefined) {
  const key = `NEXT_PUBLIC_FLAG_${flag}`
  if (value === undefined) {
    delete process.env[key]
  } else {
    process.env[key] = value
  }
}

const ALL_FLAGS: FeatureFlag[] = [
  'SCREENING_ENABLED',
  'GAMIFICATION_ENABLED',
  'AI_DRAFTING_ENABLED',
  'OFFLINE_SYNC_ENABLED',
  'PARENT_REPORTS_ENABLED',
  'PROFESSIONAL_LEARNING_ENABLED',
]

describe('isFeatureEnabled', () => {
  beforeEach(() => {
    // Ensure no env flags bleed in from the test environment
    ALL_FLAGS.forEach((f) => setEnvFlag(f, undefined))
  })

  afterEach(() => {
    ALL_FLAGS.forEach((f) => setEnvFlag(f, undefined))
  })

  it('returns false by default for all flags', () => {
    ALL_FLAGS.forEach((flag) => {
      expect(isFeatureEnabled(flag)).toBe(false)
    })
  })

  it('returns true when the env var is set to "true"', () => {
    setEnvFlag('SCREENING_ENABLED', 'true')
    expect(isFeatureEnabled('SCREENING_ENABLED')).toBe(true)
  })

  it('returns false when the env var is set to "false"', () => {
    setEnvFlag('GAMIFICATION_ENABLED', 'false')
    expect(isFeatureEnabled('GAMIFICATION_ENABLED')).toBe(false)
  })

  it('does not leak flag state between calls', () => {
    setEnvFlag('AI_DRAFTING_ENABLED', 'true')
    expect(isFeatureEnabled('AI_DRAFTING_ENABLED')).toBe(true)
    setEnvFlag('AI_DRAFTING_ENABLED', undefined)
    expect(isFeatureEnabled('AI_DRAFTING_ENABLED')).toBe(false)
  })
})

describe('getAllFlags', () => {
  beforeEach(() => {
    ALL_FLAGS.forEach((f) => setEnvFlag(f, undefined))
  })

  afterEach(() => {
    ALL_FLAGS.forEach((f) => setEnvFlag(f, undefined))
  })

  it('returns an object with all known flag keys', () => {
    const flags = getAllFlags()
    ALL_FLAGS.forEach((flag) => {
      expect(Object.prototype.hasOwnProperty.call(flags, flag)).toBe(true)
    })
  })

  it('all flags default to false when no env vars are set', () => {
    const flags = getAllFlags()
    Object.values(flags).forEach((value) => {
      expect(value).toBe(false)
    })
  })

  it('reflects env overrides', () => {
    setEnvFlag('OFFLINE_SYNC_ENABLED', 'true')
    const flags = getAllFlags()
    expect(flags.OFFLINE_SYNC_ENABLED).toBe(true)
    expect(flags.SCREENING_ENABLED).toBe(false)
  })
})
