import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, sides } from './craft.ts'
import { teak, lapis, jade, bronze, saffron, tiling } from './bathOrnament.ts'
import { border } from './joinery.ts'
import { flask } from './bathFittings.ts'

let notice: T.MeshStandardMaterial
function openingTimes() {
  if (notice) return notice
  const c = document.createElement('canvas')
  c.width = 704
  c.height = 936
  const a = c.getContext('2d')!
  a.scale(1, 936 / 933)
  a.fillStyle = '#efe5c9'
  a.fillRect(0, 0, 704, 933)
  for (const d of [19, 24, 33]) {
    a.strokeStyle = d === 24 ? '#bc9951' : '#522a1c'
    a.lineWidth = d === 24 ? 6 : 2
    a.strokeRect(d, d, 704 - d * 2, 933 - d * 2)
  }
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  for (const [text, y, size, red] of [
    ['W H I T E   S T A R   L I N E', 102, 33, true],
    ['R.M.S. TITANIC', 165, 32, false],
    ['TURKISH  BATHS', 287, 58, true],
    ['HOURS OF ATTENDANCE', 351, 29, false],
    ['L A D I E S', 462, 32, true],
    ['10 a.m.   to   1 p.m.', 521, 39, false],
    ['G E N T L E M E N', 635, 31, true],
    ['2 p.m.   to   6 p.m.', 696, 39, false],
    ['Tickets at the Enquiry Office', 811, 34, false],
    ['C   D E C K', 862, 24, false],
  ] as const) {
    a.font = 'bold ' + size + 'px Georgia'
    a.fillStyle = red ? '#821e18' : '#25201b'
    a.fillText(text, 352, y, 588)
  }
  for (const y of [213, 401, 580, 758]) {
    a.fillStyle = '#936028'
    a.fillRect(126, y, 452, 2)
    a.beginPath()
    a.arc(352, y, 7, 0, 2 * pi)
    a.fill()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (notice = new T.MeshStandardMaterial({ map }))
}
export function entranceNotice(k: Craft, x: number, z: number) {
  const a = new Craft()
  a.box(teak, 0, 1.612, 0, 0.797, 1.047, 0.062)
  a.box(openingTimes(), 0, 1.611, 0.031, 0.676, 0.911, 0.017)
  border(a, 0, 1.612, 0.047, 0.705, 0.946, brass, 0.014)
  border(a, 0, 1.612, 0.034, 0.786, 1.037, '1', 0.039)
  for (const s of sides) {
    a.box(teak, 0, 1.612 + s * 0.544, 0.032, 0.876, 0.045, 0.127)
    for (const d of sides) a.ball(brass, s * 0.371, 1.612 + 0.482 * d, 0.039, 0.012)
  }
  k.merge(a, x, 0, z, -half)
}

let linen: T.PlaneGeometry
function folds() {
  const g = new T.PlaneGeometry(1, 1, 72, 14)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      r = Math.sin(x * 46.4 + y * 0.82)
    p.setXYZ(i, x * (1.028 - 0.089 * y), y + 0.0064 * r, 0.043 * r + 0.009 * Math.cos(x * 88 + y))
  }
  g.computeVertexNormals()
  return g
}
function hanging(k: Craft, x: number, z: number, height: number, centre: number, width: number, yaw: number) {
  linen ??= folds()
  for (const s of sides) {
    const dx = s * 0.043 * Math.sin(yaw),
      dz = s * 0.043 * Math.cos(yaw)
    k.put(linen, '32', [x + dx, centre, z + dz], [width, height, 0.83], [0, yaw + (s === -1 ? pi : 0), 0])
  }
}
export function showerCurtain(k: Craft, x: number, z: number, variant: number) {
  // A gathered splash curtain hangs on a partial ring, leaving the front and drain clear.
  const a = new Craft(),
    start = variant ? 2.055 : 0.051
  for (let i = 0; i < 15; i++) {
    const t = start + i * 0.084
    const x = 0.572 * Math.cos(t),
      z = 0.572 * Math.sin(t)
    a.ring(brass, x, 2.158, z, 0.039, 0.007, 0, -t + half)
    a.tube('32', x, 1.207, z, 0.037, 1.841, 1.133, 10)
    a.tube(jade, x, 0.396, z, 0.038, 0.025, 1, 10)
    a.tube(jade, x, 0.458, z, 0.038, 0.011, 1, 10)
  }
  for (const s of sides) a.rod(brass, [0.248, 2.172, s * 0.522], [0.248, 2.733, s * 0.522], 0.009)
  k.merge(a, x, 0, z)
}
export function fittings(k: Craft, x: number, z: number, variation: number) {
  const a = new Craft()
  // A small brass mixing manifold and hose above the marble slab.
  for (const s of sides) {
    a.rod(brass, [s * 0.251, 0.409, 0.122], [s * 0.251, 1.337, 0.122], 0.022, 12)
    a.rod(brass, [s * 0.251, 1.324, 0.122], [0, 1.324, 0.122], 0.028, 12)
    a.tube(bronze, s * 0.251, 1.187, 0.138, 0.053, 0.096, 1, 18, 0, half)
    a.ring(brass, s * 0.251, 1.187, 0.206, 0.068, 0.01)
    a.tube(s === 1 ? 0xb1412e : lapis, s * 0.251, 1.187, 0.21, 0.024, 0.024, 1, 16, 0, half)
    for (let i = 0; i < 6; i++) {
      const u = s * 0.251 + 0.072 * Math.sin((i * pi) / 3),
        v = 1.187 + 0.072 * Math.cos((i * pi) / 3)
      a.rod(brass, [u, v, 0.204], [s * 0.251, 1.187, 0.204], 0.006, 5)
    }
    for (const y of [0.647, 0.919, 1.293]) a.tube(brass, s * 0.251, y, 0.124, 0.03, 0.046, 1, 12)
  }
  a.tube(brass, 0, 1.415, 0.1, 0.146, 0.111, 1, 24, 0, half)
  a.tube('23', 0, 1.415, 0.164, 0.122, 0.019, 1, 24, 0, half)
  a.ring(brass, 0, 1.415, 0.187, 0.132, 0.014)
  a.rod(brass, [0, 1.324, 0.119], [0, 1.374, 0.396], 0.018)
  a.box('36', -0.919, 1.319, 0.161, 0.782, 0.053, 0.279)
  for (let i = 0; i < 5; i++) flask(a, -1.203 + i * 0.128, 1.347, 0.168 + 0.016 * Math.sin(i), i + variation)
  a.box(teak, 1.048, 1.709, 0.057, 1.037, 0.089, 0.072)
  for (let i = 0; i < 4; i++) {
    const u = 0.657 + 0.261 * i
    a.rod(brass, [u, 1.708, 0.091], [u, 1.71, 0.173], 0.009)
    a.ball(brass, u, 1.727, 0.178, 0.017)
  }
  hanging(a, variation ? 0.814 : 1.218, 0.148, 0.699, 1.381, 0.368, 0)
  k.merge(a, x, 0, z)
}
export function radiator(k: Craft, x: number, z: number, steam: boolean) {
  const a = new Craft()
  for (const s of sides) {
    const u = s * 0.844
    a.tube(brass, u, 1.134, 0.115, 0.017, 2.138)
    a.rod(brass, [u, 2.205, 0.116], [0, 2.205, 0.116], 0.017)
    for (const h of [0.335, 0.619, 0.984, 1.673, 2.16]) {
      a.tube(brass, u, h, 0.119, 0.029, 0.052)
      a.rod(bronze, [u, h, 0], [u, h, 0.119], 0.018)
    }
    a.tube(bronze, u, 1.176, 0.134, 0.047, 0.065, 1, 16, 0, half)
    a.ring(brass, u, 1.176, 0.184, 0.072, 0.009)
    for (let i = 0; i < 6; i++) {
      const t = (i * pi) / 3
      a.rod(brass, [u, 1.176, 0.182], [u + 0.072 * Math.sin(t), 1.176 + 0.072 * Math.cos(t), 0.182], 0.006)
    }
    a.ball(cream, u, 1.175, 0.182, 0.015)
  }
  for (let i = 0; i < 8; i++) {
    const u = i * 0.191 - 0.668
    a.tube(steam ? jade : bronze, u, 2.198, 0.117, 0.026, 0.044, 1, 10, 0, 0, half)
  }
  a.box(teak, 0, 1.989, 0.045, 0.48, 0.357, 0.078)
  border(a, 0, 1.989, 0.084, 0.45, 0.334, brass, 0.011)
  a.tube(brass, 0, 1.984, 0.106, 0.127, 0.072, 1, 28, 0, half)
  a.tube('23', 0, 1.984, 0.151, 0.11, 0.021, 1, 28, 0, half)
  k.merge(a, x, 0, z, pi)
}
export function switchboard(k: Craft, x: number, z: number) {
  const a = new Craft()
  a.box(teak, 0, 1.567, 0.061, 1.068, 0.797, 0.113)
  a.box(lapis, 0, 1.567, 0.128, 0.951, 0.681, 0.034)
  border(a, 0, 1.567, 0.143, 0.941, 0.666, brass, 0.022)
  for (const s of sides) {
    a.tube(brass, s * 0.217, 1.704, 0.164, 0.141, 0.061, 1, 24, 0, half)
    a.tube('23', s * 0.217, 1.704, 0.204, 0.122, 0.024, 1, 24, 0, half)
    for (const q of sides) {
      const u = s * 0.219 + q * 0.091
      a.tube(bronze, u, 1.385, 0.17, 0.059, 0.064, 1, 16, 0, half)
      a.rod(brass, [u, 1.385, 0.199], [u, 1.339, 0.25], 0.009)
      a.ball(dark, u, 1.335, 0.255, 0.016)
      a.tube(brass, u, 1.044, 0.086, 0.011, 0.286)
    }
  }
  a.box(teak, 0, 1.99, 0.108, 1.136, 0.056, 0.195)
  k.merge(a, x, 0, z)
}
export function tiledStrip(k: Craft, x: number, z: number, yaw: number, w: number) {
  const a = new Craft()
  const n = Math.ceil(w / 0.881)
  a.box(tiling('frieze', n, 0.25), 0, 1.043, 0, w, 0.152, 0.018)
  for (const s of sides) {
    a.box(jade, 0, 1.044 + 0.093 * s, 0.001, w, 0.026, 0.028)
    a.box(saffron, 0, 1.044 + 0.071 * s, 0.014, w, 0.009, 0.021)
  }
  k.merge(a, x, 0, z, yaw)
}
