import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getAllFlags, isFeatureEnabled, type FeatureFlag } from '@/lib/feature-flags'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FLAG_ENV_MAP: Record<FeatureFlag, string> = {
  offlineMode: 'NEXT_PUBLIC_FEATURE_OFFLINE_MODE',
  aiRecommendations: 'NEXT_PUBLIC_FEATURE_AI_RECOMMENDATIONS',
  analytics: 'NEXT_PUBLIC_FEATURE_ANALYTICS',
  gamification: 'NEXT_PUBLIC_FEATURE_GAMIFICATION',
  disciplinaryLiteracy: 'NEXT_PUBLIC_FEATURE_DISCIPLINARY_LITERACY',
  contentStudio: 'NEXT_PUBLIC_FEATURE_CONTENT_STUDIO',
}

const ALL_FLAGS = Object.keys(FLAG_ENV_MAP) as FeatureFlag[]
const ALL_ENV_KEYS = Object.values(FLAG_ENV_MAP)

function clearAllFlags() {
  ALL_ENV_KEYS.forEach((key) => {
    delete process.env[key]
  })
}

function setFlag(flag: FeatureFlag, value: string) {
  process.env[FLAG_ENV_MAP[flag]] = value
}

// ─── A. All flags default to false ────────────────────────────────────────────

describe('A — default values', () => {
  beforeEach(clearAllFlags)
  afterEach(clearAllFlags)

  it('every approved flag defaults to false when no env var is set', () => {
    ALL_FLAGS.forEach((flag) => {
      expect(isFeatureEnabled(flag)).toBe(false)
    })
  })

  it('getAllFlags returns all six flags set to false by default', () => {
    const flags = getAllFlags()
    expect(Object.keys(flags)).toHaveLength(6)
    Object.values(flags).forEach((value) => {
      expect(value).toBe(false)
    })
  })
})

// ─── B. Each approved flag can be enabled independently ───────────────────────

describe('B — independent enablement', () => {
  beforeEach(clearAllFlags)
  afterEach(clearAllFlags)

  it.each(ALL_FLAGS)('flag "%s" can be enabled independently', (flag) => {
    setFlag(flag, 'true')

    // The target flag is true
    expect(isFeatureEnabled(flag)).toBe(true)

    // All other flags remain false
    ALL_FLAGS.filter((f) => f !== flag).forEach((other) => {
      expect(isFeatureEnabled(other)).toBe(false)
    })
  })

  it('getAllFlags reflects exactly the flags that are enabled', () => {
    setFlag('analytics', 'true')
    setFlag('gamification', 'true')

    const flags = getAllFlags()
    expect(flags.analytics).toBe(true)
    expect(flags.gamification).toBe(true)
    expect(flags.offlineMode).toBe(false)
    expect(flags.aiRecommendations).toBe(false)
    expect(flags.disciplinaryLiteracy).toBe(false)
    expect(flags.contentStudio).toBe(false)
  })
})

// ─── C. Invalid values resolve safely to false ────────────────────────────────

describe('C — invalid values', () => {
  beforeEach(clearAllFlags)
  afterEach(clearAllFlags)

  it.each([
    ['1', 'offlineMode'],
    ['yes', 'aiRecommendations'],
    ['TRUE', 'analytics'], // case-sensitive: only lowercase "true" passes
    ['True', 'gamification'],
    ['on', 'disciplinaryLiteracy'],
    ['enabled', 'contentStudio'],
    ['', 'offlineMode'],
    ['false', 'aiRecommendations'],
    ['0', 'analytics'],
  ] as [string, FeatureFlag][])(
    'value "%s" for flag "%s" resolves to false',
    (value, flag) => {
      setFlag(flag, value)
      expect(isFeatureEnabled(flag)).toBe(false)
    }
  )

  it('only the exact string "true" (lowercase) enables a flag', () => {
    setFlag('offlineMode', 'true')
    expect(isFeatureEnabled('offlineMode')).toBe(true)
  })
})

// ─── D. Unknown NEXT_PUBLIC_FEATURE_* variables are ignored ──────────────────

describe('D — unknown variables are ignored', () => {
  beforeEach(clearAllFlags)
  afterEach(() => {
    clearAllFlags()
    delete process.env['NEXT_PUBLIC_FEATURE_UNKNOWN_FLAG']
    delete process.env['NEXT_PUBLIC_FEATURE_SUPER_SECRET']
    delete process.env['NEXT_PUBLIC_FLAG_SCREENING_ENABLED']
    delete process.env['NEXT_PUBLIC_FLAG_GAMIFICATION_ENABLED']
  })

  it('an unknown NEXT_PUBLIC_FEATURE_* env var does not appear in getAllFlags', () => {
    process.env['NEXT_PUBLIC_FEATURE_UNKNOWN_FLAG'] = 'true'

    const flags = getAllFlags()
    expect(Object.keys(flags)).not.toContain('unknownFlag')
    expect(Object.keys(flags)).not.toContain('UNKNOWN_FLAG')
    expect(Object.keys(flags)).toHaveLength(6)
  })

  it('old-style NEXT_PUBLIC_FLAG_* variables are not picked up', () => {
    process.env['NEXT_PUBLIC_FLAG_SCREENING_ENABLED'] = 'true'
    process.env['NEXT_PUBLIC_FLAG_GAMIFICATION_ENABLED'] = 'true'

    const flags = getAllFlags()
    expect(Object.keys(flags)).toHaveLength(6)
    // gamification is a real flag but it reads NEXT_PUBLIC_FEATURE_GAMIFICATION, not the old key
    expect(flags.gamification).toBe(false)
  })

  it('getAllFlags always returns exactly the six approved flags', () => {
    process.env['NEXT_PUBLIC_FEATURE_SUPER_SECRET'] = 'true'
    const flags = getAllFlags()
    const keys = Object.keys(flags)
    expect(keys).toHaveLength(6)
    expect(keys).toEqual(
      expect.arrayContaining([
        'offlineMode',
        'aiRecommendations',
        'analytics',
        'gamification',
        'disciplinaryLiteracy',
        'contentStudio',
      ])
    )
  })
})
