import * as T from 'three'
import { beam } from './beam.ts'
import { Craft, brass, coal, cream, dark, half, pi, ports, sides, type XYZ } from './craft.ts'
import { coil } from './yard.ts'
import { props } from './clutterProps.ts'
import { deckHeight, spread } from './plates.ts'

const iron = 0x2c2d30,
  wood = '20',
  glazing = 0x3b4c52

// A cowl ventilator: the trunk leans over into a wide bell that faces the wind.
// Trunk radius 1, bell towards +x.
function bell(inside: boolean) {
  const ring = 48,
    path: [x: number, y: number, r: number, lean: number][] = [
      [0, 0, 1, 0],
      [0, 0.5, 1, 0],
      [0.03, 0.95, 1.02, 0.12],
      [0.17, 1.42, 1.1, 0.42],
      [0.47, 1.82, 1.25, 0.82],
      [0.88, 2.06, 1.45, 1.2],
      [1.32, 2.14, 1.66, 1.45],
      [1.52, 2.155, 1.73, 1.5],
      [1.62, 2.16, 1.79, 1.52],
    ]
  if (inside) {
    // The trunk is closed by a baffle not far below the bend.
    path.splice(0, 2, [0, 0.9, 0.04, 0], [0, 0.9, 0.99, 0])
    for (const p of path) p[2] -= 0.035
    // The painted throat meets the rolled lip.
    path.push([1.66, 2.16, 1.775, 1.52])
  } else
    // A rolled lip, stiffened by a round bar.
    for (let i = 0; i <= 8; i++) {
      const a = -0.6 + (i / 8) * 4.3
      path.push([1.66 + 0.055 * Math.sin(a), 2.16, 1.8 + 0.055 * Math.cos(a), 1.52])
    }
  const position: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    index: number[] = []
  for (const [i, [x, y, r, lean]] of path.entries())
    for (let j = 0; j <= ring; j++) {
      const a = (j / ring) * 2 * pi,
        c = Math.cos(a) * r
      position.push(x + c * Math.cos(lean), y - c * Math.sin(lean), Math.sin(a) * r)
      uv.push(j / ring, i / path.length)
      // Little daylight gets down the throat, least of all to its upper side.
      const shade = Math.max(0.05, (i / (path.length - 1)) ** 2.2 * (0.8 - 0.2 * Math.cos(a)))
      color.push(shade, shade, shade)
      if (!i || !j) continue
      const q = i * (ring + 1) + j,
        w = q - ring - 1
      if (inside) index.push(w - 1, w, q - 1, w, q, q - 1)
      else index.push(w - 1, q - 1, w, w, q - 1, q)
    }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (inside) g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.computeVertexNormals()
  // The two ends of a ring meet without an edge.
  const n = g.attributes.normal
  for (let i = 0; i < path.length; i++) {
    const a = i * (ring + 1),
      b = a + ring,
      v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize()
    n.setXYZ(a, v.x, v.y, v.z)
    n.setXYZ(b, v.x, v.y, v.z)
  }
  return g
}
const outer = bell(false),
  inner = bell(true)
const throat = new T.MeshStandardMaterial({ color: 0xe4e2da, roughness: 0.62, vertexColors: true })
// `trunk` is the height of the straight part below the bend.
export function cowl(k: Craft, x: number, y: number, z: number, r: number, trunk: number, yaw = 0) {
  k.tube(cream, x, y + trunk / 2, z, r, trunk, 1, 32)
  k.tube(cream, x, y + 0.07, z, r * 1.22, 0.14, 1, 32)
  k.tube(cream, x, y + trunk * 0.72, z, r * 1.07, 0.07, 1, 32)
  k.put(outer, cream, [x, y + trunk, z], [r, r, r], [0, yaw, 0])
  k.put(inner, throat, [x, y + trunk, z], [r, r, r], [0, yaw, 0])
  // The handles by which it is trimmed to the wind.
  for (const s of sides) {
    const at = (u: number, h: number, w: number): XYZ => [
      x + r * (u * Math.cos(yaw) + s * w * Math.sin(yaw)),
      y + trunk + r * h,
      z + r * (-u * Math.sin(yaw) + s * w * Math.cos(yaw)),
    ]
    k.rod(brass, at(0.1, 0.35, 1.18), at(0.5, 1, 1.38), 0.018, 6)
  }
}

function porthole(k: Craft, x: number, y: number, z: number, yaw: number) {
  k.tube(ports, x, y, z, 0.17, 0.06, 1, 16, yaw, half)
  k.ring(brass, x + 0.03 * Math.sin(yaw), y, z + 0.03 * Math.cos(yaw), 0.18, 0.024, 0, yaw)
}
// Steel house on the roof: coaming, framed plates, a door with its sill,
// louvres, portholes and an overhanging lid with grab rails.
export function roofHouse(
  k: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  door = 1,
) {
  const a = new Craft()
  a.box(0x8f8779, 0, 0.09, 0, w + 0.16, 0.18, d + 0.16)
  a.box(cream, 0, h / 2, 0, w, h, d)
  a.box(cream, 0, h + 0.04, 0, w + 0.34, 0.09, d + 0.34)
  a.box(0x9b9384, 0, h + 0.1, 0, w + 0.24, 0.05, d + 0.24)
  for (const s of sides) {
    const wall = (s * d) / 2
    for (let u = -w / 2 + 0.03; u <= w / 2; u += (w - 0.06) / Math.max(2, Math.round(w / 1.25)))
      a.box(cream, u, h / 2, wall + s * 0.02, 0.07, h, 0.05)
    a.box(cream, 0, h - 0.12, wall + s * 0.02, w, 0.07, 0.05)
    // Louvres in the outer bays, portholes between them.
    for (const v of [-0.33, 0.33]) {
      a.box(0x3a3d40, v * w, h * 0.55, wall + s * 0.012, 0.86, 0.72, 0.03)
      for (let j = 0; j < 7; j++)
        a.box(cream, v * w, h * 0.55 - 0.31 + j * 0.103, wall + s * 0.04, 0.84, 0.024, 0.085, 0, s * 0.6)
      for (const e of sides) a.box(cream, v * w + e * 0.45, h * 0.55, wall + s * 0.045, 0.05, 0.8, 0.09)
    }
    porthole(a, 0, h * 0.62, wall + s * 0.03, s > 0 ? 0 : pi)
    a.rod(wood, [-w / 2 + 0.2, h * 0.36, wall + s * 0.13], [w / 2 - 0.2, h * 0.36, wall + s * 0.13], 0.028)
  }
  const end = (door * w) / 2
  a.box(0x6a3a22, end + door * 0.02, 0.93, 0, 0.05, 1.5, 0.76)
  a.box(cream, end + door * 0.03, 1.71, 0, 0.09, 0.07, 0.94)
  for (const s of sides) a.box(cream, end + door * 0.03, 0.93, s * 0.43, 0.09, 1.56, 0.07)
  a.ball(brass, end + door * 0.08, 0.95, 0.27, 0.035)
  porthole(a, end + door * 0.05, 1.32, 0, door * half)
  // Rail and mushroom vents on the lid.
  const post = (u: number, v: number) => a.rod(cream, [u, h + 0.1, v], [u, h + 0.86, v], 0.022, 6)
  const [p, q] = [w / 2, d / 2]
  for (const s of sides) {
    for (const u of spread(-p, p, Math.max(2, Math.round(w / 1.5)))) post(u, s * q)
    for (const lift of [0.48, 0.86]) {
      a.rod(cream, [-p, h + lift, s * q], [p, h + lift, s * q], 0.02, 6)
      a.rod(cream, [s * p, h + lift, -q], [s * p, h + lift, q], 0.02, 6)
    }
  }
  for (const u of [-0.28, 0.24]) {
    a.tube(cream, u * w, h + 0.3, 0, 0.13, 0.42, 1, 14)
    a.ball(cream, u * w, h + 0.53, 0, 0.29, 0.12, 0.29)
  }
  k.merge(a, x, y, z)
}
// Triangular end of a pitched roof: one metre deep, wide and high.
const gable = new T.ExtrudeGeometry(
  new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]),
  { depth: 1, bevelEnabled: false },
)
  .translate(0, 0, -0.5)
  .rotateY(Math.PI / 2)
// Mushroom ventilator: a trunk under a domed cap.
export function mushroom(k: Craft, x: number, y: number, z: number, h: number) {
  k.tube(cream, x, y + h / 2, z, 0.42, h, 1, 28)
  k.tube(cream, x, y + 0.06, z, 0.52, 0.12, 1, 28)
  k.tube(dark, x, y + h + 0.06, z, 0.36, 0.14, 1, 24)
  k.ball(cream, x, y + h + 0.13, z, 0.68, 0.24, 0.68)
  k.tube(cream, x, y + h + 0.1, z, 0.68, 0.07, 1, 32)
}
// Pitched skylight with rows of hinged leaves over a public room.
export function skylight(k: Craft, x: number, y: number, z: number, w: number, d: number) {
  const a = new Craft(),
    rise = d * 0.27,
    slope = Math.atan2(rise, d / 2),
    long = Math.hypot(rise, d / 2)
  a.box(cream, 0, 0.3, 0, w, 0.6, d)
  a.box(cream, 0, 0.62, 0, w + 0.14, 0.07, d + 0.14)
  const n = Math.round(w / 0.95)
  for (const s of sides) {
    a.box(glazing, 0, 0.62 + rise / 2, (s * d) / 4, w - 0.06, 0.05, long, 0, s * slope)
    for (let i = 0; i <= n; i++)
      a.box(cream, -w / 2 + (i * w) / n, 0.66 + rise / 2, (s * d) / 4, 0.085, 0.075, long, 0, s * slope)
    for (const v of [0.03, 0.5])
      a.box(cream, 0, 0.665 + rise * (1 - v), (s * d * v) / 2, w, 0.07, 0.08, 0, s * slope)
    a.box(cream, 0, 0.68, (s * d) / 2 - s * 0.03, w, 0.08, 0.1, 0, s * slope)
    for (let i = 0; i < n; i++)
      porthole(a, -w / 2 + ((i + 0.5) * w) / n, 0.32, s * (d / 2 + 0.02), s > 0 ? 0 : pi)
    a.put(gable, cream, [(s * w) / 2 - s * 0.03, 0.62, 0], [0.06, rise + 0.02, d - 0.03])
    // Bargeboards along the slope, on the outer face of the gable.
    for (const e of sides)
      a.box(cream, s * (w / 2 + 0.02), 0.645 + rise / 2, (e * d) / 4, 0.05, 0.1, long + 0.05, 0, e * slope)
  }
  a.box(cream, 0, 0.7 + rise, 0, w + 0.08, 0.09, 0.16)
  k.merge(a, x, y, z)
}

// Everything on the roof between the funnels. `y` is the sheathing.
const houses: [x: number, z: number, w: number, h: number, d: number, door: number][] = [
  [48.4, 0, 5.6, 1.9, 4.4, -1],
  [-1.2, 0, 3.4, 1.85, 3.6, 1],
  [-38.4, 0, 6.2, 1.95, 4.6, -1],
  [-65.8, 0, 4.2, 1.9, 3.8, 1],
]
const lights: [x: number, w: number, d: number][] = [
  [41, 3.6, 3.4],
  [6.6, 9, 5],
  [-58.4, 8.6, 5],
]
// Ventilators stand before and abaft every funnel, each on the half of the ship
// that carries its own spot. None near the seam, where the roof is torn away: a
// bell would hang in the air.
export const cowlPlaces = (from: number, to: number, funnels: number[]) =>
  funnels
    .flatMap((x) => [-6, 6].map((dx) => [x, dx] as const))
    .filter(([x, dx]) => x + dx > from + 2 && x + dx < to - 2)
export function roofGear(k: Craft, y: number, from: number, to: number, funnels: number[]) {
  const here = (x: number) => x > from && x < to
  for (const [x, z, w, h, d, door] of houses) if (here(x)) roofHouse(k, x, y, z, w, h, d, door)
  for (const [x, w, d] of lights) if (here(x)) skylight(k, x, y, 0, w, d)
  if (here(13)) {
    // Standard compass on its platform, high above the steel of the ship.
    for (const u of sides)
      for (const v of sides)
        k.rod(cream, [12.4 + u * 1.25, y, v * 1.25], [12.4 + u * 1.05, y + 2.3, v * 1.05], 0.06)
    for (const v of sides) k.rod(cream, [11.2, y + 0.1, v * 1.2], [13.5, y + 2.2, v * 1.1], 0.03, 6)
    k.box('21/1/1', 12.4, y + 2.35, 0, 2.6, 0.1, 2.6)
    k.box(wood, 12.4, y + 2.27, 0, 2.7, 0.1, 2.7)
    for (const h of [0.5, 1])
      for (const v of sides) {
        k.rod(cream, [11.15, y + 2.4 + h, v * 1.25], [13.65, y + 2.4 + h, v * 1.25], 0.022, 6)
        k.rod(cream, [12.4 + v * 1.25, y + 2.4 + h, -1.25], [12.4 + v * 1.25, y + 2.4 + h, 1.25], 0.022, 6)
      }
    for (const u of [-1.25, 0, 1.25])
      for (const v of sides)
        k.rod(cream, [12.4 + u, y + 2.4, v * 1.25], [12.4 + u, y + 3.4, v * 1.25], 0.026, 6)
    k.tube(wood, 12.4, y + 2.95, 0, 0.24, 1.1, 0.8, 12)
    k.ball(brass, 12.4, y + 3.55, 0, 0.23)
  }
  // Low rails keep the crew off the edge; a pipe and lockers lie behind them.
  const a = Math.max(from, -71),
    b = Math.min(to, 64.8)
  for (const s of sides) {
    const n = Math.round((b - a) / 1.7)
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n
      k.rod(cream, [x, y - 0.03, s * 6.86], [x, y + 0.92, s * 6.86], 0.028, 6)
    }
    for (const h of [0.34, 0.63, 0.92])
      k.box(
        h > 0.9 ? wood : cream,
        (a + b) / 2,
        y + h,
        s * 6.86,
        b - a,
        h > 0.9 ? 0.06 : 0.03,
        h > 0.9 ? 0.07 : 0.03,
      )
    for (let x = a + 1; x < b - 2; x += 2.9) k.box(0x8c8577, x, y + 0.05, s * 5.95, 0.1, 0.1, 0.34)
    k.box(0xb8b09f, (a + b) / 2, y + 0.16, s * 5.95, b - a - 2, 0.13, 0.13)
    for (const x of [-68, -48.5, -38, -9.6, 11.6, 23.4, 41, 55.4]) {
      if (!here(x)) continue
      k.box(cream, x, y + 0.36, s * 4.9, 1.7, 0.6, 0.72)
      k.box(0x8a8272, x, y + 0.69, s * 4.9, 1.8, 0.07, 0.82)
      for (const u of [-0.55, 0.55]) k.box(brass, x + u, y + 0.55, s * 5.28, 0.12, 0.16, 0.03)
    }
  }
  for (const [x, dx] of cowlPlaces(from, to, funnels))
    for (const s of sides) cowl(k, x + dx, y, s * 3.7, 0.46, 0.95, dx > 0 ? s * -0.25 : pi + s * 0.3)
}

// --- Forecastle ---------------------------------------------------------
export const foreBlocks: [x: number, z: number, w: number, d: number][] = [
  // The breakwater, in steps, open at the centreline.
  ...sides.flatMap((s) =>
    [0, 1, 2, 3].map((i): [number, number, number, number] => [
      113.55 - i * 0.52,
      s * (1.9 + i * 1.2),
      0.62,
      1.25,
    ]),
  ),
  [124.6, 0, 1.5, 1.3],
  ...sides.flatMap((s): [number, number, number, number][] => [
    [119.4, s * 4.05, 1.5, 0.7],
    [106.4, s * 8, 1.5, 0.7],
    [99, s * 5, 1.2, 1.2],
  ]),
  [103.4, -7.6, 1.6, 1.6],
  [118, 0.1, 1.3, 1.3],
  [103.4, 7.9, 1.5, 1.05],
]
export function bitts(k: Craft, x: number, z: number) {
  const y = deckHeight(x, z)
  k.box(iron, x, y + 0.05, z, 1.4, 0.12, 0.56)
  for (const d of sides) {
    k.tube(iron, x + d * 0.42, y + 0.4, z, 0.17, 0.66, 1, 18)
    k.tube(iron, x + d * 0.42, y + 0.74, z, 0.215, 0.09, 0.86, 18)
    k.tube(iron, x + d * 0.42, y + 0.15, z, 0.215, 0.09, 1, 18)
    for (const v of sides) k.tube(coal, x + d * 0.6, y + 0.125, z + v * 0.21, 0.035, 0.05, 1, 6)
  }
}
// Rollers between two horns at the edge of the deck lead the hawsers overboard.
export function fairlead(k: Craft, x: number, s: number) {
  const a = new Craft()
  a.box(iron, 0, 0.09, 0, 1.5, 0.16, 0.34)
  for (const d of [-0.36, 0, 0.36]) {
    a.tube(iron, d, 0.34, 0, 0.11, 0.36, 1, 14)
    a.tube(iron, d, 0.54, 0, 0.15, 0.06, 1, 14)
  }
  for (const d of sides) a.rod(iron, [d * 0.66, 0.1, 0], [d * 0.5, 0.56, 0], 0.09)
  const z = s * (beam(x) - 0.42)
  k.merge(a, x, deckHeight(x, z), z, -s * Math.atan(beam(x + 0.5) - beam(x - 0.5)))
}
const link = (() => {
  // An oval link round a stud: a torus drawn out along x.
  const g = new T.TorusGeometry(1, 0.27, 6, 14),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * 0.5 * Math.min(1, Math.abs(p.getX(i)) * 2.4))
  g.computeVertexNormals()
  return g
})()
function chain(k: Craft, points: XYZ[]) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const pitch = 0.335,
    n = Math.round(path.getLength() / pitch),
    basis = new T.Matrix4()
  for (let i = 0; i <= n; i++) {
    const at = path.getPointAt(i / n),
      along = path.getTangentAt(i / n)
    // Links lie over to alternate sides, none stands upright on the deck.
    const up = new T.Vector3(0, 1, 0).applyAxisAngle(along, i % 2 ? 0.72 : -0.86)
    const side = new T.Vector3().crossVectors(along, up).normalize()
    basis.makeBasis(along, side, new T.Vector3().crossVectors(along, side))
    const q = new T.Quaternion().setFromRotationMatrix(basis)
    k.put(link, coal, at.toArray(), [0.158, 0.158, 0.158], q)
    k.put(stud, coal, at.toArray(), [0.034, 0.27, 0.034], q)
  }
}
const stud = new T.CylinderGeometry(1, 1, 1, 6)
// The crane that lifts the anchors: a stout post and a lattice jib, trained a
// little to one side of the stem.
function raiseCrane(k: Craft) {
  const x = 0,
    y = 0
  k.tube(iron, x, y + 0.08, 0, 0.62, 0.16, 1, 28)
  for (let i = 0; i < 12; i++)
    k.tube(
      coal,
      x + 0.53 * Math.cos((i * pi) / 6),
      y + 0.19,
      0.53 * Math.sin((i * pi) / 6),
      0.035,
      0.07,
      1,
      6,
    )
  k.tube(iron, x, y + 0.62, 0, 0.42, 1, 0.8, 24)
  for (const h of [0.3, 1.1]) k.tube(iron, x, y + h, 0, 0.45, 0.09, 1, 24)
  // Two cheeks turn on the post. They carry the drum, the motor and the jib.
  for (const s of sides) {
    k.box(cream, x - 0.05, y + 1.55, s * 0.3, 0.9, 0.86, 0.06)
    k.rod(cream, [x - 0.42, y + 1.2, s * 0.3], [x + 0.25, y + 2.42, s * 0.3], 0.06)
    k.rod(cream, [x + 0.36, y + 1.2, s * 0.3], [x + 0.25, y + 2.42, s * 0.3], 0.06)
  }
  k.tube(dark, x - 0.1, y + 1.6, 0, 0.27, 0.54, 1, 24, 0, half)
  k.tube(coal, x + 0.25, y + 2.36, 0, 0.13, 0.66, 1, 16, 0, half)
  k.box(dark, x - 0.68, y + 1.42, 0, 0.5, 0.5, 0.52)
  const foot = 0.95,
    head: XYZ = [x + 6.1, y + 4.5, 0]
  for (const s of sides) {
    k.rod(cream, [x + 0.3, y + foot, s * 0.36], [head[0], head[1], s * 0.12], 0.075)
    k.rod(cream, [x + 0.25, y + 2.1, s * 0.24], [head[0], head[1] + 0.12, s * 0.12], 0.05)
    k.tube(iron, x - 0.1, y + 1.6, s * 0.39, 0.36, 0.09, 1, 26, 0, half)
    k.rod(brass, [x - 0.1, y + 1.6, s * 0.46], [x + 0.14, y + 1.9, s * 0.48], 0.028, 6)
    const web = (t: number, upper: boolean): XYZ => [
      x + 0.3 + 5.8 * t,
      y + (upper ? 2.1 : foot) + (4.5 - (upper ? 2.1 : foot)) * t,
      s * (upper ? 0.24 - 0.12 * t : 0.36 - 0.24 * t),
    ]
    for (let i = 0; i < 6; i++) {
      k.rod(cream, web(i / 7, false), web((i + 0.5) / 7, true), 0.026, 6)
      k.rod(cream, web((i + 0.5) / 7, true), web((i + 1) / 7, false), 0.026, 6)
    }
  }
  k.tube(iron, head[0], head[1], 0, 0.24, 0.14, 1, 22, 0, half)
  k.rod(coal, [x - 0.2, y + 1.4, 0], [head[0], head[1] + 0.24, 0], 0.022, 6)
  k.rod(coal, [head[0] + 0.2, head[1], 0], [head[0] + 0.2, head[1] - 1.35, 0], 0.022, 6)
  k.ball(iron, head[0] + 0.2, head[1] - 1.5, 0, 0.13, 0.22, 0.09)
  k.ring(iron, head[0] + 0.2, head[1] - 1.83, 0, 0.13, 0.035)
}
export function forecastle(k: Craft) {
  const deck = (x: number, z: number, h = 0): XYZ => [x, deckHeight(x, z) + h, z]
  // Mooring lines from Queenstown, still drying, and gear under a tarpaulin.
  for (const [x, z, r, turns] of [
    [103.4, -7.6, 0.72, 6],
    [118, 0.1, 0.55, 4],
  ])
    coil(k, x, deckHeight(x, z), z, r, turns)
  const [bx, by, bz] = deck(103.4, 7.9)
  k.box('20', bx, by + 0.05, bz, 1.34, 0.1, 0.9, 0.07)
  k.box(0x5d5a49, bx, by + 0.34, bz, 1.26, 0.5, 0.82, 0.07)
  k.ball(0x5d5a49, bx - 0.1, by + 0.58, bz, 0.52, 0.13, 0.36)
  for (const d of sides) k.box(0x8d8069, bx + d * 0.33, by + 0.345, bz + d * 0.02, 0.035, 0.515, 0.84, 0.07)
  // What the hands put down when the whistle went. Nothing here in pairs.
  for (const [name, x, z, turn] of [
    ['bucket', 112.3, 4.4, 0.4],
    ['mop', 104.8, 7.3, 1.1],
    ['rope', 112.1, -5.6, 0.2],
    ['rope', 107.7, 4.3, 2.1],
    ['rag', 110.6, -4.1, 0.7],
    ['oilcan', 107.4, -4.2, 2.2],
    ['spanners', 110.4, 4.35, 0.3],
    ['crate', 104.7, -6.2, 0.35],
    ['mug', 104.9, 6.3, 0],
  ] as [string, number, number, number][])
    k.merge(props[name](), x, deckHeight(x, z) + 0.012, z, turn)
  for (const s of sides) {
    // From the cable holder over a chafing plate into the hawse pipe.
    const path: [number, number][] = [
      [116.3, 3.3],
      [118.6, 2.9],
      [121.2, 2.42],
      [123.6, 2.02],
    ]
    for (let i = 1; i < path.length; i++) {
      const [a, u] = path[i - 1],
        [b, v] = path[i]
      const mid = (a + b) / 2,
        z = (s * (u + v)) / 2
      k.box(
        0x4a4541,
        mid,
        deckHeight(mid, z) + 0.012,
        z,
        Math.hypot(b - a, v - u) + 0.05,
        0.03,
        0.74,
        Math.atan2(s * (u - v), b - a),
      )
    }
    chain(k, [
      deck(115.9, s * 3.32, 0.4),
      ...path.map(([x, z]) => deck(x, s * z, 0.115)),
      deck(124.15, s * 1.93, 0.2),
      deck(124.75, s * 1.84, -0.12),
      deck(125.1, s * 1.8, -0.6),
    ])
    const mouth = deck(124.62, s * 1.86)
    k.ring(iron, mouth[0], mouth[1] + 0.07, mouth[2], 0.46, 0.13, half - 0.12)
    k.tube(0x0c0c0d, mouth[0], mouth[1] + 0.016, mouth[2], 0.4, 0.02, 1, 24)
    // A claw stopper holds the cable while the ship is under way.
    const [cx, cy, cz] = deck(119.7, s * 2.7)
    k.box(iron, cx, cy + 0.06, cz, 0.7, 0.1, 0.86)
    for (const d of sides) k.box(iron, cx, cy + 0.24, cz + d * 0.3, 0.42, 0.36, 0.13)
    k.rod(iron, [cx, cy + 0.36, cz - 0.42], [cx, cy + 0.36, cz + 0.42], 0.05)
    // The slack goes down to the locker behind the windlass.
    const pipe = deck(113.95 + 0.75, s * 2.5)
    k.tube(iron, pipe[0], pipe[1] + 0.14, pipe[2], 0.27, 0.28, 0.86, 18)
    k.ball(iron, pipe[0], pipe[1] + 0.28, pipe[2], 0.24, 0.1, 0.24)

    // Breakwater: plate with a rounded cap and stays on the sheltered side.
    const from = [113.85, 1.3],
      to = [111.7, 6.3],
      yaw = Math.atan2(-s * (to[1] - from[1]), to[0] - from[0]),
      long = Math.hypot(to[0] - from[0], to[1] - from[1])
    const [mx, mz] = [(from[0] + to[0]) / 2, (s * (from[1] + to[1])) / 2]
    const y = deckHeight(mx, mz)
    k.box(cream, mx, y + 0.36, mz, long, 0.78, 0.05, yaw)
    k.rod(cream, [from[0], y + 0.76, s * from[1]], [to[0], y + 0.76, s * to[1]], 0.055)
    k.box(0x8f8779, mx, y + 0.03, mz, long, 0.07, 0.17, yaw)
    for (const t of [0.04, 0.28, 0.52, 0.76, 0.97]) {
      const x = from[0] + (to[0] - from[0]) * t,
        z = s * (from[1] + (to[1] - from[1]) * t)
      k.rod(cream, [x - 0.02, y + 0.68, z], [x - 0.62, y + 0.02, z - s * 0.26], 0.04, 6)
      k.box(cream, x - 0.03, y + 0.37, z, 0.07, 0.75, 0.07, yaw)
    }
    bitts(k, 119.4, s * 4.05)
    bitts(k, 106.4, s * 8)
    for (const x of [121.8, 112.2, 102.6]) fairlead(k, x, s)
    for (const [x, h] of [
      [87, 2.6],
      [93, 2.15],
      [99, 1.75],
    ])
      mushroom(k, x, deckHeight(x, 5), s * 5, h * 0.5)
  }
  const crane = new Craft()
  raiseCrane(crane)
  // At sea the jib was stowed pointing aft.
  k.merge(crane, ...deck(124.6, 0), pi)
  // Jack staff on the stem.
  const [sx, sy] = deck(133.4, 0)
  k.rod('0', [sx, sy, 0], [sx + 0.7, sy + 5.2, 0], 0.045, 10)
  k.ball(brass, sx + 0.7, sy + 5.24, 0, 0.085)
  k.box(iron, sx, sy + 0.1, 0, 0.3, 0.2, 0.2)
}
