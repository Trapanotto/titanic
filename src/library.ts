import * as T from 'three'
import { Craft, brass, cream, dayglass, half, light, lit, pi, rng, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { border } from './joinery.ts'
import {
  anthemion,
  column,
  darkwood,
  fabric,
  fillet,
  gilt,
  glint,
  maple,
  pearl,
  plaster,
  polished,
  sycamore,
  turned,
} from './libraryFinish.ts'
import { furniture } from './libraryFurniture.ts'

const depth = 0.802
function wainscot(k: Craft, w: number, H: number, windows = false) {
  k.box('1', 0, depth / 2, -0.034, w, depth, 0.068)
  if (!windows) k.box(sycamore(), 0, (H + depth) / 2, -0.034, w, H - depth, 0.068)
  for (const [y, d, h, m] of [
    [0.057, 0.053, 0.114, darkwood],
    [0.119, 0.061, 0.019, fillet],
    [0.741, 0.027, 0.048, polished],
    [0.777, 0.047, 0.023, gilt],
    [0.805, 0.087, 0.028, darkwood],
    [0.832, 0.108, 0.023, maple],
    [H - 0.16, 0.062, 0.086, sycamore()],
    [H - 0.119, 0.099, 0.018, gilt],
    [H - 0.08, 0.116, 0.041, plaster],
    [H - 0.035, 0.142, 0.064, maple],
  ] as const)
    k.box(m, 0, y, d / 2, w, h, d)
  const n = Math.max(1, Math.round(w / 1.16)),
    a = w / n
  for (let j = 0; j < n; j++) {
    const x = (j - (n - 1) / 2) * a
    border(k, x, 0.432, 0.018, a - 0.094, 0.51, fillet, 0.024)
    border(k, x, 0.432, 0.027, a - 0.125, 0.478, gilt, 0.009)
    if (windows) continue
    k.box(sycamore(), x, 1.676, 0.013, a - 0.177, 1.486, 0.031)
    border(k, x, 1.676, 0.035, a - 0.15, 1.517, maple, 0.041)
    border(k, x, 1.676, 0.057, a - 0.175, 1.493, plaster, 0.011)
    border(k, x, 1.676, 0.049, a - 0.249, 1.418, gilt, 0.006)
    for (const s of sides)
      for (const d of sides) {
        const X = x + s * (a / 2 - 0.169),
          Y = 1.676 + d * 0.66
        k.put(pearl, maple, [X, Y, 0.052], [0.027, 0.027, 0.011])
        k.put(pearl, gilt, [X, Y, 0.06], [0.01, 0.01, 0.007])
      }
    if (a > 0.851) anthemion(k, x, 2.278, 0.056, 1.402)
  }
}

const drapery = new T.PlaneGeometry(1, 1, 32, 14)
const folds = drapery.attributes.position
for (let i = 0; i < folds.count; i++) {
  const u = folds.getX(i) + 0.5,
    v = folds.getY(i) + 0.5
  const a = Math.pow(Math.abs(v - 0.393), 1.12)
  const w = 0.129 + 0.483 * a
  folds.setXYZ(
    i,
    0.719 - u * w,
    0.929 + v * 1.348 + 0.022 * Math.sin(u * 26) * (1 - v),
    0.044 * Math.sin(u * 25) + 0.055 * a,
  )
}
drapery.computeVertexNormals()
const silk = new T.MeshStandardMaterial({ color: 0x934638, side: T.DoubleSide, roughness: 0.39 })
const scallop = new T.Shape()
scallop.moveTo(-0.242, 0.114)
scallop.lineTo(0.242, 0.114)
scallop.lineTo(0.242, 0.032)
scallop.bezierCurveTo(0.142, -0.06, -0.142, -0.06, -0.242, 0.032)
scallop.closePath()
const swag = new T.ExtrudeGeometry(scallop, {
  depth: 0.024,
  bevelSize: 0.006,
  bevelThickness: 0.003,
  bevelSegments: 1,
})
function windows(k: Craft, w: number, H: number) {
  wainscot(k, w, H, true)
  for (const s of sides) {
    const c = 0.747 + (w / 2 - 0.747) / 2
    k.box(sycamore(), s * c, (H + depth) / 2, -0.036, w / 2 - 0.747, H - depth, 0.072)
    border(k, s * c, 1.681, 0.017, w / 2 - 0.961, 1.519, maple, 0.027)
    border(k, s * c, 1.681, 0.033, w / 2 - 1.012, 1.464, plaster, 0.014)
    k.box(cream, 0.744 * s, 1.594, 0.035, 0.097, 1.373, 0.093)
    k.box(maple, 0.773 * s, 1.658, 0.071, 0.021, 1.512, 0.041)
    k.box(cream, 0.376 * s, 1.594, -0.035, 0.022, 1.287, 0.041)
    for (let j = 0; j < 2; j++) k.box(cream, 0.38 * s, 1.378 + j * 0.416, -0.037, 0.732, 0.028, 0.044)
    const curtain = new Craft()
    curtain.put(drapery, silk, [0, 0, 0.047], [1, 1, 1])
    for (let j = 0; j < 2; j++)
      curtain.rod(glint, [0.536, 1.491 + j * 0.018, 0.123], [0.711, 1.431 + j * 0.018, 0.123], 0.007)
    curtain.rod(gilt, [0.541, 1.498, 0.131], [0.491, 1.282, 0.13], 0.005)
    curtain.tube(gilt, 0.489, 1.261, 0.13, 0.023, 0.082, 0.37, 9)
    k.merge(curtain, 0, 0, s > 0 ? 0 : 0.126, s > 0 ? 0 : pi)
    for (const y of [1.09, 1.53, 2.041]) {
      k.tube(glint, 0.023 * s, y, 0.057, 0.006, 0.047, 1, 9)
      k.box(gilt, 0.025 * s, y, 0.038, 0.032, 0.035, 0.009)
    }
  }
  k.box(sycamore(), 0, 0.871, -0.007, 1.528, 0.139, 0.111)
  k.box(sycamore(), 0, (H + 2.211) / 2, -0.027, 1.544, H - 2.211, 0.07)
  k.box(cream, 0, 0.936, 0.055, 1.587, 0.033, 0.227)
  k.box(plaster, 0, 2.326, 0.061, 1.694, 0.098, 0.121)
  border(k, 0, 1.61, 0.042, 1.662, 1.477, maple, 0.031)
  border(k, 0, 1.61, 0.062, 1.729, 1.54, plaster, 0.032)
  k.tube(cream, 0, 1.586, 0.026, 0.035, 1.306, 1, 13)
  for (let j = 0; j < 5; j++) k.tube(maple, 0, 1.058 + j * 0.269, 0.031, 0.038, 0.013, 1, 13)
  for (let j = -1; j <= 1; j++) k.put(swag, silk, [j * 0.481, 2.19, 0.143])
  for (let j = -16; j <= 16; j++) {
    k.put(pearl, plaster, [j * 0.049, 0.877, 0.075], [0.013, 0.02, 0.011])
    k.put(pearl, plaster, [j * 0.049, 2.325, 0.128], [0.014, 0.024, 0.011])
  }
  anthemion(k, 0, 2.396, 0.071, 1.381)
}
function promenade(k: Craft, W: number, L: number, H: number, s: number) {
  const outer = W + 3.27
  k.box('10/2/8', s * (W + 1.755), -0.061, 0, 3.85, 0.105, 2 * L + 4)
  k.box(cream, s * (W + 1.755), H - 0.171, 0, 3.85, 0.134, 2 * L + 4)
  k.box(dayglass, s * (outer + 0.46), 1.066, 0, 0.042, 11, 2 * L + 5)
  for (const d of sides) k.box(dayglass, s * (W + 1.866), 1.025, d * (L + 2.012), 3.836, 10, 0.051)
  // In the open sun, white paint would glow like neon tubes behind the panes.
  const shaded = 0x77746c
  k.box(shaded, outer * s, 0.457, 0, 0.161, 0.914, 2 * L + 4)
  for (const y of [0.936, 1.576, 2.229]) k.box(shaded, outer * s, y, 0, 0.159, 0.043, 2 * L + 4)
  k.box('20', s * (outer - 0.063), 0.945, 0, 0.201, 0.075, 2 * L + 4)
  for (let j = -7; j <= 7; j++) {
    k.box(shaded, outer * s, 1.669, j * 1.162, 0.134, 1.657, 0.068)
    if (j % 2 === 0) k.box(cream, s * (W + 1.719), H - 0.281, j * 1.162, 3.11, 0.121, 0.103)
  }
}
function entrance(k: Craft, H: number) {
  const w = 1.1
  k.box('20', 0, 1.02, -0.017, w, 2.04, 0.079)
  k.box(sycamore(), 0, (H + 2.04) / 2, -0.033, w, H - 2.04, 0.066)
  for (const s of sides) {
    k.box(darkwood, s * 0.581, 1.068, 0.024, 0.082, 2.141, 0.147)
    k.box(fillet, s * 0.574, 1.056, 0.107, 0.023, 2.111, 0.028)
    k.box(gilt, s * 0.599, 1.052, 0.101, 0.009, 2.103, 0.016)
    for (const y of [0.517, 1.529]) {
      if (s === 1) k.box(y < 1 ? '2' : '5', 0, y, 0.036, 0.889, 0.825, 0.021)
      k.box('0', s * 0.45, y, 0.049, 0.043, 0.871, 0.023)
      k.box('0', 0, y + s * 0.416, 0.049, 0.891, 0.044, 0.023)
      k.box(glint, s * 0.427, y, 0.062, 0.009, 0.815, 0.011)
    }
  }
  k.box(darkwood, 0, 2.093, 0.062, 1.257, 0.102, 0.153)
  k.box(fillet, 0, 2.139, 0.089, 1.347, 0.048, 0.127)
  k.box(gilt, 0, 2.177, 0.112, 1.308, 0.015, 0.071)
  k.box(glint, -0.427, 1.015, 0.046, 0.062, 0.207, 0.044)
  k.tube(glint, -0.427, 1.044, 0.099, 0.021, 0.089, 1, 13, 0, half)
  k.ball(glint, -0.427, 1.044, 0.152, 0.043, 0.042, 0.038)
  k.ring(darkwood, -0.427, 0.964, 0.068, 0.009, 0.005)
  for (const y of [0.257, 1.032, 1.833]) k.tube(glint, 0.531, y, 0.071, 0.011, 0.101, 1, 9)
  anthemion(k, 0, 2.269, 0.071, 2.113)
}
function frameMirror(k: Craft, x: number) {
  k.box(darkwood, x, 1.701, 0.081, 1.608, 1.477, 0.094)
  k.glass(x, 1.701, 0.143, 1.461, 1.333)
  border(k, x, 1.701, 0.154, 1.498, 1.361, glint, 0.042)
  border(k, x, 1.701, 0.139, 1.611, 1.477, fillet, 0.035)
  for (const d of sides)
    for (const s of sides) {
      k.put(pearl, gilt, [x + d * 0.761, 1.701 + s * 0.704, 0.167], [0.038, 0.036, 0.019])
    }
}
const colors = [0x492720, 0x2d4936, 0x6c2321, 0x263343, 0x53312d, 0x6c4a35, 0x172d24]
const glass = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.081,
  depthWrite: false,
  color: 0xb0cbbf,
  roughness: 0.24,
  metalness: 0.43,
})
const bookCrown = turned(
  [
    [0.036, 0],
    [0.041, 0.012],
    [0.02, 0.028],
    [0.016, 0.038],
    [0.034, 0.066],
    [0.017, 0.094],
    [0.008, 0.112],
  ],
  16,
)
function collection(k: Craft, H: number) {
  const r = rng(19128)
  k.box('1', 0, 1.177, 0.172, 4.442, 2.354, 0.27)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.614,
      z = 0.329 + 0.095 * Math.cos(i * 0.994)
    k.box(darkwood, x, 1.399, z - 0.119, 0.611, 1.917, 0.267)
    k.box('1', x, 0.319, z + 0.028, 0.615, 0.608, 0.506)
    border(k, x, 0.353, z + 0.297, 0.502, 0.412, fillet, 0.026)
    border(k, x, 0.353, z + 0.309, 0.476, 0.386, gilt, 0.008)
    k.put(pearl, glint, [x + 0.182, 0.459, z + 0.326], [0.019, 0.017, 0.02])
    for (let j = 0; j < 6; j++) {
      const y = 0.683 + j * 0.263
      k.box('1', x, y, z + 0.084, 0.596, 0.021, 0.259)
      k.box(fillet, x, y, z + 0.213, 0.589, 0.011, 0.012)
      let a = x - 0.251
      while (a < x + 0.204) {
        const b = Math.min(0.021 + r() * 0.037, x + 0.246 - a)
        const h = 0.142 + r() * 0.097
        const front = z + 0.183 + r() * 0.022
        const X = a + b / 2
        k.box(
          colors[Math.floor(colors.length * r())],
          X,
          y + 0.011 + h / 2,
          front - 0.072,
          b - 0.002,
          h,
          0.144,
        )
        for (const d of [0.105, 0.763, 0.891])
          k.box(gilt, X, y + 0.011 + h * d, front + 0.001, b - 0.003, 0.005, 0.003)
        if (r() > 0.331) {
          k.box(darkwood, X, y + 0.01 + h * 0.596, front + 0.001, b * 0.846, 0.04, 0.002)
          for (let t = 0; t < 3; t++)
            k.box(
              t === 1 ? gilt : maple,
              X,
              y + 0.003 + h * 0.596 + t * 0.007,
              front + 0.002,
              b * (t === 2 ? 0.43 : 0.687),
              0.002,
              0.002,
            )
        }
        a += b
      }
    }
    k.box(glass, x, 1.476, z + 0.241, 0.567, 1.547, 0.014)
    border(k, x, 1.462, z + 0.243, 0.552, 1.576, polished, 0.048)
    border(k, x, 1.462, z + 0.267, 0.521, 1.54, fillet, 0.013)
    for (let j = 0; j < 4; j++) k.box(fillet, x, 1.043 + j * 0.274, z + 0.259, 0.522, 0.014, 0.017)
    for (const d of sides) {
      k.box(darkwood, x + d * 0.292, 1.445, z + 0.177, 0.051, 1.707, 0.239)
      k.box(fillet, x + d * 0.267, 1.423, z + 0.284, 0.013, 1.602, 0.023)
      k.box(fillet, x + d * 0.111, 1.462, z + 0.257, 0.012, 1.529, 0.017)
    }
    k.tube(glint, x + 0.211, 1.404, z + 0.283, 0.016, 0.067, 1, 12, 0, half)
    k.ring(glint, x + 0.21, 1.378, z + 0.324, 0.024, 0.005)
    for (const [y, h, w, d, m] of [
      [0.052, 0.096, 0.633, 0.367, darkwood],
      [0.118, 0.029, 0.636, 0.365, fillet],
      [0.624, 0.087, 0.64, 0.318, darkwood],
      [0.672, 0.023, 0.659, 0.342, fillet],
      [2.286, 0.084, 0.653, 0.309, darkwood],
      [2.336, 0.024, 0.659, 0.332, gilt],
      [2.365, 0.039, 0.684, 0.356, polished],
    ] as const)
      k.box(m, x, y, z + d / 2 - 0.014, w, h, d)
    if (i % 2 === 0) k.put(bookCrown, polished, [x, 2.384, z + 0.127])
  }
  k.box('1', 0, 2.419, 0.547, 2.322, 0.179, 0.164)
  border(k, 0, 2.419, 0.646, 2.27, 0.136, fillet, 0.022)
  anthemion(k, 0, 2.402, 0.655, 1.241, gilt)
  for (const s of sides) {
    k.rod(polished, [0, H - 0.135, 0.615], [s * 1.216, 2.509, 0.615], 0.032, 13)
    k.rod(gilt, [0, H - 0.111, 0.615], [s * 1.216, 2.534, 0.615], 0.007)
  }
}
function trusses(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  const step = (2 * L) / 15
  k.box(plaster, 0, H + 0.042, 0, 2 * W, 0.084, 2 * L)
  for (let i = -7; i <= 7; i++) {
    const z = i * step
    k.box(0xe5d6bc, 0, H - 0.011, z, 2 * W, 0.022, step - 0.136)
    for (const s of sides) {
      k.box(cream, 0, H - 0.031, z + s * (step / 2 - 0.126), 2 * W, 0.057, 0.059)
      k.box(plaster, 0, H - 0.047, z + s * (step / 2 - 0.084), 2 * W, 0.079, 0.052)
    }
    if (i < 7) {
      k.box(plaster, 0, H - 0.081, z + step / 2, 2 * W, 0.153, 0.137)
      k.box(cream, 0, H - 0.145, z + step / 2, 2 * W, 0.029, 0.18)
      k.box(maple, 0, H - 0.151, z + step / 2, 2 * W, 0.027, 0.015)
    }
    if (i % 2 === 0) {
      for (const x of [-6.473, -2.137, 2.137, 6.473]) {
        k.tube(cream, x, H - 0.034, z, 0.093, 0.049)
        k.tube(maple, x, H - 0.063, z, 0.071, 0.023)
        k.tube(brass, x, H - 0.087, z, 0.039, 0.036)
        k.ball(light, x, H - 0.148, z, 0.058, 0.067, 0.058)
      }
    }
  }
  for (const x of [-3.36, 3.36]) {
    k.box(sycamore(), x, H - 0.127, 0, 0.219, 0.247, 2 * L)
    k.box(plaster, x, H - 0.209, 0, 0.244, 0.049, 2 * L)
    k.box(maple, x, H - 0.171, 0, 0.228, 0.01, 2 * L)
    for (const z of [-5.674, -1.902, 1.902, 5.674]) {
      column(k, x, z, H)
      f.add(x, z, 0.353, 0.353)
    }
  }
  for (const x of [-6.471, -2.136, 2.136, 6.471]) {
    for (const z of [-3.257, 3.257])
      lit(
        root,
        x,
        H - 0.316,
        z,
        Math.abs(x) > 3 ? 4.415 : 3.844,
        8.617,
        Math.abs(x) > 3 ? 0xfff1dc : 0xffdcaa,
      )
  }
  lit(root, 0, H - 0.464, -4.613, 3.647, 6.41, 0xffddb6)
}
export function library(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  Object.assign(f.spawn, { x: 0, z: L - 2.7, yaw: 0, pitch: -0.117 })
  k.box(fabric(), 0, -0.067, 0, 2 * W, 0.134, 2 * L)
  for (const s of sides) {
    const front = new Craft(),
      rear = new Craft()
    wainscot(front, W, H)
    wainscot(rear, W - 0.55, H)
    if (s === 1) frameMirror(rear, 2.477)
    if (s === -1) {
      rear.box(darkwood, 2.477, 1.733, 0.082, 1.771, 1.308, 0.083)
      rear.box('35', 2.477, 1.733, 0.133, 1.632, 1.183, 0.023)
      border(rear, 2.477, 1.733, 0.157, 1.636, 1.187, glint, 0.034)
    }
    k.merge(front, (s * W) / 2, 0, -L)
    k.merge(rear, (s * (W + 0.55)) / 2, 0, L, pi)
    promenade(k, W, L, H, s)
    for (let i = -3; i <= 3; i += 2) {
      const a = new Craft()
      windows(a, L / 2, H)
      k.merge(a, s * W, 0, (i * L) / 4, -s * half)
    }
  }
  const doors = new Craft()
  entrance(doors, H)
  k.merge(doors, 0, 0, L, pi)
  const books = new Craft()
  collection(books, H)
  k.merge(books, 0, 0, -L)
  f.add(0, -L + 0.364, 4.491, 0.729)
  trusses(k, f, root, W, L, H)
  furniture(k, f, root, ticks, p)
  const who = company(root, ticks, undefined, f)
  who(-4.218, 1.657, 'guest', -1.58)
  who(-5.306, 1.662, 'lady', 1.552)
  who(6.774, 0.065, 'steward', 0, 5.831)
}
