import * as T from 'three'
import { Craft, half, pi, rng, sides, type Finish } from './craft.ts'

export const band = 0x444447,
  oxide = 0x342c28,
  deep = 0x141518,
  iron = 0x5c5b56
export const rubbed = new T.MeshStandardMaterial({ color: 0x8e8a7b, roughness: 0.38, metalness: 0.62 })
export const copper = new T.MeshStandardMaterial({ color: 0xb46940, roughness: 0.329, metalness: 0.476 })
export const brassAlloy = new T.MeshStandardMaterial({ color: 0xd29453, roughness: 0.319, metalness: 0.591 })
export const blackened = new T.MeshStandardMaterial({ color: 0x2b2825, roughness: 0.567, metalness: 0.38 })
export const ferric = new T.MeshStandardMaterial({ color: 0x363638, roughness: 0.433, metalness: 0.369 })
export const head = new T.SphereGeometry(1, 7, 4)
export const hex = new T.CylinderGeometry(1, 1, 1, 6)
const grain = new Map<number, T.MeshStandardMaterial>()
// Seamless scale, fine pitting, oil streaks and iron oxide. A pair of
// shared data maps covers all of the shells and die-cast face plates.
function surface(style: number) {
  const N = 512,
    seed = rng(41109 + style)
  const data = new Uint8Array(N * N * 4)
  const random = new Float32Array(128 * 128)
  for (let j = 0; j < random.length; j++) random[j] = seed() - 0.5
  function field(x: number, y: number, m: number, n = m) {
    const A = (x * m) / N,
      B = (y * n) / N,
      i = A | 0,
      j = B | 0
    let u = A - i,
      v = B - j
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    const left = i,
      right = (i + 1) % m,
      top = j * 128,
      bottom = ((j + 1) % n) * 128
    return (
      (random[top + left] * (1 - u) + random[top + right] * u) * (1 - v) +
      (random[bottom + left] * (1 - u) + random[bottom + right] * u) * v
    )
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = 4 * (y * N + x)
      const grain = seed() - 0.5,
        flaws = field(x, y, 11) + 0.53 * field(x, y, 37) + 0.37 * field(x, y, 75)
      const age = field(x, y, 6) + 0.32 * field(x, y, 21) + 0.16 * grain
      const rust = Math.max(0, age + 0.29 * flaws - 0.238)
      const smear = field(x, y, 128, 5)
      const pit = seed() < 0.027 ? -16 : 0
      const n = grain * 17 + flaws * 24 + smear * 13 + pit
      const base = (style === 0 ? 81 : style === 1 ? 62 : 43) + n
      data[i] = Math.max(12, base + rust * 116 + (style === 2 ? 8 : -3))
      data[i + 1] = Math.max(10, base + rust * 41)
      data[i + 2] = Math.max(9, base + rust * 8 + (style === 2 ? -6 : 3))
      data[i + 3] = 255
    }
  for (let j = 0; j < 109; j++) {
    const len = seed() * 47,
      x0 = seed() * N,
      y0 = seed() * N,
      a = seed() * pi
    for (let i = 0; i < len; i++) {
      const x = (x0 + i * Math.cos(a)) & 511,
        y = (y0 + i * Math.sin(a)) & 511
      const k = (N * y + x) * 4,
        t = seed() * 20
      data[k] += t
      data[k + 1] += t
      data[k + 2] += t
    }
  }
  const map = new T.DataTexture(data, N, N, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 6
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  map.repeat.set(style === 0 ? 5 : 1, style === 0 ? 2 : 1)
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: style === 2 ? 0.009 : 0.014,
    roughness: style === 2 ? 0.604 : 0.544,
    metalness: style === 0 ? 0.412 : 0.301,
  })
}
export function mill(style = 0) {
  if (!grain.has(style)) grain.set(style, surface(style))
  return grain.get(style)!
}
export function round(path: T.Path, x: number, y: number, w: number, h: number, r: number) {
  const l = x - w / 2,
    b = y - h / 2,
    t = b + h,
    d = l + w
  path.moveTo(l + r, b)
  path.lineTo(d - r, b)
  path.quadraticCurveTo(d, b, d, b + r)
  path.lineTo(d, t - r)
  path.quadraticCurveTo(d, t, d - r, t)
  path.lineTo(l + r, t)
  path.quadraticCurveTo(l, t, l, t - r)
  path.lineTo(l, b + r)
  path.quadraticCurveTo(l, b, l + r, b)
  path.closePath()
}
export function circle(r: number) {
  const p = new T.Shape()
  p.absarc(0, 0, r, 0, 2 * pi, false)
  return p
}
export function rectangle(w: number, h: number, r = 0.025) {
  const s = new T.Shape()
  round(s, 0, 0, w, h, r)
  return s
}
export function solid(p: T.Shape, depth: number, bevel = 0, n = 10) {
  return new T.ExtrudeGeometry(p, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: n,
  })
}
export function hoop(r: number, t: number, n = 32) {
  return new T.TorusGeometry(r, t, 7, n)
}
export function rivet(k: Craft, x: number, y: number, z: number, r = 0.026, m: Finish = rubbed) {
  k.put(head, m, [x, y, z], [r, r, r * 0.739])
}
export function boss(k: Craft, x: number, y: number, z: number, r = 0.033, m: Finish = rubbed) {
  k.put(hex, m, [x, y, z], [r, r, r], [half, 0, 0])
  k.put(hex, blackened, [x, y, z + r * 0.541], [r * 0.481, r * 0.221, r * 0.481], [half, 0, 0])
}
export function fasteners(
  k: Craft,
  cx: number,
  cy: number,
  z: number,
  r: number,
  n: number,
  t: number,
  m: Finish = rubbed,
) {
  for (let j = 0; j < n; j++) {
    const a = (2 * pi * (j + 0.5)) / n
    boss(k, cx + r * Math.sin(a), cy + r * Math.cos(a), z, t, m)
  }
}
export function valve(k: Craft, x: number, y: number, z: number, r: number, mat: Finish = copper) {
  k.tube(brassAlloy, x, y, z - 0.052, 0.029, 0.129, 1, 12, 0, half)
  k.tube(mat, x, y, z, 0.041, 0.037, 1, 13, 0, half)
  k.ring(mat, x, y, z, r, r * 0.113)
  for (let i = 0; i < 5; i++) {
    const a = i * 0.4 * pi
    k.rod(mat, [x, y, z], [x + Math.sin(a) * r, y + Math.cos(a) * r, z], r * 0.067, 6)
  }
  boss(k, x, y, z + 0.028, 0.019)
}
export function collars(k: Craft, x: number, y: number, z: number, r: number, m: Finish = rubbed) {
  for (const s of sides) k.tube(m, x, y + s * 0.024, z, r, 0.043, 1, 20)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * pi) / 4
    k.put(hex, m, [x + Math.sin(a) * r * 0.82, y, z + Math.cos(a) * r * 0.82], [r * 0.085, 0.118, r * 0.085])
  }
}
