import { test, expect, type Page } from '@playwright/test'
import { type Planner } from '../src/model'
import AxeBuilder from '@axe-core/playwright'
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
test('Windows and Android share a versioned planner, reconcile offline changes and flag conflicts', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(65000)
  let revision = 0
  let plan: Planner | undefined
  const open = async (width: number) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    await page.route('https://luup-test.supabase.co/**', async (route) => {
      const req = route.request()
      if (req.method() === 'OPTIONS')
        return route.fulfill({
          status: 204,
          headers: {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': '*',
            'access-control-allow-methods': 'GET,POST,OPTIONS',
          },
        })
      const path = new URL(req.url()).pathname
      const json = (data: unknown) =>
        route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } })
      if (path.endsWith('/token'))
        return json({
          access_token: 'test',
          refresh_token: 'test',
          token_type: 'bearer',
          expires_in: 3600,
          user: { id: 'same-user', email: 'test@example.com' },
        })
      if (path.endsWith('/logout')) return json({})
      const data = req.postDataJSON()
      if (path.endsWith('read_luup'))
        return json({ revision, planner: revision === data.known_revision ? null : plan })
      if (path.endsWith('write_luup')) {
        if (revision !== data.expected) return json(0)
        plan = data.snapshot
        return json(++revision)
      }
      return route.abort()
    })
    await page.goto(baseURL!)
    await click(page, 'Already using Luup? Sync a device')
    await click(page, 'Connect server')
    await page.getByLabel('Supabase project URL').fill('https://luup-test.supabase.co')
    await page.getByLabel('Publishable key').fill('sb_publishable_test')
    await click(page, 'Save server')
    await page.getByRole('button', { name: 'Today', exact: true }).waitFor()
    await click(page, 'Me')
    await page.getByLabel('Email', { exact: true }).fill('test@example.com')
    await page.getByLabel('Password', { exact: true }).fill('test-password')
    await click(page, 'Sign in and sync')
    await expect(page.locator('.sync-panel h3')).toHaveText('Synced', { timeout: 8000 })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
    return page
  }
  const pc = await open(1300)
  const name = (p: Page) => p.getByLabel('First name', { exact: true })
  const book = (p: Page) => p.getByLabel('Current book')
  await name(pc).fill('Morgan')
  await expect.poll(() => plan?.name).toBe('Morgan')
  const phone = await open(360)
  await expect(name(phone)).toHaveValue('Morgan')
  expect((await new AxeBuilder({ page: phone }).include('.sync-panel').analyze()).violations).toEqual([])
  await phone.context().setOffline(true)
  await book(phone).fill('Dune')
  await name(pc).fill('Jo')
  await expect.poll(() => plan?.name).toBe('Jo')
  await phone.context().setOffline(false)
  await expect.poll(() => plan?.book).toBe('Dune')
  await expect(name(phone)).toHaveValue('Jo')
  await click(pc, 'Sync now')
  await expect(book(pc)).toHaveValue('Dune')
  await phone.context().setOffline(true)
  await book(phone).fill('Cloud Atlas')
  await book(pc).fill('The Hobbit')
  await expect.poll(() => plan?.book).toBe('The Hobbit')
  await phone.context().setOffline(false)
  await click(phone, 'Use cloud')
  await click(phone, 'Confirm replacement')
  await expect(book(phone)).toHaveValue('The Hobbit')
  await click(phone, 'Disconnect')
  await expect(phone.getByText('Sign in and sync')).toBeVisible()
  await book(phone).fill('Private')
  await phone.reload()
  await click(phone, 'Me')
  await expect(book(phone)).toHaveValue('Private')
  expect(plan?.book).toBe('The Hobbit')
  await pc.context().close()
  await phone.context().close()
})
