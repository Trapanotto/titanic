import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, pi, sides, half, type XYZ } from './craft.ts'
import { fabrics } from './smokingMaterials.ts'
import { mould } from './smokingJoinery.ts'
import { crystal } from './crystal.ts'
import type { Floor } from './walk.ts'

const pad = new RoundedBoxGeometry(1, 1, 1, 2, 0.216),
  bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.055)
const stud = new T.SphereGeometry(1, 7, 4)
const whisky = new T.MeshStandardMaterial({ color: 0x9c450a, roughness: 0.12, emissive: 0x652803 })
function spun(profile: [number, number][], n: number, blown = false) {
  const points = profile.map(([x, y]) => new T.Vector2(x, y))
  return new T.LatheGeometry(blown ? new T.SplineCurve(points).getPoints(points.length * 3) : points, n)
}
const decanter = spun(
    [
      [0.001, 0.002],
      [0.072, 0.002],
      [0.08, 0.012],
      [0.082, 0.07],
      [0.077, 0.115],
      [0.05, 0.15],
      [0.026, 0.168],
      [0.02, 0.182],
      [0.021, 0.222],
      [0.031, 0.232],
    ],
    28,
    true,
  ),
  stopper = spun(
    [
      [0.001, 0.225],
      [0.017, 0.226],
      [0.014, 0.238],
      [0.03, 0.258],
      [0.031, 0.272],
      [0.016, 0.292],
      [0.001, 0.296],
    ],
    28,
    true,
  ),
  spirit = spun(
    [
      [0.001, 0.008],
      [0.074, 0.01],
      [0.077, 0.052],
      [0.077, 0.058],
      [0.001, 0.0581],
    ],
    28,
  ),
  tumbler = spun(
    [
      [0.001, 0.001],
      [0.034, 0.001],
      [0.036, 0.016],
      [0.041, 0.09],
      [0.0385, 0.09],
      [0.034, 0.018],
      [0.001, 0.016],
    ],
    28,
  )
const cuts = new Map<number, { tub: T.BufferGeometry; seam: XYZ[] }>()

// One continuous upholstered panel with a rolled rim, a cutaway at the
// elbow and a padded back. The settee has a straight middle section.
function upholstery(span: number) {
  if (cuts.has(span)) return cuts.get(span)!
  const curve = new T.CatmullRomCurve3(
    [
      [-span - 0.304, 0.606, 0.241],
      [-span - 0.305, 0.612, 0.057],
      [-span - 0.295, 0.684, -0.059],
      [-span - 0.265, 0.833, -0.154],
      [-span - 0.178, 0.897, -0.238],
      [0, 0.917, -0.266],
      [span + 0.178, 0.897, -0.238],
      [span + 0.265, 0.833, -0.154],
      [span + 0.295, 0.684, -0.059],
      [span + 0.305, 0.612, 0.057],
      [span + 0.304, 0.606, 0.241],
    ].map((p) => new T.Vector3(...p)),
  )
  const count = span ? 68 : 38,
    seam: XYZ[] = [],
    positions: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const slice = [
    [0.037, 0],
    [0.036, 0.53],
    [0.044, 0.965],
    [0.046, 1],
    [0.039, 1.049],
    [0, 1.071],
    [-0.039, 1.049],
    [-0.046, 1],
    [-0.055, 0.921],
    [-0.064, 0.61],
    [-0.036, 0.22],
    [-0.036, 0],
    [0.037, 0],
  ]
  const m = slice.length
  let u = 0,
    last = curve.getPoint(0)
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      p = curve.getPoint(t),
      v = curve.getTangent(t)
    v.y = 0
    v.normalize()
    u += last.distanceTo(p)
    last = p
    for (let j = 0; j < m; j++) {
      const [l, h] = slice[j]
      const d = l + 0.034 * h
      const x = p.x + v.z * d,
        y = 0.216 + (p.y - 0.216) * h,
        z = p.z - v.x * d
      if (j === 4) seam.push([x, y, z])
      positions.push(x, y, z)
      uv.push(u * 2.1, (j < 6 ? y : 1.9 - y) * 2.12)
      if (i > 0 && j > 0) {
        const n = i * m + j
        idx.push(n - m - 1, n - m, n, n, n - 1, n - m - 1)
      }
    }
  }
  for (const offset of [0, count * m]) {
    for (let j = 1; j < m - 2; j++)
      idx.push(...(offset ? [offset, offset + j, offset + j + 1] : [0, j + 1, j]))
  }
  const tub = new T.BufferGeometry()
  tub.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  tub.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  tub.setIndex(idx)
  tub.computeVertexNormals()
  const result = { tub, seam }
  cuts.set(span, result)
  return result
}

const stock = new Map<number, Craft>()
function chair(n: number) {
  if (stock.has(n)) return stock.get(n)!
  const { hide, welt, bronze, walnut, edge } = fabrics()
  const a = new Craft(),
    span = (n - 1) * 0.28,
    { tub, seam } = upholstery(span)
  a.put(tub, hide, [0, 0, 0])
  mould(a, welt, seam, 0.007, 0, 0, 0, 0, seam.length)
  a.put(bevel, walnut, [0, 0.225, 0], [0.68 + span * 2, 0.065, 0.534])
  a.put(pad, hide, [0, 0.292, 0], [0.655 + span * 2, 0.131, 0.602])
  for (let j = 0; j < n; j++) {
    const x = 0.558 * (j - (n - 1) * 0.5)
    a.put(pad, hide, [x, 0.39, 0.066], [0.553, 0.123, 0.492])
    a.put(pad, welt, [x, 0.378, 0.069], [0.556, 0.017, 0.495])
    a.seats.push({ x, z: 0.042, yaw: pi, pitch: -0.175 })
  }
  for (const s of sides) {
    for (const r of sides) {
      const x = s * (span + 0.247),
        z = r * 0.208
      a.rod(walnut, [x, 0.237, z], [x + s * 0.016, 0.025, z + r * 0.041], 0.029)
      a.ball(edge, x, 0.182, z, 0.038, 0.041, 0.039)
      a.tube(bronze, x + s * 0.016, 0.015, z + r * 0.041, 0.027, 0.03, 1, 10)
      a.shade(x + s * 0.016, z + r * 0.041, 0.183)
    }
    for (let i = 0; i < 14; i++) {
      a.put(stud, bronze, [s * (span + 0.345), 0.254, 0.213 - i * 0.03], [0.007, 0.007, 0.007])
      if (i < 11) a.put(stud, bronze, [s * (span + 0.31), 0.258 + i * 0.031, 0.245], [0.008, 0.008, 0.008])
    }
  }
  for (let i = 0; i < 18 * n; i++)
    a.put(stud, bronze, [(i / (18 * n - 1) - 0.5) * (0.57 + 2 * span), 0.291, 0.303], [0.007, 0.007, 0.007])
  a.shade(0, 0, 1.24 + span * 2, 1.04)
  stock.set(n, a)
  return a
}
function cushion(k: Craft, f: Floor, x: number, z: number, yaw: number, n = 1) {
  k.merge(chair(n), x, 0, z, n === 1 ? yaw + 0.17 * Math.sin(x * 3.1 + z * 5.3) : yaw)
  const w = (n - 1) * 0.56
  f.add(x, z, 0.658 + Math.abs(Math.cos(yaw)) * w, 0.613 + Math.abs(Math.sin(yaw)) * w)
}

const cardMaterials = new Map<string, T.Material>()
function card(n: string, t: string) {
  const key = n + t
  if (cardMaterials.has(key)) return cardMaterials.get(key)!
  const c = document.createElement('canvas')
  c.width = 160
  c.height = 220
  const g = c.getContext('2d')!
  g.fillStyle = '#fceecf'
  g.fillRect(0, 0, 160, 220)
  g.fillStyle = t === '♥' || t === '♦' ? '#9d2622' : '#1e1918'
  g.font = '92px Georgia'
  g.textAlign = 'center'
  g.fillText(t, 80, 139)
  for (let i = 0; i < 2; i++) {
    g.font = 'bold 31px Georgia'
    g.fillText(n, 22, 33)
    g.fillText(t, 22, 62)
    g.translate(160, 220)
    g.rotate(pi)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mat = new T.MeshStandardMaterial({ map })
  cardMaterials.set(key, mat)
  return mat
}
const rectangle = new T.PlaneGeometry()
function setting(a: Craft, mode: number) {
  const { bronze: b, edge } = fabrics()
  const h = 0.754
  if (mode % 3 === 1) {
    for (let i = 0; i < 4; i++) {
      const x = i * 0.034 - 0.063
      a.put(
        rectangle,
        card('AKQJ'[i], '♠♥♦♣'[i]),
        [x, h + 0.001 + 0.001 * i, 0.144 - 0.008 * Math.cos(i)],
        [0.063, 0.089, 1],
        [-half, 0.431 - 0.218 * i, 0],
      )
    }
    for (let i = 0; i < 6; i++)
      a.box(i % 2 ? 0x8e2e26 : 0xeee6cc, -0.178, h + 0.002 + i * 0.003, -0.114, 0.063, 0.003, 0.093, 0.047)
  }
  for (const s of sides) {
    if (mode % 3 === 1 && s === -1) continue
    const x = s * (0.209 + 0.016 * Math.sin(mode)),
      z = -s * 0.116
    a.shade(x, z, 0.184, 0.153, h + 0.001)
    a.tube(whisky, x, h + 0.029, z, 0.034, 0.024, 1.05, 12)
    a.put(tumbler, crystal, [x, h, z])
  }
  a.tube(b, 0, h + 0.009, -0.09, 0.074, 0.018, 1, 20)
  a.ring(b, 0, h + 0.025, -0.09, 0.071, 0.008, half)
  a.tube(0x40342b, 0, h + 0.023, -0.09, 0.061, 0.006, 1, 20)
  a.rod(edge, [-0.028, h + 0.029, -0.076], [0.077, h + 0.043, -0.14], 0.009)
  a.rod(b, [0.048, h + 0.039, -0.122], [0.061, h + 0.041, -0.13], 0.0095)
  if (mode % 3 === 0) {
    const x = 0.03,
      z = 0.101
    a.put(spirit, whisky, [x, h, z])
    a.put(decanter, crystal, [x, h, z])
    a.put(stopper, crystal, [x, h, z])
  }
}
const tableStock = new Map<number, Craft>()
function lowTable(k: Craft, f: Floor, x: number, z: number, yaw: number, mode: number) {
  const { polished: wood, bronze: b, edge } = fabrics()
  const circle = mode === 2,
    long = mode === 3
  const w = long ? 1.18 : 0.688,
    d = long ? 0.502 : 0.688
  if (!tableStock.has(mode)) {
    const a = new Craft()
    if (circle) {
      a.tube(wood, 0, 0.728, 0, 0.378, 0.047, 1, 36)
      a.tube(edge, 0, 0.751, 0, 0.351, 0.006, 1, 36)
      a.ring(b, 0, 0.754, 0, 0.366, 0.008, half)
    } else {
      a.put(bevel, wood, [0, 0.724, 0], [w, 0.055, d])
      a.put(bevel, edge, [0, 0.75, 0], [w - 0.039, 0.008, d - 0.039])
      for (const s of sides) {
        a.box(b, 0, 0.756, s * (d / 2 - 0.012), w - 0.021, 0.015, 0.009)
        a.box(b, s * (w / 2 - 0.012), 0.756, 0, 0.009, 0.015, d - 0.021)
      }
    }
    for (const c of long ? [-0.361, 0.361] : [0]) {
      a.tube(wood, c, 0.394, 0, 0.062, 0.558, 1, 18)
      for (const y of [0.177, 0.234, 0.555, 0.634]) {
        a.tube(b, c, y, 0, 0.071, 0.019, 1, 18)
        a.tube(wood, c, y + 0.029, 0, 0.082, 0.042, 1, 18)
      }
      a.ball(wood, c, 0.138, 0, 0.093, 0.113, 0.093)
      for (let i = 0; i < 4; i++) {
        const t = i * half + 0.785
        mould(
          a,
          wood,
          [
            [0, 0.126, 0],
            [0.131, 0.134, 0],
            [0.19, 0.097, 0],
            [0.209, 0.042, 0],
          ],
          0.036,
          c,
          0,
          0,
          t,
          8,
        )
        a.ball(b, c + 0.212 * Math.cos(t), 0.029, -0.212 * Math.sin(t), 0.033, 0.029, 0.033)
      }
    }
    a.shade(0, 0, w + 0.246, d + 0.241)
    setting(a, mode)
    tableStock.set(mode, a)
  }
  k.merge(tableStock.get(mode)!, x, 0, z, yaw)
  f.add(
    x,
    z,
    Math.abs(Math.cos(yaw)) * w + Math.abs(Math.sin(yaw)) * d,
    Math.abs(Math.sin(yaw)) * w + Math.abs(Math.cos(yaw)) * d,
  )
}

// Fig. 83 grouped by the central card tables, forward recesses, window
// settees, transverse screens and the hearth, with a clear aisle to port.
export function smokingFurniture(k: Craft, f: Floor) {
  const seat = (x: number, z: number, yaw: number, n = 1) => cushion(k, f, x, z, yaw, n)
  const table = (x: number, z: number, mode: number, yaw = 0) => lowTable(k, f, x, z, yaw, mode)
  for (const s of sides) {
    for (const t of sides) {
      const z = t * 4.95
      seat(s * 9.018, z, -s * half, 3)
      table(s * 8.284, z, 3, half)
      for (const u of sides) seat(s * 8.88, z + u * 1.438, -s * half + s * u * 0.572)
      seat(s * 6.867, t * 0.638, t < 0 ? pi : 0, 2)
      seat(s * 7.917, t * 0.644, t < 0 ? pi - 0.3 * s : 0.3 * s)
    }
    for (const z of [-2.01, -5.783]) {
      const x = 2.489 * s
      table(x, z, z < -3 ? 0 : 1)
      for (let j = 0; j < 4; j++) {
        const t = half * j
        seat(x + 0.805 * Math.sin(t), z + 0.819 * Math.cos(t), t + pi + s * 0.044)
      }
    }
    for (const z of [-2.656, -5.274]) {
      const x = 6.351 * s
      table(x, z, 1, pi / 4)
      for (let j = 0; j < 4; j++) {
        const t = half * j + pi / 4
        seat(x + 0.867 * Math.sin(t), z + 0.867 * Math.cos(t), t + pi - 0.037 * s)
      }
    }
    const a = s * 6.39
    seat(a, 9.319, pi, 3)
    table(a, 8.351, 3)
    seat(s * 7.696, 9.213, pi + 0.44 * s)
    seat(a, 6.407, pi + s * 0.781, 2)
    table(s * 5.782, 5.757, 0, 0.781 * s)
    seat(s * 6.672, 3.574, -s * 0.76)
    seat(s * 7.458, 2.397, -s * 0.573)
    table(s * 6.518, 2.803, 2)
    seat(s * 7.361, -7.061, -s * 1.099)
    seat(s * 2.421, -7.768, -s * 0.127, 2)
  }
  seat(6.52, -9.31, 0, 3)
  table(6.52, -8.488, 3)
  seat(7.758, -9.213, -0.29)
  seat(5.343, -7.817, pi + 0.094)
  // Forward casing, plus two settees facing a shared card table.
  seat(0, 0.204, pi, 3)
  for (const s of sides) {
    seat(s * 1.336, 0.199, pi + s * 0.051)
    seat(s * 2.479, 0.2, pi + s * 0.141)
    seat(s * 0.964, -3.21, -s * 2.645, 2)
  }
  table(0, -4.112, 3)
}
