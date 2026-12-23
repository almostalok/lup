import { ShowQR, ScanButton } from './PairDevices'
import { initial } from './model'
import { same } from './merge'
import { useEffect, useState } from 'react'
import { downloadPlanner } from './backup'
import { type Cloud } from './cloud'
import { Heading, Modal } from './ui'
import { Devices } from './icons'
import type { Planner } from './model'

declare global {
  interface Window {
    luupSetup?: { available(): Promise<boolean>; connect(): Promise<string> }
  }
}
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
  const [configured, configure] = useState(false)
  useEffect(() => {
    void window.luupSetup
      ?.available()
      .then(configure)
      .catch(() => {})
  }, [])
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
              ? c.user
              : 'Connect the first device with your private Cloudflare setup. On another device, scan its QR or paste its one-time code.'}
          </p>
          {c.user && <p>Disconnecting keeps this planner on this device.</p>}
        </div>
        {!c.user ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const code = String(new FormData(e.currentTarget).get('code'))
              wait(true)
              try {
                say(await c.pair(code))
              } finally {
                wait(false)
              }
            }}
          >
            {configured && (
              <>
                <button
                  type="button"
                  className="primary"
                  disabled={busy || !saved}
                  onClick={async () => {
                    wait(true)
                    try {
                      say(await c.pair(await window.luupSetup!.connect()))
                    } catch {
                      say('Could not open the saved setup. Paste your private code below.')
                    } finally {
                      wait(false)
                    }
                  }}
                >
                  Connect this PC
                </button>
                <p>Use the private Luup Cloud setup saved on this PC. Sync can upload this planner.</p>
              </>
            )}
            <ScanButton
              cloud={c}
              busy={busy || !saved}
              wait={wait}
              say={say}
              hasData={!same(p, initial('', false))}
            />
            <label>
              Pairing code
              <input
                name="code"
                type="password"
                required
                autoComplete="off"
                placeholder="Paste your private Luup code"
              />
            </label>
            <p>Keep your code private. Pairing uploads your personal planner if the cloud is empty.</p>
            <button className="primary" disabled={busy || !saved}>
              {busy ? 'Connecting…' : 'Pair device'}
            </button>
          </form>
        ) : (
          <div>
            {!c.choice && <ShowQR cloud={c} disabled={busy || !saved || c.status !== 'Synced'} />}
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
