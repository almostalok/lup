import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
export async function fixture() {
  const key = randomBytes(32).toString('hex')
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: 'luup',
          modules: true,
          scriptPath: 'worker/index.js',
          compatibilityDate: '2025-10-01',
          d1Databases: ['DB'],
          bindings: { KEY_HASH: createHash('sha256').update(key).digest('hex') },
        },
      ],
    }),
  )
  const db = await mf.getD1Database('DB')
  await db.exec(await readFile('worker/schema.sql', 'utf8'))
  return { mf, key }
}
if (import.meta.main) {
  const { mf, key } = await fixture()
  try {
    const req = (path, revision, planner, token = key) =>
      mf.dispatchFetch('https://local/' + path, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: JSON.stringify({ revision, planner }),
      })
    assert.equal((await req('read', 0, null, 'wrong')).status, 401)
    assert.equal((await req('write', 0, { demo: true })).status, 400)
    const planner = { demo: false, name: 'My planner', line: '日'.repeat(720000) }
    assert.equal(await (await req('write', 0, planner)).json(), 1)
    assert.deepEqual(await (await req('read', 0)).json(), { revision: 1, planner })
    assert.deepEqual(await (await req('read', 1)).json(), { revision: 1 })
    const updates = await Promise.all(
      ['one', 'two'].map(async (name) => (await req('write', 1, { demo: false, name })).json()),
    )
    assert.deepEqual([...updates].sort(), [0, 2])
    assert.equal((await (await req('read', 1)).json()).planner.name, ['one', 'two'][updates.indexOf(2)])
    console.log('Worker and D1 passed authentication, chunking, revisions and concurrent writes')
  } finally {
    await mf.dispose()
  }
}
