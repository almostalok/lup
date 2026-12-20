import { useState } from 'react'
import { downloadPlanner } from './backup'
import { type Cloud, setServer } from './cloud'
import { Heading, Modal } from './ui'
import { Devices } from './icons'
import type { Planner } from './model'

export function SyncPanel({
  cloud: c,
  today,
  saved,
  p,
}: {
  cloud: Cloud
  today: string
  saved: boolean
  p: Planner
}) {
  const [setup, configure] = useState(false)
  const [signup, create] = useState(false)
  const [busy, wait] = useState(false)
  const [notice, say] = useState('')
  const [decision, ask] = useState<{
    source: 'cloud' | 'local'
    revision: number
    local: Planner
  } | null>(null)
  const count = (x: Planner) =>
    Object.keys(x.days).length + ' days · ' + x.notes.length + ' notes · ' + x.habits.length + ' habits'
  return (
    <section className="sync-panel">
      <Heading icon={Devices} title="Device sync" />
      <div className="sync-grid">
        <div>
          <h3>{c.user ? c.status : 'One planner, every device'}</h3>
          <p>
            {c.user
              ? c.user.email
              : 'Sign in on Windows and Android to share your personal planner. Offline edits sync when you reconnect.'}
          </p>
          {c.user && <p>Disconnecting keeps this planner on this device.</p>}
        </div>
        {!c.configured ? (
          setup ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                try {
                  if (setServer(String(data.get('url')), String(data.get('key')))) location.reload()
                  else say('Check your Supabase project URL and publishable key.')
                } catch {
                  say('Could not save connection settings.')
                }
              }}
            >
              <label>
                Supabase project URL
                <input type="url" name="url" required placeholder="https://project.supabase.co" />
              </label>
              <label>
                Publishable key
                <input name="key" required placeholder="sb_publishable_…" autoComplete="off" />
              </label>
              <p>Use only your trusted Luup server. Never enter a secret or service key.</p>
              <button className="primary">Save server</button>
            </form>
          ) : (
            <div>
              <p>
                This build needs a Supabase project for cloud sync. Use the same project on both devices.
              </p>
              <button disabled={!saved} className="secondary" onClick={() => configure(true)}>
                Connect server
              </button>
            </div>
          )
        ) : !c.user ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              wait(true)
              try {
                say(
                  await c.login(String(data.get('email')).trim(), String(data.get('password')), signup),
                )
              } catch {
                say('Could not reach the server. Check your connection.')
              } finally {
                wait(false)
              }
            }}
          >
            <label>
              Email
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                required
                minLength={signup ? 8 : 1}
                autoComplete={signup ? 'new-password' : 'current-password'}
              />
            </label>
            <p>
              Signing in uploads this personal planner if your account is empty. Sample data stays here.
            </p>
            <button className="primary" disabled={!saved || busy}>
              {signup ? 'Create account' : 'Sign in and sync'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                create(!signup)
                say('')
              }}
            >
              {signup ? 'Already registered? Sign in' : 'Create an account'}
            </button>
            {c.custom && (
              <button type="button" disabled={busy} onClick={c.resetServer}>
                Change server
              </button>
            )}
          </form>
        ) : (
          <div>
            {c.choice ? (
              <>
                <p>
                  These copies have different edits. Export both before choosing one to replace the
                  other.
                </p>
                {(['local', 'cloud'] as const).map((source) => {
                  const copy = source === 'local' ? p : c.choice!.cloud.planner
                  return (
                    <div key={source} className="sync-copy">
                      <strong>{source === 'local' ? 'This device' : 'Cloud'}</strong>
                      <p>{count(copy)}</p>
                      <div className="actions">
                        <button
                          className="secondary"
                          onClick={() => downloadPlanner(copy, today + '-' + source)}
                        >
                          Export {source}
                        </button>
                        <button
                          className="primary"
                          onClick={() => ask({ source, revision: c.choice!.cloud.revision, local: p })}
                        >
                          Use {source}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </>
            ) : (
              <button className="primary" disabled={!saved} onClick={c.refresh}>
                Sync now
              </button>
            )}
            <button
              className="secondary"
              disabled={busy}
              onClick={async () => {
                wait(true)
                try {
                  await c.disconnect()
                  say('Disconnected. Local entries are still here.')
                } catch {
                  say('Unable to disconnect. Try again online.')
                } finally {
                  wait(false)
                }
              }}
            >
              Disconnect
            </button>
          </div>
        )}
      </div>
      {notice && <p role="status">{notice}</p>}
      {decision && c.choice && decision.revision === c.choice.cloud.revision && decision.local === p && (
        <Modal title="Replace planner?" close={() => ask(null)}>
          <p>
            {decision.source === 'cloud'
              ? 'Replace this device’s planner with the cloud copy?'
              : 'Replace the cloud planner with this device’s copy? Other devices will receive it too.'}
          </p>
          <button className="secondary" onClick={() => ask(null)}>
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              try {
                c.resolve(decision.source)
              } catch {
                say('Could not save your choice. Check device storage.')
              }
              ask(null)
            }}
          >
            Confirm replacement
          </button>
        </Modal>
      )}
    </section>
  )
}
