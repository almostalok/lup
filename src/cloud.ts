/// <reference types="vite/client" />
import { useEffect, useRef, useState } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { initial, type Planner } from './model'
import { parsePlanner } from './backup'
import { reconcile, same } from './merge'

const configKey = 'luup.server'
const bundled = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export function setServer(url: string, key: string) {
  url = url.trim().replace(/\/$/, '')
  key = key.trim()
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !/^sb_publishable_[\w-]+$/.test(key))
    return false
  localStorage.setItem(configKey, JSON.stringify({ url, key }))
  return true
}
function settings() {
  try {
    return bundled
      ? { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY }
      : (JSON.parse(localStorage.getItem(configKey) || 'null') as { url: string; key: string } | null)
  } catch {
    return null
  }
}
const server = settings()
let client: Promise<SupabaseClient> | undefined
function connect() {
  if (!server) throw new Error('Missing server')
  return (client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(server.url, server.key, {
      auth: { detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(18000) }) },
    }),
  ))
}
type Snapshot = { revision: number; planner: Planner }
type Choice = { local: Planner; cloud: Snapshot }
function validate(data: unknown) {
  const plan = parsePlanner(JSON.stringify(data))
  if (plan.demo) throw new Error('Sample')
  return plan
}

export function useCloud(p: Planner, disabled: boolean, replace: (next: Planner) => void) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState('Checking sync')
  const [choice, setChoice] = useState<Choice | null>(null)
  const [tick, wake] = useState(0)
  const refresh = () => wake((x) => x + 1)
  const latest = useRef(p)
  latest.current = p
  const active = !p.demo && !disabled
  useEffect(() => {
    if (!server || !active) return
    let stop = false,
      remove = () => {}
    void connect().then((db) => {
      if (stop) return
      const { data } = db.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null)
      })
      remove = () => data.subscription.unsubscribe()
    })
    return () => {
      stop = true
      remove()
      setUser(null)
    }
  }, [active])

  const kick = useRef(() => {})
  useEffect(() => {
    if (!active || !user) return
    setStatus((old) => (old === 'Synced' ? 'Changes pending' : old))
    const pending = window.setTimeout(() => kick.current(), 550)
    return () => window.clearTimeout(pending)
  }, [p, active, user])
  const owner = user?.id
  const cache = 'luup.sync.' + server?.url + '.' + owner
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
        const db = await connect()
        const raw = localStorage.getItem(cache)
        const base: Snapshot | null = raw ? JSON.parse(raw) : null
        const known = base?.revision ?? 0
        const { data, error } = await db.rpc('read_luup', { known_revision: known })
        if (!current()) return
        if (error || !Number.isInteger(data?.revision)) {
          setStatus(error?.code === 'PGRST202' ? 'Database setup needed' : 'Could not sync · retrying')
          return
        }
        if (localStorage.getItem(cache) !== raw) return
        const local = latest.current
        if (local.demo) return
        const revision: number = data.revision
        if (revision < known) throw new Error('Missing revision')
        const remote =
          revision === 0 ? null : validate(revision === known ? base?.planner : data.planner)
        let merged: Planner | null = local
        if (remote && !same(local, remote)) {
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
        if (same(remote, local)) {
          if (revision !== known)
            localStorage.setItem(cache, JSON.stringify({ revision, planner: local }))
          setStatus('Synced')
          return
        }
        setStatus('Saving to cloud')
        const result = await db.rpc('write_luup', { expected: revision, snapshot: local })
        if (stop || localStorage.getItem(cache) !== raw) return
        if (result.error) {
          setStatus(
            result.error.code === '23514' ? 'Planner exceeds cloud limit' : 'Could not save · retrying',
          )
          return
        }
        if (result.data === 0) {
          refresh()
          return
        }
        if (result.data !== revision + 1) throw new Error('Revision')
        localStorage.setItem(cache, JSON.stringify({ revision: result.data, planner: local }))
        setStatus(latest.current === local ? 'Synced' : 'Changes pending')
      } catch {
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
    run()
    const timer = window.setInterval(run, 15000)
    window.addEventListener('online', run)
    window.addEventListener('offline', run)
    document.addEventListener('visibilitychange', run)
    return () => {
      stop = true
      kick.current = () => {}
      window.clearInterval(timer)
      window.removeEventListener('online', run)
      window.removeEventListener('offline', run)
      document.removeEventListener('visibilitychange', run)
    }
  }, [active, owner, cache, tick, replace])

  async function login(email: string, password: string, create: boolean) {
    const db = await connect()
    const { data, error } = create
      ? await db.auth.signUp({ email, password })
      : await db.auth.signInWithPassword({ email, password })
    if (error) return error.message
    if (!data.session) return 'Confirm the email from Supabase, then return here to sign in.'
    return ''
  }
  async function disconnect() {
    const db = await connect()
    const { error } = await db.auth.signOut({ scope: 'local' })
    if (error) throw error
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
    configured: !!server,
    custom: !bundled,
    user,
    login,
    disconnect,
    status,
    choice,
    resolve,
    refresh,
    resetServer: () => {
      localStorage.removeItem(configKey)
      location.reload()
    },
  }
}
export type Cloud = ReturnType<typeof useCloud>
