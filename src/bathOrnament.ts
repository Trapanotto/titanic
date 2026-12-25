import * as T from 'three'
import { Craft, brass, light, pi, half, sides } from './craft.ts'
import { border } from './joinery.ts'
import { enamel } from './yard.ts'

export const teak = '20',
  lapis = 0x163d52,
  jade = 0x25746e,
  ivory = 0xf3e8cc,
  bronze = 0x745022,
  saffron = 0xc99d54
type Style = 'iznik' | 'plain' | 'star' | 'frieze' | 'lattice'
const finishes = new Map<Style, T.MeshStandardMaterial>()
const sections = new Map<string, T.MeshStandardMaterial>()

// All the tiles are drawn for this interior. Reuse the five ceramic designs at
// the pitch of the actual wall, even where the wall ends beside a door.
function glaze(style: Style) {
  const cached = finishes.get(style)
  if (cached) return cached
  const c = document.createElement('canvas')
  c.width = c.height = 768
  const g = c.getContext('2d')!
  const ink = style === 'star' ? '#623023' : '#113648',
    pearl = '#f9eccb'
  const stroke = (fill: string, line: string, w: number) => {
    g.fillStyle = fill
    g.fill()
    if (w) {
      g.lineWidth = w
      g.strokeStyle = line
      g.stroke()
    }
  }
  function rosette(
    x: number,
    y: number,
    r: number,
    q: number,
    n: number,
    phase: number,
    fill: string,
    line: string,
    w: number,
  ) {
    g.beginPath()
    for (let i = 0; i < 2 * n; i++) {
      const a = phase + (pi * i) / n,
        R = i % 2 ? q : r
      const u = x + R * Math.sin(a),
        v = y + R * Math.cos(a)
      if (i === 0) g.moveTo(u, v)
      else g.lineTo(u, v)
    }
    g.closePath()
    stroke(fill, line, w)
  }
  function oval(x: number, y: number, w: number, h: number, a: number, col: string, border = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, 2 * pi)
    stroke(col, ink, border)
  }
  if (style === 'lattice') {
    // Geometric openwork in front of the back-lit false sidelights.
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 6; j++) {
        const x = i * 128,
          y = j * 128
        for (const scale of [1, 0.596]) {
          g.beginPath()
          for (let s = 0; s <= 16; s++) {
            const a = (s * pi) / 8,
              r = scale * (s % 2 ? 0.726 : 1) * 74
            if (!s) g.moveTo(x, y + r)
            else g.lineTo(x + r * Math.sin(a), y + r * Math.cos(a))
          }
          g.strokeStyle = '#49261a'
          g.lineWidth = 11
          g.stroke()
          g.strokeStyle = '#c68444'
          g.lineWidth = 3
          g.stroke()
        }
        rosette(x, y, 22, 10, 8, 0, '#ba8035', '#643c1e', 4)
      }
  } else {
    const n = style === 'plain' ? 8 : 4,
      size = 768 / n
    g.fillStyle = style === 'star' ? '#b48459' : style === 'plain' ? '#b0b1a5' : ink
    g.fillRect(0, 0, 768, 768)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const X = i * size,
          Y = j * size,
          x = X + size * 0.5,
          y = Y + size * 0.5
        g.fillStyle =
          style === 'plain'
            ? ['#e9e4d7', '#efeadd', '#e9e5da', '#e6e5dc'][(3 * i + j * j) % 4]
            : style === 'star'
              ? '#dbb587'
              : style === 'frieze'
                ? '#102b48'
                : '#198583'
        g.fillRect(X + 1, Y + 1, size - 2, size - 2)
        g.fillStyle = 'rgba(255,255,252,.36)'
        g.fillRect(X + 2, Y + 2, size - 4, 3)
        g.fillRect(X + 2, Y + 2, 2, size - 4)
        if (style === 'plain') continue
        if (style === 'star') {
          rosette(x, y, 95, 73, 8, 0, pearl, ink, 6)
          rosette(x, y, 74, 52, 8, 0, '#9e5333', '#c99653', 4)
          rosette(x, y, 57, 43, 8, 0, '#ce9556', ink, 4)
          rosette(x, y, 44, 19, 8, 0, pearl, ink, 3)
          oval(x, y, 13, 13, 0, ink)
        } else {
          rosette(x, y, 95, 70, 8, pi / 8, style === 'frieze' ? '#276664' : '#3cb3a0', ink, 4)
          rosette(x, y, 87, 54, 8, pi / 8, '#174063', pearl, 4)
          for (let a = 0; a < 8; a++) {
            const t = (pi * (a + 0.5)) / 4,
              s = Math.sin(t),
              v = Math.cos(t)
            oval(x + 48 * s, y + 48 * v, 10, 25, -t, a % 2 ? '#82cac0' : pearl)
            oval(x + 50 * s, y + 50 * v, 3, 15, -t, a % 2 ? ink : '#248779')
            oval(x + 75 * s, y + 75 * v, 4.4, 4.4, 0, '#e0b550')
          }
          rosette(x, y, 29, 21, 8, 0, '#2d9c91', pearl, 3)
          oval(x, y, 12, 12, 0, style === 'frieze' ? '#dbc270' : '#a24b27', 3)
        }
      }
    if (style !== 'plain')
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n; j++) {
          const x = i * size,
            y = j * size
          rosette(x, y, 52, 21, 4, 0, ink, pearl, 3)
          rosette(x, y, 26, 11, 4, 0, '#e6ba64', ink, 2)
          oval(x, y, 6, 6, 0, pearl)
        }
  }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: style === 'plain' ? 0.006 : 0.012,
    roughness: style === 'star' ? 0.56 : 0.349,
    alphaTest: style === 'lattice' ? 0.47 : 0,
  })
  finishes.set(style, material)
  return material
}
export function tiling(style: Style, x: number, y: number) {
  const key = style + '-' + x + '-' + y
  const hit = sections.get(key)
  if (hit) return hit
  const m = glaze(style).clone()
  const t = m.map!.clone()
  t.repeat.set(x, y)
  t.needsUpdate = true
  m.map = m.bumpMap = t
  sections.set(key, m)
  return m
}

export function pendant(k: Craft, x: number, h: number, z: number, small = false) {
  const a = new Craft()
  a.tube(bronze, 0, -0.051, 0, 0.091, 0.089, 1.492, 12)
  a.tube(brass, 0, -0.153, 0, 0.013, 0.186)
  a.ball(brass, 0, -0.187, 0, 0.039)
  a.tube(bronze, 0, -0.264, 0, 0.156, 0.101, 0.351, 8, pi / 8)
  a.tube(light, 0, -0.433, 0, 0.117, 0.248, 1, 8, pi / 8)
  a.tube(bronze, 0, -0.625, 0, 0.057, 0.111, 2.706, 8, pi / 8)
  for (const y of [-0.301, -0.328, -0.551, -0.577]) {
    a.tube(brass, 0, y, 0, 0.158, 0.019, 1, 8, pi / 8)
  }
  for (let j = 0; j < 8; j++) {
    const ang = ((j + 0.5) * pi) / 4,
      u = 0.148 * Math.sin(ang),
      v = 0.148 * Math.cos(ang)
    a.tube(bronze, u, -0.441, v, 0.012, 0.24, 1, 6)
    const U = 0.148 * Math.sin(ang + pi / 8),
      V = 0.148 * Math.cos(ang + pi / 8)
    for (const s of sides) {
      const b = ang + pi / 8 + (s * pi) / 8
      a.rod(brass, [0.148 * Math.sin(b), -0.438, 0.148 * Math.cos(b)], [U, -0.328, V], 0.006, 5)
      a.rod(brass, [0.148 * Math.sin(b), -0.438, 0.148 * Math.cos(b)], [U, -0.55, V], 0.006, 5)
    }
    a.tube(brass, u, -0.604, v, 0.009, 0.055, 1, 6)
  }
  a.ball(brass, 0, -0.691, 0, 0.022, 0.043, 0.022)
  k.merge(a, x, h, z, 0, small ? 0.609 : 0.827)
}

const grout = 0x143444
export function tiledPanel(k: Craft, x: number, z: number, w: number, yaw: number) {
  const a = new Craft(),
    n = Math.ceil(w / 1.158),
    u = w / n
  a.box(teak, 0, 0.348, 0.041, w, 0.696, 0.082)
  for (let i = 0; i < n; i++) {
    const mid = (i + 0.5) * u - w / 2
    a.box('1', mid, 0.366, 0.088, u - 0.103, 0.453, 0.028)
    border(a, mid, 0.366, 0.107, u - 0.087, 0.466, teak, 0.024)
    border(a, mid, 0.366, 0.108, u - 0.159, 0.397, brass, 0.008)
    a.box(tiling('iznik', 1, 2), mid, 1.577, 0.043, u - 0.074, 1.446, 0.07)
    for (const y of [0.823, 2.365]) a.box(tiling('frieze', 1, 0.25), mid, y, 0.054, u, 0.143, 0.078)
    for (const s of sides) {
      a.box(grout, mid + s * (u / 2 - 0.04), 1.583, 0.049, 0.077, 1.38, 0.072)
      a.box(saffron, mid + s * (u / 2 - 0.076), 1.583, 0.086, 0.012, 1.392, 0.011)
    }
  }
  for (const y of [0.092, 0.662, 0.723, 2.476]) {
    a.box(teak, 0, y, 0.086, w, 0.068, 0.094)
    a.box(brass, 0, y + 0.034, 0.121, w, 0.011, 0.016)
  }
  a.box('22/4/.25', 0, 2.536, 0.067, w, 0.103, 0.091)
  a.box(brass, 0, 2.629, 0.06, w, 0.085, 0.164)
  k.merge(a, x, 0, z, yaw)
}

const flat = new T.PlaneGeometry()
const glow = new T.MeshBasicMaterial({ color: 0xffd698 })
export function screen(k: Craft, x: number, z: number, yaw: number) {
  const a = new Craft()
  a.box(teak, 0, 1.712, 0.128, 1.178, 1.436, 0.081)
  a.box(glow, 0, 1.797, 0.175, 0.875, 1.046, 0.016)
  a.put(flat, tiling('lattice', 1, 1), [0, 1.797, 0.191], [0.893, 1.063, 1])
  border(a, 0, 1.797, 0.21, 0.886, 1.068, teak, 0.051)
  border(a, 0, 1.797, 0.232, 0.956, 1.134, brass, 0.012)
  for (const s of sides) {
    a.box('22/.25/2', s * 0.524, 1.712, 0.189, 0.064, 1.374, 0.047)
    for (let i = 0; i < 6; i++) {
      const h = i * 0.048
      a.box(teak, s * (0.411 - 0.027 * i), 2.085 + h, 0.218, 0.081 + i * 0.063, 0.054, 0.026)
    }
  }
  a.box(teak, 0, 1.226, 0.232, 1.07, 0.078, 0.094)
  a.box('22/1/.25', 0, 1.125, 0.176, 1.009, 0.088, 0.021)
  k.merge(a, x, 0, z, yaw)
}

let canopy: T.SphereGeometry
function hood(k: Craft) {
  canopy ??= new T.SphereGeometry(1, 28, 10, 0, pi, 0, half)
  k.put(canopy, brass, [0, 2.342, 0], [0.786, 0.299, 0.441])
  k.tube(bronze, 0, 2.343, 0, 0.791, 0.043, 1, 32, 0, 0, 0, 0.55)
  for (let i = 0; i < 13; i++) {
    const a = (i * pi) / 12,
      u = 0.755 * Math.cos(a),
      v = 0.419 * Math.sin(a)
    k.tube(brass, u, 2.297, v, 0.017, 0.062, 1, 6)
  }
}
// The opening remains clear up to 2.09 m throughout the centre of the passage.
export function arch(
  k: Craft,
  x: number,
  z: number,
  yaw: number,
  title: string,
  ornate = false,
  reverse = 'PASSAGE',
) {
  const a = new Craft()
  for (const s of sides) {
    const u = s * 0.678
    a.box(teak, u, 1.132, 0, 0.123, 2.264, 0.197)
    a.box(brass, s * 0.632, 1.125, 0.103, 0.012, 2.223, 0.012)
    for (const y of [0.126, 1.991, 2.187]) {
      a.box('1', u, y, 0, 0.161, 0.172, 0.213)
      a.box(brass, u, y + 0.066, 0.107, 0.162, 0.024, 0.022)
    }
    if (ornate)
      for (let i = 0; i < 4; i++) {
        a.box(teak, s * (0.573 - 0.034 * i), 1.997 + 0.048 * i, 0, 0.107 + 0.069 * i, 0.054, 0.162)
      }
  }
  a.box(teak, 0, 2.197, 0, 1.523, 0.243, 0.218)
  a.box(brass, 0, 2.073, 0.113, 1.554, 0.021, 0.029)
  a.box(enamel(title), 0, 2.192, 0.124, 1.152, 0.186, 0.019)
  a.box(enamel(reverse), 0, 2.192, -0.124, 1.152, 0.186, 0.019, pi)
  a.box(brass, 0, 2.073, -0.113, 1.554, 0.021, 0.029)
  for (const s of sides) {
    a.box(brass, s * 0.633, 1.128, -0.103, 0.012, 2.225, 0.012)
    a.box('22/.25/2', s * 0.693, 1.12, -0.105, 0.062, 1.663, 0.017)
    a.box('22/.25/2', s * 0.693, 1.12, 0.105, 0.062, 1.663, 0.017)
    for (const d of sides) {
      a.tube(brass, d * 0.673, 2.188, s * 0.114, 0.052, 0.017, 1, 8, 0, half)
    }
  }
  if (ornate) {
    hood(a)
    a.put(canopy, brass, [0, 2.342, 0], [0.786, 0.299, 0.441], [0, pi, 0])
    for (let i = 0; i < 13; i++) {
      const ang = (i * pi) / 12
      a.tube(brass, 0.755 * Math.cos(ang), 2.297, -0.419 * Math.sin(ang), 0.017, 0.062, 1, 6)
    }
  } else a.box('1', 0, 2.339, 0.016, 1.561, 0.067, 0.224)
  k.merge(a, x, 0, z, yaw)
}
export function post(k: Craft, x: number, z: number) {
  k.shade(x, z, 0.866)
  k.box(teak, x, 1.328, z, 0.147, 2.656, 0.147)
  for (const y of [0.051, 0.189, 2.281, 2.348, 2.437, 2.542]) {
    const w = y > 2.29 ? 0.243 + 0.59 * (y - 2.29) : 0.209
    k.box('1', x, y, z, w, 0.082, w)
    k.box(brass, x, y + 0.041, z, w + 0.007, 0.012, w + 0.007)
  }
  for (const s of sides) {
    // Carved teak on all four faces: a sunk field with a chain of lozenges.
    k.box('1', x, 1.232, z + s * 0.071, 0.105, 1.968, 0.012)
    k.box('1', x + s * 0.071, 1.232, z, 0.012, 1.968, 0.105)
    for (let j = 0; j < 12; j++) {
      const y = 0.33 + j * 0.164
      k.box(teak, x, y, z + s * 0.077, 0.066, 0.066, 0.02, 0, 0, pi / 4)
      k.box(teak, x + s * 0.077, y, z, 0.02, 0.066, 0.066, 0, pi / 4)
      k.ball(teak, x, y + 0.082, z + s * 0.078, 0.014)
      k.ball(teak, x + s * 0.078, y + 0.082, z, 0.014)
    }
    for (const q of sides) k.tube(brass, x + 0.071 * s, 1.228, z + 0.071 * q, 0.009, 2.014, 1, 6)
  }
}
