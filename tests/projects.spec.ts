import { test, expect } from '@playwright/test'
test('project steps share completion with Today and logs survive reload', async ({ page }) => {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.clock.setFixedTime(new Date(2026,11,15,13,27))
  await page.goto('./?app')
  await click('Explore sample')
  await click('Projects')
  await click('New project')
  await page.getByLabel('Project name').fill('Little studio')
  await click('Startup experiment')
  await click('Create project')
  await click('Feedback')
  await page.getByLabel('Log entry').fill('Need team bookings')
  await click('Save entry')
  await page.getByRole('button', { name: '+ Today', exact: true }).first().click()
  await page.locator('nav').getByText('Today').click()
  const task = page.getByRole('checkbox', { name: 'Write down the assumption to test' })
  await task.click()
  await click('Projects')
  await expect(task).toBeChecked()
  await expect(page.locator('.project-detail')).toContainText('1 of 4 done')
  await task.click()
  await page.locator('nav').getByText('Today').click()
  await expect(task).not.toBeChecked()
  await click('Write down the assumption to test Little studio')
  await page.getByLabel('Scheduled date').fill('2026-12-16')
  await click('Save')
  await click('Projects')
  await expect(page.locator('.project-step').first()).toContainText('Dec 16')
  await click('Projects')
  await click('Mark shipped')
  await page.reload()
  await click('Search planner')
  await page.getByLabel('Search everything').fill('team bookings')
  await page.keyboard.press('Enter')
  await expect(page.locator('.project-event').last()).toContainText('Need team bookings')
  await expect(page.locator('.project-detail')).toContainText('Shipped Little studio')
  await click('Reopen')
  for (const width of [1280, 1024, 990, 790, 500, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width)
    expect(
      await page
        .locator('nav button')
        .evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1)),
      String(width),
    ).toBe(true)
    if (width === 390 || width === 1280)
      await page.screenshot({ path: 'build/projects' + width + '.png' })
  }
  await click('Edit project')
  await click('Delete project')
  await expect(page.locator('.project-detail')).toHaveCount(0)
  await click('Undo change')
  await expect(page.locator('.project-detail h2')).toHaveText('Little studio')
})
