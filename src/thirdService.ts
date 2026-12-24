import * as T from 'three'
import { Craft, half, pi, rng, sides, type XYZ, type Finish } from './craft.ts'
import type { Floor } from './walk.ts'

// Figure 118 in The Shipbuilder shows transverse tables, curved bentwood
// arms with a much higher splat in the centre and pale circular seats.
export type Mess = { x: number; z: number; span: number; places: [number, number] }
export function thirdPlan() {
  const layout: Mess[] = []
  for (const dir of sides)
    for (const side of sides)
      for (let row = 0; row < 5; row++) {
        // The inner ends step back from the staircase and the serving pantry.
        const count = (dir < 0 && row === 0) || (dir > 0 && row === 4) ? 11 : 12
        const extra = side === 1 && dir === 1 && row === 4 ? 1 : 0
        const span = 0.624 * (count + extra)
        layout.push({
          x: side * (12.348 - span / 2),
          z: dir * [1.88, 4.48, 7.09, 9.77, 12.45][row],
          span,
          places: [count + extra, count],
        })
      }
  return layout
}
const varnish = new T.MeshStandardMaterial({ color: 0x452313, roughness: 0.29 })
const rim = new T.MeshStandardMaterial({ color: 0x6e4125, roughness: 0.31 })
const iron = new T.MeshStandardMaterial({ color: 0x252023, metalness: 0.45, roughness: 0.56 })
const porcelain = new T.MeshStandardMaterial({ color: 0xe4dfd2, roughness: 0.225, side: T.DoubleSide })
const silver = new T.MeshStandardMaterial({ color: 0xb3b1a7, metalness: 0.78, roughness: 0.3 })
const salt = new T.MeshStandardMaterial({ color: 0xc6d9d8, roughness: 0.19, metalness: 0.37 })
const polished = '1/6/1'
function lathe(rows: number[][], n = 12) {
  return new T.LatheGeometry(
    rows.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
}
const spindle = lathe(
  [
    [0.013, 0],
    [0.014, 0.04],
    [0.01, 0.11],
    [0.009, 0.67],
    [0.014, 0.78],
    [0.01, 0.86],
    [0.012, 1],
  ],
  6,
)
const leg = lathe(
  [
    [0.016, 0],
    [0.021, 0.022],
    [0.014, 0.07],
    [0.017, 0.23],
    [0.025, 0.31],
    [0.023, 0.335],
    [0.018, 0.351],
    [0.023, 0.407],
  ],
  7,
)
const bowl = lathe(
  [
    [0.028, 0],
    [0.031, 0.004],
    [0.045, 0.069],
    [0.046, 0.084],
    [0.042, 0.085],
    [0.04, 0.068],
    [0.025, 0.009],
    [0, 0.009],
  ],
  16,
)
const plate = lathe(
  [
    [0.068, 0.002],
    [0.072, 0.003],
    [0.095, 0.012],
    [0.112, 0.018],
    [0.117, 0.02],
    [0.116, 0.023],
    [0.094, 0.019],
    [0.071, 0.008],
    [0, 0.008],
  ],
  24,
)
const tureen = lathe(
  [
    [0, 0],
    [0.092, 0],
    [0.095, 0.011],
    [0.13, 0.07],
    [0.137, 0.082],
    [0.134, 0.09],
    [0.117, 0.091],
    [0.112, 0.112],
    [0.019, 0.155],
    [0.03, 0.177],
    [0.021, 0.188],
    [0, 0.188],
  ],
  18,
)
const jug = lathe(
  [
    [0.06, 0.002],
    [0.072, 0.008],
    [0.063, 0.126],
    [0.041, 0.176],
    [0.05, 0.213],
    [0.047, 0.219],
    [0.042, 0.216],
    [0.037, 0.173],
    [0, 0.139],
  ],
  16,
)
const small = new T.SphereGeometry(1, 10, 6)
const cane = new T.CircleGeometry(0.196, 24).rotateX(-half)
const clip = new T.CircleGeometry(1, 16).rotateX(-half)
const tea = new T.MeshStandardMaterial({ color: 0x794322, roughness: 0.21 })
const napkin = 0xe2dcca
function rail(points: XYZ[], width: number, count = 15) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    count,
    width,
    6,
    false,
  )
}
const bow = rail(
  [
    [-0.219, 0.639, 0.146],
    [-0.225, 0.651, 0.019],
    [-0.212, 0.686, -0.118],
    [-0.149, 0.734, -0.201],
    [0, 0.757, -0.247],
    [0.149, 0.734, -0.201],
    [0.212, 0.686, -0.118],
    [0.225, 0.651, 0.019],
    [0.219, 0.639, 0.146],
  ],
  0.023,
  20,
)
const bracket = rail(
  [
    [-0.101, 0.175, 0],
    [-0.108, 0.155, 0.012],
    [-0.148, 0.085, 0.088],
    [-0.179, 0.025, 0.111],
    [-0.191, 0, 0.125],
  ],
  0.025,
  9,
)
const handle = rail(
  [
    [0.039, 0.07, 0],
    [0.071, 0.07, 0],
    [0.078, 0.057, 0],
    [0.071, 0.039, 0],
    [0.034, 0.023, 0],
  ],
  0.006,
  9,
)
const jugHandle = rail(
  [
    [0.043, 0.174, 0],
    [0.107, 0.179, 0],
    [0.12, 0.156, 0],
    [0.116, 0.103, 0],
    [0.06, 0.055, 0],
  ],
  0.009,
  9,
)
const crest = rail(
  [
    [-0.203, 0.758, -0.166],
    [-0.102, 0.811, -0.224],
    [0, 0.817, -0.239],
    [0.102, 0.811, -0.224],
    [0.203, 0.758, -0.166],
  ],
  0.017,
  16,
)
const saddle = new T.CylinderGeometry(0.23, 0.218, 0.043, 28)
let woven: T.MeshStandardMaterial | undefined
function rush() {
  if (!woven) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const a = c.getContext('2d')!
    a.fillStyle = '#745331'
    a.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 8)
      for (let j = 0; j < 256; j += 8) {
        a.fillStyle = (i + j) % 16 ? '#c9a871' : '#dabe8a'
        a.fillRect(i, j, 7, 7)
        a.fillStyle = '#eed9a4'
        if ((i + j) % 16) a.fillRect(i, j, 2, 7)
        else a.fillRect(i, j, 7, 2)
      }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    woven = new T.MeshStandardMaterial({ map, roughness: 0.86 })
  }
  return woven
}
function joint(g: Craft, shape: T.BufferGeometry, mat: Finish, p: XYZ, q: XYZ) {
  const a = new T.Vector3(...p),
    b = new T.Vector3(...q).sub(a)
  g.put(
    shape,
    mat,
    p,
    [1, b.length(), 1],
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.normalize()),
  )
}
function bentwood() {
  const k = new Craft()
  k.put(saddle, varnish, [0, 0.427, 0])
  for (const q of sides) {
    joint(k, spindle, rim, [q * 0.193, 0.697, -0.162], [q * 0.199, 0.758, -0.167])
    k.put(small, varnish, [q * 0.203, 0.758, -0.166], [0.018, 0.018, 0.018])
    k.put(small, rim, [q * 0.219, 0.639, 0.146], [0.023, 0.023, 0.023])
  }
  k.put(cane, rush(), [0, 0.449, 0])
  k.put(bow, rim, [0, 0, 0])
  k.put(crest, varnish, [0, 0, 0])
  for (const s of sides) {
    for (const r of sides) {
      const a = s * 0.153,
        b = r * 0.149
      k.put(leg, varnish, [a, 0, b], [1, 1, 1], [-r * 0.06, 0, s * 0.06])
      k.tube(iron, a, 0.011, b, 0.023, 0.02, 1, 8)
    }
    k.rod(varnish, [s * 0.14, 0.168, -0.139], [s * 0.14, 0.17, 0.139], 0.012, 6)
    joint(k, spindle, rim, [s * 0.184, 0.432, 0.102], [s * 0.219, 0.635, 0.119])
    joint(k, spindle, varnish, [s * 0.182, 0.443, -0.084], [s * 0.214, 0.684, -0.106])
    joint(k, spindle, varnish, [s * 0.127, 0.44, -0.168], [s * 0.167, 0.769, -0.19])
  }
  for (const s of [-1, 0, 1]) joint(k, spindle, varnish, [s * 0.074, 0.423, -0.18], [s * 0.08, 0.806, -0.228])
  k.rod(rim, [-0.14, 0.172, 0], [0.14, 0.172, 0], 0.012, 7)
  k.shade(0, 0, 0.804, 0.857)
  return k
}
let stamp: T.MeshStandardMaterial | undefined
const pad = new T.PlaneGeometry(0.033, 0.025).rotateX(-half)
function transfer() {
  if (stamp) return stamp
  // Monochrome iron-red transfer on common white ware.
  const c = document.createElement('canvas')
  c.width = 200
  c.height = 150
  const g = c.getContext('2d')!
  g.fillStyle = '#9f3126'
  g.beginPath()
  g.moveTo(31, 11)
  g.lineTo(173, 31)
  g.lineTo(111, 50)
  g.lineTo(173, 81)
  g.lineTo(31, 71)
  g.fill()
  g.fillRect(26, 7, 6, 94)
  g.globalCompositeOperation = 'destination-out'
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5,
      r = i % 2 ? 10 : 24
    g.lineTo(71 + Math.sin(a) * r, 43 - Math.cos(a) * r)
  }
  g.fill()
  g.globalCompositeOperation = 'source-over'
  g.font = 'bold 20px Georgia'
  g.textAlign = 'center'
  g.fillText('WHITE STAR LINE', 100, 125)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (stamp = new T.MeshStandardMaterial({ map, alphaTest: 0.4, roughness: 0.3 }))
}
function cover() {
  const k = new Craft()
  k.shade(0, 0, 0.389, 0.389, 0.0018)
  k.shade(0.24, -0.058, 0.19, 0.18, 0.0018)
  k.put(plate, porcelain, [0, 0, 0])
  k.put(pad, transfer(), [0, 0.023, -0.096], [1, 1, 1], [0.239, 0, 0])
  k.box(napkin, -0.168, 0.004, 0.002, 0.077, 0.008, 0.177, 0.036)
  k.box(0x9c5847, -0.19, 0.0083, 0.005, 0.002, 0.0008, 0.17, 0.036)
  // Stamped fork and teaspoon, tapered knife with a black handle.
  for (const x of [-0.16, 0.146, 0.18]) {
    const y = x < 0 ? 0.012 : 0.004
    k.box(x === 0.146 ? iron : silver, x, y, 0.052, 0.014, 0.007, 0.095)
    k.box(silver, x, y, -0.022, 0.006, 0.004, 0.081)
    if (x < 0) {
      k.box(silver, x, y, -0.061, 0.021, 0.003, 0.012)
      for (let i = 0; i < 4; i++) k.box(silver, x + (i - 1.5) * 0.0057, y, -0.079, 0.0024, 0.003, 0.03)
    } else if (x === 0.146) k.box(silver, x + 0.004, y, -0.053, 0.017, 0.003, 0.104)
    else k.put(small, silver, [x, y, -0.074], [0.014, 0.005, 0.023])
  }
  k.put(bowl, porcelain, [0.24, 0, -0.058])
  k.put(handle, porcelain, [0.24, 0, -0.058])
  k.put(clip, tea, [0.24, 0.068, -0.058], [0.039, 1, 0.039])
  return k
}
export function layTables(k: Craft, f: Floor) {
  const chair = bentwood(),
    dishes = cover()
  const random = rng(1912)
  for (const { x, z, span, places } of thirdPlan()) {
    const sign = Math.sign(x)
    // Leave a complete approach behind every chair, even between rows.
    f.add(x, z, span, 1.92)
    k.shade(x, z, span * 1.43, 2.62)
    k.box(polished, x, 0.753, z, span, 0.064, 0.814)
    for (const s of sides) {
      k.box(varnish, x, 0.689, z + s * 0.349, span - 0.11, 0.089, 0.032)
      k.box(rim, x, 0.765, z + s * 0.403, span, 0.012, 0.015)
      k.box(0x30180e, x, 0.786, z + s * 0.124, span, 0.002, 0.003)
      k.box(rim, x + s * (span / 2 - 0.024), 0.756, z, 0.05, 0.063, 0.814)
    }
    for (let j = 0; j < 4; j++) {
      const legX = x + ((j - 1.5) * (span - 1.06)) / 3
      k.tube(iron, legX, 0.367, z, 0.045, 0.705, 1, 10)
      k.tube(iron, legX, 0.03, z, 0.12, 0.061, 0.572, 12)
      k.tube(iron, legX, 0.672, z, 0.048, 0.077, 2.418, 10)
      for (const d of sides) {
        k.rod(iron, [legX, 0.337, z], [legX, 0.696, z + 0.281 * d], 0.021, 6)
        k.put(bracket, iron, [legX + 0.105 * d, 0.015, z], [d, 1, d], [0, d * 0.22, 0])
      }
    }
    for (const s of sides) {
      const count = places[(s + 1) / 2],
        step = span / count
      for (let i = 0; i < count; i++) {
        const u = x + (i - (count - 1) / 2) * step
        const a = s === 1 ? 0 : pi
        // Nobody pushes a chair back quite where it stood.
        const askew = random() < 0.16
        const seatZ = z + s * (0.672 + (askew ? 0.1 : 0.035) * random())
        const yaw = a + (random() - 0.5) * (askew ? 0.62 : 0.15)
        k.merge(chair, u, 0, seatZ, yaw + pi)
        k.seats.push({ x: u, z: seatZ, yaw, pitch: -0.261 })
        if (random() < 0.1) continue
        const v = u + (random() - 0.5) * 0.035
        k.merge(dishes, v, 0.786, z + s * (0.236 - 0.02 * random()), a + (random() - 0.5) * 0.13)
        if (random() < 0.3)
          k.put(roll, crust, [v + 0.03, 0.813, z + s * 0.25], [0.036, 0.026, 0.052], [0, random() * pi, 0])
      }
    }
    for (const s of sides) {
      const u = x + s * span * 0.324
      k.shade(u, z, 0.408, 0.41, 0.788)
      k.put(tureen, porcelain, [u, 0.786, z])
      for (const q of sides) k.put(small, porcelain, [u + q * 0.142, 0.858, z], [0.028, 0.014, 0.029])
      const v = u - s * 0.45
      k.shade(v, z, 0.291, 0.291, 0.788)
      k.put(jug, porcelain, [v, 0.786, z])
      k.put(jugHandle, porcelain, [v, 0.786, z])
      for (const q of sides) {
        const t = u + s * 0.38 + 0.069 * q
        k.tube(q > 0 ? salt : rim, t, 0.837, z, 0.029, 0.101, 0.75, 10)
        k.put(small, silver, [t, 0.887, z], [0.023, 0.014, 0.023])
      }
      // Loose breakfast rolls on a raised oval serving dish.
      const t = x + s * span * 0.13
      k.shade(t, z, 0.448, 0.391, 0.788)
      k.put(plate, porcelain, [t, 0.786, z], [1.476, 1, 0.894])
      for (let i = -1; i <= 1; i++)
        k.put(
          roll,
          crust,
          [t + i * 0.089, 0.816, z + i * 0.017],
          [0.043, 0.031 + random() * 0.007, 0.064],
          [0, random() * 0.582, 0],
        )
    }
    // The steel pillars rise between settings and carry the transverse beams.
    for (const axis of [x, sign * 4.615, sign * 12.574]) {
      const y = axis === x ? 0.787 : 0
      k.tube(0xeee8d6, axis, (2.518 + y) / 2, z, 0.072, 2.518 - y, 1, 16)
      for (const [h, r, w] of [
        [y + 0.028, 0.106, 0.05],
        [y + 0.073, 0.092, 0.04],
        [2.378, 0.089, 0.05],
        [2.435, 0.111, 0.061],
      ]) {
        k.tube(0xe3daca, axis, h, z, r, w, 1, 16)
      }
      if (axis !== x) f.add(axis, z, 0.215, 0.215)
    }
  }
}

let menu: T.MeshStandardMaterial | undefined
function breakfast() {
  if (menu) return menu
  const c = document.createElement('canvas')
  c.width = 800
  c.height = 984
  const a = c.getContext('2d')!
  a.fillStyle = '#ebdfc4'
  a.fillRect(0, 0, c.width, c.height)
  a.strokeStyle = '#735434'
  a.fillStyle = '#3c3329'
  a.lineWidth = 5
  a.textAlign = 'center'
  a.strokeRect(15, 15, 770, 954)
  a.lineWidth = 2
  a.strokeRect(24, 24, 752, 936)
  a.font = 'bold 65px Georgia'
  a.fillText('WHITE STAR LINE', 400, 124)
  a.font = 'italic 41px Georgia'
  a.fillText('“ Titanic ”   •   April 14, 1912', 400, 202)
  a.fillRect(251, 248, 298, 3)
  a.font = 'bold 56px Georgia'
  a.fillText('BREAKFAST', 400, 338)
  a.fillRect(251, 382, 298, 3)
  a.font = '42px Georgia'
  const lines = [
    'Oatmeal Porridge  &  Milk',
    'Smoked Herrings     Jacket Potatoes',
    'Ham and Eggs',
    'Fresh Bread  &  Butter',
    'Marmalade     Swedish Bread',
    'Tea       •       Coffee',
  ]
  lines.forEach((line, i) => a.fillText(line, 400, 465 + i * 82, 714))
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (menu = new T.MeshStandardMaterial({ map, roughness: 0.68 }))
}
export function dresser(k: Craft, f: Floor) {
  const c = new Craft(),
    z = 11.649
  const brass = new T.MeshStandardMaterial({ color: 0xa46c34, metalness: 0.8, roughness: 0.29 })
  c.box(polished, 0, 0.483, 0.272, 4.392, 0.788, 0.516)
  c.box(varnish, 0, 0.087, 0.226, 4.31, 0.171, 0.441)
  c.box(rim, 0, 0.889, 0.308, 4.49, 0.055, 0.592)
  c.box(polished, 0, 0.921, 0.308, 4.49, 0.015, 0.608)
  c.box(iron, 0, 1.636, 0.061, 0.861, 1.055, 0.064)
  c.box(breakfast(), 0, 1.636, 0.104, 0.778, 0.968, 0.029)
  for (let j = 0; j < 8; j++) {
    const x = (j - 3.5) * 0.538
    c.box(rim, x, 0.432, 0.541, 0.485, 0.495, 0.027)
    c.box(polished, x, 0.432, 0.556, 0.41, 0.412, 0.015)
    c.box(polished, x, 0.78, 0.539, 0.496, 0.123, 0.041)
    for (const h of [0.603, 0.78])
      c.put(small, brass, [x + (h === 0.78 ? 0 : j % 2 ? -0.177 : 0.177), h, 0.582], [0.023, 0.021, 0.024])
  }
  for (const q of sides) {
    const x = q * 1.33
    c.box(polished, x, 1.644, 0.052, 1.521, 1.041, 0.054)
    for (const d of sides) c.box(polished, x + d * 0.744, 1.641, 0.167, 0.045, 1.071, 0.226)
    for (const h of [1.299, 1.673, 2.077]) {
      c.box(rim, x, h, 0.161, 1.521, 0.041, 0.242)
      if (h > 2) continue
      c.rod(brass, [x - 0.738, h + 0.083, 0.255], [x + 0.738, h + 0.083, 0.255], 0.009)
      for (let j = 0; j < 8; j++) {
        const u = x + (j - 3.5) * 0.171
        c.put(bowl, porcelain, [u, h + 0.021, 0.163])
        c.put(handle, porcelain, [u, h + 0.021, 0.163])
        c.put(bowl, porcelain, [u, h + 0.084, 0.163])
        c.put(handle, porcelain, [u, h + 0.084, 0.163])
      }
    }
    for (let j = 0; j < 5; j++) {
      const u = q * (1.931 - 0.266 * j)
      for (let r = 0; r < 8 + (j % 3); r++) c.put(plate, porcelain, [u, 0.929 + 0.014 * r, 0.359])
      c.shade(u, 0.359, 0.411, 0.396, 0.931)
    }
    const u = q * 0.387
    c.tube(iron, u, 0.972, 0.295, 0.161, 0.086)
    c.tube(brass, u, 1.251, 0.295, 0.146, 0.483)
    c.tube(brass, u, 1.511, 0.295, 0.151, 0.044, 0.586)
    c.tube(brass, u, 1.557, 0.295, 0.021, 0.056)
    c.tube(iron, u, 1.585, 0.295, 0.048, 0.023)
    for (const y of [1.042, 1.464]) c.tube(silver, u, y, 0.295, 0.15, 0.029)
    c.rod(brass, [u, 1.109, 0.42], [u, 1.109, 0.531], 0.019)
    c.tube(brass, u, 1.098, 0.521, 0.024, 0.121)
    c.rod(iron, [u - 0.051, 1.169, 0.521], [u + 0.051, 1.169, 0.521], 0.011)
    for (const d of sides) {
      c.rod(brass, [u + d * 0.123, 1.341, 0.295], [u + d * 0.196, 1.369, 0.295], 0.013)
      c.rod(iron, [u + d * 0.198, 1.369, 0.209], [u + d * 0.198, 1.369, 0.382], 0.016)
    }
  }
  k.merge(c, 0, 0, z)
  k.shade(0, z + 0.362, 5.527, 1.467)
  f.add(0, z + 0.277, 4.485, 0.664)
}

const crust = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
const roll = new T.SphereGeometry(1, 24, 14)
{
  const mesh = roll.getAttribute('position')
  const random = rng(14),
    color: number[] = []
  for (let i = 0; i < mesh.count; i++) {
    const x = mesh.getX(i),
      y = mesh.getY(i),
      z = mesh.getZ(i)
    const split = Math.exp(-Math.pow((x - z * 0.345) * 6.82, 2)) * Math.max(y, 0)
    const puff = Math.sin(20 * z) * Math.cos(13 * x) * 0.031
    mesh.setXYZ(i, x * (1 + puff), Math.max(-0.611, y + puff - 0.153 * split), z * (1 + puff))
    const a = new T.Color(0x9e4d1c).lerp(
      new T.Color(0xf4d698),
      Math.min(1, 0.241 - 0.281 * y + 0.792 * split + 0.243 * random()),
    )
    color.push(a.r, a.g, a.b)
  }
  roll.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  roll.computeVertexNormals()
}
