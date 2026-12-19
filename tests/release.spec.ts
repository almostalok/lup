import { test, expect } from '@playwright/test'

test('bundles the font and planner graphics locally', async ({ page, baseURL }) => {
  const requests: string[] = []
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('request', (req) => {
    if (new URL(req.url()).origin !== new URL(baseURL!).origin) requests.push(req.url())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.url())
  })
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.setViewportSize({ width: 1360, height: 920 })
  await page.goto('./')
  for (const view of ['Today', '2027']) {
    await page.getByRole('button', { name: view, exact: true }).click()
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.fonts.check('15px Archivo'))).toBe(true)
    expect(
      await page
        .locator('main *')
        .evaluateAll(
          (nodes) =>
            nodes.filter(
              (n) =>
                getComputedStyle(n).backgroundImage.includes('gradient') ||
                getComputedStyle(n).animationName !== 'none',
            ).length,
        ),
    ).toBe(0)
    if (process.env.LUP_SCREENSHOTS === '1')
      await page.screenshot({ path: 'docs/' + view + '.png', fullPage: true })
  }
  expect(requests).toEqual([])
  expect(failures).toEqual([])
})
