import * as T from 'three'
import { Craft, pi, half, sides, brass, lit } from './craft.ts'
import type { Floor } from './walk.ts'
import { enamel } from './yard.ts'
import {
  axis,
  green,
  cast,
  jacket,
  iron,
  bronze,
  graphite,
  copper,
  flange,
  lamp,
  six,
  stud,
  texturedPlate,
  wheel,
} from './engineMetals.ts'
import { throat } from './stokeholds.ts'

const vent = new T.MeshStandardMaterial({ color: 0xa5b8bc, roughness: 0.46, emissive: 0x384f5a })

function bulkheads(k: Craft, W: number, L: number, H: number) {
  const { x, r } = throat(1)
  const lo = x - r,
    hi = x + r
  k.box(jacket, 0, H / 2, -L - 0.041, W * 2, H, 0.084)
  // Keep this bulkhead entirely on the engine side of the connected room.
  for (const [l, u] of [
    [-W, lo],
    [hi, W],
  ])
    k.box(jacket, (l + u) / 2, H / 2, L - 0.031, u - l, H, 0.062)
  k.box(jacket, x, (H + 1.73) / 2, L - 0.031, 2 * r, H - 1.73, 0.062)
  const frame = new Craft()
  frame.box(iron, 0, 1.021, 0.082, 1.095, 2.042, 0.092)
  frame.box(green, 0, 1.022, 0.124, 0.954, 1.912, 0.074)
  for (const s of sides) {
    frame.box(cast, s * 0.616, 1.074, 0.076, 0.126, 2.144, 0.162)
    frame.box(iron, s * 0.432, 1.102, 0.163, 0.042, 1.777, 0.034)
    for (const h of [0.241, 1.067, 1.868]) {
      six(frame, s * 0.599, h, 0.183, 0.034, 'z')
      frame.tube(bronze, s * 0.513, h, 0.182, 0.031, 0.146)
    }
  }
  for (const h of [0.258, 1.305, 1.927]) frame.box(iron, 0, h, 0.163, 0.883, 0.041, 0.034)
  frame.box(cast, 0, 2.102, 0.076, 1.361, 0.126, 0.167)
  frame.box(enamel('ENGINE ROOM'), 0, 1.628, 0.171, 0.681, 0.147, 0.018)
  frame.rod(brass, [0.377, 1.015, 0.163], [0.377, 1.015, 0.214], 0.018)
  frame.rod(brass, [0.377, 1.015, 0.214], [0.228, 1.015, 0.214], 0.021)
  k.merge(frame, 0, 0, L, pi)
  for (const s of sides) {
    const X = x + s * (r + 0.084)
    k.box(iron, X, 0.932, L - 0.082, 0.158, 1.857, 0.141)
    k.box(green, X, 0.922, L - 0.169, 0.09, 1.842, 0.052)
    for (const h of [0.192, 0.434, 0.736, 1.105, 1.426, 1.719]) six(k, X, h, L - 0.192, 0.026, 'z', bronze)
  }
  k.box(iron, x, 1.831, L - 0.074, 1.172, 0.197, 0.134)
  k.box(brass, x, 1.764, L - 0.136, 0.862, 0.037, 0.037)
  k.box(enamel('BOILER ROOM No. 1'), x, 2.219, L - 0.114, 1.01, 0.213, 0.061)
  lamp(k, x, 2.683, L - 0.304, 0.762)
  k.rod(iron, [x, 2.819, L - 0.314], [x, 2.819, L - 0.061], 0.021)
  for (const s of sides) {
    const z = s * (L - 0.109)
    for (let i = -7; i <= 7; i++) {
      const u = (i * W) / 7.76
      const y0 = s > 0 && Math.abs(u) < 3.21 ? 2.943 : 0
      k.box(cast, u, (y0 + H) / 2, z, 0.084, H - y0, 0.162)
      k.box(iron, u, (y0 + H) / 2, z - 0.079 * s, 0.147, H - y0, 0.031)
      for (let y = 0.255 + y0; y < H - 0.147; y += 0.527) stud(k, u, y, z - s * 0.096, 0.024, cast)
    }
    for (const y of [3.369, 6.038, 8.711, 11.633]) {
      k.box(cast, 0, y, z, 2 * W, 0.161, 0.061)
      for (const q of sides) k.box(iron, 0, y + q * 0.081, z, 2 * W, 0.031, 0.167)
    }
    for (const q of sides) {
      const a = new Craft()
      const X = 5.318 * q
      a.box(iron, 0, 5.091, 0.197, 1.766, 1.114, 0.098)
      for (let j = -4; j <= 4; j++) a.box(green, 0, 5.087 + j * 0.11, 0.269, 1.608, 0.067, 0.112, 0, -0.338)
      for (const v of sides) a.box(cast, 0.842 * v, 5.087, 0.266, 0.076, 1.158, 0.092)
      k.merge(a, X, 0, s * L, s > 0 ? pi : 0)
    }
  }
}
function auxiliary(k: Craft, L: number) {
  const a = new Craft()
  for (const s of sides) {
    const x = s * 0.802
    a.box(green, x, 0.147, 0.272, 1.303, 0.294, 0.486)
    a.box(iron, x, 0.327, 0.277, 1.349, 0.072, 0.52)
    for (const q of sides) {
      const u = x + q * 0.269
      a.tube(green, u, 0.694, 0.313, 0.181, 0.644, 1, 22)
      a.tube(cast, u, 1.684, 0.313, 0.189, 0.557, 1, 22)
      a.tube(copper, u, 1.192, 0.313, 0.057, 0.534)
      for (const y of [0.401, 1.021, 1.453, 1.918]) a.tube(iron, u, y, 0.313, 0.218, 0.068, 1, 24)
      a.tube(copper, u, 2.161, 0.313, 0.037, 0.423)
      for (const r of sides) {
        a.tube(brass, u + r * 0.165, 1.188, 0.316, 0.021, 0.539)
        six(a, u + r * 0.165, 1.081, 0.316, 0.037, 'y')
      }
      a.tube(green, u, 0.671, 0.513, 0.095, 0.184, 1, 21, 0, half)
      wheel(a, u, 0.671, 0.579, 0.109)
    }
    a.tube(iron, x, 3.656, 0.237, 0.145, 2.699, 1, 24)
    for (const y of [2.481, 3.613, 4.852]) flange(a, x, y, 0.237, 0.144, 'y', bronze)
    a.tube(copper, s * 1.118, 3.698, 0.239, 0.059, 2.802)
    a.box(iron, x, 2.391, 0.263, 1.16, 0.166, 0.338)
    a.box(enamel('WEIR'), x, 2.391, 0.432, 0.429, 0.099, 0.014)
    a.tube(cast, s * 2.045, 5.584, 0.328, 0.244, 4.153, 1, 24)
    for (const y of [3.796, 5.741, 7.164]) flange(a, s * 2.045, y, 0.328, 0.244, 'y', iron)
    lamp(a, s * 1.404, 3.209, 0.479, 0.937)
    a.rod(iron, [s * 1.404, 3.385, 0.477], [s * 1.404, 3.385, 0.061], 0.036)
    if (s > 0)
      for (const y of [4.933, 5.181, 6.726, 7.744]) {
        a.rod(y < 6 ? copper : cast, [-4.726, y, 0.251], [4.726, y, 0.251], 0.098, 16)
      }
  }
  k.merge(a, 0, 0, -L)
}
function ceiling(k: Craft, W: number, L: number, H: number) {
  k.box(cast, 0, H + 0.049, 0, 2 * W, 0.101, 2 * L)
  k.box(vent, 0, H - 0.034, 0, 3.818, 0.053, 15.978)
  for (const s of sides) {
    k.box(jacket, s * (W + 0.054), H / 2, 0, 0.117, H, 2 * L)
    for (const dx of [1.878, 4.76, 8.271]) {
      k.box(iron, s * dx, H - 0.187, 0, 0.131, 0.364, L * 2)
      k.box(cast, s * dx, H - 0.344, 0, 0.341, 0.056, L * 2)
    }
    for (let i = -6; i <= 6; i++) {
      const z = (i * L) / 6.46
      k.box(cast, s * (W - 0.12), H / 2, z, 0.263, H, 0.116)
      k.box(iron, s * (W - 0.255), H / 2, z, 0.054, H, 0.212)
      for (let j = 0; j < 18; j++) stud(k, s * (W - 0.281), 0.672 * j + 0.413, z, 0.036, cast)
    }
    for (const [h, r] of [
      [0.359, 0.163],
      [0.811, 0.13],
      [1.137, 0.098],
      [2.899, 0.116],
      [3.183, 0.097],
      [5.623, 0.098],
      [7.941, 0.126],
      [10.291, 0.118],
    ]) {
      const u = s * (W - 0.414)
      k.rod(h < 1 || h > 6 ? iron : copper, [u, h, -L + 0.126], [u, h, L - 0.126], r, 16)
      for (let j = -2; j <= 2; j++) flange(k, u, h, j * 3.247, r, 'z', cast, 6)
    }
    for (let i = -3; i <= 3; i++) {
      const z = i * 3.072
      for (const y of [3.71, 6.081, 8.451, 10.821]) {
        k.box(iron, s * (W - 0.947), y - 0.221, z, 1.744, 0.134, 0.112)
        k.rod(green, [s * (W - 0.388), y - 0.842, z], [s * (W - 1.716), y - 0.247, z], 0.056)
      }
    }
  }
  for (let j = -11; j <= 11; j++) {
    const z = (j * L) / 11.61
    k.box(iron, 0, H - 0.093, z, 16.583, 0.193, 0.064)
    k.box(cast, 0, H - 0.176, z, 16.607, 0.043, 0.172)
  }
  for (let j = -11; j <= 11; j++) k.box(iron, j * 0.159, H - 0.083, 0, 0.033, 0.061, 15.971)
  for (let i = -3; i <= 3; i++) {
    const z = i * 2.948
    k.box(iron, 0, H - 0.473, z, 16.356, 0.081, 0.124)
    k.box(cast, 0, H - 0.862, z, 16.356, 0.119, 0.204)
    for (let n = -12; n < 12; n++)
      k.rod(
        cast,
        [n * 0.676, H - (n % 2 ? 0.833 : 0.492), z],
        [(n + 1) * 0.676, H - (n % 2 ? 0.492 : 0.833), z],
        0.028,
        6,
      )
  }
}
function guard(k: Craft, x: number, z: number, u: number, v: number) {
  const n = Math.ceil(Math.hypot(x - u, z - v) / 1.346)
  for (let j = 0; j <= n; j++) {
    const a = x + ((u - x) * j) / n,
      b = z + ((v - z) * j) / n
    k.tube(iron, a, 0.531, b, 0.031, 1.062, 1, 10)
    k.tube(cast, a, 0.082, b, 0.074, 0.164, 0.71, 10)
    k.ball(brass, a, 1.066, b, 0.041)
    k.ring(bronze, a, 0.559, b, 0.041, 0.014, half)
  }
  for (const h of [0.152, 0.558, 1.069])
    k.rod(h > 1 ? brass : iron, [x, h, z], [u, h, v], h > 1 ? 0.034 : 0.019, 10)
}
const height = 2.281
const start = 2.06
const run = 2.501
const lowEdge = -8.444
const stair = (x: number) =>
  height * Math.min(1, Math.max(0, (axis - start - Math.abs(Math.abs(x) - axis)) / run))
function crossing(k: Craft, f: Floor, L: number) {
  // The two shaft lines do not end at the bedplates. Short flights on
  // either side of each shaft carry the athwartship return above them.
  f.height = (x, z) => (z < lowEdge ? stair(x) : 0)
  const w = L + lowEdge - 0.087
  const mid = (lowEdge - L) / 2 + 0.0435
  for (const s of sides) {
    const X = axis * s
    k.box(iron, X, height - 0.123, mid, 2 * (axis - start - run), 0.229, w)
    k.box(texturedPlate(), X, height - 0.011, mid, 2 * (axis - start - run), 0.022, w)
    const n = 14
    for (const q of sides) {
      const end = X + q * (axis - start)
      const top = end - q * run
      for (let j = 0; j < n; j++) {
        const x = end - ((j + 0.5) * q * run) / n
        const h = (height * (j + 0.5)) / n
        k.box(cast, x, h - 0.051, mid, run / n + 0.035, 0.089, w)
        k.box(iron, x, h - 0.002, mid, run / n + 0.027, 0.023, w)
        k.box(bronze, x + 0.079 * q, h + 0.014, mid, 0.019, 0.012, w - 0.081)
        k.box(green, x - q * 0.076, h + 0.061, mid, 0.023, 0.144, w - 0.091)
      }
      for (const z of [lowEdge - 0.079, -L + 0.179]) {
        k.rod(iron, [end, -0.159, z], [top, height - 0.144, z], 0.082)
        k.tube(iron, top, height / 2, z, 0.071, height)
        for (let j = 0; j <= 4; j++) {
          const u = end - (j * q * run) / 4
          k.tube(cast, u, (height * j) / 4 + 0.534, z, 0.033, 1.157)
          k.ball(brass, u, (height * j) / 4 + 1.094, z, 0.044)
        }
        for (const h of [0.617, 1.093]) {
          k.rod(h < 1 ? iron : brass, [end, h, z], [top, h + height, z], 0.036)
          if (q > 0) k.rod(h < 1 ? iron : brass, [top, h + height, z], [2 * X - top, h + height, z], 0.036)
        }
      }
    }
  }
}
function deck(k: Craft, f: Floor, W: number, L: number) {
  const plate = texturedPlate()
  const dx = W / 6,
    dz = L / 6
  for (let j = -6; j < 6; j++)
    for (let i = -6; i < 6; i++) {
      const x = dx * (i + 0.5),
        z = dz * (j + 0.5)
      k.box(plate, x, -0.063, z, dx - 0.005, 0.126, dz - 0.006)
      for (const s of sides)
        for (const q of sides)
          stud(k, x + s * (dx * 0.5 - 0.069), -0.022, z + q * (dz * 0.5 - 0.074), 0.028, iron)
    }
  k.box(iron, 0, -0.185, 0, W * 2, 0.166, L * 2)
  for (const s of sides) {
    const inner = 1.783 * s,
      outer = 8.694 * s
    guard(k, outer, -8.421, outer, 8.421)
    guard(k, inner, -8.421, inner, 3.641)
    guard(k, inner, 6.659, inner, 6.871)
    guard(k, inner, 7.929, inner, 8.421)
    guard(k, inner, 8.421, outer, 8.421)
    for (const z of [-6.886, -3.455, 0, 3.455, 6.886]) {
      const x = 9.831 * s
      k.box(iron, x, 0.007, z, 1.102, 0.019, 1.633)
      for (let j = -9; j <= 9; j++) k.box(cast, x, 0.016, z + 0.082 * j, 0.949, 0.022, 0.041)
      for (const q of sides) k.box(bronze, x + q * 0.502, 0.018, z, 0.034, 0.019, 1.581)
    }
    for (let j = -3; j <= 3; j++) {
      const v = j * 2.317
      k.box(graphite, s * 1.242, 0.009, v, 0.359, 0.018, 1.383)
      for (let i = -11; i <= 11; i++) k.box(cast, s * 1.242, 0.018, v + i * 0.059, 0.349, 0.018, 0.024)
    }
  }
  crossing(k, f, L)
}
function workingLights(k: Craft, root: T.Group, W: number, L: number) {
  for (const z of [-7.069, -3.842, 0, 3.842, 6.789]) {
    const y = 4.243
    k.box(iron, 0, y, z, 4.28, 0.154, 0.119)
    k.box(cast, 0, y - 0.077, z, 4.293, 0.029, 0.192)
    for (const s of sides) {
      k.rod(green, [1.889 * s, y, z], [2.854 * s, 5.144, z], 0.071)
      k.tube(copper, s * 1.929, 5.953, z, 0.063, 3.527)
      six(k, s * 1.817, y, z + 0.087, 0.043, 'z')
      if (z === 6.789) {
        lamp(k, s * 0.893, y - 0.396, z)
        k.tube(iron, s * 0.893, y - 0.113, z, 0.031, 0.161)
      }
    }
    if (z !== 6.789) {
      k.tube(iron, 0, y - 0.223, z, 0.041, 0.373)
      lamp(k, 0, y - 0.567, z, 1.174)
    } else {
      k.tube(iron, 0, y - 0.117, z, 0.046, 0.446)
    }
    lit(root, 0, y - 0.938, z, 11.328, 8.26, 0xffc083)
    lit(root, 0, 7.406, z, 16.224, 8.481, 0xffd8a3)
  }
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      const z = j * 3.929
      const u = 8.49 * s
      k.rod(iron, [u, 3.334, z], [s * (W - 0.528), 3.334, z], 0.039)
      k.tube(iron, u, 3.25, z, 0.031, 0.191)
      lamp(k, u, 2.962, z)
      lit(root, u, 2.467, z, 8.294, 6.167, 0xffbf78)
      lit(root, s * 8.621, 6.191, z, 9.432, 6.782, 0xf1d7b4)
      lit(root, s * 8.812, 10.69, z, 8.715, 6.228, 0xcadded)
    }
    for (const z of [-L + 0.483, L - 0.483]) {
      for (const i of [2.754, 7.665]) {
        const x = s * i
        k.tube(iron, x, 4.123, z, 0.036, 1.117)
        k.rod(iron, [x, 4.658, z], [x, 4.658, Math.sign(z) * L], 0.041)
        lamp(k, x, 3.363, z, 1.083)
        lit(root, x, 2.853, z, 8.35, 6.773, 0xffcf85)
      }
    }
  }
}
export function engineHall(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  bulkheads(k, W, L, H)
  auxiliary(k, L)
  ceiling(k, W, L, H)
  deck(k, f, W, L)
  workingLights(k, root, W, L)
}
