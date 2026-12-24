import { print } from './wallThings.ts'
import * as T from 'three'
import {
  Craft,
  brass,
  dayglass,
  cream,
  dark,
  half,
  pi,
  light,
  lit,
  sides,
  rng,
  group,
  type Tick,
} from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'
import { border } from './joinery.ts'
import { company } from './company.ts'
import { palm } from './botany.ts'
import { furnishing, dais, mould } from './writingCabinet.ts'

const ivory = 0xfff9e8,
  panel = 0xe8dfc9,
  bronze = 0x785032,
  metal = 0x372b29,
  walnut = 0x502719
const gold = new T.MeshStandardMaterial({ color: 0xe9bb6b, roughness: 0.323, metalness: 0.606 })
const glass = new T.MeshStandardMaterial({
  color: 0xebf4ff,
  roughness: 0.119,
  metalness: 0.36,
  opacity: 0.107,
  transparent: true,
  depthWrite: false,
})
const bud = new T.SphereGeometry(1, 10, 7)
const oval = new T.TorusGeometry(1, 0.038, 8, 48)
const scroll = new T.TorusGeometry(0.105, 0.012, 7, 24, pi)
const cone = new T.CylinderGeometry(0.022, 0.018, 1, 10)
const wing = 1.799,
  wingEnd = 0.198
let wool: T.MeshStandardMaterial | undefined
function carpet() {
  if (wool) return wool
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!,
    random = rng(112487)
  c.fillStyle = '#804652'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 17000; i++) {
    c.fillStyle = random() > 0.47 ? '#d99a861f' : '#26113729'
    c.fillRect(random() * 512, random() * 512, 3, 2)
  }
  c.lineWidth = 2
  c.strokeStyle = '#c27d7024'
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(i * 128 + 64, j * 128 + 64)
      for (let m = 0; m < 6; m++) {
        c.rotate(pi / 3)
        c.beginPath()
        c.ellipse(23, 0, 26, 7, 0.15, 0, 2 * pi)
        c.stroke()
      }
      c.restore()
    }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 8
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(12, 12)
  map.colorSpace = T.SRGBColorSpace
  return (wool = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.0027, roughness: 0.982 }))
}

function floret(a: Craft, x: number, y: number, z: number, r: number) {
  a.put(bud, gold, [x, y, z], [r * 0.24, r * 0.24, 0.018])
  for (let j = 0; j < 8; j++) {
    const q = (j * pi) / 4
    a.put(
      bud,
      ivory,
      [x + 0.623 * r * Math.cos(q), y + 0.623 * r * Math.sin(q), z],
      [r * 0.42, r * 0.184, 0.015],
      [0, 0, q],
    )
  }
}
function sconce(a: Craft, x: number, y: number, z: number) {
  a.put(bud, bronze, [x, y, z], [0.077, 0.192, 0.038])
  a.put(bud, brass, [x, y, z + 0.033], [0.049, 0.13, 0.017])
  for (const s of [-1, 0, 1]) {
    const u = x + s * 0.128,
      v = z + 0.184 + (s === 0 ? 0.083 : 0),
      h = y + (s === 0 ? 0.117 : 0.036)
    a.rod(bronze, [x, y - 0.064, z], [u, y - 0.122, v], 0.015)
    a.tube(bronze, u, (h + y - 0.122) / 2, v, 0.018, h - y + 0.122)
    a.tube(gold, u, h - 0.021, v, 0.036, 0.056, 1.349, 12)
    a.tube(cream, u, h + 0.052, v, 0.018, 0.106)
    a.ball(light, u, h + 0.124, v, 0.03, 0.057, 0.03)
  }
  a.ball(gold, x, y - 0.184, z + 0.03, 0.024, 0.049, 0.024)
}

function wall(
  k: Craft,
  x: number,
  z: number,
  yaw: number,
  length: number,
  h: number,
  count: number,
  lamps = false,
) {
  const a = new Craft()
  const size = length / count
  a.box(panel, 0, h / 2, -0.023, length, h, 0.046)
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5) * size - length * 0.5,
      w = size - 0.114
    a.box(cream, u, 1.998, 0.006, w, 2.134, 0.024)
    a.box(cream, u, 0.453, 0.012, w, 0.531, 0.026)
    border(a, u, 1.998, 0.044, w - 0.026, 2.123, ivory, 0.042)
    border(a, u, 1.998, 0.048, w - 0.112, 2.026, brass, 0.011)
    border(a, u, 0.453, 0.042, w - 0.064, 0.507, ivory, 0.034)
    if (w > 0.568)
      for (const s of sides)
        for (const q of sides) {
          const cx = u + s * (w * 0.5 - 0.132),
            cy = 1.998 + q * 0.934
          floret(a, cx, cy, 0.047, 0.059)
          a.box(gold, cx - 0.026 * s, cy + 0.021 * q, 0.045, 0.128, 0.008, 0.009)
          a.box(gold, cx + 0.015 * s, cy - 0.025 * q, 0.045, 0.008, 0.138, 0.009)
        }
    if (yaw === half && Math.abs(z - u) < 2.19) continue
    if (lamps && j % 2 === 1) sconce(a, u, 2.007, 0.078)
    // Between the sconces hang a few small sea pieces.
    else if (w > 0.9) print(a, u, 2.02, 0.052, j % 4 === 2)
  }
  for (const [y, h0, d] of [
    [0.056, 0.112, 0.077],
    [0.148, 0.042, 0.057],
    [0.773, 0.054, 0.08],
    [0.84, 0.071, 0.096],
    [3.165, 0.058, 0.084],
    [3.25, 0.061, 0.114],
    [h - 0.224, 0.053, 0.124],
    [h - 0.158, 0.056, 0.154],
    [h - 0.069, 0.102, 0.19],
  ])
    a.box(ivory, 0, y, d / 2, length, h0, d)
  a.box('29/3/1', 0, 3.387, 0.028, length, 0.202, 0.056)
  for (const y of [0.826, 3.227, 3.479, h - 0.131]) a.box(gold, 0, y, 0.151, length, 0.011, 0.021)
  k.merge(a, x, 0, z, yaw)
}

function column(k: Craft, x: number, z: number, H: number) {
  const a = new Craft()
  for (const [h, w, y] of [
    [0.117, 0.576, 0.059],
    [0.137, 0.501, 0.163],
    [0.061, 0.554, 0.252],
    [0.084, 0.487, 0.324],
    [0.124, 0.514, H - 0.271],
    [0.076, 0.566, H - 0.163],
    [0.104, 0.625, H - 0.071],
  ])
    a.box(ivory, 0, y, 0, w, h, w)
  a.tube(cream, 0, H / 2, 0, 0.19, H - 0.609, 0.94, 32)
  for (let i = 0; i < 22; i++) {
    const u = (i * pi) / 11
    a.put(cone, ivory, [Math.sin(u) * 0.181, H / 2, Math.cos(u) * 0.181], [0.838, H - 0.736, 0.838])
  }
  for (const [h, r] of [
    [0.376, 0.222],
    [0.423, 0.208],
    [H - 0.41, 0.217],
    [H - 0.345, 0.243],
  ])
    a.tube(h > 0.4 && h < H - 0.4 ? gold : ivory, 0, h, 0, r, 0.036, 1, 32)
  for (let j = 0; j < 4; j++) {
    const crown = new Craft()
    for (const s of sides) {
      crown.ring(gold, s * 0.177, H - 0.318, 0.247, 0.054, 0.011)
      crown.ball(ivory, s * 0.177, H - 0.318, 0.247, 0.031)
    }
    floret(crown, 0, H - 0.302, 0.267, 0.073)
    a.merge(crown, 0, 0, 0, j * half)
  }
  a.shade(0, 0, 1.329)
  k.merge(a, x, 0, z)
}

function lantern(k: Craft, x: number, h: number, z: number, r = 1) {
  const a = new Craft()
  a.tube(cream, 0, -0.023, 0, 0.612, 0.046, 1, 48)
  for (const [rr, th] of [
    [0.58, 0.021],
    [0.51, 0.011],
    [0.341, 0.018],
  ])
    a.ring(ivory, 0, -0.053, 0, rr, th, half)
  for (let j = 0; j < 16; j++) {
    const angle = (2 * pi * j) / 16,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    a.put(bud, j % 2 ? gold : ivory, [dx * 0.425, -0.052, dz * 0.425], [0.028, 0.026, 0.068], [0, angle, 0])
  }
  for (let j = 0; j < 4; j++) {
    const arm = new Craft()
    for (const s of sides) arm.put(scroll, ivory, [s * 0.097, -0.015, 0.658], [1, 1.69, 1], [half, 0, 0])
    arm.put(bud, ivory, [0, -0.014, 0.859], [0.059, 0.038, 0.147])
    a.merge(arm, 0, 0, 0, j * half)
  }
  a.tube(bronze, 0, -0.098, 0, 0.289, 0.086, 1.081, 32)
  a.ball(light, 0, -0.149, 0, 0.237, 0.182, 0.237)
  for (let j = 0; j < 12; j++) {
    const angle = (2 * pi * j) / 12
    const u = Math.sin(angle),
      v = Math.cos(angle)
    a.rod(bronze, [0.256 * u, -0.117, 0.256 * v], [0.201 * u, -0.252, 0.201 * v], 0.008)
    a.rod(bronze, [0.201 * u, -0.252, 0.201 * v], [0.072 * u, -0.323, 0.072 * v], 0.008)
  }
  a.ring(gold, 0, -0.138, 0, 0.275, 0.018, half)
  a.tube(bronze, 0, -0.329, 0, 0.077, 0.052, 1.381)
  a.ball(brass, 0, -0.382, 0, 0.054)
  k.merge(a, x, h, z, 0, r)
}

// An elliptical opening masks a real planar reflection. The wall immediately
// behind the mirror cannot be seen through the fireplace or the passage.
const frame = (() => {
  const a = new T.Shape()
  a.moveTo(-0.72, -0.698)
  a.lineTo(-0.72, 0.698)
  a.lineTo(0.72, 0.698)
  a.lineTo(0.72, -0.698)
  a.closePath()
  const cut = new T.Path()
  cut.absellipse(0, 0, 0.527, 0.563, 0, 2 * pi, false, 0)
  a.holes.push(cut)
  return new T.ShapeGeometry(a, 48)
})()
let dial: T.Material | undefined
function clockFace() {
  if (dial) return dial
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f4e4c1'
  c.fillRect(0, 0, 384, 384)
  c.translate(192, 192)
  c.fillStyle = '#352519'
  c.font = 'bold 33px Georgia'
  c.textAlign = 'center'
  for (const n of ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
    c.fillText(n, 0, -128)
    c.rotate(pi / 6)
  }
  for (let i = 0; i < 60; i++) {
    c.fillRect(-1, -183, 2, 13)
    c.rotate(pi / 30)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (dial = new T.MeshStandardMaterial({ map }))
}
const urna = mould(
  [
    [0.062, 0],
    [0.067, 0.014],
    [0.031, 0.054],
    [0.024, 0.087],
    [0.058, 0.101],
    [0.081, 0.149],
    [0.085, 0.207],
    [0.068, 0.241],
    [0.033, 0.265],
    [0.044, 0.314],
    [0.057, 0.334],
    [0, 0.337],
  ],
  28,
)
function hearth(k: Craft, f: Floor, root: T.Group, ticks: Tick[], x: number) {
  const a = new Craft(),
    marble = '36'
  a.box(marble, 0, 0.031, 0.401, 2.492, 0.062, 0.794)
  a.box(marble, 0, 0.647, 0.177, 2.156, 1.248, 0.335)
  a.box(metal, 0, 0.558, 0.369, 1.635, 0.982, 0.092)
  a.box(dark, 0, 0.468, 0.424, 1.371, 0.797, 0.027)
  a.box(metal, 0, 0.941, 0.481, 1.524, 0.089, 0.164)
  for (const s of sides) {
    a.box(metal, s * 0.687, 0.482, 0.469, 0.058, 0.819, 0.098)
    for (let n = 1; n < 7; n++) a.ball(bronze, s * 0.687, 0.149 + n * 0.107, 0.522, 0.014)
    a.ring(metal, s * 0.138, 0.624, 0.441, 0.124, 0.011)
    a.put(scroll, bronze, [s * 0.199, 0.569, 0.442], [0.823, 0.809, 0.64], [0, 0, -s * half])
  }
  for (const y of [0.17, 0.23, 0.29, 0.351]) a.box(metal, 0, y, 0.515, 1.084, 0.027, 0.039)
  a.box(metal, 0, 0.138, 0.509, 1.13, 0.072, 0.145)
  for (const s of sides) a.rod(metal, [s * 0.481, 0.107, 0.506], [s * 0.551, 0.377, 0.506], 0.026)
  a.box(marble, 0, 1.214, 0.321, 2.32, 0.148, 0.682)
  a.box(ivory, 0, 1.331, 0.34, 2.43, 0.089, 0.704)
  a.box(marble, 0, 1.401, 0.361, 2.484, 0.074, 0.754)
  a.box('29/3/1', 0, 1.113, 0.492, 1.813, 0.158, 0.181)
  for (const s of sides) {
    a.box(marble, s * 0.969, 0.571, 0.462, 0.239, 1.051, 0.258)
    for (let j = -2; j <= 2; j++) a.box(ivory, s * 0.969 + 0.039 * j, 0.561, 0.606, 0.016, 0.792, 0.021)
    a.box(marble, s * 0.969, 0.151, 0.477, 0.298, 0.199, 0.304)
    a.box(cream, s * 0.969, 1.043, 0.501, 0.319, 0.152, 0.334)
    floret(a, s * 0.969, 1.038, 0.673, 0.082)
    a.tube(gold, s * 0.638, 0.347, 0.615, 0.021, 0.556)
    a.ball(brass, s * 0.638, 0.623, 0.615, 0.058)
    a.put(urna, 0x294664, [0.821 * s, 1.441, 0.393])
    for (const [y, r] of [
      [1.452, 0.069],
      [1.706, 0.039],
      [1.768, 0.059],
    ])
      a.ring(brass, 0.821 * s, y, 0.393, r, 0.005, half)
  }
  for (let i = -9; i <= 9; i++) a.tube(bronze, i * 0.064, 0.251, 0.618, 0.009, 0.365)
  for (const y of [0.11, 0.164, 0.37, 0.404]) a.box(brass, 0, y, 0.618, 1.341, 0.017, 0.026)
  a.box(cream, 0, 2.47, 0.13, 1.927, 2.02, 0.256)
  a.box(metal, 0, 1.511, 0.413, 0.582, 0.133, 0.231)
  a.tube(bronze, 0, 1.691, 0.417, 0.204, 0.175, 1, 44, 0, half)
  a.tube(gold, 0, 1.691, 0.507, 0.169, 0.04, 1, 44, 0, half)
  a.put(newClock, clockFace(), [0, 1.691, 0.528])
  a.ball(gold, 0, 1.691, 0.55, 0.014)
  const head = group(root, x, 1.691, 0.04)
  head.rotation.y = half
  for (const [seconds, w, len, initial] of [
    [60, 0.003, 0.136, 0],
    [3600, 0.009, 0.111, 8],
    [43200, 0.014, 0.077, 10 + 8 / 60],
  ]) {
    const pointer = group(head, 0, 0, 0.542 - w)
    const b = new Craft()
    b.box(w < 0.005 ? 0x9d2122 : metal, 0, len / 2, 0, w, len, 0.005)
    b.bake(pointer)
    ticks.push(
      (t) => (pointer.rotation.z = -2 * pi * (initial / (seconds === 43200 ? 12 : 60) + t / seconds)),
    )
  }
  a.glass(0, 2.613, 0.293, 1.11, 1.183)
  a.put(frame, cream, [0, 2.613, 0.321])
  for (const s of sides) {
    a.box(ivory, s * 0.901, 2.369, 0.243, 0.083, 1.862, 0.132)
    a.box(gold, s * 0.901, 2.369, 0.318, 0.011, 1.862, 0.018)
    for (const q of sides) {
      a.put(
        scroll,
        gold,
        [s * 0.545, 2.613 + q * 0.482, 0.345],
        [1.119, 1.108, 1],
        [0, 0, (q < 0 ? pi : 0) + s * q * 0.358],
      )
      a.put(
        scroll,
        gold,
        [s * 0.396, 2.613 + q * 0.563, 0.345],
        [0.669, 0.661, 1],
        [0, 0, (q < 0 ? pi : 0) - s * q * 1.98],
      )
      a.rod(gold, [s * 0.468, 2.613 + q * 0.551, 0.345], [s * 0.378, 2.613 + q * 0.608, 0.345], 0.008)
      a.put(bud, ivory, [s * 0.523, 2.613 + q * 0.519, 0.352], [0.021, 0.061, 0.021], [0, 0, s * q * 0.767])
      a.put(bud, gold, [s * 0.441, 2.613 + q * 0.516, 0.352], [0.021, 0.021, 0.021])
    }
  }
  for (const [r, d] of [
    [0.547, 0.338],
    [0.594, 0.344],
  ])
    a.put(oval, gold, [0, 2.613, d], [r, 1.066 * r, 0.618])
  for (let j = 0; j < 84; j++) {
    const t = (j * pi) / 42
    a.put(bud, gold, [0.574 * Math.sin(t), 2.613 + 0.612 * Math.cos(t), 0.352], [0.011, 0.011, 0.013])
  }
  for (const s of sides) {
    floret(a, s * 0.661, 2.629, 0.336, 0.089)
    sconce(a, s * 1.29, 2.039, 0.077)
  }
  k.merge(a, x, 0, 0.04, half)
  f.add(x + 0.364, 0.04, 0.758, 2.511)
}
const newClock = new T.CircleGeometry(0.149, 44)

const drape = (() => {
  const g = new T.PlaneGeometry(1, 1, 65, 36),
    v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const t = v.getY(i) + 0.5,
      u = v.getX(i) + 0.5
    const tight = Math.exp(-((t - 0.367) ** 2) * 53),
      spread = 0.61 - 0.38 * tight - 0.079 * t
    const depth = 0.073 * Math.sin(35 * u + t * 0.542) * (0.9 - 0.43 * tight)
    v.setXYZ(
      i,
      (u - 0.5) * spread + 0.141 * tight,
      t * 2.972 + 0.034 * (1 - t) * Math.sin(u * 19),
      depth + 0.047 * Math.cos(5 * t + 1.312),
    )
  }
  g.computeVertexNormals()
  return g
})()
const rose = new T.MeshStandardMaterial({ color: 0xba786a, roughness: 0.63, side: T.DoubleSide })
function curtain(a: Craft, u: number) {
  a.put(drape, rose, [u, 0.191, 0.327])
  a.rod(bronze, [u, 3.127, 0.083], [u, 3.127, 0.344], 0.017)
  a.rod(bronze, [u - 0.361, 3.127, 0.336], [u + 0.361, 3.127, 0.336], 0.015)
  for (let j = -3; j <= 3; j++) a.ring(gold, u + j * 0.077, 3.112, 0.343, 0.028, 0.006, 0, half)
  for (const s of sides) a.ball(brass, u + s * 0.361, 3.127, 0.336, 0.028)

  a.put(bud, gold, [u + 0.14, 1.276, 0.336], [0.149, 0.043, 0.097])
  a.rod(gold, [u + 0.179, 1.265, 0.368], [u + 0.198, 1.119, 0.403], 0.009)
  a.tube(gold, u + 0.198, 1.057, 0.403, 0.039, 0.131, 0.545)
}
function sash(a: Craft, w: number, H: number) {
  a.box(cream, 0, 0.367, 0, w, 0.741, 0.137)
  a.box('29', 0, 0.389, 0.079, w - 0.142, 0.442, 0.025)
  a.box(cream, 0, 0.751, 0.054, w, 0.097, 0.233)
  a.box(gold, 0, 0.792, 0.181, w, 0.019, 0.021)
  a.box(glass, 0, 1.937, 0, w, 2.279, 0.013)
  for (const s of sides) {
    const u = (s * w) / 2
    a.box(ivory, u, 1.91, 0.052, 0.081, 2.361, 0.139)
    a.box(0x6c5142, u - s * 0.054, 1.913, 0.017, 0.027, 2.223, 0.05)
    a.box(0x7e695a, u * 0.328, 1.911, 0.031, 0.026, 2.22, 0.05)
  }
  for (let j = 0; j <= 5; j++) {
    const v = 0.806 + j * 0.443
    a.box(0x7c6252, 0, v, 0.031, w, j === 2 ? 0.055 : 0.024, 0.054)
  }
  a.box(cream, 0, H * 0.5 + 1.516, 0, w, H - 3.021, 0.162)
  a.box('29', 0, 3.258, 0.101, w, 0.335, 0.052)
  a.box(ivory, 0, 3.098, 0.117, w, 0.076, 0.163)
  a.box(gold, 0, 3.131, 0.19, w, 0.015, 0.029)
  a.box(bronze, 0, 1.696, 0.102, 0.095, 0.067, 0.026)
  a.ball(gold, 0, 1.69, 0.133, 0.021)
  a.rod(brass, [0, 1.692, 0.132], [0.093, 1.741, 0.157], 0.011)
  border(a, 0, 1.908, 0.096, w - 0.132, 2.222, brass, 0.023)
}
const sunny = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  uniforms: { night: dayglass.uniforms.night, haze: dayglass.uniforms.haze },
  vertexShader: `
 varying vec3 p;
 void main(){p=(instanceMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}
 `,
  fragmentShader: `
 varying vec3 p;
 uniform float night,haze;
 void main(){
   vec2 uv=vec2((p.x-.21*p.z)+1.48,p.z+2.482);
   uv.y-=.081*uv.x*uv.x;
   vec2 seam=abs(fract(uv/vec2(.393,.729)+.5)-.5);
   float shine=smoothstep(.012,.106,seam.x)*smoothstep(.018,.118,seam.y);
   float fade=(1.-smoothstep(2.43,2.83,abs(uv.x)))*(1.-smoothstep(1.58,1.92,abs(uv.y)));
   float a=(1.-night)*(.78-haze*.45)*(.3+.7*shine)*fade;
   vec2 delta=(p.xz-vec2(-2.238,-3.201));
   float soft=smoothstep(.32,.684,length(delta));
   for(int i=-1;i<=1;i++){
     vec2 d=delta-vec2(float(i),i==0 ? .986:.097);
     soft*=smoothstep(.211,.672,length(d));
   }
   gl_FragColor=vec4(.674,.374,.191,a*.39*soft);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
 `,
})
const patch = new T.PlaneGeometry()
function bow(k: Craft, f: Floor, W: number, L: number, H: number) {
  const dx = -2.26,
    r = 4.689,
    arc = 0.695
  const point = (u: number) => ({ x: dx + r * Math.sin(u), z: -L + r * (1 - Math.cos(u)) })
  const rear = point(arc).z
  for (let j = 0; j < 5; j++) {
    const a = -arc + (j + 0.5) * arc * 0.4,
      left = point(a - arc * 0.2),
      right = point(a + arc * 0.2)
    const section = new Craft()
    sash(section, Math.hypot(left.x - right.x, left.z - right.z) + 0.012, H)
    k.merge(section, (left.x + right.x) / 2, 0, (left.z + right.z) / 2, -a)
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * 0.25
      const z = left.z + (right.z - left.z) * x
      f.add(left.x + (right.x - left.x) * x, (-L + z) / 2, (right.x - left.x) / 4, z + L + 0.216)
    }
  }
  for (let i = 0; i <= 5; i++) {
    const angle = -arc + (2 * arc * i) / 5,
      p = point(angle)
    const a = new Craft()
    curtain(a, -0.07)
    k.merge(a, p.x, 0, p.z, -angle)
  }
  const low = point(-arc).x,
    high = point(arc).x
  for (const [a, b] of [
    [-W, low],
    [high, wing],
  ]) {
    wall(k, (a + b) / 2, rear, 0, b - a, H, 1)
    f.add((a + b) / 2, (rear - L) / 2, b - a, rear + L + 0.114)
  }
  const inset = W - wing,
    fw = inset / 3
  for (let i = 0; i < 3; i++) {
    const a = new Craft()
    sash(a, fw, H)
    if (!i) curtain(a, -fw / 2 + 0.098)
    if (i === 2) curtain(a, fw / 2 - 0.232)
    k.merge(a, wing + (i + 0.5) * fw, 0, rear)
  }
  f.add((W + wing) / 2, (rear - L) / 2, inset, rear + L + 0.124)
  // The enclosed promenade lies outside the sash. The marine panorama beyond
  // the railing is the same animated environment as on the exposed decks.
  k.box(dayglass, 0, 1.47, -L - 3.79, 46, 8.1, 0.094)
  for (const s of sides) k.box(dayglass, s * (W + 0.15), 1.577, -L - 1.586, 0.112, 6.813, 4.693)
  k.box('10/7/2', 0, -0.123, -L - 1.246, W * 2, 0.142, 4.817)
  k.box(cream, 0, 3.391, -L - 1.86, W * 2, 0.112, 3.61)
  const z = -L - 2.411
  k.box(cream, 0, 0.148, z, 2 * W, 0.293, 0.115)
  k.box(walnut, 0, 1.127, z, 2 * W, 0.063, 0.096)
  for (const y of [0.518, 0.743, 0.947]) k.box(cream, 0, y, z, 2 * W, 0.023, 0.021)
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.133
    k.box(cream, x, 0.638, z, 0.047, 1.047, 0.042)
    if (i % 2 === 0) k.box(cream, x, 1.67, z, 0.061, 3.279, 0.072)
  }
  k.put(patch, sunny, [-1.89, 0.003, -2.638], [7.692, 6.815, 1], [-half, 0, 0])
  return rear
}

function shell(k: Craft, f: Floor, W: number, L: number, H: number) {
  const rear = bow(k, f, W, L, H)
  const end = (L + rear) / 2,
    span = L - rear
  k.box(carpet(), (wing - W) / 2, -0.069, 0, W + wing, 0.138, L * 2)
  k.box(ivory, (wing - W) / 2, H + 0.073, 0, W + wing, 0.147, L * 2)
  k.box(carpet(), (W + wing) / 2, dais - 0.091, (rear + wingEnd) / 2, W - wing, 0.182, wingEnd - rear)
  k.box(ivory, (W + wing) / 2, H + 0.074, (rear + wingEnd) / 2, W - wing, 0.148, wingEnd - rear)
  f.add((W + wing) / 2, (L + wingEnd) / 2, W - wing, L - wingEnd)
  f.height = (x, z) => (x > wing && z < wingEnd ? dais : 0)
  wall(k, -W + 0.084, end, half, span, H, 7, true)
  wall(k, W, (wingEnd + rear) / 2, -half, wingEnd - rear, H, 3, true)
  wall(k, (W + wing) / 2, wingEnd, pi, W - wing, H, 3)
  wall(k, wing, (L + wingEnd) / 2, -half, L - wingEnd, H, 5, true)
  for (const [a, b] of [
    [-W, -0.56],
    [0.56, wing],
  ])
    wall(k, (a + b) / 2, L, pi, b - a, H, Math.max(1, Math.round((b - a) / 1.35)))
  for (const s of sides) {
    // Deep enough to stop the mouldings of the wall on either side.
    k.box(cream, s * 0.636, 1.091, L - 0.1, 0.152, 2.181, 0.232)
    k.box(gold, s * 0.621, 1.137, L - 0.221, 0.022, 2.167, 0.016)
  }
  k.box(cream, 0, (H + 2.1) / 2, L - 0.032, 1.123, H - 2.1, 0.084)
  k.box('5', 0, 2.441, L - 0.083, 1.052, 0.479, 0.024)
  k.box(ivory, 0, 2.128, L - 0.124, 1.531, 0.05, 0.241)
  k.box(ivory, 0, 2.738, L - 0.124, 1.541, 0.084, 0.258)
  for (let i = -2; i <= 2; i++) k.box(gold, i * 0.162, 2.44, L - 0.104, 0.011, 0.439, 0.016)
  for (const [lo, hi] of [
    [rear, -4.173],
    [-0.976, wingEnd],
  ]) {
    const z = (lo + hi) / 2
    wall(k, wing - 0.066, z, -half, hi - lo, H, 1)
    wall(k, wing + 0.066, z, half, hi - lo, H, 1)
    f.add(wing, z, 0.22, hi - lo)
  }
  const centre = -2.575
  k.box(cream, wing, 3.283, centre, 0.443, 0.908, 3.62)
  k.box('29', wing - 0.221, 3.241, centre, 0.021, 0.562, 3.331)
  for (const s of sides) {
    const z = centre + 1.631 * s
    column(k, wing, z, H)
    f.add(wing, z, 0.62, 0.625)
    k.put(scroll, gold, [wing + s * 0.243, 2.862, centre], [14.68, 4.76, 2], [0, half, 0])
  }
  k.box(walnut, wing + 0.016, 0.083, centre, 0.066, 0.143, 3.113)
  k.box(brass, wing - 0.021, 0.135, centre, 0.026, 0.021, 3.113)
  const pillar = -1.827
  column(k, pillar, 0.116, H)
  f.add(pillar, 0.116, 0.588, 0.588)
  k.box(ivory, (wing - W) / 2, H - 0.174, 0.116, W + wing, 0.34, 0.486)
  k.box('29/7/1', (wing - W) / 2, H - 0.236, 0.356, W + wing, 0.124, 0.036)
  for (const s of sides) k.box(gold, (wing - W) / 2, H - 0.289, 0.116 + s * 0.246, W + wing, 0.019, 0.046)
  for (const x of [-4.201, -0.316]) {
    for (const z of [-3.376, -1.154, 2.179, 4.454]) lantern(k, x, H, z, 0.861)
    k.box(gold, x, H - 0.013, 0.035, 0.015, 0.026, 11.161)
  }
  for (const z of [-3.376, -1.154, 2.179, 4.454])
    k.box(gold, (wing - W) / 2, H - 0.013, z, W + wing - 0.271, 0.026, 0.015)
  lantern(k, 3.977, H, -2.597)
}

export function writingRoom(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.spawn.yaw = 0.214
  f.spawn.pitch = -0.084
  shell(k, f, W, L, H)
  hearth(k, f, root, ticks, -W + 0.084)
  furnishing(k, f)
  for (const [x, z] of [
    [-5.551, -4.39],
    [1.118, -4.529],
    [5.504, -4.326],
  ]) {
    const a = new Craft()
    palm(a, 0, 0, 0.728)
    k.merge(a, x, f.height(x, z), z)
    f.add(x, z, 0.664, 0.664)
  }
  for (const x of [-4.199, -0.347])
    for (const z of [-2.08, 3.613]) lit(root, x, H - 0.721, z, 4.364, 7.381, 0xffd6a4)
  lit(root, 4.183, H - 0.669, -2.791, 4.514, 6.352, 0xffd2a9)
  const sun = lit(root, -2.459, 2.336, -5.038, 7.16, 7.712, 0xcbe6ff)
  ticks.push(() => (sun.intensity = dayglass.uniforms.night.value ? 0.131 : 7.16))
  const who = company(root, ticks, undefined, f)
  who(-4.312, 2.605, 'guest', -1.216)
  who(-5.126, 3.012, 'lady', 2.049)
  // Keep the centre aisle clear between the armchair and the writing tables
  // even when the steward stops to inspect the far end of the table.
  who(-0.46, 1.024, 'steward', 0, 1.913, 0, 'tray')
}
