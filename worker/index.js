import { parsePlanner } from '../src/backup.ts'
const headers = {
  Vary: 'Origin',
  'X-Content-Type-Options': 'nosniff',
  'Access-Control-Allow-Headers': 'authorization,content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}

const enc = new TextEncoder()
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const native = [
      'capacitor://localhost',
      'https://localhost',
      'luup://app',
      'http://127.0.0.1:5175',
      'http://127.0.0.1:4180',
    ]
    if (origin && !native.includes(origin) && origin !== env.WEB_ORIGIN)
      return new Response(null, { status: 403, headers })
    const h = origin ? { ...headers, 'Access-Control-Allow-Origin': origin } : headers
    const reply = (body, status = 200) => Response.json(body, { headers: h, status })
    if (request.method === 'OPTIONS') return new Response(null, { headers: h })
    const path = new URL(request.url).pathname
    if (
      request.method !== 'POST' ||
      !['/read', '/write', '/invite', '/claim', '/cancel', '/status'].includes(path)
    )
      return reply(null, 404)
    const token = request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    if (!token || !env.KEY_HASH) return reply(null, 401)
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(token))
    const hash = Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('')
    if (path === '/claim') {
      // A single conditional delete prevents two scans from redeeming one invitation.
      const row = await env.DB.prepare(
        'DELETE FROM invitation WHERE slot=1 AND ticket=? AND owner=? AND expires>unixepoch() RETURNING encrypted',
      )
        .bind(hash, env.KEY_HASH)
        .first()
      return row ? reply({ encrypted: row.encrypted }) : reply(null, 410)
    }
    if (
      env.KEY_HASH.length !== 64 ||
      !crypto.subtle.timingSafeEqual(enc.encode(hash), enc.encode(env.KEY_HASH))
    )
      return reply(null, 401)
    const limit = path === '/write' ? 4194304 + 256 : 1024
    if (Number(request.headers.get('content-length')) > limit) return reply(null, 413)
    const reader = request.body?.getReader()
    if (!reader) return reply(null, 400)
    const decoder = new TextDecoder()
    let total = 0,
      text = ''
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > limit) {
        await reader.cancel()
        return reply(null, 413)
      }
      text += decoder.decode(value, { stream: true })
    }
    let body
    try {
      body = JSON.parse(text + decoder.decode())
    } catch {
      return reply(null, 400)
    }
    if (['/invite', '/cancel', '/status'].includes(path)) {
      if (typeof body?.ticket !== 'string' || !/^[a-f0-9]{64}$/.test(body.ticket))
        return reply(null, 400)
      if (path === '/invite') {
        if (typeof body.encrypted !== 'string' || !/^[a-f0-9]{184}$/.test(body.encrypted))
          return reply(null, 400)
        await env.DB.prepare(
          'INSERT OR REPLACE INTO invitation(slot,ticket,owner,encrypted,expires) VALUES(1,?,?,?,unixepoch()+120)',
        )
          .bind(body.ticket, env.KEY_HASH, body.encrypted)
          .run()
        return reply({ active: true })
      }
      if (path === '/cancel') {
        await env.DB.prepare('DELETE FROM invitation WHERE slot=1 AND ticket=? AND owner=?')
          .bind(body.ticket, env.KEY_HASH)
          .run()
        return reply({ active: false })
      }
      const active = await env.DB.prepare(
        'SELECT 1 FROM invitation WHERE slot=1 AND ticket=? AND owner=? AND expires>unixepoch()',
      )
        .bind(body.ticket, env.KEY_HASH)
        .first()
      return reply({ active: !!active })
    }
    if (!Number.isSafeInteger(body?.revision) || body.revision < 0) return reply(null, 400)
    const db = env.DB
    if (path === '/read') {
      const features = body.features ? { projects: true } : {}
      const rows = await db
        .prepare('SELECT revision, data FROM head LEFT JOIN parts ON revision != ? ORDER BY n')
        .bind(body.revision)
        .raw()
      const revision = rows[0][0]
      if (!revision || revision === body.revision) return reply({ revision, ...features })
      const decoder = new TextDecoder()
      const raw =
        rows.map(([, data]) => decoder.decode(new Uint8Array(data), { stream: true })).join('') +
        decoder.decode()
      return reply({ revision, ...features, planner: JSON.parse(raw) })
    }
    if (body.planner?.demo !== false) return reply(null, 400)
    let data
    try {
      data = enc.encode(JSON.stringify(parsePlanner(JSON.stringify(body.planner))))
    } catch {
      return reply(null, 400)
    }
    if (data.length > 4194304) return reply(null, 413)
    // Earlier clients discard unknown fields. Block their writes once a workspace contains content.
    const space = body.planner.workspace
    const extended = space && ['cards', 'order', 'sizes', 'board', 'links'].some((k) => space[k]?.length)
    if (!space || !body.planner.projects) {
      const head = await db.prepare('SELECT batch FROM head WHERE id=1').first()
      if (head?.batch.startsWith('projects:') || (!space && head?.batch.startsWith('studio:')))
        return reply(null, 426)
    }
    const batch =
      (body.planner.projects?.length ? 'projects:' : extended ? 'studio:' : '') + crypto.randomUUID()
    // A stale writer cannot delete or insert chunks because its batch id never becomes current.
    const sql = [
      db
        .prepare('UPDATE head SET revision=revision+1,batch=? WHERE id=1 AND revision=?')
        .bind(batch, body.revision),
      db.prepare('DELETE FROM parts WHERE EXISTS(SELECT 1 FROM head WHERE batch=?)').bind(batch),
    ]
    const chunk = 512 * 1024
    for (let pos = 0; pos < data.length; pos += chunk)
      sql.push(
        db
          .prepare('INSERT INTO parts SELECT ?,? FROM head WHERE batch=?')
          .bind(pos / chunk, data.slice(pos, pos + chunk).buffer, batch),
      )
    const [result] = await db.batch(sql)
    return reply(result.meta.changes ? body.revision + 1 : 0)
  },
}
