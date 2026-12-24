import { createInvite, redeem } from './pairing'
/// <reference types="vite/client" />
import { useEffect, useRef, useState } from 'react'
import { initial, type Planner } from './model'
import { parsePlanner } from './backup'
import { reconcile, same } from './merge'

const configKey = 'luup.cloudflare'
function parse(code: string) {
  const match = /^([a-z0-9-]+\.[a-z0-9-]+\.workers\.dev):([a-f0-9]{64})$/.exec(code.trim())
  return match ? { host: match[1], key: match[2] } : null
}
function settings() {
  try {
    return parse(localStorage.getItem(configKey) || '')
  } catch {
    return null
  }
}
export type Pair = NonNullable<ReturnType<typeof parse>>
async function request(pair: Pair, path: string, revision: number, planner?: Planner) {
  const res = await fetch('https://' + pair.host + '/' + path, {
    method: 'POST',
    redirect: 'error',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + pair.key },
    body: JSON.stringify({ revision, planner, features: path === 'read' }),
    signal: AbortSignal.timeout(18000),
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}
type Snapshot = { revision: number; planner: Planner }
type Choice = { local: Planner; cloud: Snapshot }
function validate(data: unknown) {
  const plan = parsePlanner(JSON.stringify(data))
  if (plan.demo) throw new Error('Sample')
  return plan
}

export function useCloud(p: Planner, disabled: boolean, replace: (next: Planner) => void) {
  const [user, setUser] = useState(settings)
  const [status, setStatus] = useState('Checking sync')
  const [choice, setChoice] = useState<Choice | null>(null)
  const [tick, wake] = useState(0)
  const refresh = () => wake((x) => x + 1)
  const latest = useRef(p)
  latest.current = p
  const active = !p.demo && !disabled
  useEffect(() => {
    function changed(e: StorageEvent) {
      if (e.key === configKey || !e.key) setUser(settings())
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  const kick = useRef(() => {})
  useEffect(() => {
    if (!active || !user) return
    setStatus((old) => (old === 'Synced' ? 'Changes pending' : old))
    const pending = window.setTimeout(() => kick.current(), 550)
    return () => window.clearTimeout(pending)
  }, [p, active, user])
  const owner = user
  const cache = 'luup.sync.' + owner?.host
  useEffect(() => {
    setChoice(null)
    if (!active || !owner) return
    setStatus('Checking sync')
    let stop = false,
      running = false,
      queued = false
    const current = () => !stop && document.visibilityState !== 'hidden'
    async function sync() {
      if (!current()) return
      if (running) {
        queued = true
        return
      }
      if (!navigator.onLine) {
        setStatus('Offline · saved on device')
        return
      }
      running = true
      try {
        if (!owner) return
        const raw = localStorage.getItem(cache)
        const base: Snapshot | null = raw ? JSON.parse(raw) : null
        if (base && (!base.planner.workspace || !base.planner.projects))
          base.planner = validate(base.planner)
        const known = base?.revision ?? 0
        const data = await request(owner, 'read', known)
        if (!current()) return
        if (!Number.isInteger(data?.revision)) {
          setStatus('Could not sync · retrying')
          return
        }
        if (localStorage.getItem(cache) !== raw) return
        const local = latest.current
        if (local.demo) return
        if (local.projects.length && !data.projects) {
          setStatus('Projects saved locally · sync server update needed')
          return
        }
        const revision: number = data.revision
        if (revision < known) throw new Error('Missing revision')
        const remote =
          revision === 0 ? null : validate(revision === known ? base?.planner : data.planner)
        let merged: Planner | null = local
        const identical = same(local, remote)
        if (remote && !identical) {
          merged = base
            ? reconcile(base.planner, local, remote)
            : same(local, initial('', false))
              ? remote
              : null
          if (!merged) {
            setChoice({ local, cloud: { revision, planner: remote } })
            setStatus('Review both copies')
            return
          }
        }
        if (!same(local, merged)) {
          // Persist the server baseline before scheduling a new upload. Never
          // acknowledge a merged draft until it has been stored on this device.
          replace(merged)
          if (remote) localStorage.setItem(cache, JSON.stringify({ revision, planner: remote }))
          setChoice(null)
          setStatus('Updating planner')
          return
        }
        setChoice(null)
        if (identical) {
          if (revision !== known)
            localStorage.setItem(cache, JSON.stringify({ revision, planner: local }))
          setStatus('Synced')
          return
        }
        setStatus('Saving to cloud')
        const result = await request(owner, 'write', revision, local)
        if (stop || localStorage.getItem(cache) !== raw) return
        if (result === 0) {
          refresh()
          return
        }
        if (result !== revision + 1) throw new Error('Revision')
        localStorage.setItem(cache, JSON.stringify({ revision: result, planner: local }))
        setStatus(latest.current === local ? 'Synced' : 'Changes pending')
      } catch (error) {
        if (stop) return
        if (error instanceof Error && error.message === '401') {
          setStatus('Code revoked · disconnect and pair again')
          return
        }
        if (error instanceof Error && error.message === '426') {
          setStatus('Update Luup to sync this planner')
          return
        }
        if (error instanceof Error && error.message === '413') {
          setStatus('Planner exceeds cloud limit')
          return
        }
        if (!stop)
          setStatus(
            navigator.onLine
              ? 'Sync paused · check connection and storage'
              : 'Offline · saved on device',
          )
      } finally {
        running = false
        if (queued && !stop) {
          queued = false
          run()
        }
      }
    }
    const run = () => void sync()
    kick.current = run
    let timer = 0
    function schedule() {
      window.clearInterval(timer)
      if (!current()) return
      run()
      if (navigator.onLine) timer = window.setInterval(run, 15000)
    }
    schedule()
    window.addEventListener('online', schedule)
    window.addEventListener('offline', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      stop = true
      kick.current = () => {}
      window.clearInterval(timer)
      window.removeEventListener('online', schedule)
      window.removeEventListener('offline', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [active, owner, cache, tick, replace])

  async function pair(code: string) {
    if (code.trim().startsWith('luup:pair:v1:')) {
      try {
        code = (await redeem(code.trim())).code
      } catch {
        return 'This one-time code is invalid or expired. Show a new QR and try again.'
      }
    }
    const device = parse(code)
    if (!device) return 'Paste the entire Luup pairing code.'
    try {
      const data = await request(device, 'read', 0)
      if (!Number.isSafeInteger(data?.revision)) throw Error()
      if (data.revision) validate(data.planner)
      localStorage.setItem(configKey, code.trim())
      setUser(device)
      return ''
    } catch {
      return 'Could not pair. Check the code and connection.'
    }
  }
  async function disconnect() {
    localStorage.removeItem(configKey)
    setUser(null)
    localStorage.removeItem(cache)
  }
  function resolve(source: 'cloud' | 'local') {
    if (!choice || choice.local !== latest.current) return
    if (source === 'cloud') replace(choice.cloud.planner)
    localStorage.setItem(cache, JSON.stringify(choice.cloud))
    setChoice(null)
    refresh()
  }
  return {
    user: user?.host,
    async invite() {
      if (!user) throw Error()
      return createInvite(user)
    },
    pair,
    disconnect,
    status,
    choice,
    resolve,
    refresh,
  }
}
export type Cloud = ReturnType<typeof useCloud>
