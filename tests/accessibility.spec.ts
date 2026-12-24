import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('all planner views pass automated A and AA checks', async ({ page }) => {
  test.setTimeout(90000)
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample', exact: true }).click()
  for (const name of ['Today', 'Week', '2027', 'Projects', 'Notes', 'Me']) {
    await page.getByRole('button', { name, exact: true }).click()
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        violations.map((v) => [v.id, v.nodes.length, v.nodes[0]?.target, v.nodes[0]?.failureSummary]),
        name,
      )
      .toEqual([])
  }
})
