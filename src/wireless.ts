import type * as T from 'three'
import { Craft, brass, cream, dayglass, half, lit, pi, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { enamel } from './yard.ts'
import { operating, silent } from './wirelessSet.ts'
import { wirelessWall } from './wirelessWall.ts'
import { bronze, door, handles, ivory, nickel, oak, pendant, rail, trim, walnut } from './wirelessWorkshop.ts'

function divider(k: Craft, f: Floor, x: number, L: number, H: number, sign: number) {
  const near = 0.105,
    far = 1.16,
    thick = sign < 0 ? 0.198 : 0.106
  const a = new Craft()
  for (const [u, v] of [
    [-L, near],
    [far, L],
  ]) {
    a.box(0xe7e3d7, (u + v) * 0.5, H / 2, 0, v - u, H, thick)
    f.add(x, (u + v) * 0.5, thick, v - u)
    a.box(oak, (u + v) * 0.5, 0.074, 0, v - u, 0.147, thick + 0.037)
    for (let j = u + 0.063; j < v; j += 0.182) a.box(0xd1ccbb, j, H / 2, 0, 0.007, H, thick + 0.003)
  }
  const width = far - near,
    c = (near + far) / 2
  a.box(ivory, c, (H + 2.06) / 2, 0, width, H - 2.06, thick)
  for (const d of sides) {
    a.box(oak, c + d * (width / 2 + 0.038), 1.071, 0, 0.075, 2.141, thick + 0.078)
    if (sign < 0) a.box(0x584f46, c + (d * width) / 2, 1.022, 0, 0.017, 2.044, thick + 0.04)
  }
  a.box(walnut, c, 2.105, 0, width, 0.083, thick + 0.084)
  a.box(
    enamel(sign < 0 ? 'SILENT ROOM' : 'MARCONI'),
    c,
    2.255,
    sign * (thick / 2 + 0.012),
    0.691,
    0.144,
    0.019,
    sign < 0 ? pi : 0,
  )
  a.box(brass, c, 0.009, 0, width, 0.018, thick + 0.019)
  k.merge(a, x, 0, 0, -half)
}
function berth(k: Craft, f: Floor, W: number, L: number) {
  const x = W - 0.53,
    z = -0.39
  for (const h of [0.53, 1.45]) {
    k.box(oak, x, h - 0.129, z, 0.814, 0.148, 2.017)
    k.box('32', x, h - 0.011, z, 0.766, 0.115, 1.969)
    k.box('30', x, h + 0.066, z + 0.221, 0.786, 0.079, 1.371)
    k.box('32', x, h + 0.104, z - 0.367, 0.794, 0.042, 0.198)
    k.ball(cream, x, h + 0.121, z - 0.743, 0.333, 0.098, 0.197)
    k.box(walnut, x - 0.411, h - 0.038, z, 0.051, 0.191, 2.045)
    for (const s of sides) {
      k.box(oak, x, h + 0.016, z + s * 0.985, 0.84, 0.356, 0.067)
      k.box(rail, x, h + 0.194, z + s * 0.982, 0.857, 0.039, 0.083)
    }
    k.tube(brass, x - 0.394, h + 0.087, z - 0.673, 0.018, 0.272)
    k.tube(brass, x - 0.394, h + 0.087, z + 0.391, 0.018, 0.272)
    k.rod(brass, [x - 0.394, h + 0.224, z - 0.674], [x - 0.394, h + 0.224, z + 0.392], 0.018)
  }
  for (const side of sides) {
    k.box(walnut, x, 0.226, z + 0.5 * side, 0.807, 0.289, 0.972)
    k.box(oak, x - 0.419, 0.245, z + 0.5 * side, 0.038, 0.232, 0.923)
    const a = new Craft()
    handles(a, 0, 0.239, 0, 0.174)
    k.merge(a, x - 0.441, 0, z + 0.5 * side, -half)
  }
  f.add(x, z, 0.936, 2.068)
  for (const offset of [0.03, 0.355])
    k.rod(nickel, [x - 0.619, 0.018, offset], [x - 0.44, 1.423, offset], 0.017)
  for (let j = 0; j < 5; j++) {
    const h = 0.219 + 0.264 * j,
      u = x - 0.619 + 0.128 * h
    k.rod(oak, [u, h, 0.024], [u, h, 0.361], 0.028)
  }
  f.add(x - 0.536, 0.19, 0.193, 0.381)
  const dresser = new Craft()
  dresser.box(walnut, 0, 0.427, 0.232, 0.783, 0.814, 0.419)
  dresser.box('36', 0, 0.854, 0.266, 0.848, 0.049, 0.538)
  dresser.tube(cream, 0, 0.923, 0.287, 0.126, 0.129, 1.36, 28)
  dresser.tube(0x98a295, 0, 0.989, 0.287, 0.141, 0.003, 1, 28)
  dresser.ring(ivory, 0, 0.984, 0.287, 0.164, 0.013, half)
  dresser.tube(brass, 0, 1.026, 0.108, 0.016, 0.292)
  dresser.rod(brass, [0, 1.137, 0.108], [0, 1.137, 0.246], 0.016)
  dresser.tube(brass, 0, 1.112, 0.245, 0.016, 0.059)
  dresser.rod(nickel, [-0.056, 1.16, 0.109], [0.056, 1.16, 0.109], 0.007)
  dresser.tube(ivory, -0.282, 0.934, 0.211, 0.043, 0.116)
  dresser.ring(bronze, -0.282, 0.993, 0.211, 0.041, 0.003, half)
  dresser.box(0xdbcbb2, 0.264, 0.896, 0.24, 0.138, 0.031, 0.084, 0.234)
  dresser.glass(0, 1.647, 0.137, 0.563, 0.676)
  trim(dresser, 0, 1.647, 0.139, 0.598, 0.711, walnut, 0.061, 0.073)
  trim(dresser, 0, 1.647, 0.179, 0.556, 0.672, brass, 0.009, 0.014)
  for (let j = 0; j < 3; j++) {
    dresser.box(oak, 0, 0.191 + j * 0.241, 0.449, 0.713, 0.217, 0.034)
    handles(dresser, 0, 0.207 + j * 0.241, 0.472)
  }
  k.merge(dresser, 2.714, 0, L, pi)
  f.add(2.714, L - 0.271, 0.854, 0.579)
  const locker = new Craft()
  locker.box(oak, 0, 1.053, 0.247, 1.041, 2.106, 0.446)
  locker.box(walnut, 0, 2.118, 0.275, 1.112, 0.085, 0.556)
  for (const s of sides) {
    const u = s * 0.228
    trim(locker, u, 1.063, 0.492, 0.444, 1.926, walnut, 0.044, 0.044)
    locker.ball(brass, u * 0.295, 1.085, 0.538, 0.021)
    for (let j = 0; j < 6; j++) locker.box(rail, u, 1.692 + j * 0.033, 0.472, 0.303, 0.019, 0.015)
  }
  k.merge(locker, 2.135, 0, -L)
  f.add(2.135, -L + 0.276, 1.103, 0.55)
  k.shade(x, z, 1.56, 2.623)
}
function roof(k: Craft, W: number, L: number, H: number) {
  const x = 0.189
  // Six panes in a timber curb above the operating desk.
  for (const [l, r] of [
    [-W, x - 0.739],
    [x + 0.739, W],
  ])
    k.box(ivory, (l + r) / 2, H + 0.052, 0, r - l, 0.104, L * 2)
  for (const s of sides) {
    k.box(ivory, x, H + 0.052, (s * (L + 0.509)) / 2, 1.482, 0.104, L - 0.509)
    k.box(cream, x, H + 0.071, s * 0.511, 1.553, 0.235, 0.061)
    k.box(cream, x + s * 0.741, H + 0.071, 0, 0.066, 0.235, 1.045)
    k.box(oak, x, H - 0.032, s * 0.531, 1.61, 0.074, 0.113)
    k.box(oak, x + s * 0.761, H - 0.032, 0, 0.113, 0.074, 1.073)
  }
  k.box(dayglass, x, H + 0.204, 0, 1.527, 0.034, 1.064)
  for (let j = -1; j <= 1; j += 2) k.box(cream, x + j * 0.246, H + 0.132, 0, 0.048, 0.087, 1.029)
  k.box(cream, x, H + 0.13, 0, 1.509, 0.089, 0.044)
  for (const d of [-1.109, 1.276]) k.box(ivory, 0, H - 0.052, d, 2 * W, 0.121, 0.115)
  for (const s of sides) k.rod(nickel, [-W, H - 0.143, s * 1.319], [W, H - 0.143, s * 1.319], 0.018)
}

export function wireless(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.spawn = { x: -0.2, z: L - 1.32, yaw: 0, pitch: -0.282 }
  f.region[3] = L - 0.127
  k.box('10/4/2', 0, -0.046, 0, 2 * W, 0.092, 2 * L)
  k.box(0x544333, 0.154, 0.001, 0, 2.472, 0.002, 2 * L)
  for (const s of sides) {
    k.box(0xe9e6d9, s * (W - 0.029), H / 2, 0, 0.061, H, L * 2)
    k.box(0xf2eadb, 0, H / 2, s * (L - 0.029), 2 * W, H, 0.061)
    k.box(oak, 0, 0.071, s * (L - 0.077), 2 * W, 0.141, 0.043)
    k.box(oak, s * (W - 0.077), 0.071, 0, 0.043, 0.141, L * 2)
    for (let i = -21; i <= 21; i++) k.box(0xdad8cc, i * 0.179, H / 2, s * (L - 0.062), 0.004, H, 0.003)
    for (let i = -8; i <= 8; i++) k.box(0xdad8cc, s * (W - 0.062), H / 2, i * 0.179, 0.003, H, 0.004)
  }
  door(k, 0, L - 0.062, H, 'PASSAGE', true)
  roof(k, W, L, H)
  divider(k, f, -1.079, L, H, -1)
  divider(k, f, 1.502, L, H, 1)
  wirelessWall(k, -1.079 + 0.101)
  operating(k, f, root, ticks, L)
  silent(k, f, L)
  berth(k, f, W, L)
  for (const x of [-2.334, 2.298]) {
    pendant(k, x, H, 0.117, true)
    lit(root, x, H - 0.439, 0.159, 2.046, 4.402, 0xffddb2)
  }
  lit(root, 0.039, H - 0.243, -0.092, 1.97, 3.71, 0xf1f4ff)
  lit(root, 0.553, 1.559, -1.132, 0.381, 1.811, 0xffcb8c)
  company(root, ticks, undefined, f)(0.862, -0.136, 'officer', -2.81)
}
