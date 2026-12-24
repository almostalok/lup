import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { createHash, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
export async function fixture() {
  const key = randomBytes(32).toString('hex')
  const bundle = await build({
    entryPoints: ['worker/index.js'],
    bundle: true,
    format: 'esm',
    write: false,
  })
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: 'luup',
          modules: true,
          script: bundle.outputFiles[0].text,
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
    assert.equal((await req('write', 0, { demo: false })).status, 400)
    assert.equal((await req('read', 0, 'x'.repeat(1200))).status, 413)
    assert.equal(
      (
        await mf.dispatchFetch('https://local/read', {
          method: 'OPTIONS',
          headers: { Origin: 'https://untrusted.invalid' },
        })
      ).status,
      403,
    )
    const claim = randomBytes(32).toString('hex')
    const ticket = createHash('sha256').update(claim).digest('hex')
    const send = (path, token = key) =>
      mf.dispatchFetch('https://local/' + path, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: JSON.stringify({ ticket, encrypted: 'a'.repeat(184) }),
      })
    assert.equal((await send('invite', 'invalid')).status, 401)
    assert.equal((await send('invite')).status, 200)
    assert.equal((await send('claim', key)).status, 410)
    const redeemed = await Promise.all([send('claim', claim), send('claim', claim)])
    assert.deepEqual(redeemed.map((x) => x.status).sort(), [200, 410])
    await send('invite')
    await send('cancel')
    assert.equal((await send('claim', claim)).status, 410)
    await send('invite')
    const db = await mf.getD1Database('DB')
    await db.exec('UPDATE invitation SET expires=0')
    assert.equal((await send('claim', claim)).status, 410)
    console.log('QR authentication, one-time redemption, cancellation and expiry passed')
    const empty = {
      name: '',
      accent: '#ff743f',
      days: {},
      habits: [],
      list: [],
      notes: [],
      targets: { water: 8, move: 30, pages: 20 },
      book: '',
      years: {},
      demo: false,
    }
    const planner = { ...empty, name: 'My planner', notes: [{ id: 'one', body: '日'.repeat(720000) }] }
    assert.equal(await (await req('write', 0, planner)).json(), 1)
    assert.deepEqual(await (await req('read', 0)).json(), {
      revision: 1,
      planner: {
        ...planner,
        projects: [],
        workspace: { order: [], sizes: [], cards: [], board: [], links: [] },
      },
    })
    assert.deepEqual(await (await req('read', 1)).json(), { revision: 1 })
    const updates = await Promise.all(
      ['one', 'two'].map(async (name) => (await req('write', 1, { ...empty, name })).json()),
    )
    assert.deepEqual([...updates].sort(), [0, 2])
    assert.equal((await (await req('read', 1)).json()).planner.name, ['one', 'two'][updates.indexOf(2)])
    const arranged = {
      ...empty,
      workspace: { order: ['hero'], sizes: [], cards: [], board: [], links: [] },
    }
    assert.equal(await (await req('write', 2, arranged)).json(), 3)
    assert.equal((await req('write', 3, empty)).status, 426)
    assert.deepEqual((await (await req('read', 2)).json()).planner, { ...arranged, projects: [] })
    const projects = [
      { id: 'alpha', title: 'Alpha', status: 'Open', due: '', outcome: '', steps: [], log: [] },
    ]
    assert.equal(await (await req('write', 3, { ...arranged, projects })).json(), 4)
    assert.equal((await req('write', 4, arranged)).status, 426)
    assert.deepEqual((await (await req('read', 3)).json()).planner.projects, projects)
    console.log('Worker and D1 passed authentication, chunking, revisions and concurrent writes')
  } finally {
    await mf.dispose()
  }
}
