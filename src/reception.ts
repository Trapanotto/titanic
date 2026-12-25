import * as T from 'three'
import { plasterCeiling, stucco } from './ceilings.ts'
import { Craft, brass, cream, light, half, pi, sides, dayglass, lit, tiles, type Tick } from './craft.ts'
import { floorLight, type Glow } from './floorLight.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'
import { palm } from './botany.ts'
import { border } from './joinery.ts'
import { company } from './company.ts'
import { diningAxis, diningSpan, stairOpening, gangway } from './saloonDoors.ts'
import { receptionDoor } from './receptionDoor.ts'
import { teaParty, caneChair, chesterfield, steam } from './receptionFurniture.ts'
import { trio } from './ensemble.ts'
import { grandPiano, music } from './salonPiano.ts'

const ivory = 0xfff7e7,
  recess = 0xd7cbb5,
  bronze = 0x785731
const casing = 2.412,
  face = 0.18

// The 1911 Shipbuilder plan shows two wings with the uptake casing between the dining-room entrances.
function panelling(k: Craft, x: number, z: number, width: number, yaw: number) {
  const a = new Craft()
  const n = Math.ceil(width / 1.24),
    pitch = width / n
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * pitch - width / 2
    a.box('29', u, 1.753, 0.016, pitch - 0.158, 1.639, 0.022)
    for (const [h, y] of [
      [0.467, 0.437],
      [1.696, 1.762],
    ]) {
      border(a, u, y, 0.019, pitch - 0.111, h, recess, 0.044)
      border(a, u, y, 0.039, pitch - 0.126, h - 0.019, ivory, 0.032)
      border(a, u, y, 0.037, pitch - 0.191, h - 0.086, cream, 0.014)
    }
    // Shallow Jacobean lozenge reliefs above the dado rail.
    const d = (pitch - 0.28) * 0.42
    for (const s of sides)
      for (const q of sides) {
        a.rod(ivory, [u + s * d, 2.334, 0.045], [u, 2.334 + q * 0.18, 0.045], 0.016, 6)
        a.rod(ivory, [u + s * d * 0.74, 2.334, 0.044], [u, 2.334 + q * 0.126, 0.044], 0.009, 6)
      }
    a.tube(ivory, u, 2.334, 0.047, 0.065, 0.034, 1, 8, 0, half)
    a.ball(recess, u, 2.334, 0.065, 0.04, 0.024, 0.017)
  }
  for (const [y, h, d] of [
    [0.089, 0.167, 0.104],
    [0.748, 0.041, 0.053],
    [0.791, 0.051, 0.109],
    [0.827, 0.022, 0.069],
    [2.74, 0.063, 0.077],
    [2.86, 0.139, 0.094],
  ])
    a.box(cream, 0, y, d / 2, width, h, d)
  a.box('22/5/.25', 0, 2.86, 0.05, width, 0.085, 0.014)
  k.merge(a, x, 0, z, yaw)
}

let leaded: T.MeshStandardMaterial
function glass() {
  if (leaded) return leaded
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#e1e4dd'
  g.fillRect(0, 0, 512, 1024)
  // Frosted diamond quarries with amber and blue bosses, outlined in lead.
  for (let j = -1; j <= 16; j++)
    for (let i = 0; i <= 6; i++) {
      const x = i * 88 + (j % 2 ? 44 : 0) - 8,
        y = j * 64
      g.beginPath()
      g.moveTo(x, y - 64)
      g.lineTo(x + 44, y)
      g.lineTo(x, y + 64)
      g.lineTo(x - 44, y)
      g.closePath()
      g.fillStyle = ['#d7d9ce', '#f8f0dc', '#eef4ef', '#e5ede5'][Math.abs((i * 3 + j * 7) % 4)]
      g.fill()
      g.strokeStyle = '#625950'
      g.lineWidth = 3
      g.stroke()
    }
  for (const d of [10, 23, 41, 56]) {
    g.strokeStyle = d === 23 ? '#c68d40' : '#433a2a'
    g.lineWidth = d === 23 ? 18 : 5
    g.strokeRect(d, d, 512 - 2 * d, 1024 - 2 * d)
  }
  for (const y of [140, 512, 884]) {
    const r = y === 512 ? 106 : 58
    g.lineWidth = 5
    g.beginPath()
    g.arc(256, y, r * 1.19, 0, pi * 2)
    g.stroke()
    for (let i = 0; i < 8; i++) {
      const a = (pi * i) / 4
      g.beginPath()
      g.ellipse(256 + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.56, r * 0.187, a, 0, pi * 2)
      g.fillStyle = i % 2 ? '#5c8c89' : '#f1c869'
      g.fill()
      g.stroke()
    }
    g.beginPath()
    g.arc(256, y, r * 0.224, 0, pi * 2)
    g.fillStyle = '#94351e'
    g.fill()
    g.stroke()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (leaded = new T.MeshStandardMaterial({
    map,
    emissive: 0xccba93,
    emissiveMap: map,
    transparent: true,
    opacity: 0.752,
    roughness: 0.31,
  }))
}
const pane = new T.PlaneGeometry()
function windowBay(k: Craft, width: number) {
  const a = new Craft()
  const daylight = glass()
  const pitch = (width - 0.367) / 3
  for (const s of sides) {
    a.tube(dayglass, s * width * 0.228, 1.683, 0.024, 0.349, 0.032, 1, 36, 0, half)
    a.ring(recess, s * width * 0.228, 1.683, 0.046, 0.355, 0.031)
    a.box(ivory, s * (width / 2 - 0.092), 1.457, 0.106, 0.161, 2.912, 0.206)
    a.box(recess, s * (width / 2 - 0.145), 1.457, 0.208, 0.016, 2.789, 0.019)
  }
  for (const q of [-1, 0, 1]) {
    const x = q * pitch
    a.put(pane, daylight, [x, 1.763, 0.135], [pitch - 0.038, 1.82, 1])
    border(a, x, 1.763, 0.153, pitch - 0.023, 1.824, cream, 0.054)
    border(a, x, 1.763, 0.164, pitch - 0.091, 1.747, bronze, 0.013)
    a.box(ivory, x, 2.232, 0.163, pitch, 0.046, 0.072)
    a.box(cream, x, 0.429, 0.093, pitch - 0.02, 0.715, 0.076)
    border(a, x, 0.419, 0.141, pitch - 0.113, 0.551, ivory)
    border(a, x, 0.419, 0.14, pitch - 0.181, 0.485, recess, 0.012)
  }
  a.box(cream, 0, 2.818, 0.119, width, 0.252, 0.183)
  a.box('22/2/.25', 0, 2.812, 0.212, width - 0.319, 0.125, 0.016)
  for (const y of [0.114, 0.786, 2.696]) a.box(ivory, 0, y, 0.148, width, 0.097, 0.272)
  a.box('36/3/1', 0, 0.832, 0.162, width, 0.035, 0.306)
  k.merge(a)
}

function stanchion(k: Craft, f: Floor, x: number, z: number, h: number) {
  f.add(x, z, 0.382, 0.382)
  k.shade(x, z, 1.299)
  k.box(cream, x, h / 2, z, 0.281, h, 0.281)
  for (const [y, height, w] of [
    [0.058, 0.11, 0.419],
    [0.261, 0.344, 0.369],
    [0.465, 0.05, 0.391],
    [0.514, 0.055, 0.34],
    [h - 0.496, 0.063, 0.343],
    [h - 0.397, 0.132, 0.395],
    [h - 0.302, 0.071, 0.453],
    [h - 0.238, 0.059, 0.503],
  ]) {
    k.box(ivory, x, y, z, w, height, w)
  }
  for (const s of sides) {
    for (const q of [-1, 0, 1]) {
      k.box(recess, x + q * 0.067, 1.601, z + s * 0.141, 0.024, 1.971, 0.011)
      k.box(recess, x + s * 0.141, 1.601, z + q * 0.067, 0.011, 1.971, 0.024)
    }
    k.tube(recess, x, h - 0.397, z + s * 0.201, 0.058, 0.014, 1, 8, 0, half)
    k.tube(recess, x + s * 0.201, h - 0.397, z, 0.058, 0.014, 1, 8, 0, 0, half)
  }
}
function domeLamp(k: Craft, x: number, y: number, z: number) {
  k.tube(cream, x, y - 0.036, z, 0.473, 0.068, 0.92, 8, pi / 8)
  k.ring(recess, x, y - 0.066, z, 0.321, 0.016, half)
  k.tube(bronze, x, y - 0.082, z, 0.248, 0.072, 1.1, 24)
  k.ball(light, x, y - 0.125, z, 0.201, 0.146, 0.201)
  k.ring(brass, x, y - 0.143, z, 0.208, 0.017, half)
  k.ring(brass, x, y - 0.229, z, 0.142, 0.008, half)
  for (let i = 0; i < 8; i++) {
    const c = Math.cos((i * pi) / 4),
      s = Math.sin((i * pi) / 4)
    k.rod(
      brass,
      [x + c * 0.224, y - 0.118, z + s * 0.224],
      [x + c * 0.144, y - 0.229, z + s * 0.144],
      0.009,
      6,
    )
    k.rod(brass, [x + c * 0.144, y - 0.229, z + s * 0.144], [x + c * 0.05, y - 0.272, z + s * 0.05], 0.007, 6)
  }
  k.ball(brass, x, y - 0.274, z, 0.046, 0.044, 0.046)
}

// Draw the Jacobean strapwork as a single reusable relief, with a separate bead.
function strapwork() {
  const points: T.Vector3[] = []
  for (let i = 0; i < 112; i++) {
    const v = (i * pi) / 56,
      r = 1.326 - 0.202 * Math.cos(4 * v)
    points.push(new T.Vector3(r * Math.sin(v), 0, r * Math.cos(v)))
  }
  return new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 112, 0.023, 6, true)
}
// A flat rib around each field, stepped back in a quarter circle at the corners.
const ribs = new Map<string, T.BufferGeometry>()
function fieldRib(w: number, d: number, band: number, notch: number) {
  const key = [w, d, band, notch].join()
  const old = ribs.get(key)
  if (old) return old
  const outline = <P extends T.Path>(p: P, inset: number) => {
    const u = w - inset,
      v = d - inset,
      r = notch + inset
    p.moveTo(-u + r, -v).lineTo(u - r, -v)
    p.absarc(u, -v, r, pi, half, true).lineTo(u, v - r)
    p.absarc(u, v, r, -half, -pi, true).lineTo(-u + r, v)
    p.absarc(-u, v, r, 0, -half, true).lineTo(-u, -v + r)
    p.absarc(-u, -v, r, half, 0, true)
    return p
  }
  const shape = outline(new T.Shape(), 0)
  shape.holes.push(outline(new T.Path(), band))
  const g = new T.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  })
  g.rotateX(half)
  ribs.set(key, g)
  return g
}
let relief: T.TubeGeometry
function ceiling(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  relief ??= strapwork()
  const bowls: [number, number][] = []
  for (const s of sides) {
    for (const x of [3.71, 7.443, 11.826])
      for (const z of [-0.75, -0.25, 0.25, 0.75]) if (x > 4 || z > 0) bowls.push([s * x, z * L])
    for (const z of [-0.75, -0.25]) bowls.push([s * 3.873, z * L])
  }
  for (const z of [2.06, 6.165]) bowls.push([0, z])
  k.box(
    plasterCeiling('panels', W * 2, 2 * L, 30, { at: bowls, drop: 0.85, base: 0.62, power: 1.7 }),
    0,
    H + 0.061,
    0,
    W * 2,
    0.122,
    2 * L,
  )
  for (const s of sides) {
    for (const d of [0.115, 0.194]) {
      k.box(cream, s * (W - d / 2), H - d, 0, d, d * 0.78, 2 * L)
      k.box(cream, 0, H - d, s * (L - d / 2), W * 2, d * 0.78, d)
    }
    for (const x of [5.214, 9.673]) {
      k.box(cream, s * x, H - 0.113, 0, 0.292, 0.224, L * 2)
      k.box(ivory, s * x, H - 0.208, 0, 0.346, 0.047, L * 2)
      for (const z of [-L / 2, 0, L / 2]) stanchion(k, f, s * x, z, H)
    }
    for (const x of [3.71, 7.443, 11.826]) {
      for (const z of [-0.75, -0.25, 0.25, 0.75]) {
        if (x === 3.71 && z < 0) continue
        k.put(relief, stucco, [s * x, H - 0.015, z * L], [x === 3.71 ? 0.899 : 1.18, 1, 1.02])
        k.put(relief, stucco, [s * x, H - 0.012, z * L], [x === 3.71 ? 0.821 : 1.102, 0.8, 0.946])
        const [centre, reach] = x === 3.71 ? [3.42, 1.55] : x < 9 ? [x, 1.94] : [x, 1.86]
        k.put(fieldRib(reach, 1.76, 0.07, 0.42), stucco, [s * centre, H, z * L])
        k.put(fieldRib(reach - 0.13, 1.63, 0.022, 0.42), stucco, [s * centre, H, z * L])
        domeLamp(k, s * x, H, z * L)
      }
    }
    for (const z of [-0.75, -0.25]) domeLamp(k, s * 3.873, H, z * L)
    for (const z of [-3.165, 3.165]) lit(root, s * 7.991, H - 0.721, z, 7.24, 11.63, 0xffdea5)
  }
  for (const z of [-L / 2, 0, L / 2]) {
    k.box(cream, 0, H - 0.094, z, W * 2, 0.188, 0.192)
    k.box(ivory, 0, H - 0.154, z, W * 2, 0.037, 0.283)
  }
  for (const z of [2.06, 6.165]) {
    domeLamp(k, 0, H, z)
    k.put(relief, stucco, [0, H - 0.018, z], [1.17, 1, 1.12])
    k.put(relief, stucco, [0, H - 0.012, z], [1.09, 0.8, 1.04])
    k.put(fieldRib(1.72, 1.76, 0.07, 0.42), stucco, [0, H, z])
  }
  lit(root, 0, H - 0.702, 2.09, 5.1, 9.34, 0xffe0ba)
  lit(root, 0, H - 0.702, 6.16, 4, 8.55, 0xffdea7)
}

let tapestry: T.MeshStandardMaterial
function hanging(k: Craft, ticks: Tick[]) {
  if (!tapestry) {
    // Lazy loading keeps this archival reproduction out of the initial transfer.
    tapestry = new T.MeshStandardMaterial({
      map: tiles[30],
      bumpMap: tiles[30],
      bumpScale: 0.009,
      roughness: 0.89,
      color: 0xe4c8ad,
    })
    // The room is built and rehearsed ahead of time. The picture follows when
    // time first passes in here.
    let asked = false
    ticks.push((_t, dt) => {
      if (asked || !dt || typeof window === 'undefined') return
      asked = true
      new T.TextureLoader().load('./guise.jpg', (map) => {
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 8
        map.repeat.set(0.976, 0.718)
        map.offset.set(0.012, 0.127)
        tapestry.map = tapestry.bumpMap = map
      })
    })
  }
  const y = 1.933,
    w = 3.188,
    h = 1.723
  k.box('22/2/1', 0, y, face + 0.085, w + 0.145, h + 0.141, 0.058)
  border(k, 0, y, face + 0.123, w + 0.168, h + 0.169, bronze, 0.045)
  border(k, 0, y, face + 0.127, w + 0.126, h + 0.127, brass, 0.018)
  border(k, 0, y, face + 0.128, w, h, brass, 0.024)
  k.put(pane, tapestry, [0, y, face + 0.119], [w, h, 1])
  for (const s of sides) {
    for (const yy of [y - h / 2 - 0.036, y + h / 2 + 0.036]) {
      k.tube(brass, s * (w / 2 + 0.04), yy, face + 0.153, 0.044, 0.021, 1, 8, 0, half)
    }
    const x = s * 2.048
    k.box('29', x, 1.888, face + 0.033, 0.488, 1.688, 0.03)
    border(k, x, 1.888, face + 0.062, 0.532, 1.728, ivory, 0.044)
    k.ring(ivory, x, 2.593, face + 0.073, 0.241, 0.034)
    k.tube(brass, x, 1.972, face + 0.074, 0.118, 0.066, 1, 16, 0, half)
    k.rod(brass, [x, 1.971, face + 0.091], [x, 1.926, face + 0.278], 0.025)
    k.tube(brass, x, 1.983, face + 0.277, 0.057, 0.093, 1.51)
    k.ball(light, x, 2.124, face + 0.277, 0.102, 0.138, 0.102)
  }
}

function entranceRug(k: Craft) {
  // A contrasting carpet with a woven central field, stepped guard stripes and short fringe.
  const z = 4.598
  k.box(0x562e27, 0, 0.001, z, 3.524, 0.002, 4.846)
  k.box('30/3/4', 0, 0.002, z, 3.077, 0.002, 4.399)
  for (const s of sides) {
    k.box('22/3/.25', 0, 0.002, z + s * 2.31, 3.314, 0.002, 0.164)
    k.box('22/4/.25', s * 1.652, 0.002, z, 4.556, 0.002, 0.164, half)
    for (const d of [-0.103, 0.103]) {
      k.box(0xd3a862, 0, 0.003, z + s * (2.31 + d), 3.314 + 2 * d, 0.002, 0.021)
      k.box(0xd3a862, s * (1.652 + d), 0.003, z, 0.021, 0.002, 4.614 + 2 * d)
    }
    for (let i = -72; i <= 72; i++) {
      const p = i * 0.024
      k.box(0xd6ba94, p, 0.001, z + s * 2.448, 0.016, 0.002, 0.059 + Math.sin(i * 3.278) * 0.012)
    }
  }
}
export function reception(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  k.box('8/21/12', 0, -0.06, 0, 2 * W, 0.12, 2 * L)
  for (const s of sides) {
    const mouth = diningAxis + diningSpan
    // Leave the axis of the staircase and the two entrances flanking the
    // uptake completely clear, including the backing behind the panelling.
    k.box(cream, (s * (W + mouth)) / 2, H / 2, -L + 0.022, W - mouth, H, 0.044)
    k.box(cream, (s * (W + stairOpening)) / 2, H / 2, L - 0.052, W - stairOpening, H, 0.104)
    k.box(cream, s * diningAxis, H / 2 + 1.18, -L, 2.37, H - 2.36, 0.134)
    k.box(cream, s * (W + 0.064), H / 2, 0, 0.128, H, 2 * L)
    k.box('22/12/.25', 0, 0.001, s * (L - 0.334), W * 2 - 0.433, 0.002, 0.131)
    k.box('22/8/.25', s * (W - 0.334), 0.001, 0, L * 2 - 0.801, 0.002, 0.131, half)
    receptionDoor(k, s * diningAxis, -L, 'DINING SALOON', 0, true)
    const w = W - 5.15
    // In front of the plain backing, which used to swallow the mouldings.
    panelling(k, s * (W - w / 2), -L + 0.044, w, 0)
    const bay = new Craft()
    windowBay(bay, L / 3)
    for (let i = 0; i < 6; i++) k.merge(bay, s * W, 0, ((i + 0.5) * L) / 3 - L, -s * half)
  }
  receptionDoor(k, gangway, L - 0.103, 'D DECK', pi)
  panelling(k, -(W + stairOpening) / 2, L - 0.104, W - stairOpening, pi)
  const jamb = gangway + 1.34
  panelling(k, (W + jamb) / 2, L - 0.104, W - jamb, pi)
  k.box(cream, 0, H - 0.14, L, 2 * stairOpening, 0.28, 0.31)
  k.box('29/7/1', 0, H - 0.179, L, 2 * stairOpening, 0.161, 0.35)
  for (const h of [H - 0.272, H - 0.139]) k.box(ivory, 0, h, L, 2 * stairOpening, 0.035, 0.367)
  for (const s of sides) {
    const x = s * (stairOpening + 0.079)
    k.box(ivory, x, H / 2, L, 0.192, H, 0.371)
    for (const h of [0.133, 0.925, H - 0.362, H - 0.253]) k.box(ivory, x, h, L, 0.293, 0.078, 0.426)
    k.box('29', x, 1.834, L, 0.206, 1.64, 0.374)
    for (const i of sides) k.box(bronze, x + i * 0.092, 1.48, L, 0.018, 2.756, 0.386)
  }
  k.box(cream, 0, H / 2, (-L + face) / 2, casing * 2, H, L + face)
  f.add(0, (-L + face) / 2, casing * 2 + 0.194, L + face + 0.212)
  for (const s of sides) panelling(k, s * casing, (-L + face) / 2, L + face, s * half)
  k.box(cream, 0, 0.397, face + 0.042, 2 * casing, 0.794, 0.084)
  k.box(ivory, 0, 0.799, face + 0.079, 2 * casing, 0.076, 0.156)
  k.box(cream, 0, H - 0.158, face + 0.06, 2 * casing, 0.314, 0.12)
  entranceRug(k)
  hanging(k, ticks)
  ceiling(k, f, root, W, L, H)
  // The drawing places long seats against the casing and the piano in the aft starboard corner.
  const mist = new Craft()
  chesterfield(k, 0, 0.849, 0)
  f.add(0, 0.849, 2.147, 0.836)
  for (const s of sides) {
    caneChair(k, s * 1.797, 0.892, -s * 0.324, s + 2)
    f.add(s * 1.797, 0.892, 0.755, 0.766)
    for (const d of sides) {
      const x = s * 9.668,
        z = d * 7.15
      // Small enough to keep the fronds out of the wall, and of the saloon beyond.
      palm(k, x, z, d === 1 ? 1.04 : 1)
      f.add(x, z, 0.658, 0.658)
    }
    if (s < 0) {
      palm(k, s * 5.385, 7.2, 1.04)
      f.add(s * 5.385, 7.2, 0.638, 0.638)
    }
    for (const q of [0, 1])
      for (let i = 0; i < 4; i++) {
        const z = ((i + 0.5) * L) / 2 - L,
          x = s * (q === 0 ? 7.423 : 11.817)
        if (s === -1 && q === 1 && i === 0) grandPiano(k, f, x, z, root, ticks)
        else teaParty(k, f, x, z, (s === 1 ? 8 : 0) + 4 * q + i, mist)
      }
  }
  steam(mist, root, ticks)
  const lamps: Glow[] = [2.06, 6.165].map((z) => [0, z, 1.5, 1.2])
  for (const s of sides) {
    for (const z of [-0.75, -0.25]) lamps.push([s * 3.873, z * L, 1.5])
    for (const x of [3.71, 7.443, 11.826])
      for (const z of [-0.75, -0.25, 0.25, 0.75]) if (x !== 3.71 || z > 0) lamps.push([s * x, z * L, 1.5])
  }
  // The white tiles would otherwise take on the blue of the evening air.
  floorLight(root, f, W, L, lamps, { warm: [1.1, 1, 0.8], mouth: [0, stairOpening] })
  trio(k, f, root, ticks, caneChair, music())
  const who = company(root, ticks, undefined, f)
  who(-2.823, 4.019, 'lady', 1.476, 0, 0, 'bag')
  who(-1.787, 4.127, 'guest', -1.84, 0, 0, 'cane')
  who(3.843, -2.694, 'steward', 0, 3.22, 0, 'tray')
  who(8.416, 0.015, 'guest', -1.842)
  who(7.352, 0.128, 'lady', 1.865)
  who(-9.643, -1.911, 'steward', 0, 1.297)
}
