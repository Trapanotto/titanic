import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cream, dark, half, pi, sides, type Craft } from './craft.ts'
import type { Room } from './manifest.ts'

// Passengers left their boots outside the door to be blacked overnight. The
// steward puts down the early tea on a tray. Each kind is one shape, so that
// a whole deck of them costs only a few draws, and none casts a shadow.
function whole(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts)!
  g.userData.fitting = true
  return g
}
function boot() {
  return [
    new T.CylinderGeometry(0.043, 0.038, 0.17, 10).translate(0, 0.165, -0.055),
    new T.SphereGeometry(1, 10, 5, 0, 2 * pi, 0, half).scale(0.043, 0.075, 0.125).translate(0, 0.018, 0.018),
    new T.SphereGeometry(1, 8, 6).scale(0.038, 0.06, 0.06).translate(0, 0.078, -0.042),
    new T.CylinderGeometry(1, 1, 0.014, 12).scale(0.046, 1, 0.13).translate(0, 0.015, 0.018),
    new T.CylinderGeometry(0.036, 0.034, 0.03, 8).translate(0, 0.015, -0.068),
  ]
}
const pair = () =>
  whole(sides.flatMap((s) => boot().map((g) => g.rotateY(pi + s * 0.09).translate(s * 0.058, 0.004, 0))))
const tray = () =>
  whole([
    new T.BoxGeometry(0.37, 0.012, 0.22).translate(0, 0.019, 0),
    ...sides.flatMap((s) => [
      new T.BoxGeometry(0.009, 0.026, 0.22).translate(s * 0.187, 0.029, 0),
      new T.BoxGeometry(0.37, 0.02, 0.008).translate(0, 0.027, s * 0.112),
    ]),
  ])
// Teapot, cup and saucer, folded napkin.
const china = () =>
  whole([
    new T.SphereGeometry(1, 14, 9).scale(0.067, 0.055, 0.067).translate(-0.085, 0.077, 0),
    new T.SphereGeometry(0.011, 6, 5).translate(-0.085, 0.136, 0),
    new T.CylinderGeometry(0.008, 0.011, 0.058, 7).rotateZ(-0.82).translate(-0.008, 0.095, 0),
    new T.TorusGeometry(0.028, 0.006, 5, 12).translate(-0.157, 0.081, 0),
    new T.CylinderGeometry(0.066, 0.052, 0.008, 16).translate(0.095, 0.029, -0.03),
    new T.CylinderGeometry(0.038, 0.027, 0.05, 14).translate(0.095, 0.056, -0.03),
    new T.BoxGeometry(0.12, 0.009, 0.06).rotateY(0.1).translate(0.09, 0.03, 0.062),
  ])
// Fire bucket, seen from above with its rim and sand.
const bucket = () =>
  whole([
    new T.CylinderGeometry(0.125, 0.088, 0.25, 18, 1).translate(0, 0.128, 0),
    new T.TorusGeometry(0.125, 0.008, 6, 20).rotateX(half).translate(0, 0.253, 0),
    new T.TorusGeometry(0.122, 0.005, 5, 14, pi).rotateX(-0.95).translate(0, 0.25, 0),
  ])
const sand = () =>
  whole([new T.SphereGeometry(0.115, 14, 4, 0, 2 * pi, 0, half).scale(1, 0.2, 1).translate(0, 0.25, 0)])
// Laundry basket with the sheets of a cabin.
const basket = () =>
  whole([
    ...[0.045, 0.09, 0.135, 0.18, 0.225].map((y) =>
      new T.TorusGeometry(1, 0.075, 6, 22)
        .rotateX(half)
        .scale(0.2 + y * 0.16, 0.33, 0.13 + y * 0.12)
        .translate(0, y, 0),
    ),
    new T.CylinderGeometry(0.21, 0.18, 0.22, 20).scale(1, 1, 0.66).translate(0, 0.115, 0),
  ])
const linen = () =>
  whole([
    new T.SphereGeometry(1, 14, 8).scale(0.13, 0.08, 0.1).rotateZ(0.2).translate(-0.07, 0.25, 0.005),
    new T.SphereGeometry(1, 14, 8).scale(0.11, 0.07, 0.11).rotateZ(-0.3).translate(0.08, 0.24, -0.01),
    new T.SphereGeometry(1, 12, 6).scale(0.05, 0.11, 0.035).rotateZ(0.5).translate(0.2, 0.2, 0.05),
  ])
let shapes:
  Record<'boots' | 'tray' | 'china' | 'bucket' | 'sand' | 'basket' | 'linen', T.BufferGeometry> | undefined

// Local +Z faces the passage. Everything stays within the strip along the
// wall that nobody can walk through anyway.
export function doorstep(k: Craft, c: Room) {
  if (!c.number || c.kind === 'gate' || c.area) return
  const n = Math.floor(c.number / 2) + c.deck
  const x = c.w / 2 - 0.33
  if (x < 0.83) return
  shapes ??= {
    boots: pair(),
    tray: tray(),
    china: china(),
    bucket: bucket(),
    sand: sand(),
    basket: basket(),
    linen: linen(),
  }
  if (n % 3 === 0) k.put(shapes.boots, dark, [x, 0, 0.262], [1, 1, 1], [0, (n % 2) * 0.12, 0])
  else if (n % 3 === 1 && c.deck < 5) {
    k.put(shapes.tray, '1', [0.06 - x, 0, 0.285])
    k.put(shapes.china, cream, [0.06 - x, 0, 0.285])
  } else if (n % 12 === 2) {
    k.put(shapes.bucket, 0x9c1f18, [x, 0, 0.24], [1, 1, 1], [0, n, 0])
    k.put(shapes.sand, 0xa98e62, [x, 0, 0.24])
  } else if (n % 12 === 8) {
    k.put(shapes.basket, 0x9a7444, [x - 0.06, 0, 0.27])
    k.put(shapes.linen, cream, [x - 0.06, 0, 0.27])
  }
}
