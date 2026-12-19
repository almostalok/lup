import { test, expect, type Page } from '@playwright/test'

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const check = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.goto('/')
  await expect(page.locator('.hero')).toContainText('Good afternoon, Alex.')
})

test('sorts a thought into a scheduled task, weekly recurring habit and global list', async ({
  page,
}) => {
  await page.getByLabel('Thoughts').fill('Review tomorrow 3:30pm\ngym every mon wed fri 7am\nBuy apples')
  await click(page, 'Sort it')
  await expect(page.locator('.list input').nth(4)).toHaveValue('Buy apples')
  await expect(check(page, 'gym')).toHaveCount(0)
  await click(page, 'Week')
  await expect(page.locator('.week-task').filter({ hasText: 'gym' })).toHaveCount(2)
  await expect(page.locator('.week-task').filter({ hasText: 'Review' })).toContainText('3:30pm')
  await page.locator('.week-task').filter({ hasText: 'Review' }).click()
  await expect(page.locator('.hero')).toContainText('16')
  await page.locator('.plan').getByRole('checkbox', { name: 'gym' }).click()
  await expect(page.locator('.habits').getByRole('checkbox', { name: 'gym' })).toBeChecked()
  await click(page, 'Today')
  await expect(page.getByLabel('Thoughts')).toHaveValue('')
})

test('saves edited tasks, habits, priorities and tracker changes on reload', async ({ page }) => {
  await page.getByPlaceholder('Add to plan:', { exact: false }).fill('Design review 2pm')
  await page.getByPlaceholder('Add to plan:', { exact: false }).press('Enter')
  await click(page, 'Design review')
  await page.getByLabel('Task', { exact: true }).fill('Code review')
  await click(page, 'Save')
  await check(page, 'Code review').click()
  await check(page, 'Call the bank').click()
  await click(page, 'Increase water')
  await click(page, 'Increase sleep')
  await click(page, '+ 10')
  await click(page, 'Undo')
  await click(page, '+ 5')
  await click(page, 'Increase pages')
  await click(page, 'Add habit')
  await page.getByLabel('Habit', { exact: true }).fill('Sketch')
  await click(page, 'Save')
  await check(page, 'Sketch').click()
  await page.reload()
  for (const name of ['Code review', 'Call the bank', 'Sketch'])
    await expect(check(page, name)).toBeChecked()
  for (const [panel, value] of Object.entries({
    water: '6/8',
    sleep: '8h',
    move: '25min',
    reading: '11/20 pages',
  }))
    await expect(page.locator('.' + panel)).toContainText(value)
})

test('keeps journals, goals, life ratings and notes across views', async ({ page }) => {
  await page.getByLabel('One line a day').fill('Met an old friend.')
  await click(page, 'Notes')
  await expect(page.locator('.entries')).toContainText('Met an old friend.')
  await click(page, 'New note')
  await page.getByLabel('Note text').fill('Kitchen ideas')
  await click(page, '2027')
  await click(page, 'Body 9')
  await page.getByLabel('Word of the year').fill('Brave')
  await page.getByPlaceholder('Add a goal').fill('Hike more')
  await page.getByPlaceholder('Add a goal').press('Enter')
  await click(page, 'Plan 2027 with Claude')
  await expect(page.getByLabel('Planning prompt')).toHaveValue(/Brave[\s\S]*Body 9[\s\S]*Hike more/)
  await click(page, 'Close')
  await page.reload()
  await click(page, 'Notes')
  await expect(page.getByLabel('Note text')).toHaveValue('Kitchen ideas')
  await click(page, '2027')
  await expect(page.getByRole('button', { name: 'Body 9' })).toHaveAttribute('aria-pressed', 'true')
})

test('starts with a clean planner only after confirmation', async ({ page }) => {
  await click(page, 'Me')
  await click(page, 'Start fresh')
  await click(page, 'Cancel')
  await click(page, 'Today')
  await expect(page.locator('.plan .task')).toHaveCount(6)
  await click(page, 'Me')
  await click(page, 'Start fresh')
  await click(page, 'Clear all entries')
  await expect(page.locator('.plan .task')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.plan .task')).toHaveCount(0)
  await page.getByPlaceholder('Add a priority').fill('Start planning')
  await page.getByPlaceholder('Add a priority').press('Enter')
  await expect(check(page, 'Start planning')).toBeVisible()
})

test('keeps all five views inside the viewport', async ({ page }) => {
  for (const width of [320, 390, 720, 768, 981, 1151, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const name of ['Today', 'Week', '2027', 'Notes', 'Me']) {
      await click(page, name)
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('section,nav,body,.actions,.water-body,.heading')]
          .filter((el) => el.scrollWidth > el.clientWidth + 2)
          .map((el) => el.className || el.tagName),
      )
      expect.soft(overflow, name + ' at ' + width + 'px').toEqual([])
    }
  }
})
