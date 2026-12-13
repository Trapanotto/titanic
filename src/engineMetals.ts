import * as T from 'three'
import { Craft, brass, cream, dark, light, half, pi, sides, rng, type XYZ, type Finish } from './craft.ts'

// Low-gloss castings, polished journals and rolled steel read differently
// even in the spill from a single lamp. Share this finish set across visits.
let brushed: T.CanvasTexture | undefined
let checker: T.MeshStandardMaterial | undefined
export const cold = new T.MeshStandardMaterial({ color: 0xbcc5c3, metalness: 0.847, roughness: 0.217 })
export const iron = new T.MeshStandardMaterial({ color: 0x313738, metalness: 0.412, roughness: 0.53 })
export const green = new T.MeshStandardMaterial({ color: 0x526a64, metalness: 0.433, roughness: 0.375 })
export const cast = new T.MeshStandardMaterial({ color: 0x76817d, metalness: 0.369, roughness: 0.492 })
export const bronze = new T.MeshStandardMaterial({ color: 0xc47a40, metalness: 0.805, roughness: 0.268 })
export const copper = new T.MeshStandardMaterial({ color: 0xb8633d, metalness: 0.743, roughness: 0.314 })
export const jacket = new T.MeshStandardMaterial({ color: 0xcecec2, metalness: 0.44, roughness: 0.375 })
export const lagged = new T.MeshStandardMaterial({ color: 0xd4d0c0, roughness: 0.785 })
export const rust = new T.MeshStandardMaterial({ color: 0x902d26, roughness: 0.408, metalness: 0.408 })
export const oil = new T.MeshStandardMaterial({
  color: 0x904117,
  emissive: 0x4d210d,
  metalness: 0.207,
  roughness: 0.108,
})
export const graphite = 0x161c1f
export const creamSteel = 0xbab3a3
export const fixedY = 1.716
export const axis = 5.13
export const stripe = 0xbf934d
const cap = new T.SphereGeometry(1, 8, 6)
export function stud(k: Craft, x: number, y: number, z: number, r = 0.027, mat: Finish = iron) {
  k.put(cap, mat, [x, y, z], [r, r, r])
}
export function texturedPlate() {
  if (checker) return checker
  const c = document.createElement('canvas')
  const d = c.getContext('2d')!
  c.width = c.height = 512
  d.fillStyle = '#cec9b9'
  d.fillRect(0, 0, 512, 512)
  const n = rng(48348)
  for (let j = 0; j < 4200; j++) {
    d.fillStyle = n() < 0.5 ? '#7358422a' : '#efedd81d'
    d.fillRect(n() * 512, n() * 512, 2 + n() * 12, 0.21 + n() * 3)
  }
  for (let j = 0; j < 18002; j++) {
    d.fillStyle = n() < 0.5 ? '#3a45321c' : '#edeede2e'
    d.fillRect(n() * 512, n() * 512, 1 + n() * 2, 1 + n() * 2)
  }
  brushed = new T.CanvasTexture(c)
  brushed.colorSpace = T.SRGBColorSpace
  brushed.wrapS = brushed.wrapT = T.RepeatWrapping
  brushed.anisotropy = 8
  for (const m of [green, cast, iron, jacket, copper, bronze, lagged]) {
    m.map = brushed
    m.bumpMap = brushed
    m.bumpScale = m === lagged ? 0.006 : 0.0023
  }
  const p = document.createElement('canvas')
  p.width = p.height = 512
  const g = p.getContext('2d')!
  g.fillStyle = '#504f4a'
  g.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 16; j++)
    for (let q = 0; q < 16; q++) {
      g.save()
      g.translate(j * 32 + 16, q * 32 + 16)
      g.rotate((j + q) % 2 ? pi / 4 : -pi / 4)
      g.fillStyle = '#353839'
      g.fillRect(-14, -5, 28, 9)
      g.fillStyle = '#72726c'
      g.fillRect(-13, -4, 26, 6)
      g.fillStyle = '#969589'
      g.fillRect(-12, -4, 24, 1)
      g.restore()
    }
  for (let j = 0; j < 25821; j++) {
    g.fillStyle = n() < 0.5 ? '#17181a1f' : '#dedac621'
    g.fillRect(n() * 512, n() * 512, n() * 4, n() * 3)
  }
  const map = new T.CanvasTexture(p)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.repeat.set(2, 2)
  return (checker = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0041,
    roughness: 0.576,
    metalness: 0.425,
  }))
}
export function six(
  k: Craft,
  x: number,
  y: number,
  z: number,
  r: number,
  side: 'x' | 'y' | 'z',
  material: Finish = cold,
) {
  k.tube(material, x, y, z, r, r * 1.281, 1, 6, 0, side === 'z' ? half : 0, side === 'x' ? half : 0)
}
export function flange(
  k: Craft,
  x: number,
  y: number,
  z: number,
  r: number,
  side: 'x' | 'y' | 'z',
  m: Finish = iron,
  n = 8,
) {
  const w = r * 0.217
  for (const q of sides) {
    const d = w * 0.551 * q
    k.tube(
      m,
      x + (side === 'x' ? d : 0),
      y + (side === 'y' ? d : 0),
      z + (side === 'z' ? d : 0),
      r * 1.392,
      w,
      1,
      22,
      0,
      side === 'z' ? half : 0,
      side === 'x' ? half : 0,
    )
  }
  for (let j = 0; j < n; j++) {
    const t = (2 * pi * j) / n
    const u = 1.211 * r * Math.sin(t),
      v = 1.211 * r * Math.cos(t)
    const px = x + (side === 'x' ? 0 : u),
      py = y + (side === 'y' ? 0 : v),
      pz = z + (side === 'x' ? u : side === 'y' ? v : 0)
    k.tube(cold, px, py, pz, 0.096 * r, 0.616 * r, 1, 6, 0, side === 'z' ? half : 0, side === 'x' ? half : 0)
  }
}

// Form the sweep of pipe bends in local coordinates. A single cached elbow
// is shared by left- and right-hand runs through the engine’s repeated bays.
const tubing = new Map<string, T.TubeGeometry>()
export function pipe(k: Craft, m: Finish, r: number, points: XYZ[], bend = r * 1.58, segments = 12) {
  const offset = new T.Vector3(...points[0])
  const vectors = points.map((p) => new T.Vector3(...p).sub(offset))
  const key =
    r +
    '/' +
    bend +
    '/' +
    segments +
    '/' +
    vectors
      .map((v) =>
        v
          .toArray()
          .map((x) => x.toFixed(4))
          .join(','),
      )
      .join(':')
  let geo = tubing.get(key)
  if (!geo) {
    const path = new T.CurvePath<T.Vector3>()
    let last = vectors[0]
    for (let j = 1; j < vectors.length - 1; j++) {
      const point = vectors[j]
      const a = vectors[j - 1].clone().sub(point),
        b = vectors[j + 1].clone().sub(point)
      const cut = Math.min(bend, a.length() * 0.47, b.length() * 0.47)
      const before = a.setLength(cut).add(point)
      const after = b.setLength(cut).add(point)
      path.add(new T.LineCurve3(last, before))
      path.add(new T.QuadraticBezierCurve3(before, point, after))
      last = after
    }
    path.add(new T.LineCurve3(last, vectors[vectors.length - 1]))
    geo = new T.TubeGeometry(
      path,
      Math.max(24, Math.min(91, Math.ceil(path.getLength() / Math.max(0.033, r * 0.33)))),
      r,
      segments,
    )
    tubing.set(key, geo)
  }
  k.put(geo, m, points[0])
}
export function wheel(k: Craft, x: number, y: number, z: number, r: number, m: Finish = rust) {
  k.ring(m, x, y, z, r, 0.084 * r)
  k.tube(iron, x, y, z, 0.243 * r, 0.179 * r, 1, 16, 0, half)
  six(k, x, y, z + 0.135 * r, 0.147 * r, 'z', brass)
  for (let j = 0; j < 6; j++) {
    const u = (j * pi) / 3
    k.rod(m, [x, y, z - 0.041 * r], [x + Math.sin(u) * r, y + Math.cos(u) * r, z], 0.059 * r)
  }
}
export function lamp(k: Craft, x: number, y: number, z: number, scale = 1) {
  const a = new Craft()
  a.tube(iron, 0, 0.198, 0, 0.082, 0.074, 0.879)
  a.tube(cream, 0, 0.119, 0, 0.224, 0.104, 0.342, 24)
  a.ring(dark, 0, 0.067, 0, 0.217, 0.014, half)
  a.ball(light, 0, -0.025, 0, 0.087, 0.151, 0.087)
  for (let j = 0; j < 6; j++) {
    const u = (j * pi) / 3,
      dx = Math.sin(u),
      dz = Math.cos(u)
    a.rod(iron, [dx * 0.118, 0.061, dz * 0.118], [dx * 0.118, -0.156, dz * 0.118], 0.007)
    a.rod(iron, [dx * 0.118, -0.156, dz * 0.118], [dx * 0.039, -0.199, dz * 0.039], 0.007)
  }
  for (const v of [-0.057, -0.151]) a.ring(brass, 0, v, 0, 0.118, 0.006, half)
  a.tube(iron, 0, -0.201, 0, 0.047, 0.017)
  k.merge(a, x, y, z, 0, scale)
}
export function oiler(a: Craft, x: number, y: number, z: number, n = 4) {
  const w = 0.117 * n + 0.04
  a.box(bronze, x, y + 0.172, z, w, 0.198, 0.118)
  a.box(brass, x, y + 0.281, z, w + 0.026, 0.027, 0.152)
  a.box(iron, x, y + 0.056, z, w + 0.021, 0.033, 0.151)
  for (let j = 0; j < n; j++) {
    const px = x + 0.117 * (j - (n - 1) / 2)
    a.tube(brass, px, y + 0.036, z + 0.012, 0.023, 0.078, 1, 8)
    a.tube(copper, px, y - 0.132, z + 0.012, 0.009, 0.263, 1, 8)
    a.tube(oil, px, y + 0.172, z + 0.069, 0.024, 0.137)
    for (const q of sides) {
      a.tube(cold, px + q * 0.034, y + 0.161, z + 0.081, 0.004, 0.159, 1, 6)
      a.tube(brass, px, y + 0.172 + q * 0.082, z + 0.069, 0.038, 0.033, 1, 10)
    }
    a.tube(cold, px, y + 0.324, z + 0.012, 0.009, 0.112, 1, 8)
    a.rod(dark, [px - 0.031, y + 0.378, z + 0.012], [px + 0.031, y + 0.378, z + 0.012], 0.009)
  }
}
