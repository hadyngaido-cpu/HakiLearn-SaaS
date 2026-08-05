/**
 * Structured logger.
 *
 * In production: emits newline-delimited JSON for log aggregation pipelines.
 * In development: emits human-readable output to the terminal.
 *
 * Usage:
 *   import { createLogger } from '@/lib/logger'
 *   const logger = createLogger('diagnostics')
 *   logger.info('Screening started', { learnerId, classId })
 *
 * Rules:
 *   - Never log PII (learner names, guardian contact, raw assessment responses).
 *   - Always use structured context objects, not string interpolation.
 *   - Use logger.error for actionable failures; console.error is lint-warned.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'
export type LogContext = Record<string, unknown>

interface LogEntry {
  timestamp: string
  level: LogLevel
  namespace: string
  message: string
  [key: string]: unknown
}

function emit(
  level: LogLevel,
  namespace: string,
  message: string,
  context?: LogContext
): void {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    namespace,
    message,
    ...context,
  }

  if (process.env.NODE_ENV === 'production') {
    // Newline-delimited JSON — consumed by Cloud Run / Vercel log drains
    // eslint-disable-next-line no-console
    console[level](JSON.stringify(entry))
  } else {
    const prefix = `[${level.toUpperCase()}][${namespace}]`
    const hasContext = context && Object.keys(context).length > 0
    // eslint-disable-next-line no-console
    if (hasContext) {
      console[level](prefix, message, context)
    } else {
      console[level](prefix, message)
    }
  }
}

export interface Logger {
  debug: (message: string, context?: LogContext) => void
  info: (message: string, context?: LogContext) => void
  warn: (message: string, context?: LogContext) => void
  error: (message: string, context?: LogContext) => void
}

/**
 * Create a namespaced logger for a specific domain or module.
 *
 * @param namespace - Short identifier, e.g. 'diagnostics', 'mastery-gate'
 */
export function createLogger(namespace: string): Logger {
  return {
    debug: (msg, ctx) => emit('debug', namespace, msg, ctx),
    info: (msg, ctx) => emit('info', namespace, msg, ctx),
    warn: (msg, ctx) => emit('warn', namespace, msg, ctx),
    error: (msg, ctx) => emit('error', namespace, msg, ctx),
  }
}

/** Root application logger — use domain-scoped loggers where possible. */
export const logger = createLogger('hakilearn')
