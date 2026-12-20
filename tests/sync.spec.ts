import { test, expect, type Page } from '@playwright/test'
import { fixture } from '../scripts/test-db.mjs'
import AxeBuilder from '@axe-core/playwright'
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
test('Windows and Android share a versioned planner, reconcile offline changes and flag conflicts', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(65000)
  const { mf, key } = await fixture()
  const host = 'https://luup-test.local.workers.dev'
  const read = async () =>
    (
      await (
        await mf.dispatchFetch(host + '/read', {
          method: 'POST',
          headers: { authorization: 'Bearer ' + key },
          body: JSON.stringify({ revision: 0 }),
        })
      ).json()
    ).planner
  try {
    const open = async (width: number) => {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await context.newPage()
      await page.route(host + '/**', async (route) => {
        const r = route.request()
        const response = await mf.dispatchFetch(r.url(), {
          method: r.method(),
          headers: r.headers(),
          body: r.postData() || undefined,
        })
        await route.fulfill({
          status: response.status,
          headers: Object.fromEntries(response.headers),
          body: await response.text(),
        })
      })
      await page.goto(baseURL!)
      await click(page, 'Already using Luup? Sync a device')
      await page.getByLabel('Pairing code').fill(host.slice(8) + ':' + key)
      await click(page, 'Pair device')
      await expect(page.locator('.sync-panel h3')).toHaveText('Synced', { timeout: 8000 })
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
      return page
    }
    const pc = await open(1300)
    const name = (p: Page) => p.getByLabel('First name', { exact: true })
    const book = (p: Page) => p.getByLabel('Current book')
    await name(pc).fill('Morgan')
    await expect.poll(async () => (await read())?.name).toBe('Morgan')
    const phone = await open(360)
    await expect(name(phone)).toHaveValue('Morgan')
    expect((await new AxeBuilder({ page: phone }).include('.sync-panel').analyze()).violations).toEqual(
      [],
    )
    await phone.context().setOffline(true)
    await book(phone).fill('Dune')
    await name(pc).fill('Jo')
    await expect.poll(async () => (await read())?.name).toBe('Jo')
    await phone.context().setOffline(false)
    await expect.poll(async () => (await read())?.book).toBe('Dune')
    await expect(name(phone)).toHaveValue('Jo')
    await click(pc, 'Sync now')
    await expect(book(pc)).toHaveValue('Dune')
    await phone.context().setOffline(true)
    await book(phone).fill('Cloud Atlas')
    await book(pc).fill('The Hobbit')
    await expect.poll(async () => (await read())?.book).toBe('The Hobbit')
    await phone.context().setOffline(false)
    await click(phone, 'Use cloud')
    await click(phone, 'Confirm replacement')
    await expect(book(phone)).toHaveValue('The Hobbit')
    await click(phone, 'Disconnect')
    await expect(phone.getByText('Pair device')).toBeVisible()
    await book(phone).fill('Private')
    await phone.reload()
    await click(phone, 'Me')
    await expect(book(phone)).toHaveValue('Private')
    expect((await read())?.book).toBe('The Hobbit')
    await pc.context().close()
    await phone.context().close()
  } finally {
    await mf.dispose()
  }
})
