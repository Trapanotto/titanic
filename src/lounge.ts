import * as T from 'three'
import { loungeFire } from './loungeFire.ts'
import { Craft,
  finish, brass, cream, dayglass, half, light, lit, pi, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import { company } from './company.ts'
import type { Floor } from './walk.ts'
import { palm } from './botany.ts'
import { border } from './joinery.ts'
import { conversation } from './loungeChairs.ts'
import {
  applique,
  chimneypiece,
  crest,
  crown,
  dado,
  electrolier,
  gold,
  lookingGlass,
  moulding,
  oak,
  panelling,
  rim,
  shelves,
  walnut,
  weave,
} from './loungeDecor.ts'

const outer = 8.637,
  span = 6.081,
  shaft = 3.094,
  start = 2.543,
  axis = 4.28
function panel(k: Craft, x: number, z: number, yaw: number, w: number, n = 1, sconce = false) {
  const a = new Craft()
  panelling(a, w, n)
  if (sconce) applique(a, 0, 2.01, 0.079)
  k.merge(a, x, 0, z, yaw)
}

function windowBay(k: Craft, w: number) {
  // Narrow side lights, wide twin centre lights. An open fanlight is framed
  // by a curved oak spandrel, radial leadwork and an applied central shell.
  k.box(oak(), 0, 0.432, -0.04, w, 0.864, 0.08)
  k.box(oak(), 0, 3.538, -0.04, w, 0.394, 0.08)
  dado(k, w)
  crown(k, w, 2.756, 0.613, -0.062)
  k.box('5', 0, 2.907, -0.08, w, 0.299, 0.012)
  for (const s of sides) {
    k.box('1', s * (w / 2 - 0.052), 2.11, 0, 0.108, 2.527, 0.175)
    k.box(rim, s * (w / 2 - 0.074), 2.11, 0.087, 0.012, 2.452, 0.021)
    k.box('2', s * (w / 2 - 0.037), 2.11, 0.089, 0.049, 2.42, 0.011)
    k.rod(brass, [0, 2.742, 0.043], [s * w * 0.284, 3.072, 0.043], 0.011)
    k.rod(brass, [0, 2.742, 0.043], [s * w * 0.416, 2.936, 0.043], 0.008)
    k.rod(brass, [0, 2.742, 0.043], [s * w * 0.142, 3.111, 0.043], 0.008)
    for (let i = 0; i < 4; i++) {
      const a = s * (w / 2 - 0.083 - i * 0.031)
      // Pinched damask drapes with gathered fabric below the tieback.
      k.rod('26', [a, 3.193, 0.117], [a + s * 0.026, 1.796, 0.101], 0.036)
      k.rod('26', [a + s * 0.026, 1.796, 0.101], [a - s * 0.026, 0.881, 0.143], 0.038)
    }
    k.rod(gold, [s * (w / 2 + 0.023), 1.751, 0.147], [s * (w / 2 - 0.158), 1.836, 0.16], 0.016)
    k.rod(gold, [s * (w / 2 - 0.158), 1.836, 0.16], [s * (w / 2 - 0.173), 1.572, 0.183], 0.004)
    k.tube(gold, s * (w / 2 - 0.173), 1.571, 0.183, 0.026, 0.093, 0.36, 9)
  }
  for (const y of [0.869, 1.448, 2.082, 2.736])
    k.box(y === 2.736 ? walnut : moulding, 0, y, 0.014, w, y === 2.736 ? 0.069 : 0.028, 0.057)
  for (let j = -1; j <= 1; j++) k.box(moulding, j * w * 0.224, 1.824, 0.015, 0.027, 1.863, 0.064)
  k.box(rim, 0, 2.757, 0.05, w, 0.011, 0.012)
  k.box(oak(), 0, 0.862, 0.061, w, 0.06, 0.289)
  k.box(cream, 0, 0.897, 0.069, w, 0.011, 0.274)
  border(k, 0, 0.46, 0.019, w - 0.252, 0.394, moulding, 0.036)
  border(k, 0, 0.46, 0.02, w - 0.324, 0.321, rim, 0.012)
}
function lights(k: Craft, f: Floor, x: number, z: number, X: number, Z: number, split: number, s: number) {
  const dx = X - x,
    dz = Z - z,
    w = Math.hypot(dx, dz),
    p = new Craft()
  for (let j = 0; j < split; j++) {
    const bay = new Craft()
    windowBay(bay, w / split)
    p.merge(bay, ((j + 0.5) / split - 0.5) * w)
  }
  // Increasing z along the positive-x outer wall requires normal -x.
  k.merge(p, (X + x) / 2, 0, (Z + z) / 2, -Math.atan2(dz, dx) + (s === 1 ? 0 : pi))
  const n = Math.abs(dx) < 0.001 ? 1 : 5
  for (let j = 0; j < n; j++) {
    const a = Math.abs(x + ((j + 0.5) / n) * dx) - 0.075
    f.add((s * (9.91 + a)) / 2, z + ((j + 0.5) / n) * dz, 9.91 - a, dz / n)
  }
}
function exterior(k: Craft, s: number, L: number) {
  k.box('10/3/9', s * 11.173, -0.099, 0, 4.951, 0.158, 2 * L)
  k.box(cream, s * 11.639, 3.461, 0, 4.088, 0.146, 2 * L)
  k.box(dayglass, s * 13.721, 1.652, 0, 0.013, 11, 2 * L)
  for (const d of sides) k.box(dayglass, s * 11.171, 1.652, d * L, 5.158, 11, 0.012)
  const edge = s * 13.192
  for (let j = -6; j <= 6; j++) {
    k.tube(cream, edge, 0.556, j * 1.46, 0.022, 1.127, 1, 9)
    if (j % 2 === 0) {
      k.tube(cream, edge, 1.649, j * 1.46, 0.071, 3.348, 1, 12)
      k.rod(cream, [edge, 2.534, j * 1.46], [s * 12.397, 3.311, j * 1.46], 0.054)
      k.box(cream, s * 11.958, 3.153, j * 1.46, 2.71, 0.179, 0.103)
    }
  }
  for (let j = 1; j < 6; j++) k.rod(cream, [edge, 0.195 * j, -L], [edge, 0.195 * j, L], 0.017)
  k.box('20', edge, 1.125, 0, 0.134, 0.076, 2 * L)
  k.box(cream, edge, 0.109, 0, 0.107, 0.222, 2 * L)
}
function fluted(k: Craft, x: number, z: number, H: number) {
  k.shade(x, z, 1.066)
  k.box(walnut, x, H / 2, z, 0.229, H, 0.229)
  for (const s of sides)
    for (let i = -2; i <= 2; i++) {
      const y = s * 0.115
      k.rod(moulding, [x + i * 0.042, 0.392, z + y], [x + i * 0.042, 3.187, z + y], 0.014)
      k.rod(moulding, [x + y, 0.392, z + i * 0.042], [x + y, 3.187, z + i * 0.042], 0.014)
    }
  for (const [y, d, w, mat] of [
    [0.117, 0.229, 0.312, walnut],
    [0.251, 0.071, 0.328, moulding],
    [0.294, 0.024, 0.294, rim],
    [0.342, 0.062, 0.265, moulding],
    [0.394, 0.019, 0.272, gold],
    [3.191, 0.023, 0.284, rim],
    [3.24, 0.051, 0.269, moulding],
    [3.327, 0.119, 0.316, '2'],
    [3.406, 0.052, 0.354, gold],
    [3.486, 0.112, 0.391, moulding],
    [3.583, 0.111, 0.421, walnut],
  ] as const)
    k.box(mat, x, y, z, w, d, w)
}
function alcoves(k: Craft, f: Floor, p: Place, s: number) {
  const L = p.length / 2,
    X = outer * s
  for (const z of [-span / 2, span / 2]) {
    const R = s * (p.width / 2 - 0.063)
    for (const d of sides) k.box(walnut, R, 1.866, z + 1.726 * d, 0.139, 3.732, 0.139)
    lights(k, f, X, z - span / 2, R, z - 1.726, 1, s)
    lights(k, f, R, z - 1.726, R, z + 1.726, 2, s)
    lights(k, f, R, z + 1.726, X, z + span / 2, 1, s)
  }
  lights(k, f, X, -L, X, -span, 2, s)
  lights(k, f, X, span, X, L, 2, s)
  for (const z of [-span, 0, span]) {
    const inner = 5.892,
      w = outer - inner,
      x = s * (inner + w / 2)
    for (const d of sides) {
      if (z === 0 && d === 1) {
        const a = new Craft()
        panelling(a, w, 1, false)
        lookingGlass(a, 1.527, 0.966)
        for (const sign of sides) applique(a, sign * 1.078, 2.041, 0.041)
        k.merge(a, x, 0, z + 0.092)
      } else panel(k, x, z + d * 0.092, d > 0 ? 0 : pi, w, 3, true)
    }
    f.add(x, z, w, 0.253)
    fluted(k, inner * s, z, p.height)
  }
  exterior(k, s, L)
}
function entrance(k: Craft, f: Floor, s: number, L: number) {
  const center = axis * s
  for (const d of sides) fluted(k, s * outer, d * (L - 0.11), 3.734)
  panel(k, (s * (axis - 0.56 + shaft)) / 2, L, pi, axis - 0.56 - shaft)
  panel(k, (s * (axis + 0.56 + outer)) / 2, L, pi, outer - axis - 0.56, 3, true)
  k.box(oak(), center, 2.917, L + 0.042, 1.12, 1.634, 0.084)
  for (const d of sides) {
    k.box(walnut, center + d * 0.618, 1.206, L - 0.061, 0.116, 2.412, 0.152)
    k.box(rim, center + d * 0.592, 1.162, L - 0.14, 0.024, 2.322, 0.032)
    k.box(gold, center + d * 0.569, 1.051, L - 0.123, 0.017, 2.102, 0.016)
    for (const y of [0.076, 0.199, 2.105, 2.268])
      k.box(moulding, center + d * 0.644, y, L - 0.108, 0.152, 0.083, 0.132)
  }
  k.box(walnut, center, 2.163, L - 0.073, 1.397, 0.126, 0.152)
  k.box(gold, center, 2.119, L - 0.156, 1.407, 0.017, 0.018)
  const a = new Craft()
  a.box('2', 0, 2.863, 0.015, 1.142, 0.821, 0.083)
  border(a, 0, 2.865, 0.081, 1.137, 0.827, moulding, 0.048)
  crest(a, 0, 2.394, 0.134, 1.521)
  applique(a, 0, 2.74, 0.107)
  k.merge(a, center, 0, L, pi)
  if (s === 1)
    for (const d of sides) k.box(moulding, axis + d * 1.017, 1.867, -L + 0.049, 0.074, 3.734, 0.192)
  if (s < 0) panel(k, center, -L + 0.093, 0, 1.96, 2)
  panel(k, s * 2.453, -L + 0.093, 0, 1.694, 1, true)
  panel(k, (s * (5.26 + outer)) / 2, -L + 0.093, 0, outer - 5.26, 3, true)
  panel(k, s * shaft, (start + L) / 2, s * half, L - start, 4, true)
  f.add((s * (shaft + axis - 0.56)) / 2, L - 0.024, axis - 0.56 - shaft, 0.131)
  f.add((s * (outer + axis + 0.56)) / 2, L - 0.024, outer - axis - 0.56, 0.131)
}
function library(k: Craft, f: Floor, L: number) {
  const point = (v: number) => start + 1.283 * (1 - v * v)
  const n = 9
  for (let j = 0; j < n; j++) {
    const a = (2 * j) / n - 1,
      b = (2 * (j + 1)) / n - 1,
      z = point(a),
      Z = point(b),
      dx = shaft * (b - a),
      x = ((a + b) * shaft) / 2
    const shelf = new Craft()
    shelves(shelf, Math.hypot(dx, Z - z), 488 + j)
    k.merge(shelf, x, 0, (z + Z) / 2, pi - Math.atan2(Z - z, dx))
    const edge = Math.min(z, Z) - 0.186
    f.add(x, (L + edge) / 2, dx + 0.018, L - edge)
  }
  for (const s of sides) fluted(k, s * shaft, start, 3.734)
}
const ovolo = new T.TorusGeometry(1, 0.012, 8, 92)
const floret = new T.SphereGeometry(1, 11, 6)
function plasterMotif(k: Craft) {
  const a = new Craft()
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const x = s * (0.075 + j * 0.027),
        z = 1.305 + j * 0.081
      a.put(floret, 0xe7c89b, [x, 3.543, z], [0.044, 0.029, 0.16], [0, s * (0.194 - 0.127 * j), 0])
      a.put(floret, cream, [x, 3.528, z], [0.028, 0.023, 0.151], [0, s * (0.194 - 0.127 * j), 0])
    }
  }
  a.put(floret, rim, [0, 3.547, 1.314], [0.022, 0.017, 0.483])
  a.put(floret, gold, [0, 3.536, 1.794], [0.029, 0.021, 0.047])
  for (let j = 0; j < 18; j++) k.merge(a, 0, 0, 0, (j * pi) / 9)
}
const ivory = 0xfff6e2
let white: T.MeshStandardMaterial | undefined
function relief() {
  return (white ??= Object.assign((finish('14') as T.MeshStandardMaterial).clone(), {
    color: new T.Color(1.5, 1.45, 1.35),
  }))
}
function plaster(k: Craft, root: T.Group, p: Place) {
  const plasterPlane = new T.Matrix4().makeRotationX(half)
  const H = p.height,
    L = p.length / 2
  k.box(0xffefd0, 0, H + 0.031, 0, p.width, 0.062, p.length)
  for (const s of sides) {
    for (const z of [-6.377, -0.165]) fluted(k, s * shaft, z, H)
    for (const [d, h, y, mat] of [
      // The ceiling was white with gilt ornament, beams and all.
      [0.276, 0.224, 0.11, ivory],
      [0.319, 0.059, 0.146, ivory],
      [0.348, 0.018, 0.098, gold],
      [0.354, 0.012, 0.051, rim],
    ] as const) {
      k.box(mat, s * shaft, H - y, (start - L) / 2, d, h, start + L)
      k.box(mat, s * 5.89, H - y, 0, d, h, 2 * L)
    }
    const a = new Craft()
    for (const [x, w] of [
      [4.483, 2.063],
      [7.49, 2.248],
    ]) {
      for (const z of [-7.597, -3.043, 3.043, 7.597]) {
        const depth = Math.abs(z) < 4 ? 5.36 : 2.24
        a.box(ivory, x, z, 0.009, w, depth, 0.017)
        border(a, x, z, 0.031, w, depth, gold, 0.036)
        border(a, x, z, 0.038, w - 0.114, depth - 0.114, cream, 0.034)
      }
    }
    for (const b of a.bins.values()) for (const t of b.transforms) t.premultiply(plasterPlane)
    k.merge(a, 0, H, 0, s === 1 ? 0 : pi)
    for (const z of [-3.16, 3.16]) lit(root, s * 7.577, 2.684, z, 8.227, 8.61, 0xffefdf)
    lit(root, s * 4.768, 2.644, 7.041, 4.828, 8.31, 0xffd594)
  }
  for (const z of [-6.377, -0.165, start]) {
    for (const [h, y, d, mat] of [
      [0.19, 0.109, 0.208, ivory],
      [0.076, 0.123, 0.276, ivory],
      [0.026, 0.067, 0.306, gold],
    ] as const)
      k.box(mat, 0, H - y, z, 11.72, h, d)
  }
  k.box(relief(), 0, H - 0.007, -3.27, 5.805, 0.014, 5.762)
  k.box(ivory, 0, H - 0.011, -7.689, 5.782, 0.019, 2.21)
  k.box(ivory, 0, H - 0.011, 1.152, 5.782, 0.019, 2.182)
  const ceiling = new Craft()
  for (const [r, y, h, mat] of [
    [2.693, 3.705, 0.041, gold],
    [2.627, 3.678, 0.063, cream],
    [2.498, 3.652, 0.066, gold],
    [2.441, 3.622, 0.043, 0xffe8c7],
    [2.394, 3.596, 0.038, rim],
    [2.363, 3.586, 0.028, 0xffedcb],
    [1.934, 3.567, 0.021, 0xfff4e2],
  ] as const)
    ceiling.tube(mat, 0, y, 0, r, h, 1, 88)
  for (const r of [0.714, 0.736, 1.917, 2.247, 2.262])
    ceiling.put(ovolo, gold, [0, 3.554, 0], [r, r, 0.961], [half, 0, 0])
  for (let j = 0; j < 24; j++) {
    const a = (j * pi) / 12
    const leaf = new Craft()
    crest(leaf, 0, 0, 0, 1.316)
    for (const bin of leaf.bins.values()) for (const tr of bin.transforms) tr.premultiply(plasterPlane)
    ceiling.merge(leaf, 2.064 * Math.sin(a), 3.565, 2.064 * Math.cos(a), a)
  }
  plasterMotif(ceiling)
  electrolier(ceiling)
  k.merge(ceiling, 0, 0, -3.268)
  for (const s of sides)
    for (const z of [-3.034, 3.062, 7.422, -7.51]) {
      const x = 4.486 * s
      k.tube(brass, x, 3.577, z, 0.192, 0.214, 0.763, 24)
      k.ring(gold, x, 3.459, z, 0.174, 0.024, half)
      k.ball(light, x, 3.451, z, 0.153, 0.106, 0.153)
    }
  lit(root, 0, 2.511, -3.26, 8.817, 9.417, 0xffdcaa)
  lit(root, 0, 2.718, -6.858, 5.216, 6.04, 0xffd5a6)
  lit(root, 0, 2.633, 1.546, 6.254, 7.481, 0xffd39f)
}
export function lounge(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const L = p.length / 2
  Object.assign(f.spawn, { x: 0, z: 1.947, yaw: 0, pitch: 0.1 })
  k.box(weave(0), 0, -0.057, 0, p.width, 0.114, p.length)
  plaster(k, root, p)
  library(k, f, L)
  const hearth = new Craft()
  chimneypiece(hearth)
  k.merge(hearth, 0, 0, -L + 0.093)
  loungeFire(root, -L + 0.093)
  f.add(0, -L + 0.432, 2.42, 0.886)
  for (const s of sides) {
    entrance(k, f, s, L)
    alcoves(k, f, p, s)
    for (const z of [-6.377, -0.165]) f.add(s * shaft, z, 0.321, 0.321)
    palm(k, s * 5.447, 6.099, 0.78)
    f.add(s * 5.447, 6.099, 0.612, 0.612)
  }
  const mirrors = new Craft()
  mirrors.panes.push(...k.panes.splice(0))
  mirrors.bake(root)
  for (const pane of root.children)
    if (pane.userData.lookingGlass && Math.abs(pane.position.x) > 6) {
      const side = Math.sign(pane.position.x)
      pane.userData.occluded = (eye: T.Vector3) => {
        const a = root.worldToLocal(eye.clone())
        return (a.x * side < shaft && a.z > start + 0.328) || (a.z > span && a.x * side > 5.973)
      }
    }
  conversation(k, f)
  const who = company(root, ticks, undefined, f)
  who(-1.861, 2.462, 'guest', 2.263, 0, 0, 'cane')
  who(-1.12, 1.782, 'lady', -0.872, 0, 0, 'bag')
  who(-4.381, 0.037, 'steward', 0, 6.52, 0, 'tray')
  who(4.63, 0.44, 'steward', 0, 5.411, 0, 'cloth')
  who(-0.57, -5.773, 'lady', 1.29)
  who(0.514, -5.576, 'guest', -1.789)
}
