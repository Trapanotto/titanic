import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, cream, dark, half, pi, sides } from './craft.ts'
import type { Room } from './manifest.ts'
import { notice } from './thirdWalls.ts'

// What breaks up long runs of painted plate: butt straps with their rivets,
// ventilation louvres, pipes, hose boxes, and the dirt above the skirting.
function whole(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!
  for (const p of parts) p.dispose()
  g.userData.fitting = true
  return g
}
const slab = (w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  new T.BoxGeometry(w, h, d).translate(x, y, z)
// Standing on the floor, against a wall that faces +Z. One strap is one shape.
const strap = whole([
  slab(0.13, 2.16, 0.012, 0, 1.27, 0.006),
  ...Array.from({ length: 13 }, (_, i) => i).flatMap((i) =>
    sides.map((s) =>
      new T.SphereGeometry(0.0135, 5, 2, 0, 2 * pi, 0, half)
        .rotateX(half)
        .translate(s * 0.042, 0.25 + i * 0.165, 0.011),
    ),
  ),
])
const louvre = whole([
  ...sides.flatMap((s) => [
    slab(0.72, 0.045, 0.05, 0, s * 0.24, 0.025),
    slab(0.045, 0.52, 0.05, s * 0.34, 0, 0.025),
  ]),
  ...Array.from({ length: 8 }, (_, i) =>
    new T.BoxGeometry(0.65, 0.008, 0.055).rotateX(0.7).translate(0, -0.19 + i * 0.054, 0.026),
  ),
])
const grime = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
// Dark at the foot, uneven, gone at knee height.
const stain = (() => {
  const g = new T.PlaneGeometry(1, 1, 24, 4),
    p = g.attributes.position,
    color = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2 * pi,
      t = 0.5 - p.getY(i)
    const edge = 0.75 + 0.25 * Math.sin(3 * x + 1) * Math.cos(5 * x)
    color.set([0.11, 0.085, 0.06, 0.5 * t ** (1.4 + edge) * edge], i * 4)
  }
  g.setAttribute('color', new T.BufferAttribute(color, 4))
  return g
})()
export const butt = (k: Craft, x: number, y: number, z: number, yaw = 0, h = 1) =>
  k.put(strap, cream, [x, y, z], [1, h, 1], [0, yaw, 0])
export const soil = (k: Craft, x: number, y: number, z: number, w: number, h: number, yaw = 0) =>
  k.put(stain, grime, [x, y + h / 2, z], [w, h, 1], [0, yaw, 0])

export function steelWall(a: Craft, c: Room) {
  const z = 0.049,
    n = Math.abs(Math.round(c.x * 1.31 + c.z * 2.7) + c.deck * 5) % 7
  soil(a, 0, 0.17, z + 0.004, c.w, 0.62)
  const seams = c.w > 3.4 ? [-c.w / 4, c.w / 4] : c.w > 1.4 ? [c.w * (n % 2 ? 0.2 : -0.2)] : []
  for (const x of seams) butt(a, x, 0, z)
  if (c.w < 1.7) return
  const x = seams.length === 1 ? -seams[0] * 1.15 : 0
  if (n === 0 || n === 4) {
    a.box(0x2b2d2e, x, 1.72, z + 0.004, 0.66, 0.46, 0.006)
    a.put(louvre, cream, [x, 1.72, z])
  } else if (n === 1) notice(a, c.deck, x, 1.66, z, 0, 0x4a2118)
  else if (n === 2 || n === 5) {
    // Two risers, one of them with a stop valve.
    for (const [d, r] of [
      [-0.09, 0.034],
      [0.08, 0.024],
    ]) {
      a.rod(r > 0.03 ? cream : brass, [x + d, 0.17, z + 0.05], [x + d, 2.4, z + 0.05], r, 10)
      for (const y of [0.55, 1.32, 2.1]) a.box(dark, x + d, y, z + 0.035, r * 3.2, 0.035, 0.075)
    }
    a.ring(0x9c1f18, x - 0.09, 1.6, z + 0.13, 0.062, 0.009)
    a.rod(brass, [x - 0.09, 1.6, z + 0.04], [x - 0.09, 1.6, z + 0.135], 0.012, 8)
    a.box(0x9c1f18, x - 0.09, 1.6, z + 0.13, 0.12, 0.01, 0.01)
  } else if (n === 3) {
    // Hose behind a red frame.
    a.box(0x9c1f18, x, 1.55, z + 0.05, 0.58, 0.66, 0.1)
    a.box(cream, x, 1.55, z + 0.101, 0.49, 0.57, 0.006)
    for (const r of [0.2, 0.155, 0.11, 0.065]) a.ring(0xa98e62, x, 1.55, z + 0.108, r, 0.021)
    a.rod(brass, [x + 0.1, 1.4, z + 0.13], [x + 0.17, 1.62, z + 0.13], 0.016, 10)
  } else {
    // Cable to a junction box and a switch.
    a.rod(dark, [x, 1.5, z + 0.012], [x, 2.38, z + 0.012], 0.011, 6)
    a.box(dark, x, 1.78, z + 0.03, 0.2, 0.15, 0.06)
    a.tube(brass, x, 1.45, z + 0.02, 0.042, 0.04, 1, 14, 0, half)
  }
}
