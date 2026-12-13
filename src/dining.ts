import * as T from 'three'
import {
  Craft,
  brass,
  cream,
  dayglass,
  finish,
  group,
  light,
  lit,
  half,
  pi,
  rng,
  sides,
  type Tick,
} from './craft.ts'
import { keyboard } from './salonWaltz.ts'
import { printedMenu } from './menuCard.ts'
import { company } from './company.ts'
import { receptionDoor } from './receptionDoor.ts'
import { border } from './joinery.ts'
import { bouquet } from './botany.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'

// Two long service aisles flank the two funnel casings. Based on Shipbuilder fig. 76,
// with a separate seating assignment for Titanic. Dimensions in metres.
type Table = {
  x: number
  z: number
  seats: number
  shape: 'oblong' | 'round' | 'square' | 'oval'
  w: number
  d: number
}
export function diningPlan() {
  const list: Table[] = []
  function add(x: number, z: number, seats: number, shape: Table['shape'] = 'oblong') {
    const [w, d] =
      shape === 'round'
        ? [1.54, 1.54]
        : shape === 'oval'
          ? [1.12, 3.29]
          : shape === 'square'
            ? [1.27, 1.27]
            : [0.875, (0.586 * seats) / 2 + 0.04]
    list.push({ x, z, seats, shape, w, d })
  }
  for (const s of sides) {
    for (const sign of sides) {
      for (const z of [1.507, 2.901, 4.35, 6.4, 8.1, 9.77, 11.29, 13.58, 15.594]) add(s * 12.206, z * sign, 4)
      add(9.43 * s, 2.083 * sign, 8, 'round')
      for (const z of [4.508, 10.75]) add(9.43 * s, z * sign, 4)
      for (const z of [6.63, 8.83, 13.876, 15.924]) add(9.43 * s, z * sign, 6)
    }
    for (const z of [-13.76, -8.38, 8.38, 13.76]) add(5.95 * s, z, 8, 'square')
    for (const z of [-11.04, -4.04, -1.83, 11.04]) add(5.95 * s, z, 6)
    for (const z of [-16.11, -6.11, 1.587, 3.06, 4.63, 6.14, 16.11]) add(5.95 * s, z, 4)
    for (const z of [-7.73, -4.845, -1.95, 0.794, 5.21]) add((Math.abs(z) < 2 ? 2.52 : 2.369) * s, z, 4)
    for (const z of [-6.25, 3.38, 6.91]) add(2.369 * s, z, 2)
  }
  for (const z of [-7.73, -5.57, 3.27]) add(0, z, 4)
  add(0, -1.09, 12, 'oval')
  add(0, 5.632, 6)
  return list
}

const paint = 0xfff9e9,
  bead = 0xddd0b8,
  oak = '0',
  rail = 0x60381e,
  leather = new T.MeshStandardMaterial({ color: 0x173e33, roughness: 0.42 }),
  silver = new T.MeshStandardMaterial({ color: 0xebe7df, roughness: 0.16, metalness: 0.88 }),
  china = new T.MeshStandardMaterial({ color: 0xfffefa, roughness: 0.225 }),
  crystal = new T.MeshStandardMaterial({
    color: 0x9fb1bf,
    roughness: 0.09,
    metalness: 0.66,
    opacity: 0.61,
    transparent: true,
    depthWrite: false,
    envMapIntensity: 1.25,
  }),
  fabric = new T.MeshStandardMaterial({ color: 0xfffaf1, roughness: 0.95, side: T.DoubleSide }),
  satin = new T.MeshStandardMaterial({ color: 0xf9edda, roughness: 0.79, side: T.DoubleSide }),
  small = new T.SphereGeometry(1, 8, 5)
function turned(profile: number[][], n = 12) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
}
const glass = turned([
    [0, 0],
    [0.028, 0.001],
    [0.026, 0.005],
    [0.0035, 0.011],
    [0.0035, 0.076],
    [0.024, 0.084],
    [0.033, 0.101],
    [0.031, 0.148],
    [0.028, 0.156],
  ]),
  plate = turned(
    [
      [0.14, 0.018],
      [0.137, 0.022],
      [0.119, 0.019],
      [0.092, 0.007],
      [0, 0.006],
    ],
    24,
  ),
  rim = new T.RingGeometry(0.128, 0.1315, 24).rotateX(-half),
  circle = new T.RingGeometry(0.134, 0.135, 24).rotateX(-half),
  tumbler = turned(
    [
      [0.034, 0],
      [0.035, 0.008],
      [0.031, 0.074],
      [0.021, 0.087],
      [0.02, 0.119],
      [0.024, 0.128],
      [0.018, 0.148],
      [0, 0.154],
    ],
    10,
  ),
  stem = turned(
    [
      [0.093, 0],
      [0.117, 0.041],
      [0.075, 0.125],
      [0.029, 0.143],
      [0.022, 0.273],
      [0.053, 0.294],
      [0.055, 0.32],
    ],
    12,
  ),
  disc = new T.CircleGeometry(1, 16).rotateX(-half)

function folds() {
  const vertices: number[] = [],
    indices: number[] = []
  // Upright fan napkin. Corrugations share a narrow folded heel.
  for (let j = 0; j <= 14; j++) {
    const a = (j - 7) * 0.121,
      f = j % 2 ? 1 : -1
    vertices.push(
      (j - 7) * 0.004,
      0.013,
      f * 0.026,
      Math.sin(a) * 0.145,
      0.024 + Math.cos(a) * 0.182,
      f * 0.017 - 0.024,
    )
    const i = j * 2
    if (j) indices.push(i - 2, i - 1, i, i, i - 1, i + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function upholstery() {
  const g = new T.SphereGeometry(1, 12, 6),
    v = g.attributes.position
  const curve = (a: number) => Math.sign(a) * Math.abs(a) ** 0.273
  for (let i = 0; i < v.count; i++) v.setXYZ(i, curve(v.getX(i)), curve(v.getY(i)), curve(v.getZ(i)))
  g.computeVertexNormals()
  return g
}
function bloom() {
  // Scalloped overlapping petals in three whorls around a tight centre.
  const xyz: number[] = [],
    idx: number[] = []
  for (let l = 0; l < 3; l++) {
    const n = 6 - l,
      spread = 1.03 - 0.273 * l
    for (let i = 0; i < n; i++) {
      const q = (2 * pi * i) / n + l * 0.91,
        start = xyz.length / 3
      xyz.push(0, -0.6, 0)
      for (let j = -1; j <= 1; j++) {
        const angle = q + (1.32 * pi * j) / n
        for (const t of [0, 1]) {
          const r = spread * (t ? 0.96 - 0.043 * j * j : 0.588)
          xyz.push(Math.sin(angle) * r, t ? 0.428 + l * 0.306 - 0.122 * j * j : 0.171 * l, Math.cos(angle) * r)
        }
        if (j > -1) {
          const m = start + 3 + 2 * j
          idx.push(start, m - 2, m, m - 2, m - 1, m, m, m - 1, m + 1)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const petalMaterials = [0x991334, 0xfff1e4, 0xe39289].map(
  (color) => new T.MeshStandardMaterial({ color, roughness: 0.88, side: T.DoubleSide }),
)
const rose = bloom(),
  padded = upholstery(),
  foot = turned(
    [
      [0.018, 0.003],
      [0.022, 0.022],
      [0.014, 0.047],
      [0.02, 0.173],
      [0.011, 0.251],
      [0.027, 0.275],
      [0.03, 0.312],
      [0.021, 0.335],
      [0.023, 0.366],
    ],
    6,
  ),
  lip = turned(
    [
      [0.028, 0.151],
      [0.028, 0.156],
      [0.026, 0.156],
    ],
    12,
  )

let chairWood: T.MeshStandardMaterial | undefined
function polishedWood() {
  if (chairWood) return chairWood
  chairWood = (finish(oak) as T.MeshStandardMaterial).clone()
  chairWood.color.set(0x88654a)
  chairWood.roughness = 0.39
  return chairWood
}
const fan = folds()
function setting() {
  const a = new Craft(),
    wood = polishedWood()
  // Origin is the centre of the chair. Local -Z looks across the table.
  a.seats.push({ x: 0, z: 0.015, yaw: 0, pitch: -0.435 })
  a.shade(0, 0, 0.81, 0.81)
  for (const s of sides) {
    for (const z of sides) {
      a.put(foot, wood, [s * 0.19, 0, z * 0.186])
    }
    a.box(wood, s * 0.194, 0.66, 0.201, 0.043, 0.593, 0.043, 0, 0.082)
    a.box(rail, s * 0.189, 0.145, 0, 0.027, 0.032, 0.389)
    a.box(wood, s * 0.204, 0.56, -0.061, 0.033, 0.195, 0.034, 0, 0.175)
    a.put(padded, wood, [s * 0.204, 0.666, 0.048], [0.03, 0.023, 0.185], [-0.032, 0, 0])
    a.put(small, wood, [s * 0.194, 0.975, 0.224], [0.022, 0.028, 0.022])
  }
  a.box(rail, 0, 0.393, 0, 0.46, 0.087, 0.453)
  a.put(padded, leather, [0, 0.447, 0], [0.231, 0.043, 0.218])
  a.box(wood, 0, 0.891, 0.219, 0.415, 0.114, 0.036, 0, 0.075)
  a.put(padded, wood, [0, 0.949, 0.223], [0.226, 0.031, 0.027])
  a.put(small, wood, [0, 0.946, 0.222], [0.153, 0.062, 0.028])
  for (const s of sides) a.box('2', 0, 0.893, 0.219 + s * 0.021, 0.331, 0.066, 0.012, 0, 0.075)
  a.box(wood, 0, 0.647, 0.199, 0.404, 0.042, 0.039)
  a.put(padded, leather, [0, 0.768, 0.201], [0.181, 0.101, 0.033], [0.085, 0, 0])
  for (let i = -2; i <= 2; i++) a.box(brass, 0.067 * i, 0.699, 0.226, 0.009, 0.009, 0.01)
  const z = -0.437
  a.put(lip, silver, [0.114, 0.78, z - 0.168])
  a.put(lip, silver, [0.19, 0.78, z - 0.123], [0.83, 0.81, 0.83])
  a.shade(0.114, z - 0.168, 0.082, 0.082, 0.782)
  a.shade(0.19, z - 0.123, 0.074, 0.074, 0.782)
  a.shade(0, z, 0.399, 0.396, 0.782)
  a.put(plate, china, [0, 0.781, z])
  a.put(rim, brass, [0, 0.8023, z])
  a.put(circle, 0x045353, [0, 0.803, z])
  a.put(fan, satin, [0, 0.781, z])
  a.put(glass, crystal, [0.114, 0.78, z - 0.168])
  a.put(glass, crystal, [0.19, 0.78, z - 0.123], [0.83, 0.81, 0.83])
  a.put(disc, silver, [0.114, 0.783, z - 0.168], [0.026, 1, 0.026])
  for (const s of sides) {
    const x = 0.164 * s
    a.shade(x, z, 0.043, 0.304, 0.782)
    a.box(silver, x, 0.786, z + 0.024, 0.011, 0.008, 0.189)
    a.box(silver, x, 0.786, z + 0.081, 0.018, 0.009, 0.063)
  }
  a.box(silver, 0.159, 0.786, z - 0.07, 0.021, 0.005, 0.107)
  for (let j = 0; j < 4; j++) a.box(silver, -0.173 + j * 0.006, 0.786, z - 0.092, 0.0035, 0.005, 0.051)
  a.box(silver, -0.164, 0.786, z - 0.068, 0.021, 0.006, 0.018)
  a.box(silver, 0.207, 0.786, z + 0.025, 0.011, 0.008, 0.16)
  a.put(small, silver, [0.207, 0.786, z - 0.077], [0.017, 0.006, 0.032])
  return a
}

// Cache one gathered skirt per table type. The cloth falls away from the top
// edge with shallow radial folds, deeper at the corners of rectangular tables.
const skirts = new Map<string, T.BufferGeometry>()
function cloth(t: Table) {
  const key = t.shape + t.seats
  if (skirts.has(key)) return skirts.get(key)!
  const pos: number[] = [],
    idx: number[] = []
  const round = t.shape === 'round' || t.shape === 'oval'
  for (let j = 0; j <= 64; j++) {
    const a = (j * pi) / 32,
      x = Math.sin(a),
      z = Math.cos(a),
      r = round ? 1 : 1 / Math.max(Math.abs(x), Math.abs(z))
    for (let q = 0; q < 3; q++) {
      const d = q === 0 ? 0 : q === 1 ? 0.012 : 0.019 + 0.014 * Math.sin(17 * a),
        h = q === 0 ? 0.78 : q === 1 ? 0.761 : 0.572 - 0.2 * (r - 1) + 0.011 * Math.cos(11 * a)
      pos.push(x * (t.w * 0.5 * r + d), h, z * (t.d * 0.5 * r + d))
      const i = j * 3 + q
      if (j && q) idx.push(i - 4, i - 3, i, i - 4, i, i - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  skirts.set(key, g)
  return g
}
function lay(k: Craft, f: Floor, t: Table, seat: Craft, index: number) {
  const a = new Craft(),
    { x, z, w, d, shape, seats } = t,
    round = shape === 'round' || shape === 'oval',
    end = shape !== 'oblong',
    random = rng(135913 + index)
  if (round) a.tube(fabric, 0, 0.762, 0, w / 2, 0.036, 1, 64, 0, 0, 0, d / w)
  else a.box(fabric, 0, 0.762, 0, w, 0.036, d)
  a.put(cloth(t), fabric, [0, 0, 0])
  for (const i of d > 1.71 ? sides : [0]) {
    a.tube(rail, 0, 0.374, i * d * 0.253, 0.074, 0.748, 1.3, 10)
    a.tube(oak, 0, 0.051, i * d * 0.253, 0.25, 0.09, 0.53, 12)
    a.tube(brass, 0, 0.101, i * d * 0.253, 0.11, 0.036, 1, 12)
  }
  const D = d + (end ? 0.957 : 0.035)
  a.shade(0, 0, w + 1.46, D + 1.15)
  f.add(x, z, w + 0.95, D)
  function place(px: number, pz: number, yaw: number) {
    const pull = (random() - 0.4) * 0.042
    a.merge(seat, px + Math.sin(yaw) * pull, 0, pz + Math.cos(yaw) * pull, yaw + (random() - 0.5) * 0.06)
  }
  if (shape === 'round') {
    for (let i = 0; i < 8; i++) {
      const yaw = ((i + 0.5) * pi) / 4
      place((w * 0.5 + 0.23) * Math.sin(yaw), (w * 0.5 + 0.23) * Math.cos(yaw), yaw)
    }
  } else {
    const count = shape === 'square' ? 2 : shape === 'oval' ? 5 : seats / 2
    for (const sign of sides) {
      for (let n = 0; n < count; n++) {
        const az = (n - (count - 1) / 2) * 0.58
        const radius = shape === 'oval' ? Math.sqrt(1 - (az / (d / 2)) ** 2) : 1
        place(sign * (w * 0.5 * radius + 0.237), az, sign * (half - (shape === 'oval' ? az * 0.18 : 0)))
      }
      if (end) {
        for (const cx of shape === 'square' ? sides : [0])
          place(cx * 0.287, sign * (d * 0.5 + 0.237), sign > 0 ? 0 : pi)
      }
    }
  }
  if (seats >= 4) {
    const h = seats >= 8 ? 1 : 0.76
    a.put(stem, silver, [0, 0.78, 0], [h, h, h])
    a.shade(0, 0, 0.394, 0.394, 0.7818)
    for (let j = 0; j < 6; j++) {
      const r = 2.4 * j + 0.21 * index,
        tx = 0.081 * Math.sin(r),
        tz = 0.081 * Math.cos(r),
        ty = 0.78 + 0.358 * h + j * 0.013
      a.rod(0x425336, [0, 0.78 + 0.2 * h, 0], [tx, ty, tz], 0.0035, 5)
      a.put(
        rose,
        petalMaterials[j % 2 ? 1 : index % 3 ? 0 : 2],
        [tx, ty, tz],
        [0.053, 0.055, 0.053],
        [0.917 - random() * 0.49, r, 0.11],
      )
      a.put(small, 0x496542, [tx, ty - 0.037, tz], [0.061, 0.009, 0.02], [0.32, r + half, 0.33])
    }
    for (const s of sides) {
      a.put(tumbler, silver, [0, 0.78, 0.154 * s], [0.68, 0.61, 0.68])
      a.shade(0, 0.154 * s, 0.097, 0.097, 0.782)
      if (d > 1.5) a.put(tumbler, crystal, [0, 0.78, 0.42 * s], [1.68, 1.65, 1.68])
    }
  }
  k.merge(a, x, 0, z)
}

let lino: T.MeshStandardMaterial | undefined
function linoleum() {
  if (lino) return lino
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const ink = '#213449',
    clay = '#6d3e3e',
    buff = '#958269',
    blue = '#3f576a'
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const even = i === j
      ctx.save()
      ctx.translate(i * 256 + 128, j * 256 + 128)
      ctx.fillStyle = ink
      ctx.fillRect(-128, -128, 256, 256)
      ctx.fillStyle = even ? clay : blue
      ctx.fillRect(-125, -125, 250, 250)
      ctx.strokeStyle = buff
      ctx.lineWidth = 4
      ctx.strokeRect(-117, -117, 234, 234)
      for (let q = 0; q < 4; q++) {
        ctx.rotate(half)
        ctx.fillStyle = ink
        ctx.fillRect(55, 55, 73, 73)
        ctx.fillStyle = buff
        ctx.fillRect(66, 66, 54, 54)
        ctx.fillStyle = even ? clay : blue
        ctx.fillRect(74, 74, 38, 38)
        ctx.beginPath()
        ctx.arc(0, 56, 36, 0, pi * 2)
        ctx.fillStyle = ink
        ctx.fill()
        ctx.stroke()
      }
      ctx.rotate(pi / 4)
      ctx.fillStyle = buff
      ctx.fillRect(-54, -54, 108, 108)
      ctx.fillStyle = ink
      ctx.fillRect(-48, -48, 96, 96)
      ctx.fillStyle = even ? blue : clay
      ctx.fillRect(-39, -39, 78, 78)
      ctx.fillStyle = buff
      ctx.fillRect(-8, -8, 16, 16)
      ctx.restore()
    }
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(46, 56)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (lino = new T.MeshStandardMaterial({ map, roughness: 0.48 }))
}

function dado(a: Craft, length: number, H: number) {
  const n = Math.round(length / 1.1),
    w = length / n
  a.box(cream, 0, H / 2, -0.046, length, H, 0.092)
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w - length * 0.5
    a.box('29', x, 1.83, 0.012, w - 0.113, 1.672, 0.026)
    border(a, x, 1.83, 0.03, w - 0.096, 1.699, paint, 0.039)
    border(a, x, 0.471, 0.029, w - 0.11, 0.516, paint, 0.038)
    a.box(bead, x, 0.474, 0.014, w - 0.18, 0.42, 0.029)
  }
  for (const [y, h, d] of [
    [0.07, 0.14, 0.062],
    [0.154, 0.032, 0.079],
    [0.815, 0.09, 0.06],
    [0.881, 0.041, 0.078],
    [2.755, 0.076, 0.071],
    [H - 0.247, 0.101, 0.109],
    [H - 0.131, 0.064, 0.136],
    [H - 0.047, 0.112, 0.192],
  ])
    a.box(paint, 0, y, d / 2, length, h, d)
  a.box('29/8/1', 0, H - 0.364, 0.027, length, 0.153, 0.052)
  a.box(oak, 0, 0.901, 0.06, length, 0.025, 0.075)
}

const arch = new T.TorusGeometry(1, 0.045, 6, 24, pi)
function partition(k: Craft, f: Floor, x: number, z: number, H: number) {
  const a = new Craft()
  a.box(cream, 0, 0.483, 0, 5.77, 0.966, 0.16)
  for (let j = -1; j <= 1; j++) {
    const u = j * 1.842
    a.put(arch, paint, [u, 1.919, 0], [0.801, 0.669, 2.31])
    a.put(arch, bead, [u, 1.904, 0], [0.734, 0.615, 1.71])
    a.box('5', u, 2.037, 0, 1.602, 0.3, 0.05)
    for (const sign of sides) {
      border(a, u, 0.47, sign * 0.102, 1.63, 0.685, paint, 0.047)
      a.box('29', u, 0.47, sign * 0.091, 1.54, 0.6, 0.023)
      for (let i = 0; i < 2; i++)
        a.box(paint, u + sign * (0.784 - i * 0.063), 1.44, 0, 0.061, 0.983, 0.19 - i * 0.038)
      a.box(cream, u + sign * 0.847, 1.798, 0, 0.12, 1.78, 0.176)
    }
  }
  for (const [y, h, d] of [
    [0.12, 0.21, 0.225],
    [0.923, 0.104, 0.254],
    [2.658, 0.129, 0.283],
    [H - 0.085, 0.114, 0.317],
  ])
    a.box(paint, 0, y, 0, 5.812, h, d)
  a.box(oak, 0, 0.998, 0, 5.812, 0.044, 0.268)
  a.box('29/4/1', 0, 2.884, 0, 5.77, 0.334, 0.163)
  k.merge(a, x, 0, z)
  f.add(x, z, 5.82, 0.27)
}

// Leaded casements stand in front of the alternating groups of six and four lights.
function bays(k: Craft, W: number, L: number, H: number) {
  const a = new Craft(),
    w = (2 * L) / 8
  a.box(cream, 0, H / 2, -0.053, 2 * L, H, 0.106)
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * w - L,
      n = i % 2 ? 4 : 6,
      pitch = (w - 0.523) / n
    a.box(dayglass, x, 1.746, 0.025, w - 0.53, 1.51, 0.048)
    for (let j = 0; j < n; j++) {
      const u = x + (j + 0.5 - n * 0.5) * pitch
      a.box(paint, u - pitch / 2, 1.745, 0.097, 0.055, 1.535, 0.149)
      for (const s of sides) {
        a.box('5', u, 1.746 + 0.611 * s, 0.059, pitch - 0.04, 0.274, 0.059)
        a.box('5', u + 0.393 * pitch * s, 1.746, 0.064, 0.138 * pitch, 0.947, 0.061)
        a.box(brass, u, 1.746 + 0.46 * s, 0.093, pitch, 0.024, 0.025)
        a.box(0x514c40, u + 0.326 * pitch * s, 1.746, 0.094, 0.017, 0.916, 0.018)
        for (const sign of sides)
          a.rod(0x574f40, [u, 1.746 + 0.46 * sign, 0.096], [u + 0.326 * pitch * s, 1.746, 0.096], 0.0085, 5)
      }
      a.box(brass, u, 1.746, 0.097, 0.114, 0.115, 0.023, 0, 0, pi * 0.25)
      a.box('29', u, 0.509, 0.031, pitch - 0.069, 0.506, 0.039)
      border(a, u, 0.509, 0.063, pitch - 0.055, 0.575, paint, 0.031)
    }
    border(a, x, 1.746, 0.104, w - 0.498, 1.516, paint, 0.08)
    border(a, x, 1.746, 0.063, w - 0.37, 1.724, bead, 0.092)
    a.box(paint, x, 0.895, 0.102, w - 0.31, 0.112, 0.197)
    a.box(oak, x, 0.956, 0.116, w - 0.267, 0.033, 0.216)
    a.box('29/3/1', x, 2.833, 0.035, w, 0.342, 0.075)
    for (const y of [2.682, H - 0.18, H - 0.071, 0.091]) a.box(paint, x, y, 0.084, w, 0.079, 0.172)
    for (const s of sides) a.box(paint, x + s * (w / 2 - 0.097), 1.538, 0.104, 0.192, 3.08, 0.246)
  }
  for (const s of sides) k.merge(a, W * s, 0, 0, -s * half)
}

function upright(k: Craft, f: Floor, x: number, z: number, H: number) {
  k.box(cream, x, H / 2, z, 0.245, H, 0.245)
  for (const sign of sides) {
    for (const r of [-1, 0, 1]) {
      k.box(paint, x + sign * 0.126, 1.74, z + r * 0.065, 0.031, 1.757, 0.021)
      k.box(paint, x + r * 0.065, 1.74, z + sign * 0.126, 0.021, 1.757, 0.031)
    }
  }
  for (const [y, w, h] of [
    [0.095, 0.383, 0.19],
    [0.452, 0.322, 0.58],
    [0.752, 0.365, 0.082],
    [0.839, 0.314, 0.065],
    [2.603, 0.38, 0.111],
    [2.789, 0.425, 0.232],
    [2.956, 0.505, 0.089],
    [H - 0.109, 0.596, 0.184],
  ])
    k.box(y === 2.789 ? '29' : paint, x, y, z, w, h, w)
  k.box(brass, x, 0.203, z, 0.354, 0.022, 0.354)
  k.shade(x, z, 1.08)
  f.add(x, z, 0.371, 0.371)
}

function sideboard(k: Craft) {
  const a = new Craft()
  a.box(oak, 0, 0.51, 0.239, 3.61, 1.02, 0.486)
  a.box(rail, 0, 0.087, 0.254, 3.737, 0.131, 0.543)
  a.box('36', 0, 1.048, 0.307, 3.798, 0.066, 0.644)
  a.box('2/4/1', 0, 1.835, 0.03, 3.538, 1.473, 0.123)
  a.box(oak, 0, 2.414, 0.143, 3.61, 0.154, 0.322)
  for (let j = -2; j <= 2; j++) {
    const x = 0.665 * j
    a.box('2', x, 0.563, 0.486, 0.545, 0.666, 0.037)
    border(a, x, 0.563, 0.532, 0.583, 0.718, rail, 0.042)
    a.ball(brass, x + 0.18, 0.602, 0.559, 0.024)
    for (const s of sides) {
      a.tube(oak, x + s * 0.299, 1.728, 0.237, 0.041, 1.269, 1.28, 10)
      for (const y of [1.147, 2.309]) a.tube(brass, x + s * 0.299, y, 0.237, 0.063, 0.056, 1, 10)
    }
    if (j === 0 || Math.abs(j) === 2) bouquet(a, x, 1.081, 0.374)
    else
      for (const s of sides) {
        for (let i = 0; i < 6; i++)
          a.put(plate, china, [x + s * 0.143, 1.081 + i * 0.016, 0.397], [0.91, 1, 0.91])
        a.put(tumbler, silver, [x + s * 0.136, 1.485, 0.229], [2, 1.98, 2])
      }
  }
  a.box(oak, 0, 1.46, 0.193, 3.636, 0.05, 0.34)
  a.box(rail, 0, 2.531, 0.161, 3.745, 0.076, 0.376)
  for (const s of sides) {
    a.ball(oak, s * 1.66, 2.655, 0.13, 0.083, 0.119, 0.083)
    a.tube(brass, s * 1.66, 2.579, 0.13, 0.079, 0.031)
  }
  k.merge(a)
}

const ebonite = new T.MeshStandardMaterial({ color: 0x161411, roughness: 0.225 })
function uprightPiano(a: Craft) {
  const wood = polishedWood()
  // The aft sideboard is split into two cupboards flanking the Model R.
  for (const s of sides) {
    const x = s * 1.395
    a.box(oak, x, 0.52, 0.267, 1.068, 1.04, 0.534)
    a.box('36', x, 1.068, 0.299, 1.13, 0.056, 0.595)
    a.box('2', x, 1.68, 0.073, 1.061, 1.215, 0.149)
    for (const sign of sides) {
      const cx = x + sign * 0.245
      a.box('2', cx, 0.511, 0.539, 0.403, 0.832, 0.025)
      border(a, cx, 0.511, 0.557, 0.397, 0.856, wood, 0.043)
      a.ball(brass, cx - sign * 0.135, 0.582, 0.586, 0.029)
      a.tube(oak, x + sign * 0.461, 1.726, 0.254, 0.047, 1.327, 1.15, 10)
      for (let j = 0; j < 7; j++) a.put(plate, china, [cx, 1.096 + 0.016 * j, 0.316], [0.788, 1, 0.788])
    }
    a.box(wood, x, 2.311, 0.161, 1.128, 0.143, 0.356)
    a.box(rail, x, 2.385, 0.183, 1.151, 0.038, 0.406)
    a.box(wood, x, 1.509, 0.191, 1.11, 0.037, 0.393)
    bouquet(a, x, 1.527, 0.267)
  }
  a.box(wood, 0, 0.689, 0.234, 1.586, 1.341, 0.451)
  a.box('2', 0, 0.368, 0.459, 1.363, 0.508, 0.021)
  border(a, 0, 0.368, 0.476, 1.391, 0.535, rail, 0.037)
  a.box(wood, 0, 1.373, 0.263, 1.661, 0.052, 0.527)
  a.box(wood, 0, 0.689, 0.556, 1.578, 0.102, 0.277)
  a.box(0x63252d, 0, 0.77, 0.487, 1.245, 0.041, 0.026)
  a.box('2/3/1', 0, 1.121, 0.466, 1.424, 0.411, 0.024)
  border(a, 0, 1.121, 0.48, 1.445, 0.428, brass, 0.011)
  a.box(wood, 0, 0.86, 0.493, 1.49, 0.079, 0.082)
  a.box(brass, 0, 0.891, 0.534, 1.4, 0.009, 0.012)
  for (const s of sides) {
    a.box(wood, 0.705 * s, 0.754, 0.58, 0.157, 0.136, 0.225)
    a.box(brass, 0.705 * s, 0.818, 0.583, 0.088, 0.006, 0.158)
    for (let i = 0; i < 2; i++) {
      const x = s * (0.654 + i * 0.089)
      for (let j = 0; j < 23; j++) {
        const point = (m: number): [number, number, number] => [
          x + 0.017 * Math.sin(0.846 * m),
          0.082 + 0.024 * m,
          0.612 + 0.017 * Math.cos(0.846 * m),
        ]
        a.rod(wood, point(j), point(j + 1), 0.022, 6)
      }
      for (const y of [0.079, 0.622]) a.tube(brass, x, y, 0.612, 0.04, 0.026, 1, 12)
    }
    a.box(wood, 0.699 * s, 0.043, 0.543, 0.183, 0.064, 0.25)
    a.rod(brass, [0.08 * s, 0.081, 0.425], [0.08 * s, 0.053, 0.637], 0.013)
    a.ball(brass, 0.08 * s, 0.052, 0.651, 0.025, 0.009, 0.048)
  }
  a.box(wood, 0, 0.427, 1.095, 0.811, 0.109, 0.358)
  a.put(padded, leather, [0, 0.5, 1.095], [0.414, 0.05, 0.191])
  for (const x of sides)
    for (const sign of sides) a.put(foot, wood, [x * 0.35, 0, 1.095 + 0.139 * sign], [1.21, 1.12, 1.21])
  a.shade(0, 1.095, 1.219, 0.758)
  a.seats.push({ x: 0, z: 1.095, yaw: 0, pitch: -0.499 })
}

function sconce(k: Craft, x: number, z: number, H: number) {
  for (const [dy, r, h] of [
    [0.045, 0.333, 0.08],
    [0.094, 0.244, 0.04],
    [0.141, 0.163, 0.073],
    [0.274, 0.026, 0.247],
    [0.387, 0.207, 0.044],
  ])
    k.tube(dy < 0.14 ? paint : brass, x, H - dy, z, r, h, 1.04, 14)
  k.put(small, light, [x, H - 0.415, z], [0.181, 0.126, 0.181])
  for (let i = 0; i < 4; i++) {
    const dx = 0.246 * Math.sin(i * half),
      dz = 0.246 * Math.cos(i * half)
    k.rod(brass, [x, H - 0.313, z], [x + dx, H - 0.36, z + dz], 0.014, 6)
    k.tube(brass, x + dx, H - 0.335, z + dz, 0.057, 0.063, 0.67, 8)
    k.put(small, light, [x + dx, H - 0.273, z + dz], [0.061, 0.077, 0.061])
  }
  k.tube(brass, x, H - 0.53, z, 0.064, 0.063, 1.17, 10)
}

function saloon(k: Craft, f: Floor, W: number, L: number, H: number) {
  k.box(linoleum(), 0, -0.06, 0, 2 * W, 0.12, 2 * L)
  k.box('14/11/13', 0, H + 0.05, 0, 2 * W, 0.1, 2 * L)
  bays(k, W, L, H)
  for (const s of sides) {
    const wall = new Craft()
    if (s > 0) wall.box(cream, 0, H * 0.5, -0.055, W * 2, H, 0.11)
    else wall.box(cream, 0, H * 0.5, 0.004, 5.272, H, 0.043)
    for (const end of sides) {
      const a = new Craft()
      dado(a, W - 5.21, H)
      wall.merge(a, end * (W + 5.21) * 0.5, 0, 0)
      receptionDoor(wall, end * 3.78, 0, s > 0 ? 'D DECK' : 'RECEPTION ROOM', 0, s < 0)
    }
    k.merge(wall, 0, 0, s * L, s === 1 ? pi : 0)
    const c = new Craft(),
      dist = s > 0 ? 8.55 : 10.13,
      len = L - dist
    dado(c, 5.3, H)
    if (s < 0) sideboard(c)
    else uprightPiano(c)
    k.merge(c, 0, 0, s * dist, s > 0 ? pi : 0)
    f.add(0, s * (dist - 0.32), s > 0 ? 3.93 : 3.83, s > 0 ? 0.75 : 0.651)
    if (s > 0) f.add(0, dist - 1.095, 0.826, 0.379)
    k.shade(0, s * (dist - 0.319), 4.63, 1.34)
    f.add(0, s * (L + dist) * 0.5, 5.48, len)
    for (const b of sides) {
      const a = new Craft()
      dado(a, len, H)
      k.merge(a, 2.65 * b, 0, s * (L + dist) * 0.5, b * half)
      upright(k, f, b * 2.58, s * dist, H)
      partition(k, f, s * 11.081, b * 5.326, H)
    }
    for (const x of [4.614, 7.861]) {
      for (const z of [-15.97, -10.65, -5.326, 0, 5.326, 10.65, 15.97]) upright(k, f, s * x, z, H)
      k.box(cream, s * x, H - 0.115, 0, 0.373, 0.237, L * 2)
      for (const b of sides) k.box(paint, s * x + b * 0.212, H - 0.165, 0, 0.073, 0.109, L * 2)
    }
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * 5.326
      for (const x of [3.78, 6.24, 10.653]) sconce(k, s * x, z, H)
    }
  }
  for (let i = -3; i <= 3; i++) {
    k.box(cream, 0, H - 0.074, i * 5.326, 2 * W, 0.156, 0.33)
    for (const s of sides) k.box(paint, 0, H - 0.089, i * 5.326 + 0.171 * s, 2 * W, 0.069, 0.091)
  }
  for (const z of [-7.989, -2.663, 2.663, 7.989]) sconce(k, 0, z, H)
}

let face: T.MeshStandardMaterial | undefined
function dial() {
  if (face) return face
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f6ead0'
  c.fillRect(0, 0, 512, 512)
  c.translate(256, 256)
  c.fillStyle = '#36251b'
  c.font = 'bold 37px Georgia'
  c.textAlign = 'center'
  for (const n of ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
    c.fillText(n, 0, -165)
    c.rotate(pi / 6)
  }
  c.strokeStyle = '#825330'
  c.lineWidth = 1.25
  for (const r of [145, 149, 201, 241]) {
    c.beginPath()
    c.arc(0, 0, r, 0, pi * 2)
    c.stroke()
  }
  c.font = 'italic 18px Georgia'
  c.fillText('Liverpool', 0, 85)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (face = new T.MeshStandardMaterial({ map, roughness: 0.365 }))
}

function mantleClock(k: Craft, root: T.Group, ticks: Tick[], z: number, yaw: number) {
  const a = new Craft(),
    b = new Craft(),
    c = new Craft(),
    h = new Craft(),
    y = 2.154,
    parent = group(root, 0, y, z),
    hands = group(parent, 0, 0, 0.47),
    minute = group(parent, 0, 0, 0.466),
    hour = group(parent, 0, 0, 0.464)
  parent.rotation.y = yaw
  a.box(oak, 0, 0, 0.27, 0.701, 0.786, 0.335)
  a.tube(rail, 0, 0.17, 0.27, 0.367, 0.343, 1, 36, 0, half)
  a.tube(brass, 0, 0, 0.433, 0.337, 0.04, 1, 48, 0, half)
  a.tube(cream, 0, 0, 0.454, 0.306, 0.006, 1, 48, 0, half)
  a.put(disc, dial(), [0, 0, 0.458], [0.303, 1, 0.303], [half, 0, 0])
  for (let i = 0; i < 60; i++) {
    const r = (pi * i) / 30
    a.box(
      0x161712,
      Math.sin(r) * 0.269,
      Math.cos(r) * 0.269,
      0.461,
      i % 5 ? 0.004 : 0.016,
      i % 5 ? 0.013 : 0.044,
      0.004,
      0,
      0,
      -r,
    )
  }
  a.ball(brass, 0, 0, 0.479, 0.017)
  h.box(rail, 0, 0.079, 0, 0.024, 0.191, 0.005)
  h.bake(hour)
  b.box(rail, 0, 0.101, 0, 0.014, 0.231, 0.005)
  c.box(0x6d2221, 0, 0.096, 0, 0.008, 0.319, 0.004)
  b.bake(minute)
  c.bake(hands)
  k.merge(a, 0, y, z, yaw)
  ticks.push((t) => {
    hands.rotation.z = (-t * pi) / 30
    minute.rotation.z = -pi - (t * pi) / 1800
    hour.rotation.z = -1.25 * pi - (t * pi) / 21600
  })
}

export function dining(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  f.spawn.x = 3.78
  f.spawn.pitch = -0.084
  const { width, length, height } = p
  saloon(k, f, width / 2, length / 2, height)
  const seat = setting()
  diningPlan().forEach((t, i) => lay(k, f, t, seat, i))
  mantleClock(k, root, ticks, -10.13, 0)
  keyboard(root, ticks, 0, 8.55, ebonite, paint, pi)
  for (const sign of sides) {
    const x = 1.024 * sign
    k.box(brass, x, 1.091, -9.61, 0.23, 0.022, 0.137)
    k.box(rail, x, 1.228, -9.605, 0.217, 0.302, 0.018, 0, -0.306)
    k.box(printedMenu(), x, 1.232, -9.592, 0.202, 0.29, 0.006, 0, -0.306)
  }
  for (const s of sides) {
    for (const z of [-12.57, -1.36, 12.57]) lit(root, s * 5.72, 2.435, z, 5.641, 11.2, 0xffdeb3)
  }
  const who = company(root, ticks, undefined, f)
  who(-3.842, 0, 'steward', 0, 13.08)
  who(3.842, -1, 'steward', pi, 10.81)
  who(7.27, -0.155, 'guest', -1.11)
  who(6.444, 0.256, 'lady', 2.29)
}
