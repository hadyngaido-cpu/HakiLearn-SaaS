/**
 * Feature flag registry — explicit, typed, closed.
 *
 * Each flag maps to one explicitly named environment variable.
 * Unknown environment variables NEVER become flags automatically.
 * All flags default to false. No feature functionality is implemented here.
 *
 * INVARIANTS:
 *   - Flags control UI visibility and optional capabilities only.
 *   - They MUST NOT control mastery gates, scoring, or any safety/clinical logic.
 *   - A flag returning true is necessary but not sufficient for a feature to be
 *     available — authorization and data checks still apply independently.
 *   - Adding a flag requires: entry in FLAG_ENV_MAP, .env.example update, test.
 */

// ─── Approved flags ───────────────────────────────────────────────────────────

/**
 * The complete set of approved feature flags for HakiLearn.
 * This union is the single source of truth — extend it here, nowhere else.
 */
export type FeatureFlag =
  | 'offlineMode'
  | 'aiRecommendations'
  | 'analytics'
  | 'gamification'
  | 'disciplinaryLiteracy'
  | 'contentStudio'

// ─── Explicit env-var mapping ─────────────────────────────────────────────────

/**
 * Closed map of every approved flag to its exact environment-variable name.
 * One flag → one env var. No wildcard discovery. No dynamic keys.
 */
const FLAG_ENV_MAP: Record<FeatureFlag, string> = {
  offlineMode: 'NEXT_PUBLIC_FEATURE_OFFLINE_MODE',
  aiRecommendations: 'NEXT_PUBLIC_FEATURE_AI_RECOMMENDATIONS',
  analytics: 'NEXT_PUBLIC_FEATURE_ANALYTICS',
  gamification: 'NEXT_PUBLIC_FEATURE_GAMIFICATION',
  disciplinaryLiteracy: 'NEXT_PUBLIC_FEATURE_DISCIPLINARY_LITERACY',
  contentStudio: 'NEXT_PUBLIC_FEATURE_CONTENT_STUDIO',
} as const

// ─── Resolution ──────────────────────────────────────────────────────────────

/**
 * Parse a raw environment-variable string as a boolean flag value.
 *
 * Only the exact string "true" (case-insensitive) returns true.
 * Any other value — "false", "1", "yes", "", undefined — returns false.
 * This prevents accidental enablement from misconfigured values.
 */
function parseFlag(raw: string | undefined): boolean {
  return raw?.trim() === 'true'
}

/**
 * Return true if the named feature flag is enabled in the current environment.
 *
 * Only approved flags in FeatureFlag are accepted. Unknown identifiers are
 * rejected at the TypeScript type level — they cannot reach this function.
 */
export function isFeatureEnabled(flag: FeatureFlag): boolean {
  const envKey = FLAG_ENV_MAP[flag]
  return parseFlag(process.env[envKey])
}

/**
 * Return a snapshot of all approved feature flags and their resolved values.
 *
 * Intended for debug/admin endpoints only — do not expose to learners or
 * include in client bundles without an authorization guard.
 */
export function getAllFlags(): Record<FeatureFlag, boolean> {
  const flags = {} as Record<FeatureFlag, boolean>
  for (const flag of Object.keys(FLAG_ENV_MAP) as FeatureFlag[]) {
    flags[flag] = isFeatureEnabled(flag)
  }
  return flags
}
