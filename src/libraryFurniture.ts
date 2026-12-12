import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, dark, half, light, pi, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { bouquet } from './botany.ts'
import { circulation } from './libraryBooks.ts'
import { darkwood, fabric, fillet, gilt, glint, pearl, pipe, polished, turned } from './libraryFinish.ts'

const padding = new RoundedBoxGeometry(1, 1, 1, 2, 0.169)
const leg = sides.map((s) =>
  sides.map((q) =>
    pipe(
      [
        [s * 0.045, 0.027, q * 0.043],
        [s * 0.021, 0.104, q * 0.023],
        [s * 0.004, 0.218, q * 0.003],
        [0, 0.343, 0],
      ],
      0.022,
    ),
  ),
)
// Loft the upholstered inner and outer back over a single horseshoe rail.
// The tighter turn at each end drops into an open armrest on a turned post.
function curvedBack(extra: number) {
  const N = 56,
    rows = 10,
    positions: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const top: XYZ[] = [],
    base: XYZ[] = []
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1,
      a = pi * 0.644 * t
    const w = Math.sin(a) * 0.307 + extra * Math.tanh(4 * t)
    const z = -Math.cos(a) * 0.301 - 0.014
    const h = 1.024 - 0.348 / (1 + Math.exp(-19 * (Math.abs(t) - 0.66)))
    top.push([w, h, z])
    base.push([w, 0.391, z])
    for (let j = 0; j <= rows; j++) {
      const u = Math.sin((pi * 2 * j) / rows),
        v = 0.5 - 0.5 * Math.cos((pi * 2 * j) / rows)
      const b = 0.041 * u
      positions.push(w + Math.sin(a) * b, 0.392 + v * (h - 0.392), z - Math.cos(a) * b + 0.045 * (1 - v))
      uv.push(((extra ? 2 : 1) * i) / N, (h - 0.392) * v * 1.31)
      if (j && i) {
        const id = i * (rows + 1) + j
        index.push(id - rows - 2, id - 1, id, id, id - rows - 1, id - rows - 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return { geo, crest: pipe(top, 0.026, N, 8), edge: pipe(base, 0.021, N, 6) }
}
type XYZ = [number, number, number]
const chairs = [curvedBack(0), curvedBack(0.482)]
const spindle = turned(
  [
    [0.022, 0],
    [0.028, 0.034],
    [0.019, 0.061],
    [0.018, 0.181],
    [0.023, 0.194],
    [0.018, 0.224],
    [0.027, 0.241],
    [0.029, 0.262],
  ],
  13,
)
function tub(k: Craft, pair: boolean, color: number) {
  const form = chairs[+pair],
    cloth = fabric(color),
    e = pair ? 0.482 : 0,
    w = 0.551 + 2 * e
  k.put(form.geo, cloth, [0, 0, 0])
  k.put(form.crest, polished, [0, 0, 0])
  k.put(form.edge, polished, [0, 0, 0.043])
  k.put(padding, cloth, [0, 0.432, 0.026], [w, 0.138, 0.521])
  k.put(padding, polished, [0, 0.348, 0.012], [w + 0.036, 0.076, 0.533])
  for (const [i, s] of sides.entries()) {
    for (const q of sides) {
      const x = (0.215 + e) * s
      k.put(leg[i][q === 1 ? 1 : 0], polished, [x, 0, q * 0.193])
      k.put(pearl, glint, [x + s * 0.045, 0.021, 0.236 * q], [0.026, 0.019, 0.026])
    }
    const x = s * (e + 0.277)
    k.put(spindle, polished, [x, 0.371, 0.224])
    k.put(padding, cloth, [x, 0.654, 0.179], [0.082, 0.054, 0.199], [0.243, 0, 0])
    k.rod(polished, [x, 0.654, 0.108], [x, 0.615, 0.234], 0.023)
    for (let j = 0; j < 6; j++)
      k.put(pearl, gilt, [x + s * 0.039, 0.651 - j * 0.006, 0.105 + j * 0.027], [0.005, 0.005, 0.005])
    k.put(pearl, polished, [x, 0.48, 0.147], [0.041, 0.171, 0.023])
    if (pair) k.seats.push({ x: s * 0.381, z: 0, yaw: pi, pitch: -0.214 })
  }
  if (!pair) k.seats.push({ x: 0, z: 0, yaw: pi, pitch: -0.223 })
}
const brassLamp = turned(
  [
    [0.099, 0],
    [0.092, 0.014],
    [0.068, 0.027],
    [0.031, 0.041],
    [0.026, 0.083],
    [0.016, 0.091],
    [0.01, 0.111],
    [0.011, 0.352],
    [0.03, 0.388],
    [0.026, 0.415],
  ],
  18,
)
const pleats = new T.CylinderGeometry(0.082, 0.167, 0.159, 52, 1, true)
const shade = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  color: 0x305e4b,
  roughness: 0.77,
  emissive: 0x3c3410,
})
for (let j = 0; j <= 52; j++) {
  const a = pleats.attributes.position
  for (const i of [j, 53 + j]) if (j % 2) a.setXYZ(i, a.getX(i) * 1.121, a.getY(i), a.getZ(i) * 1.121)
}
pleats.computeVertexNormals()
const pedestal = turned(
  [
    [0.089, 0.094],
    [0.121, 0.119],
    [0.085, 0.148],
    [0.044, 0.283],
    [0.073, 0.341],
    [0.053, 0.394],
    [0.061, 0.412],
    [0.032, 0.517],
    [0.04, 0.571],
    [0.075, 0.601],
    [0.111, 0.63],
  ],
  20,
)
const white = new T.MeshStandardMaterial({ color: 0xf5e3bd, roughness: 0.248 })
function lamp(k: Craft, x: number, y: number, z: number) {
  k.put(brassLamp, glint, [x, y, z])
  k.put(pleats, shade, [x, y + 0.451, z])
  k.ball(light, x, y + 0.413, z, 0.047, 0.067, 0.047)
  k.ring(gilt, x, y + 0.37, z, 0.178, 0.009, half)
  k.ring(gilt, x, y + 0.532, z, 0.091, 0.007, half)
  k.tube(brass, x, y + 0.531, z, 0.089, 0.01, 1)
  k.put(pearl, glint, [x, y + 0.556, z], [0.019, 0.029, 0.019])
  k.rod(brass, [x + 0.056, y + 0.457, z], [x + 0.063, y + 0.284, z], 0.002)
  k.put(pearl, gilt, [x + 0.063, y + 0.274, z], [0.009, 0.012, 0.009])
}
function album(k: Craft, x: number, y: number, z: number, yaw: number, color: number) {
  const a = new Craft()
  a.box(color, 0, 0.018, 0, 0.172, 0.036, 0.247)
  a.box(cream, 0.009, 0.018, 0, 0.156, 0.025, 0.234)
  for (const d of sides) a.box(gilt, 0, 0.036, d * 0.101, 0.149, 0.001, 0.004)
  for (let j = 0; j < 3; j++) a.box(gilt, 0, 0.037, -0.041 + 0.012 * j, j === 1 ? 0.123 : 0.081, 0.002, 0.004)
  k.merge(a, x, y, z, yaw)
}
function papers(k: Craft, x: number, y: number, z: number) {
  k.box(cream, x, y + 0.002, z, 0.198, 0.004, 0.261, -0.029)
  for (let j = 0; j < 13; j++)
    for (let i = 0; i < 5; i++) {
      const w = 0.017 + 0.012 * Math.sin(j * 6.17 + i)
      k.box(0x524339, x - 0.064 + 0.031 * i, y + 0.0043, z - 0.093 + j * 0.014, w, 0.0006, 0.0008)
    }
  k.box(0x8e2620, x + 0.068, y + 0.005, z - 0.102, 0.027, 0.001, 0.033)
  k.rod(dark, [x + 0.011, y + 0.009, z + 0.013], [x + 0.119, y + 0.009, z + 0.092], 0.005)
  k.rod(glint, [x - 0.003, y + 0.009, z + 0.001], [x + 0.023, y + 0.009, z + 0.023], 0.004)
  k.box(dark, x - 0.198, y + 0.054, z - 0.086, 0.092, 0.101, 0.097)
  k.tube(glint, x - 0.198, y + 0.114, z - 0.086, 0.027, 0.02)
}
function coffee(k: Craft, x: number, y: number, z: number) {
  k.tube(white, x, y + 0.008, z, 0.074, 0.013, 1.222, 26)
  k.ring(gilt, x, y + 0.016, z, 0.088, 0.002, half)
  k.tube(white, x, y + 0.05, z, 0.026, 0.073, 1.618, 20)
  k.ring(white, x + 0.044, y + 0.052, z, 0.018, 0.004)
  k.tube(0x472312, x, y + 0.087, z, 0.039, 0.002, 1, 20)
  k.ring(glint, x, y + 0.086, z, 0.041, 0.002, half)
  k.rod(brass, [x - 0.085, y + 0.018, z + 0.046], [x + 0.01, y + 0.017, z + 0.063], 0.003)
  k.put(pearl, brass, [x + 0.016, y + 0.017, z + 0.064], [0.019, 0.004, 0.01])
}
export function furniture(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const books = circulation(root, ticks)
  const pieces = [new Craft(), new Craft(), new Craft()]
  for (const [i, a] of pieces.entries()) tub(a, i === 2, i === 1 ? 2 : 1)
  let count = 0
  function seat(x: number, z: number, yaw: number, pair = false, reading = false) {
    k.merge(pieces[pair ? 2 : count++ % 2], x, 0, z, yaw)
    if (reading) k.seats.at(-1)!.pitch = -0.556
    if (pair) {
      f.add(x, z, 1.618, 0.664)
      k.shade(x, z, 2.338, 1.179)
    } else {
      f.add(x, z, 0.649, 0.644)
      k.shade(x, z, 1.096, 1.06)
    }
  }
  function table(x: number, z: number, index: number) {
    const a = new Craft(),
      r = 0.426
    a.shade(0, 0, 1.246)
    a.put(pedestal, polished, [0, 0, 0])
    for (let i = 0; i < 4; i++) {
      const b = (i + 0.5) * half,
        s = Math.sin(b),
        c = Math.cos(b)
      a.rod(darkwood, [0, 0.155, 0], [s * 0.284, 0.055, c * 0.284], 0.032)
      a.put(pearl, gilt, [s * 0.284, 0.033, c * 0.284], [0.033, 0.03, 0.033])
    }
    a.tube(darkwood, 0, 0.64, 0, r - 0.028, 0.067, 1, 43)
    a.tube(gilt, 0, 0.654, 0, r - 0.026, 0.008, 1, 43)
    a.tube(polished, 0, 0.685, 0, r + 0.008, 0.032, 1, 43)
    a.tube('1', 0, 0.703, 0, r, 0.013, 1, 43)
    switch (index) {
      case 0:
        bouquet(a, 0, 0.711, 0)
        coffee(a, 0.242, 0.711, 0.021)
        break
      case 1:
        papers(a, 0.073, 0.711, -0.015)
        coffee(a, -0.209, 0.711, 0.121)
        break
      case 2:
        album(a, 0.113, 0.711, 0.048, 0.625, 0x233e32)
        album(a, 0.137, 0.747, 0.041, 0.119, 0x3c2123)
        break
      case 3:
        lamp(a, 0.071, 0.711, -0.087)
        coffee(a, -0.203, 0.711, 0.134)
        break
      default:
        coffee(a, 0.149, 0.711, -0.159)
        coffee(a, -0.157, 0.711, 0.175)
        album(a, 0.069, 0.711, 0.051, 0.879, 0x213341)
    }
    k.merge(a, x, 0, z)
    f.add(x, z, 0.844, 0.844)
  }
  for (const s of sides) {
    const end = new Craft(),
      station = 5.261 * s
    for (const a of sides)
      for (const b of sides) {
        end.tube(polished, a * 0.753, 0.384, b * 0.174, 0.027, 0.728, 1.527, 11)
        end.tube(glint, a * 0.753, 0.032, b * 0.174, 0.028, 0.056, 1, 12)
      }
    end.box(polished, 0, 0.248, 0, 1.614, 0.036, 0.417)
    end.box('1', 0, 0.704, 0, 1.633, 0.145, 0.433)
    end.box(polished, 0, 0.807, 0, 1.747, 0.065, 0.484)
    end.box(fillet, 0, 0.791, 0, 1.759, 0.011, 0.491)
    for (const a of sides) {
      end.box(fillet, a * 0.393, 0.707, 0.214, 0.738, 0.116, 0.016)
      end.box('1', a * 0.393, 0.709, 0.223, 0.701, 0.089, 0.017)
      end.ring(glint, a * 0.393, 0.686, 0.256, 0.029, 0.006)
      end.put(pearl, brass, [a * 0.393, 0.714, 0.244], [0.019, 0.012, 0.023])
    }
    for (let j = 0; j < 4; j++)
      album(end, 0.384, 0.84 + j * 0.036, 0.027, 0.124 * j, j % 2 ? 0x213543 : 0x633723)
    if (s === 1) bouquet(end, -0.431, 0.84, 0.024)
    else lamp(end, -0.431, 0.84, 0.024)
    end.shade(0, 0, 2.409, 1.023)
    k.merge(end, station, 0, -p.length / 2 + 0.347)
    f.add(station, -p.length / 2 + 0.347, 1.729, 0.492)
    for (const i of [-3, -1, 1, 3]) {
      const W = p.width / 2,
        x = s * (W - 0.523),
        z = (p.length * i) / 8
      const a = new Craft()
      for (const q of sides)
        for (const d of sides) {
          a.tube(polished, q * 0.716, 0.345, d * 0.248, 0.032, 0.648, 1.43, 9)
          a.tube(glint, q * 0.716, 0.025, d * 0.248, 0.032, 0.048, 1, 9)
          a.tube(fillet, q * 0.716, 0.446, d * 0.248, 0.048, 0.017)
        }
      a.box('1', 0, 0.654, 0, 1.539, 0.129, 0.608)
      a.box(polished, 0, 0.732, 0, 1.66, 0.043, 0.724)
      a.box(0x244239, 0, 0.755, 0.024, 1.115, 0.004, 0.607)
      for (const q of sides) {
        a.box(gilt, 0, 0.756, q * 0.306 + 0.021, 1.122, 0.002, 0.004)
        a.box(gilt, q * 0.56, 0.756, 0.021, 0.004, 0.002, 0.612)
      }
      for (let j = -1; j <= 1; j++) {
        a.box(fillet, j * 0.501, 0.656, 0.304, 0.483, 0.092, 0.013)
        a.box('1', j * 0.501, 0.656, 0.312, 0.442, 0.076, 0.008)
        a.put(pearl, glint, [j * 0.501, 0.655, 0.336], [0.019, 0.019, 0.027])
      }
      const yaw = -s * half,
        X = s * (W - 1.17)
      lamp(a, -0.598, 0.758, -0.146)
      if (i === 1 || i === -3) {
        books(X, z, yaw)
        seat(X, z, yaw + pi, false, true)
        coffee(a, 0.491, 0.757, 0.131)
      } else {
        papers(a, 0, 0.757, 0.116)
        album(a, 0.53, 0.757, -0.047, -0.059, 0x632919)
        seat(X, z, yaw + pi)
      }
      k.merge(a, x, 0, z, yaw)
      k.shade(x, z, 1.338, 2.148)
      f.add(x, z, 0.726, 1.647)
    }
    for (const j of [-1, 0, 1]) {
      const x = s * 1.864,
        z = j * 3.193
      table(x, z, j + 1 + (s === 1 ? 1 : 0))
      for (const q of sides) seat(x, z + 0.814 * q, q > 0 ? pi : 0, j === 0 && q === s)
      for (const d of sides) seat(x + d * 0.831, z, -d * half + j * 0.071)
    }
    for (const j of [-1, 0, 1]) {
      const x = s * 5.166,
        z = j * 3.319
      table(x, z, j === 0 ? 3 : j === s ? 4 : 2)
      for (const d of sides) seat(x + d * 0.837, z, -d * half - 0.074 * j)
      for (const d of sides) seat(x, z + d * 0.816, d > 0 ? pi - 0.043 : 0.061)
    }
  }
}
