/**
 * Skip-to-content link.
 *
 * Visually hidden until focused via keyboard. Allows keyboard and screen
 * reader users to bypass repeated navigation and jump directly to the
 * main content area.
 *
 * Requires the target element to have id="main-content". All page templates
 * in this project must include <main id="main-content"> or equivalent.
 *
 * WCAG 2.1 criterion 2.4.1 (Bypass Blocks) — Level A.
 */
export function SkipToContent() {
  return (
    <a
      href="#main-content"
      className={[
        'sr-only',
        'focus:not-sr-only',
        'focus:fixed focus:left-4 focus:top-4 focus:z-50',
        'focus:rounded-md focus:bg-primary focus:px-4 focus:py-2',
        'focus:text-primary-foreground focus:text-sm focus:font-medium',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        'focus:shadow-lg',
      ].join(' ')}
    >
      Skip to main content
    </a>
  )
}
