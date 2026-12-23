import { test, expect } from '@playwright/test'
test.use({
  viewport: { width: 390, height: 844 },
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
})
test('iPhone install entry and Home Screen launch are separate', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Install Luup', exact: true }).click()
  await expect(page.getByRole('heading')).toContainText('Luup for iPhone')
  await expect(page.getByText('Add to Home Screen', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Continue in browser' }).click()
  await expect(page.getByRole('link', { name: 'Add Luup to Home Screen' })).toBeVisible()
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('./?ios')
  await expect(page.getByRole('heading', { name: 'Welcome to Luup.' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Download Luup' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Start with a blank day' }).click()
  await page.goto('./')
  await expect(page.locator('.hero')).toBeVisible()
})
