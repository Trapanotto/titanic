import * as T from 'three'
import { panels } from './ceilings.ts'
import { Craft, brass, cream, half, pi, sides, light, dayglass, clamp, group, type Finish } from './craft.ts'
import { border, handle } from './joinery.ts'
import {
  cRooms,
  aftCore,
  foreCore,
  outerC,
  entryC,
  crossC,
  linenC,
  bathDoor,
  bathLine,
  wcC,
  cWalls,
  frontCore,
} from './cSuitePlan.ts'
import { cFurniture } from './cSuiteFurniture.ts'
import type { Room } from './manifest.ts'
import type { Floor } from './walk.ts'
import { doorkeeper } from './doorkeeper.ts'
import type { Walker } from './passages.ts'

export function cCorridor(k: Craft, s: number) {
  k.box('3/3/1', 13.29, 1.278, s * entryC, foreCore - aftCore, 2.556, 0.102)
  for (const y of [0.086, 0.79, 2.41])
    k.box('0', 13.29, y, s * (entryC - 0.091), foreCore - aftCore, y === 0.79 ? 0.048 : 0.125, 0.117)
  for (const x of [12.71, 13.87]) k.box(cream, x, 1.27, s * (entryC - 0.088), 0.072, 2.54, 0.061)
}
const valance = new T.PlaneGeometry(1, 1, 36, 17)
const curtain = new T.PlaneGeometry(1, 1, 40, 27)
for (const g of [curtain, valance]) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i) + 0.5
    const toss = Math.sin(u * pi * 10 + Math.sin(v * 5 + 0.7) * 0.31)
    const drape = 1 - 0.783 * Math.exp(-18 * (v - 0.423) ** 2)
    if (g === curtain)
      p.setXYZ(
        i,
        0.19 * u * drape + 0.112 * (1 - drape),
        1.647 * v + 0.036 * toss * (1 - v),
        0.035 * toss * drape + 0.059 * (1 - drape),
      )
    else p.setXYZ(i, u, 0.123 * v - (1 - v) * (0.089 * Math.cos(pi * u) + 0.006 * toss), 0.025 * toss)
  }
  g.computeVertexNormals()
}
const silk = new Map<number, T.MeshStandardMaterial>()
function fabric(tint: number) {
  if (!silk.has(tint))
    silk.set(
      tint,
      new T.MeshStandardMaterial({ color: tint, metalness: 0.103, roughness: 0.806, side: T.DoubleSide }),
    )
  return silk.get(tint)!
}
const brassPlate = new T.Shape()
brassPlate.moveTo(-0.51, -0.49)
brassPlate.lineTo(0.51, -0.49)
brassPlate.lineTo(0.51, 0.49)
brassPlate.lineTo(-0.51, 0.49)
brassPlate.closePath()
const opening = new T.Path()
opening.absarc(0, 0, 0.303, 0, 2 * pi, true)
brassPlate.holes.push(opening)
const aperture = new T.ExtrudeGeometry(brassPlate, { depth: 0.04, curveSegments: 36, bevelEnabled: false })
function sidelight(k: Craft, x: number, tint: number, bath = false) {
  const a = new Craft()
  a.put(aperture, bath ? '36' : '31', [0, 1.608, 0.045])
  a.tube(dayglass, 0, 1.608, 0.05, 0.302, 0.023, 1, 64, 0, half)
  for (const [r, z, t] of [
    [0.304, 0.092, 0.024],
    [0.334, 0.088, 0.013],
    [0.361, 0.089, 0.009],
  ]) {
    a.ring(brass, 0, 1.608, z, r, t)
  }
  for (let i = 0; i < 16; i++)
    a.ball(brass, 0.344 * Math.sin((i * pi) / 8), 1.608 + 0.344 * Math.cos((i * pi) / 8), 0.106, 0.012)
  for (const q of sides) {
    a.box(brass, 0.325 * q, 1.61, 0.135, 0.118, 0.052, 0.057)
    a.tube(brass, 0.358 * q, 1.61, 0.141, 0.014, 0.123)
    a.ball(brass, 0.358 * q, 1.68, 0.141, 0.021)
  }
  a.box('36', 0, 1.107, 0.162, 1.088, 0.057, 0.292)
  if (!bath) {
    const material = fabric(tint)
    a.rod(brass, [-0.53, 2.31, 0.196], [0.53, 2.31, 0.196], 0.018)
    a.put(valance, material, [0, 2.191, 0.256])
    for (const q of sides) {
      a.put(curtain, material, [q * 0.352, 0.678, 0.204], [1, 1, 1], [0, q === -1 ? pi : 0, 0])
      a.ring(brass, q * 0.438, 1.372, 0.235, 0.074, 0.009, half)
      a.rod(brass, [q * 0.438, 1.346, 0.26], [q * 0.434, 1.183, 0.287], 0.005)
      a.tube(brass, q * 0.434, 1.146, 0.287, 0.024, 0.091, 0.441)
      a.ball(brass, q * 0.53, 2.31, 0.196, 0.035)
      for (let i = 0; i < 5; i++) a.ring(brass, q * (0.27 + i * 0.043), 2.312, 0.196, 0.021, 0.004, 0, half)
    }
  }
  k.merge(a, x)
}
const finishes: Record<number, [Finish, Finish, Finish, number]> = {
  55: ['1', '1', '26', 0x601d25],
  62: ['0', '31', '2', 0x23524f],
  57: [cream, cream, '29', 0x72543d],
  64: [cream, cream, '3', 0x4d6078],
  59: ['0', '31', '2', 0x355247],
  66: ['0', '31', '2', 0x523437],
}
function panelling(k: Craft, c: Room, length: number, x: number, z: number, yaw: number) {
  const a = new Craft(),
    [wall, trim, inset] = finishes[c.number]
  const n = Math.max(1, Math.round(length / 0.946)),
    w = length / n
  for (let i = 0; i < n; i++) {
    const u = -length / 2 + (i + 0.5) * w
    a.box(wall, u, 1.263, 0, w, 2.526, 0.063)
    a.box(trim, u, 0.43, 0.044, w - 0.073, 0.516, 0.034)
    border(a, u, 0.43, 0.065, w - 0.131, 0.45, brass, 0.012)
    a.box(inset, u, 1.516, 0.042, w - 0.14, 1.346, 0.033)
    border(a, u, 1.516, 0.063, w - 0.107, 1.389, trim, 0.037)
    border(a, u, 1.516, 0.084, w - 0.151, 1.342, brass, 0.011)
    if (c.number === 57 || c.number === 55) {
      a.ring(brass, u, 1.921, 0.074, 0.103, 0.013)
      for (let j = 0; j < 12; j++) {
        const ang = (j * pi) / 6
        a.ball(brass, u + 0.094 * Math.cos(ang), 1.921 + 0.094 * Math.sin(ang), 0.084, 0.013, 0.013, 0.013)
      }
      a.ball(brass, u, 1.826, 0.091, 0.043, 0.048, 0.026)
      a.tube(brass, u, 1.652, 0.088, 0.008, 0.319, 0.937, 9)
      a.ball(brass, u, 1.489, 0.085, 0.011, 0.041, 0.008)
    }
    if (i) {
      const X = u - w / 2
      a.box(trim, X, 1.26, 0.049, 0.084, 2.517, 0.103)
      for (const q of sides) a.box(brass, X + q * 0.026, 1.55, 0.108, 0.008, 1.414, 0.007)
      for (const y of [0.74, 2.28]) a.box(trim, X, y, 0.089, 0.139, 0.074, 0.087)
      a.ball(brass, X, 2.279, 0.133, 0.036, 0.032, 0.012)
    }
  }
  for (const [y, height, d] of [
    [0.079, 0.132, 0.09],
    [0.718, 0.061, 0.094],
    [0.773, 0.022, 0.109],
    [2.294, 0.032, 0.117],
    [2.394, 0.144, 0.093],
    [2.481, 0.052, 0.137],
  ]) {
    a.box(height < 0.051 ? brass : trim, 0, y, d / 2, length, height, d)
  }
  if (c.number === 55 || c.number === 62) a.box('22/2/.25', 0, 2.395, 0.086, length, 0.128, 0.032)
  k.merge(a, x, 0, z, yaw)
}
function seaWall(k: Craft, c: Room) {
  const a = new Craft(),
    bath = c.area === 'bath'
  const tint = bath ? 0 : finishes[c.number][3],
    material = bath ? '36' : finishes[c.number][0]
  const ports = bath ? [0] : c.area === 'salon' ? [-1.298, 1.298] : [-0.717, 0.717]
  let start = -c.w / 2
  for (const x of ports) {
    const end = x - 0.51
    a.box(material, (start + end) / 2, 1.262, 0, end - start, 2.524, 0.091)
    a.box(material, x, 0.56, 0, 1.02, 1.12, 0.103)
    a.box(material, x, 2.324, 0, 1.02, 0.452, 0.103)
    sidelight(a, x, tint, bath)
    start = x + 0.51
  }
  a.box(material, (start + c.w / 2) / 2, 1.262, 0, c.w / 2 - start, 2.524, 0.091)
  for (const h of [0.105, 0.75, 2.416]) {
    a.box(material, 0, h, 0.061, c.w, 0.115, 0.123)
    a.box(brass, 0, h + 0.059, 0.101, c.w, 0.017, 0.06)
  }
  k.merge(a, c.x, 0, c.side * outerC, c.side === 1 ? pi : 0)
}
function arch(k: Craft, x: number, z: number, w: number, yaw = 0) {
  const a = new Craft()
  a.box('31', 0, 2.317, 0, w + 0.057, 0.474, 0.151)
  for (const q of sides) {
    a.box('1', (w * q) / 2, 1.054, 0, 0.063, 2.108, 0.207)
    a.box(brass, (w * q) / 2, 1.051, 0, 0.015, 2.102, 0.22)
    a.box('31', 0, 2.079, 0.093 * q, w + 0.134, 0.108, 0.081)
    a.box(brass, 0, 2.144, 0.09 * q, w + 0.152, 0.016, 0.092)
  }
  a.box(brass, 0, 0.014, 0, w, 0.022, 0.227)
  k.merge(a, x, 0, z, yaw)
}
function ceiling(k: Craft, c: Room, powered: boolean) {
  const w = c.w,
    d = c.depth!,
    z = c.z + (c.side * d) / 2
  const salon = c.area === 'salon',
    core = !c.number
  k.box(panels(w, d, core ? 2 : 1.4), c.x, 2.591, z, w, 0.109, d)
  k.box(core ? '11/2/2' : c.side > 0 ? (salon ? '8/4/6' : '9/4/6') : '30/4/6', c.x, -0.047, z, w, 0.098, d)
  if (!core) {
    for (const q of sides)
      for (const margin of [0.162, 0.21]) {
        k.box(cream, c.x + q * (w / 2 - margin), 2.516, z, 0.041, 0.053, d - 0.297)
        k.box(cream, c.x, 2.516, z + q * (d / 2 - margin), w - 0.295, 0.051, 0.042)
        k.box(brass, c.x + q * (w / 2 - margin), 0.006, z, 0.011, 0.01, d - 0.309)
        k.box(brass, c.x, 0.006, z + q * (d / 2 - margin), w - 0.312, 0.01, 0.011)
      }
  }
  const b = new Craft()
  for (const [r, y] of [
    [0.442, 2.517],
    [0.317, 2.481],
    [0.241, 2.446],
  ])
    b.tube('36', 0, y, 0, r, 0.042, 1.101, 42)
  b.tube(brass, 0, 2.388, 0, 0.104, 0.141, 0.892)
  b.ball(powered ? light : cream, 0, 2.239, 0, 0.225, 0.138, 0.225)
  b.ring(brass, 0, 2.266, 0, 0.221, 0.014, half)
  for (let i = 0; i < 8; i++) {
    const u = Math.cos((i * pi) / 4),
      v = Math.sin((i * pi) / 4)
    b.rod(brass, [u * 0.141, 2.445, v * 0.141], [u * 0.226, 2.267, v * 0.226], 0.009)
    b.ball(brass, u * 0.226, 2.267, v * 0.226, 0.018)
  }
  b.ball(brass, 0, 2.108, 0, 0.047, 0.041, 0.047)
  if (core) k.merge(b, c.x, 1.15, z, 0, 0.548)
  else k.merge(b, c.x, 0, z)
}
export function cInterior(k: Craft, s: number, off: Set<string>, taps: Set<string>, f?: Floor) {
  const rooms = cRooms(s)
  for (const c of rooms) {
    const on = !off.has(c.key)
    ceiling(k, c, on)
    if (c.number) {
      for (const q of sides) {
        const edge = c.x + (q * c.w) / 2
        for (const [x, z, u, v] of cWalls) {
          if (x === u && Math.abs(x - edge) < 0.001)
            panelling(k, c, v - z, x - q * 0.043, (s * (z + v)) / 2, -q * half)
        }
        const w = c.w / 2 - 0.595
        panelling(k, c, w, c.x + q * (0.595 + w / 2), s * (entryC + 0.072), s > 0 ? 0 : pi)
        k.box('31', c.x + q * 0.591, 1.063, s * (entryC + 0.101), 0.097, 2.129, 0.133)
      }
      k.box('31', c.x, 2.308, s * (entryC + 0.085), 1.225, 0.475, 0.095)
      k.box(brass, c.x, 2.101, s * (entryC + 0.137), 1.341, 0.043, 0.04)
      seaWall(k, c)
    } else if (c.area === 'bath') seaWall(k, c)
    cFurniture(k, c, on, taps.has(c.key), f)
  }
  for (const [x, z, u, v] of cWalls) {
    if (x < aftCore || u > foreCore || (z === entryC && v === entryC)) continue
    if (z === outerC) continue
    k.box(
      z >= bathLine ? '36' : '3',
      (x + u) / 2,
      1.273,
      (s * (z + v)) / 2,
      u - x || 0.099,
      2.546,
      v - z || 0.099,
    )
    for (const y of [0.093, 0.79, 2.424])
      k.box(
        y === 0.79 ? brass : '0',
        (x + u) / 2,
        y,
        (s * (z + v)) / 2,
        u - x || 0.138,
        y === 0.79 ? 0.032 : 0.084,
        v - z || 0.138,
      )
  }
  k.box('36', (wcC + foreCore) / 2, 1.27, s * outerC, foreCore - wcC, 2.54, 0.11)
  k.box('3/3/1', 13.29, 1.27, s * (entryC + 0.058), foreCore - aftCore, 2.54, 0.046)
  for (const x of [aftCore, foreCore, frontCore]) arch(k, x, s * crossC, 1.036, half)
  for (const x of [aftCore, foreCore]) arch(k, x, s * linenC, 0.892, half)
  arch(k, bathDoor, s * bathLine, 0.968)
  arch(k, wcC, s * 11.673, 0.892, half)
}
export function cDoors(root: T.Group, s: number) {
  const doors: {
    node: T.Group
    x: number
    z: number
    rest: number
    swing: number
    u: number
    wide: number
  }[] = []
  function add(x: number, z: number, w: number, turned: boolean, sign: number) {
    const hinge = z === linenC ? -1 : 1
    const node = group(root, x - (turned ? 0 : w / 2), 0, s * (z - (turned ? (hinge * w) / 2 : 0)))
    const a = new Craft()
    a.box('31', w / 2, 1.02, 0, w, 2.041, 0.048)
    for (const q of sides) {
      for (const y of [0.528, 1.517]) a.box('2', w / 2, y, q * 0.027, w - 0.104, 0.871, 0.026)
    }
    handle(a, w - 0.085)
    a.bake(node)
    doors.push({
      node,
      x,
      z,
      rest: turned ? -half * s * hinge : 0,
      swing: sign * half * s * hinge,
      u: 0,
      wide: w,
    })
  }
  add(aftCore, linenC, 0.828, true, 1)
  add(foreCore, linenC, 0.828, true, -1)
  add(bathDoor, bathLine, 0.904, false, -1)
  add(wcC, 11.673, 0.823, true, 1)
  let first = true
  return (p: Walker, dt: number) => {
    for (const [i, d] of doors.entries()) {
      const id = 'c-suite/' + s + '/' + i
      const visible =
        Math.abs(p.x - d.x) < (d.rest ? 1.619 : 0.727) && Math.abs(p.z * s - d.z) < (d.rest ? 0.697 : 1.462)
      const target = visible && doorkeeper.may(id) ? 1 : 0
      if (!visible) doorkeeper.forget(id)
      d.u = first ? target : d.u + clamp(target - d.u, -dt * 3.414, dt * 5.181)
      d.node.rotation.y = d.rest + d.swing * d.u
      doorkeeper.report({ id, x: d.x, z: s * d.z, yaw: d.rest ? half : 0, half: d.wide / 2 }, d.u)
    }
    first = false
    return 0
  }
}
