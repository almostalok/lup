const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization,content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}
const reply = (body, status = 200) => Response.json(body, { headers, status })
const enc = new TextEncoder()
export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers })
    const path = new URL(request.url).pathname
    if (request.method !== 'POST' || !['/read', '/write'].includes(path)) return reply(null, 404)
    const token = request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    if (!token || !env.KEY_HASH) return reply(null, 401)
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(token))
    const hash = Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('')
    if (hash !== env.KEY_HASH) return reply(null, 401)
    const body = await request.json().catch(() => null)
    if (!Number.isSafeInteger(body?.revision) || body.revision < 0) return reply(null, 400)
    const db = env.DB
    if (path === '/read') {
      const rows = await db
        .prepare('SELECT revision, data FROM head LEFT JOIN parts ON revision != ? ORDER BY n')
        .bind(body.revision)
        .raw()
      const revision = rows[0][0]
      if (!revision || revision === body.revision) return reply({ revision })
      const decoder = new TextDecoder()
      const raw =
        rows.map(([, data]) => decoder.decode(new Uint8Array(data), { stream: true })).join('') +
        decoder.decode()
      return reply({ revision, planner: JSON.parse(raw) })
    }
    if (body.planner?.demo !== false) return reply(null, 400)
    const data = enc.encode(JSON.stringify(body.planner))
    if (data.length > 4194304) return reply(null, 413)
    const batch = crypto.randomUUID()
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
