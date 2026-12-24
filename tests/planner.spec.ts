import { test, expect, type Page } from '@playwright/test'

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const check = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await page.goto('./?app')
  await page.getByRole('button', { name: 'Explore sample', exact: true }).click()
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
  await click(page, 'Plan a first step')
  await page.getByLabel('Annual goal').fill('Go outside more')
  await page.getByLabel('First task').fill('Pack for the trail')
  await click(page, 'Save goal and task')
  await expect(check(page, 'Go outside more')).toBeVisible()
  await page.reload()
  await expect(check(page, 'Pack for the trail')).toBeVisible()
  await click(page, 'Notes')
  await expect(page.getByLabel('Note text')).toHaveValue('Kitchen ideas')
  await click(page, '2027')
  await expect(page.getByRole('button', { name: 'Body 9' })).toHaveAttribute('aria-pressed', 'true')
})

test('personal planner is separate from editable examples', async ({ page }) => {
  await click(page, 'Sample Set up')
  await page.getByLabel('First name (optional)').fill('Jo')
  await click(page, 'Start with a blank day')
  await expect(page.locator('.plan .task')).toHaveCount(0)
  await expect(page.locator('.hero')).toContainText('Jo')
  await page.getByPlaceholder('Add a priority').fill('Start planning')
  await page.getByPlaceholder('Add a priority').press('Enter')
  await click(page, 'Me')
  await click(page, 'Explore sample planner')
  await expect(page.locator('.plan .task')).toHaveCount(6)
  await expect(check(page, 'Start planning')).toHaveCount(0)
  await page.reload()
  await expect(check(page, 'Start planning')).toBeVisible()
})
test('keeps all six views inside the viewport', async ({ page }) => {
  for (const width of [320, 390, 720, 781, 880, 981, 1021, 1151, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const name of ['Today', 'Week', '2027', 'Projects', 'Notes', 'Me']) {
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
test('reschedules, searches and undoes without duplicating tasks', async ({ page }) => {
  await page.getByRole('button', { name: 'Lunch with Sam 1h' }).click()
  await page.getByLabel('Scheduled date').fill('2026-12-16')
  await click(page, 'Save')
  await expect(check(page, 'Lunch with Sam')).toHaveCount(0)
  await click(page, 'Undo change')
  await expect(check(page, 'Lunch with Sam')).toHaveCount(1)
  await click(page, 'Next day')
  await click(page, 'Search planner')
  await page.getByLabel('Search everything').fill('Lunch with Sam')
  await page.getByLabel('Search everything').press('Enter')
  await expect(check(page, 'Lunch with Sam')).toBeVisible()
  await click(page, 'Tuesday · Choose date')
  await page.getByLabel('Date', { exact: true }).fill('2026-12-14')
  await click(page, 'Open day')
  await page.getByPlaceholder('Add to plan:', { exact: false }).fill('Old task')
  await page.getByPlaceholder('Add to plan:', { exact: false }).press('Enter')
  await click(page, 'Today')
  await click(page, 'Move 1 unfinished from yesterday')
  await expect(check(page, 'Old task')).toHaveCount(1)
  await click(page, 'Previous day')
  await expect(check(page, 'Old task')).toHaveCount(0)
})
test('validates and restores exported data only after confirmation', async ({ page }) => {
  await click(page, 'Me')
  const downloaded = page.waitForEvent('download')
  await click(page, 'Export backup')
  const path = await (await downloaded).path()
  await page.getByLabel('First name').fill('Jamie')
  const upload = page.locator('input[type=file]')
  await upload.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"name":"Oops"}'),
  })
  await expect(page.getByRole('status')).toContainText('Invalid')
  await upload.setInputFiles(path)
  await click(page, 'Cancel')
  await expect(page.getByLabel('First name')).toHaveValue('Jamie')
  await upload.setInputFiles(path)
  await click(page, 'Replace planner')
  await expect(page.locator('.hero')).toContainText('Alex')
  await click(page, 'Undo change')
  await page.reload()
  await expect(page.locator('.hero')).toContainText('Jamie')
})
test('allows choosing habit weekdays and does not count overdue tasks as upcoming', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 22, 30))
  await page.reload()
  await expect(page.locator('.hero')).toContainText('3 unfinished')
  await click(page, 'Add habit')
  await page.getByLabel('Habit', { exact: true }).fill('Evening walk')
  await click(page, 'Tue')
  await click(page, 'Save')
  await expect(check(page, 'Evening walk')).toHaveCount(0)
  await click(page, 'Next day')
  await expect(check(page, 'Evening walk')).toBeVisible()
})

test('keyboard navigation uses one stop per rating and day grid', async ({ page }) => {
  await click(page, '2027')
  const body = page.getByRole('button', { name: 'Body 6', exact: true })
  await body.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Body 7', exact: true })).toBeFocused()
  await page.getByRole('button', { name: '2026-12-15' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: '2026-12-16' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByPlaceholder('Add a goal')).toBeFocused()
})
test('keeps changes in sync in a second tab', async ({ page, context }) => {
  const other = await context.newPage()
  await other.clock.setFixedTime(new Date(2026, 11, 15, 13, 27))
  await other.goto('./?app')
  await expect(check(other, 'Call the bank')).toBeVisible()
  await check(page, 'Call the bank').click()
  await expect(check(other, 'Call the bank')).toBeChecked()
  await click(other, 'Increase water')
  await expect(page.locator('.water')).toContainText('6/8')
  await expect(check(page, 'Call the bank')).toBeChecked()
})
test('keeps prior personal planners and upgrades old accent values', async ({ page }) => {
  await page.evaluate(() => {
    const previous = JSON.parse(localStorage.getItem('lup.v1')!)
    localStorage.setItem(
      'lup.v1',
      JSON.stringify({ ...previous, name: 'Dev', demo: false, accent: '#ff5305' }),
    )
  })
  await page.reload()
  await expect(page.locator('.hero')).toContainText('Dev')
  await expect(page.getByRole('button', { name: 'Sample' })).toHaveCount(0)
  await expect(check(page, 'Call the bank')).toBeVisible()
})
test('storage errors show a warning and leave existing data untouched', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('lup.v1', 'broken'))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('saving')
  await click(page, 'Increase water')
  expect(await page.evaluate(() => localStorage.getItem('lup.v1'))).toBe('broken')
})
