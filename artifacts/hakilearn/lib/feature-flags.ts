/**
 * Feature flag registry.
 *
 * All flags default to false (off). Override per environment using:
 *   NEXT_PUBLIC_FLAG_<FLAG_NAME>=true
 *
 * INVARIANTS:
 *   - Flags MUST NOT control mastery gates, scoring, or any safety/clinical
 *     decision. They control UI visibility and optional capabilities only.
 *   - A flag returning true is a necessary but not sufficient condition for
 *     a feature to be available — authorization and data checks still apply.
 *   - Flag names must match a key in FLAG_DEFAULTS exactly.
 */

const FLAG_DEFAULTS = {
  /** Diagnostic screening module (Build Pack 004) */
  SCREENING_ENABLED: false,
  /** Student gamification portals (Build Pack 007) */
  GAMIFICATION_ENABLED: false,
  /** AI-assisted content drafting (Build Pack 009) */
  AI_DRAFTING_ENABLED: false,
  /** Offline sync queue (Build Pack 002) */
  OFFLINE_SYNC_ENABLED: false,
  /** Parent/guardian reports (deferred — DEC-009 unresolved) */
  PARENT_REPORTS_ENABLED: false,
  /** Professional learning modules (Build Pack 011) */
  PROFESSIONAL_LEARNING_ENABLED: false,
} as const satisfies Record<string, boolean>

export type FeatureFlag = keyof typeof FLAG_DEFAULTS

/**
 * Return true if the named feature flag is enabled in the current environment.
 *
 * Checks NEXT_PUBLIC_FLAG_<FLAG_NAME> first; falls back to the registry default.
 */
export function isFeatureEnabled(flag: FeatureFlag): boolean {
  const envKey = `NEXT_PUBLIC_FLAG_${flag}`
  const envValue = process.env[envKey]
  if (envValue !== undefined) {
    return envValue === 'true'
  }
  return FLAG_DEFAULTS[flag]
}

/**
 * Return a snapshot of all feature flags and their resolved values.
 * Intended for debug/admin endpoints — do not expose to learners.
 */
export function getAllFlags(): Record<FeatureFlag, boolean> {
  return Object.fromEntries(
    (Object.keys(FLAG_DEFAULTS) as FeatureFlag[]).map((flag) => [
      flag,
      isFeatureEnabled(flag),
    ])
  ) as Record<FeatureFlag, boolean>
}
