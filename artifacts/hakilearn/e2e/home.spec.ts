import { test, expect } from '@playwright/test'

/**
 * Build Pack 001 smoke tests.
 *
 * Verifies the static shell renders correctly against a production build
 * (`next build` + `next start`). No real Supabase connection is needed.
 *
 * Routes tested:
 *   /               — public home page
 *   /auth-shell     — (auth) route group scaffold
 *   /protected-shell — (protected) route group scaffold
 */

test.describe('Public home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('renders the HakiLearn heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'HakiLearn', level: 1 })).toBeVisible()
  })

  test('page title is "Welcome | HakiLearn"', async ({ page }) => {
    await expect(page).toHaveTitle(/Welcome.*HakiLearn/)
  })

  test('skip-to-content link is present and focusable', async ({ page }) => {
    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skipLink).toBeFocused()
  })

  test('does not contain any credential or sign-in form', async ({ page }) => {
    await expect(page.locator('input[type="email"]')).toHaveCount(0)
    await expect(page.locator('input[type="password"]')).toHaveCount(0)
    await expect(page.locator('form')).toHaveCount(0)
  })
})

test.describe('Auth shell route', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth-shell')
  })

  test('renders the auth shell heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Auth shell', level: 1 })
    ).toBeVisible()
  })

  test('page title is "Auth Shell | HakiLearn"', async ({ page }) => {
    await expect(page).toHaveTitle(/Auth Shell.*HakiLearn/)
  })

  test('contains no credential inputs', async ({ page }) => {
    await expect(page.locator('input[type="email"]')).toHaveCount(0)
    await expect(page.locator('input[type="password"]')).toHaveCount(0)
    await expect(page.locator('form')).toHaveCount(0)
  })
})

test.describe('Protected shell route', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/protected-shell')
  })

  test('renders the protected shell heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Protected shell', level: 1 })
    ).toBeVisible()
  })

  test('page title is "Protected Shell | HakiLearn"', async ({ page }) => {
    await expect(page).toHaveTitle(/Protected Shell.*HakiLearn/)
  })
})
