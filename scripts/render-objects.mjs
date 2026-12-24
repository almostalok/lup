import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'

// Orthographic studio renders of fluted copper tubes, baked once for the section transitions.
const { cos, sin, PI, exp, pow, abs } = Math,
  tau = PI * 2,
  size = 768
const dir = new URL('../src/landing/objects/', import.meta.url)
await mkdir(dir, { recursive: true })
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x]
const unit = (v) => {
  const n = Math.hypot(...v)
  return v.map((x) => x / n)
}
const shapes = {
  lens: (t) => [0.93 * cos(t), 0.58 * sin(t) + 0.22 * cos(t), 0.69 * sin(t)],
  coil: (t) => [
    (0.76 + 0.24 * cos(5 * t)) * cos(t),
    (0.76 + 0.24 * cos(5 * t)) * sin(t) * 0.78,
    0.37 * sin(5 * t),
  ],
  fold: (t) => [
    (0.72 + 0.32 * cos(2 * t)) * cos(3 * t),
    (0.72 + 0.32 * cos(2 * t)) * sin(3 * t),
    0.43 * sin(2 * t),
  ],
  link: (t) => [0.86 * cos(t), 0.56 * sin(2 * t) - 0.19 * cos(t), 0.42 * sin(t)],
  bloom: (t) => [
    (0.77 + 0.23 * sin(3 * t)) * cos(t),
    (0.77 + 0.23 * sin(3 * t)) * sin(t),
    0.34 * cos(3 * t),
  ],
}
for (const [name, curve] of Object.entries(shapes)) {
  const depth = new Float32Array(size * size).fill(-10),
    data = Buffer.alloc(size * size * 4)
  const radius = { lens: 0.31, coil: 0.174, fold: 0.172, link: 0.19, bloom: 0.25 }[name]
  for (let i = 0; i < 4200; i++) {
    const t = (tau * i) / 4200,
      p = curve(t),
      tangent = unit(curve(t + 0.001).map((v, j) => v - p[j]))
    const a = unit(cross(tangent, [0, 0, 1])),
      b = cross(tangent, a)
    for (let j = 0; j < 640; j++) {
      const u = (tau * j) / 640,
        rib = u * 16 + 2 * t,
        r = radius * (1 + 0.014 * cos(rib)),
        v = u + 0.19 * sin(rib)
      const ca = cos(u) * r,
        cb = sin(u) * r
      const x = Math.round(size * (0.5 + 0.377 * (p[0] + ca * a[0] + cb * b[0])))
      const y = Math.round(size * (0.5 + 0.377 * (p[1] + ca * a[1] + cb * b[1])))
      const k = y * size + x,
        z = p[2] + ca * a[2] + cb * b[2]
      if (z < depth[k]) continue
      depth[k] = z
      const nx = cos(v) * a[0] + sin(v) * b[0],
        ny = cos(v) * a[1] + sin(v) * b[1],
        nz = cos(v) * a[2] + sin(v) * b[2]
      const light = -0.38 * nx - 0.8 * ny + 0.46 * nz
      const sheen =
        exp(-pow((light - 0.83) * 14, 2)) +
        0.65 * exp(-pow((light + 0.59) * 21, 2)) +
        0.9 * pow(1 - abs(nz), 4)
      const intensity = 0.63 + 0.29 * light + 0.2 * z + 0.24 * sin(6 * light) + 0.09 * cos(rib)
      data[k * 4] = Math.max(27, Math.min(255, 330 * intensity + 255 * sheen))
      data[k * 4 + 1] = Math.max(8, Math.min(255, 120 * intensity ** 2 + 191 * sheen))
      data[k * 4 + 2] = Math.max(3, Math.min(255, 47 * intensity ** 3 + 149 * sheen))
      data[k * 4 + 3] = 255
    }
  }
  const out = await sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .resize(256)
    .webp({ quality: 91 })
    .toBuffer()
  await writeFile(new URL(name + '.webp', dir), out)
}
