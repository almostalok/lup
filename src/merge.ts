import { emptyDay, emptyReview, type Planner } from './model'
import { parsePlanner } from './backup'

// PostgreSQL JSONB and local backups can serialize identical keys in different orders.
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((value, i) => same(value, b[i]))
  if (record(a) && record(b))
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]))
  return false
}
const record = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x)

// Reconcile independent fields and stable item IDs. Never silently resolve a
// delete/edit race, invalid combined plan or two versions of the same text.
function merge(base: unknown, local: unknown, remote: unknown, field = ''): unknown {
  if (same(local, remote) || same(base, remote)) return local
  if (same(base, local)) return remote
  if (record(local) && record(remote)) {
    if (base === undefined && /^\d{4}-\d{2}-\d{2}$/.test(field)) base = emptyDay()
    if (base === undefined && /^\d{4}$/.test(field)) base = emptyReview()
    if (record(base)) {
      const out = Object.create(null)
      for (const key of new Set([...Object.keys(local), ...Object.keys(remote)]))
        out[key] = merge(base[key], local[key], remote[key], key)
      return out
    }
  }
  if (Array.isArray(base) && Array.isArray(local) && Array.isArray(remote)) {
    if (field === 'scores') return base.map((v, i) => merge(v, local[i], remote[i]))
    if (
      field === 'checked' ||
      [...base, ...local, ...remote].every((x) => record(x) && typeof x.id === 'string')
    ) {
      const index = (items: unknown[]) => new Map(items.map((x) => [record(x) ? x.id : x, x]))
      const a = index(base),
        b = index(local),
        c = index(remote)
      return [...new Set([...c.keys(), ...b.keys()])]
        .map((id) => merge(a.get(id), b.get(id), c.get(id)))
        .filter((x) => x !== undefined)
    }
  }
  throw new Error('Conflict')
}
export function reconcile(base: Planner, local: Planner, remote: Planner) {
  try {
    return parsePlanner(JSON.stringify(merge(base, local, remote)))
  } catch {
    return null
  }
}
