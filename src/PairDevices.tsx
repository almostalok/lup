import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import type { Cloud } from './cloud'
import { redeem, type Invite } from './pairing'
import { Modal } from './ui'
import { Devices } from './icons'
const scanner = registerPlugin<{ scan: () => Promise<{ value?: string }> }>('PairScanner')
export function ScanButton({
  cloud,
  busy,
  wait,
  say,
  hasData,
}: {
  cloud: Cloud
  busy: boolean
  wait: (v: boolean) => void
  say: (s: string) => void
  hasData: boolean
}) {
  const [pending, setPending] = useState<{ host: string; code: string } | null>(null)
  const android = Capacitor.getPlatform() === 'android'
  const camera = useRef<HTMLInputElement>(null)
  const file = useRef<HTMLInputElement>(null)
  async function fromImage(image: File) {
    if (image.size > 16000000) throw Error()
    const url = URL.createObjectURL(image)
    try {
      const picture = new Image()
      picture.src = url
      await picture.decode()
      const ratio = Math.min(1, 1700 / Math.max(picture.width, picture.height))
      const canvas = document.createElement('canvas')
      canvas.width = picture.width * ratio
      canvas.height = picture.height * ratio
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(picture, 0, 0, canvas.width, canvas.height)
      const { default: read } = await import('jsqr')
      const result = read(
        ctx.getImageData(0, 0, canvas.width, canvas.height).data,
        canvas.width,
        canvas.height,
      )
      if (!result) throw Error()
      return { value: result.data }
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  async function scan(image?: File) {
    wait(true)
    say('')
    try {
      const { value } = image ? await fromImage(image) : await scanner.scan()
      if (!value) return
      if (!value.startsWith('luup:pair:v1:')) {
        say('Scan the QR shown in Luup on the paired device.')
        return
      }
      try {
        const device = await redeem(value)
        if (hasData) setPending(device)
        else say(await cloud.pair(device.code))
      } catch {
        say('This QR is unavailable. Check your connection and show a new QR on the paired device.')
      }
    } catch {
      say(
        image
          ? 'No readable QR found. Try a clearer photo or paste the one-time code.'
          : 'Scanner unavailable. Use a QR photo or paste the one-time code.',
      )
    } finally {
      wait(false)
    }
  }
  return (
    <>
      {!android && matchMedia('(pointer:coarse)').matches && (
        <>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Take pairing photo"
            style={{ display: 'none' }}
            ref={camera}
            onChange={(e) => {
              const image = e.target.files?.[0]
              e.target.value = ''
              if (image) void scan(image)
            }}
          />
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => camera.current?.click()}
          >
            <Devices />
            Scan QR with camera
          </button>
        </>
      )}
      <input
        hidden
        style={{ display: 'none' }}
        ref={file}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const image = e.target.files?.[0]
          e.target.value = ''
          if (image) void scan(image)
        }}
      />
      <button
        className="primary"
        type="button"
        disabled={busy}
        onClick={() => (android ? void scan() : file.current?.click())}
      >
        <Devices />
        {android ? 'Scan QR code' : 'Scan QR from photo'}
      </button>
      {android && (
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          Scan QR from photo
        </button>
      )}
      <p>On the paired device, open Me → Device sync → Show QR code. Scan only your own screen.</p>
      {pending && (
        <Modal title="Connect this planner?" close={() => setPending(null)}>
          <p>
            You have entries on this phone. Only connect if {pending.host} matches the address shown on
            your computer. Sync can upload your planner.
          </p>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={async () => {
              wait(true)
              try {
                say(await cloud.pair(pending.code))
                setPending(null)
              } finally {
                wait(false)
              }
            }}
          >
            Connect and sync
          </button>
        </Modal>
      )}
    </>
  )
}
export function ShowQR({ cloud, disabled }: { cloud: Cloud; disabled: boolean }) {
  const [open, show] = useState(false)

  return (
    <>
      <button className="secondary" disabled={disabled} onClick={() => show(true)}>
        <Devices />
        Show QR code
      </button>
      {open && <PairDialog cloud={cloud} close={() => show(false)} />}
    </>
  )
}
function PairDialog({ cloud, close }: { cloud: Cloud; close: () => void }) {
  const [issue] = useState(() => cloud.invite)
  const [counter, renew] = useState(0)
  const [invite, setInvite] = useState<Invite | null>(null)
  const [message, setMessage] = useState('Preparing QR…')
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    let stopped = false,
      timer = 0,
      current: Invite | undefined,
      checking = false,
      last = 0
    setInvite(null)
    setMessage('Preparing QR…')
    function end(text: string) {
      clearInterval(timer)
      setInvite(null)
      setMessage(text)
    }
    issue()
      .then((next) => {
        if (stopped) {
          void next.cancel()
          return
        }
        current = next
        function tick() {
          const left = Math.ceil((next.expires - Date.now()) / 1000)
          setSeconds(left)
          if (left <= 0) {
            end('This QR has expired.')
            return
          }
          if (!checking && Date.now() - last > 2500) {
            last = Date.now()
            checking = true
            next
              .active()
              .then((active) => {
                if (!stopped && !active) end('QR used or replaced. Check your phone for sync status.')
              })
              .catch(() => {})
              .finally(() => {
                checking = false
              })
          }
        }
        setInvite(next)
        timer = window.setInterval(tick, 500)
        tick()
      })
      .catch(() => {
        if (!stopped) end('Could not create a QR. Check your connection.')
      })
    return () => {
      stopped = true
      clearInterval(timer)
      void current?.cancel()
    }
  }, [issue, counter])
  return (
    <Modal title="Pair your phone" close={close}>
      {invite ? (
        <div className="qr-panel">
          <p>
            On another device, open <strong>Me → Device sync → Scan QR</strong> or use a QR photo.
          </p>
          <QRCodeSVG
            value={invite.qr}
            size={252}
            level="M"
            marginSize={4}
            title="One-time Luup pairing QR"
          />
          <strong>
            One scan · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} left
          </strong>
          <small>{cloud.user}</small>
          <details>
            <summary>One-time pairing code</summary>
            <input
              aria-label="One-time code"
              readOnly
              value={invite.qr}
              onFocus={(e) => e.currentTarget.select()}
            />
            <p>Select and copy this code to your other device. It expires with this QR.</p>
          </details>
          <p>Keep this screen private. Scanning grants access to your planner.</p>
        </div>
      ) : (
        <>
          <p role="status">{message}</p>
          {message !== 'Preparing QR…' && (
            <button className="primary" onClick={() => renew((c) => c + 1)}>
              Show new QR
            </button>
          )}
        </>
      )}
    </Modal>
  )
}
