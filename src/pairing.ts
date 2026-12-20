import type { Pair } from './cloud'

const hex = (data: Uint8Array) => Array.from(data, (n) => n.toString(16).padStart(2, '0')).join('')
const bytes = (s: string) => Uint8Array.from(s.match(/../g)!, (v) => parseInt(v, 16))
const encode = (value: string) => new TextEncoder().encode(value)
const digest = async (value: string) =>
  hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encode(value))))
const aes = (secret: string) =>
  crypto.subtle.importKey('raw', bytes(secret), 'AES-GCM', false, ['encrypt', 'decrypt'])
async function post({ host, key }: Pair, action: string, data: Record<string, string> = {}) {
  const response = await fetch('https://' + host + '/' + action, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw new Error('Pairing unavailable')
  return response.json()
}
export async function createInvite(device: Pair) {
  // Only the displayed QR contains the decryption key. The server receives a
  // digest of the redemption credential and a sealed copy of the device key.
  const secret = hex(crypto.getRandomValues(new Uint8Array(32)))
  const ticket = await digest(await digest(secret))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encode(device.host) },
    await aes(secret),
    encode(device.key),
  )
  const encrypted = hex(iv) + hex(new Uint8Array(sealed))
  const expires = Date.now() + 120000
  const result = await post(device, 'invite', { ticket, encrypted })
  if (result.active !== true) throw Error()
  return {
    qr: 'luup:pair:v1:' + device.host + ':' + secret,
    expires,
    active: async () => (await post(device, 'status', { ticket })).active === true,
    cancel: () => post(device, 'cancel', { ticket }).catch(() => {}),
  }
}
export type Invite = Awaited<ReturnType<typeof createInvite>>
export async function redeem(qr: string) {
  const match = /^luup:pair:v1:([a-z0-9-]+\.[a-z0-9-]+\.workers\.dev):([a-f0-9]{64})$/.exec(qr)
  if (!match) throw Error('Invalid QR')
  const [, host, secret] = match
  const { encrypted } = await post({ host, key: await digest(secret) }, 'claim')
  if (typeof encrypted !== 'string' || !/^[0-9a-f]{184}$/.test(encrypted)) throw Error()
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes(encrypted.slice(0, 24)), additionalData: encode(host) },
    await aes(secret),
    bytes(encrypted.slice(24)),
  )
  const key = new TextDecoder().decode(plain)
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error()
  return { host, code: host + ':' + key }
}
