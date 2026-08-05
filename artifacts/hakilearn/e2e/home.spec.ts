import { test, expect } from '@playwright/test'

/**
 * Build Pack 001 smoke tests.
 *
 * These tests verify the static shell renders correctly against a production
 * build (`next build` + `next start`). No real Supabase connection is needed.
 */

test.describe('Public home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('renders the HakiLearn heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'HakiLearn', level: 1 })
    ).toBeVisible()
  })

  test('renders a Sign in link', async ({ page }) => {
    const signInLink = page.getByRole('link', { name: 'Sign in' })
    await expect(signInLink).toBeVisible()
  })

  test('Sign in link navigates to /login', async ({ page }) => {
    await page.getByRole('link', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/login/)
  })

  test('page title is "Welcome | HakiLearn"', async ({ page }) => {
    await expect(page).toHaveTitle(/Welcome.*HakiLearn/)
  })

  test('skip-to-content link is present and focusable', async ({ page }) => {
    // The link is sr-only until focused — press Tab to reveal it
    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skipLink).toBeFocused()
  })
})

test.describe('Login page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
  })

  test('renders the "Sign in" heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Sign in', level: 1 })
    ).toBeVisible()
  })

  test('renders the email and password inputs (disabled)', async ({ page }) => {
    await expect(page.getByLabel('Email address')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
  })

  test('page title is "Sign in | HakiLearn"', async ({ page }) => {
    await expect(page).toHaveTitle(/Sign in.*HakiLearn/)
  })
})
