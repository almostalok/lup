import { useCallback, useEffect, useRef, useState } from 'react'
import { initial, key, type Planner } from './model'
import { parsePlanner } from './backup'

const personal = 'lup.personal.v1'
function load(today: string, sample?: boolean) {
  try {
    const personalRaw = localStorage.getItem(personal)
    const previous = localStorage.getItem(key)
    // v1 used the same slot for examples and real entries. Never erase that slot on setup.
    const legacyPersonal = previous && !personalRaw && !JSON.parse(previous).demo
    const slot = legacyPersonal
      ? key
      : sample === true || (!personalRaw && sample !== false)
        ? key
        : personal
    const raw = localStorage.getItem(slot)
    const p = raw ? parsePlanner(raw) : initial(today, slot === key)
    return { p, slot, raw, personalExists: !!personalRaw || !p.demo }
  } catch {
    return { p: initial(today, false), slot: '', raw: null, personalExists: false }
  }
}
export function usePlanner(today: string) {
  const [workspace, setWorkspace] = useState(() => load(today))
  const { p, slot, personalExists } = workspace
  const [error, setError] = useState(!slot)
  const [message, notify] = useState('')
  const [previous, remember] = useState<Planner | null>(null)
  const last = useRef(workspace.raw)
  useEffect(() => {
    if (!slot) return
    try {
      const raw = JSON.stringify(p)
      if (last.current !== raw) {
        if (last.current !== localStorage.getItem(slot)) throw new Error('Changed in another tab')
        localStorage.setItem(slot, raw)
        last.current = raw
      }
      setError(false)
    } catch {
      setError(true)
    }
  }, [p, slot])
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key !== slot && e.key !== null) return
      if (!e.newValue || error) {
        setError(true)
        return
      }
      try {
        const next = parsePlanner(e.newValue)
        last.current = e.newValue
        remember(null)
        setWorkspace((w) => ({ ...w, p: next }))
      } catch {
        setError(true)
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [slot, error])
  useEffect(() => {
    const timer = setTimeout(
      () => {
        notify('')
        remember(null)
      },
      previous ? 8000 : 3800,
    )
    return () => clearTimeout(timer)
  }, [message, previous])
  const receive = useCallback(
    (next: Planner) => {
      if (!slot || next.demo || last.current !== localStorage.getItem(slot))
        throw new Error('Local planner changed')
      const raw = JSON.stringify(next)
      localStorage.setItem(slot, raw)
      last.current = raw
      remember(null)
      setWorkspace((w) => ({ ...w, p: next }))
    },
    [slot],
  )
  function update(patch: Partial<Planner>) {
    remember(null)
    setWorkspace((w) => ({ ...w, p: { ...w.p, ...patch } }))
  }
  function commit(patch: Partial<Planner>, message: string) {
    update(patch)
    remember(p)
    notify(message)
  }
  function undo() {
    if (previous) update(previous)
    notify('Change undone')
  }
  function switchPlanner(sample: boolean, draft?: Planner) {
    if (error) return false
    const next = load(today, sample)
    if (!next.slot || next.p.demo !== sample) {
      notify('Could not open that planner. Your current entries are unchanged.')
      return false
    }
    // A different tab may have completed setup while this one was open.
    const existing = !!next.raw && !!draft
    if (!sample && !next.raw) next.p = draft ?? { ...next.p, accent: p.accent }
    last.current = next.raw
    setWorkspace(next)
    remember(null)
    notify(
      existing
        ? 'Your saved planner was already set up. No entries were replaced.'
        : sample
          ? 'Opened sample planner'
          : 'Opened your planner',
    )
    return !existing
  }
  return {
    p,
    personalExists,
    receive,
    canSample: slot === personal,
    update,
    commit,
    switchPlanner,
    notify,
    message,
    undo,
    previous,
    error,
  }
}
