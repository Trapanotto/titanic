import { flooring } from './floors.ts'
import * as T from 'three'
import { plasterCeiling } from './ceilings.ts'
import { Craft, cream, light, brass, rng, pi, half, sides, lit, dayglass, type Tick } from './craft.ts'
import { palm, bouquet } from './botany.ts'
import { caneChair, teaParty, steam } from './receptionFurniture.ts'
import { company } from './company.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { enamel, buoy } from './yard.ts'

const leaf = new T.BufferGeometry()
leaf.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [
      0, 0, 0.16, -0.18, 0.49, 0, -0.61, 0.35, 0.11, -0.41, 0.01, 0, -0.81, -0.31, 0.13, -0.314, -0.369, 0, 0,
      -0.977, 0.263, 0.326, -0.396, 0, 0.76, -0.307, 0.085, 0.433, 0.018, 0, 0.637, 0.384, 0.107, 0.226,
      0.524, 0,
    ],
    3,
  ),
)
leaf.setIndex(Array.from({ length: 11 }, (_, i) => [0, i + 1, ((i + 1) % 11) + 1]).flat())
leaf.computeVertexNormals()
const ivy = [0x2e5327, 0x527138, 0x487349, 0x769346, 0x2b6133].map(
  (color) => new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
)
const green = 0x476552,
  white = 0xe8e5ce,
  sage = 0x728d70
const back = 0xd2cfad
// Build the treillage in the local vertical plane so that the leaves wrap
// both the straight walls and the sides of the projecting window bays.
function trellis(k: Craft, x: number, z: number, width: number, H: number, yaw: number, seed: number) {
  const a = new Craft(),
    r = rng(seed),
    w = width / 2
  a.box(back, 0, H / 2, -0.046, width, H, 0.09)
  const n = Math.ceil(width / 0.155)
  for (let j = 0; j <= n; j++) a.box(sage, (width * j) / n - w, H / 2, 0.018, 0.022, H, 0.036)
  for (let j = 0; j < 20; j++) a.box(sage, 0, ((j + 0.16) * H) / 20, 0.037, width, 0.027, 0.027)
  for (const s of sides) a.box(green, s * (w - 0.045), H * 0.5, 0.059, 0.077, H, 0.084)
  for (const h of [0.098, 0.763, 0.821, H - 0.272, H - 0.149]) {
    a.box(green, 0, h, 0.082, width, 0.067, 0.071)
    a.box(white, 0, h + 0.033, 0.114, width, 0.013, 0.012)
  }
  // Raised pilasters, diamonds and a shallow scalloped frieze.
  const fields = Math.max(1, Math.round(width / 1.51))
  for (let i = 0; i <= fields; i++) {
    const u = -w + (i * width) / fields
    if (i !== 0 && i !== fields) {
      a.box(green, u, H / 2, 0.066, 0.078, H, 0.086)
      a.box(white, u, H / 2, 0.111, 0.014, H, 0.016)
      for (const h of [0.17, 0.712, 0.864, H - 0.338]) a.box(white, u, h, 0.08, 0.126, 0.058, 0.118)
    }
    if (i === fields) break
    const span = width / fields,
      cp = u + span * 0.5
    for (const s of sides) {
      a.rod(sage, [cp, 0.172, 0.084], [cp + s * (span * 0.5 - 0.03), 0.439, 0.086], 0.023, 5)
      a.rod(sage, [cp, 0.711, 0.084], [cp + s * (span * 0.5 - 0.03), 0.439, 0.086], 0.023, 5)
    }
    for (let j = 0; j < 18; j++) {
      const y = (i: number) => H - 0.27 - 0.215 * Math.sin((i * pi) / 18)
      a.rod(white, [u + (j * span) / 18, y(j), 0.096], [u + ((j + 1) * span) / 18, y(j + 1), 0.096], 0.019)
    }
    a.ring(green, cp, 0.444, 0.12, 0.089, 0.017)
    a.ball(white, cp, 0.444, 0.122, 0.058, 0.059, 0.027)
  }
  const strands = Math.ceil(width / 0.766)
  for (let j = 0; j < strands; j++) {
    const base = ((j + 0.22 + r() * 0.56) * width) / strands - w,
      phase = 6 * r(),
      drop = r() > 0.265
    let px = base,
      py = drop ? H - 0.086 : 0.16
    const amount = 7 + Math.round(r() * 35)
    for (let i = 0; i < amount; i++) {
      const u = Math.max(
        -w + 0.068,
        Math.min(
          w - 0.068,
          base + Math.sin(i * 0.29 + phase) * 0.079 + Math.sin(i * 0.151) * (0.083 + 0.176 * Math.sin(phase)),
        ),
      )
      const y = py + (drop ? -1 : 1) * 0.069
      a.rod(0x495332, [px, py, 0.116], [u, y, 0.12], 0.0065)
      const size = (0.042 + r() * 0.053) * (1.18 - (i / amount) * 0.58)
      for (const s of sides) {
        const h = y + 0.063 * r()
        a.put(
          leaf,
          ivy[Math.floor(r() * ivy.length)],
          [u + s * 0.044, h, 0.146 + r() * 0.05],
          [size, size * 1.143, size],
          [r() * 0.93 - 0.25, s * r() * 0.724, s * (r() * 0.92 + 0.345)],
        )
        a.rod(0x7e8d48, [u, y, 0.12], [u + s * 0.052, h, 0.166], 0.0027)
      }
      // Secondary, tapered runners break away from a mature stem.
      if (i % 11 === 1) {
        const dir = r() > 0.5 ? 1 : -1
        let a0 = u,
          b0 = y
        for (let j = 0; j < 8; j++) {
          const x1 = a0 + dir * 0.053,
            y1 = y + (drop ? -0.038 : 0.031) * j + 0.065 * Math.sin(j * 0.68)
          if (Math.abs(x1) > w - 0.072 || y1 < 0.078 || y1 > H - 0.08) break
          a.rod(0x53642c, [a0, b0, 0.132], [x1, y1, 0.132], 0.0035, 5)
          const len = 0.082 - j * 0.004
          a.put(
            leaf,
            ivy[Math.floor(r() * ivy.length)],
            [x1, y1, 0.149 + r() * 0.048],
            [len, len * 1.14, len],
            [r() * 0.55, -0.61 + r(), dir * r() * 1.5],
          )
          a0 = x1
          b0 = y1
        }
      }
      px = u
      py = y
    }
  }
  k.merge(a, x, 0, z, yaw)
}
// Closes the wall above an opening with the same treillage as beside it.
function overdoor(k: Craft, x: number, z: number, width: number, from: number, H: number, yaw: number) {
  const a = new Craft(),
    h = H - from,
    n = Math.round(width / 0.155)
  a.box(back, 0, from + h / 2, -0.046, width, h, 0.09)
  for (let j = 0; j <= n; j++) a.box(sage, (j / n - 0.5) * width, from + h / 2, 0.018, 0.022, h, 0.036)
  for (let j = 0; j < 20; j++) {
    const y = ((j + 0.16) * H) / 20
    if (y > from + 0.08) a.box(sage, 0, y, 0.037, width, 0.027, 0.027)
  }
  for (const y of [from + 0.034, H - 0.272, H - 0.149]) {
    a.box(green, 0, y, 0.082, width, 0.067, 0.071)
    a.box(white, 0, y + 0.033, 0.114, width, 0.013, 0.012)
  }
  k.merge(a, x, 0, z, yaw)
}
function lights(k: Craft, x: number, z: number, h: number) {
  k.tube(brass, x, h - 0.194, z, 0.027, 0.384)
  k.tube(green, x, h - 0.366, z, 0.182, 0.066, 1.34)
  k.ball(light, x, h - 0.533, z, 0.161, 0.214, 0.161)
  for (let i = 0; i < 6; i++) {
    const angle = (pi * i) / 3,
      u = Math.cos(angle),
      v = Math.sin(angle)
    k.rod(brass, [x + 0.18 * u, h - 0.396, z + 0.18 * v], [x + 0.128 * u, h - 0.698, z + 0.128 * v], 0.007)
  }
  k.tube(brass, x, h - 0.723, z, 0.109, 0.051, 0.737)
  k.ball(brass, x, h - 0.794, z, 0.045, 0.072, 0.045)
}
function bay(k: Craft, x: number, z: number, span: number, H: number, yaw: number) {
  const a = new Craft()
  a.box(dayglass, 0, 1.789, -0.04, span, 2.255, 0.027)
  a.box(white, 0, 0.349, 0, span, 0.704, 0.122)
  a.box(white, 0, (H + 2.871) / 2, 0, span, H - 2.87, 0.15)
  a.box(green, 0, 0.38, 0.072, span - 0.133, 0.472, 0.031)
  a.box(white, 0, 0.38, 0.096, span - 0.221, 0.388, 0.019)
  for (const y of [0.085, 0.676, 0.729, 2.54, 2.916, 3.101]) {
    a.box(y === 0.729 ? '1' : sage, 0, y, 0.067, span, 0.066, 0.186)
    a.box(brass, 0, y + 0.028, 0.164, span, 0.013, 0.012)
  }
  const n = Math.max(1, Math.round(span / 1.262))
  for (let j = 0; j <= n; j++) {
    const u = span * (j / n - 0.5)
    a.box(white, u, H / 2, 0.042, 0.087, H, 0.142)
    a.box(green, u, H / 2, 0.112, 0.043, H, 0.033)
    a.box(cream, u, H - 0.261, 0.046, 0.174, 0.198, 0.189)
    if (j === n) break
    a.box(green, u + (0.5 * span) / n, 2.729, 0, 0.029, 0.372, 0.044)
    a.box(brass, u + (0.5 * span) / n, 0.796, 0.115, 0.092, 0.121, 0.027)
    a.ball(brass, u + (0.5 * span) / n, 0.797, 0.163, 0.034)
  }
  k.merge(a, x, 0, z, yaw)
}
function smallTable(k: Craft, f: Floor, x: number, z: number, s: number, seed: number) {
  k.shade(x, z, 1.71)
  k.tube(green, x, 0.093, z, 0.211, 0.113, 0.775)
  k.tube(green, x, 0.39, z, 0.044, 0.642)
  k.ball(green, x, 0.285, z, 0.085, 0.145, 0.085)
  for (const y of [0.133, 0.512, 0.628]) k.tube(brass, x, y, z, 0.076, 0.021)
  k.tube('1', x, 0.728, z, 0.391, 0.062, 1, 32)
  k.tube('37', x, 0.761, z, 0.382, 0.017, 1, 40)
  k.ring(brass, x, 0.757, z, 0.383, 0.008, half)
  if (seed % 2 === 0) bouquet(k, x, 0.768, z)
  else {
    for (const i of sides) {
      k.tube(cream, x, 0.775, z + i * 0.219, 0.094, 0.012, 1.12)
      k.tube(cream, x, 0.822, z + i * 0.219, 0.041, 0.078, 1.24)
      k.tube('1', x, 0.857, z + i * 0.219, 0.043, 0.009)
      k.ring(brass, x, 0.86, z + i * 0.219, 0.05, 0.002, half)
      k.ring(cream, x + 0.047, 0.832, z + i * 0.219, 0.025, 0.006)
    }
    k.box(0xeeddb3, x - s * 0.162, 0.774, z, 0.139, 0.01, 0.211, 0.18)
  }
  f.add(x, z, 0.743, 0.743)
  for (const t of sides) {
    caneChair(k, x - s * 0.079, z + t * 0.807, t > 0 ? pi - 0.093 * s : 0.094 * s, seed + t + 2)
    f.add(x - s * 0.079, z + t * 0.807, 0.679, 0.667)
  }
}
export function palmCourts(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const L = p.length / 2,
    H = p.height,
    inner = 3.125,
    outer = inner + p.width,
    flat = outer - 1.019
  const aft = -L - 2.82,
    mist = new Craft()
  f.region = [-outer, outer, aft + 0.12, L - 0.02]
  f.spawn = { x: 4.95, z: L - 2.6, yaw: -0.32, pitch: -0.108 }
  // The space between the courts is a casing. Both courts open astern.
  f.add(0, 0, inner * 2 + 0.173, L * 2 + 0.181)
  k.box('10/14/2', 0, -0.093, (aft - L) / 2, 2 * outer, 0.186, -L - aft)
  k.box(
    plasterCeiling('boards', 2 * outer, -L - aft, 0.16),
    0,
    H + 0.092,
    (aft - L) / 2,
    2 * outer,
    0.184,
    -L - aft,
  )
  k.box(cream, 0, H / 2, -L, 2 * inner, H, 0.17)
  // Exterior side of the casing. Recessed ventilator louvres, deck
  // fittings and rails keep the return passage clear at shoulder height.
  for (let i = -7; i <= 7; i++) {
    const x = i * 1.369
    k.box(white, x, H - 0.096, (aft - L) / 2, 0.094, 0.183, -L - aft)
    k.box(green, x, H - 0.193, (aft - L) / 2, 0.056, 0.014, -L - aft)
    if (Math.abs(i) === 5) continue
    k.box(white, x, 1.564, -L - 0.104, 0.064, 3.128, 0.049)
    for (let j = 0; j < 17; j++) k.ball(0xcac0a7, x, 0.131 + j * 0.172, -L - 0.131, 0.01)
  }
  for (const s of sides) {
    for (const [a, b] of [
      [0, 5.576],
      [8.04, flat],
    ]) {
      const center = (s * (a + b)) / 2
      for (const y of [0.131, 0.938, H - 0.126])
        k.box(y === 0.938 ? '1' : green, center, y, -L - 0.148, b - a, y === 0.938 ? 0.071 : 0.172, 0.079)
      k.box(brass, center, 0.88, -L - 0.151, b - a, 0.022, 0.044)
      const n = Math.ceil((b - a) / 1.02)
      for (let i = 0; i < n; i++) {
        const x = s * (a + ((i + 0.5) * (b - a)) / n)
        for (const h of [0.253, 0.762]) k.box(white, x, h, -L - 0.133, (b - a) / n - 0.11, 0.041, 0.06)
        for (const d of sides)
          k.box(white, x + d * ((b - a) / (2 * n) - 0.073), 0.502, -L - 0.131, 0.043, 0.511, 0.058)
      }
    }
    for (const x of [s * 1.097, s * 4.28]) {
      k.box('1', x, 1.868, -L - 0.125, 1.034, 1.348, 0.094)
      k.box(0x4a463b, x, 1.868, -L - 0.187, 0.911, 1.213, 0.046)
      for (let j = 0; j < 16; j++) k.box('0', x, 1.325 + j * 0.073, -L - 0.209, 0.9, 0.041, 0.076, 0, -0.45)
      for (const d of sides) k.box(brass, x + d * 0.486, 1.78, -L - 0.183, 0.033, 0.195, 0.027)
      k.box(white, x, 2.536, -L - 0.146, 1.227, 0.083, 0.284)
    }
    buoy(k, 2.69 * s, 1.66, -L - 0.266, 1)
    for (const x of [3.48, 5.19, 9.06]) {
      k.tube(white, x * s, H / 2, -L - 0.204, 0.041, H)
      for (const h of [0.282, 1.09, 2.316, 2.921]) k.tube(brass, x * s, h, -L - 0.204, 0.051, 0.058)
    }
    k.tube(green, s * outer, H / 2, aft + 0.076, 0.051, H)
    for (const h of [0.26, 0.53, 0.779, 1.072]) {
      k.rod(
        h > 1 ? '1' : white,
        [s * (outer - 0.09), h, aft],
        [s * (outer - 0.09), h, -L],
        h > 1 ? 0.049 : 0.017,
      )
    }
    for (const x of [2.65, 6.441]) {
      k.tube(white, s * x, 0.092, aft + 0.085, 0.051, 0.178)
      k.tube(brass, s * x, 1.01, aft + 0.085, 0.036, 0.117)
    }
  }
  // Closed joins at the ends of the promenade and behind the bay windows.

  k.box(dayglass, 0, 1.3, aft - 0.371, 2 * outer + 2, 5, 0.123)
  for (let i = -9; i <= 9; i++) {
    k.tube(white, i * 1.146, 0.547, aft + 0.085, 0.024, 1.096)
    if (i % 2 === 0) k.tube(white, i * 1.146, H * 0.5, aft, 0.064, H)
  }
  for (const y of [0.206, 0.514, 0.823, 1.077])
    k.box(y > 1 ? '1' : white, 0, y, aft + 0.085, outer * 2, y > 1 ? 0.089 : 0.034, y > 1 ? 0.116 : 0.038)
  for (const s of sides) {
    const middle = (outer + inner) / 2
    k.box(flooring('verandah', p.width, L * 2), s * middle, -0.096, 0, p.width, 0.192, L * 2)
    k.box(plasterCeiling('boards', p.width, L * 2, 0.16), s * middle, H + 0.084, 0, p.width, 0.168, L * 2)
    k.box(dayglass, s * (outer + 0.183), 1.421, (aft - L) / 2, 0.062, 4.962, 3.583)
    k.box(dayglass, s * (outer - 0.51), 1.484, -L, 1.229, 3.996, 0.055)
    for (let j = -3; j <= 3; j++) {
      k.box(white, s * middle, H - 0.082, j * 1.297, p.width, 0.165, 0.124)
      k.box(green, s * middle, H - 0.17, j * 1.297, p.width, 0.012, 0.091)
    }
    trellis(k, s * inner, 0, L * 2, H, s * half, 113 + s)
    for (const dir of sides) {
      const pos = (dir * (L + 2.58)) / 2
      trellis(k, s * flat, pos, L - 2.58, H, -s * half, 91 + s + dir * 21)
      f.add(s * (flat + 0.49), pos, 1.265, L - 2.58 + 0.114)
      const length = Math.hypot(outer - flat, 0.957)
      bay(
        k,
        (s * (flat + outer)) / 2,
        dir * 2.1015,
        length,
        H,
        -s * half - dir * s * Math.atan2(outer - flat, 0.957),
      )
      for (let j = 0; j < 8; j++) {
        const w = ((j + 0.5) * (outer - flat)) / 8
        f.add(s * (outer - w * 0.5), dir * (1.621 + ((j + 0.5) * 0.957) / 8), w + 0.122, 0.121)
      }
    }
    bay(k, s * outer, 0, 3.246, H, -s * half)
    const sideDoor = s < 0 ? 1.064 : 0.564
    for (const [a, b] of [
      [inner, 4.95 - sideDoor],
      [4.95 + sideDoor, flat],
    ])
      trellis(k, s * (a + b) * 0.5, L, b - a, H, pi, 209 + s + Math.round(a))
    k.box(white, s * 4.95, 2.941, L, 2 * sideDoor, 0.82, 0.107)
    overdoor(k, s * 4.95, L - 0.055, 2 * sideDoor, s > 0 ? 2.55 : 2.531, H, pi)
    if (s > 0) k.box(green, 4.95, 2.321, L, 1.143, 0.457, 0.115)
    for (const [a, b] of [
      [inner, 5.631],
      [7.961, flat],
    ]) {
      trellis(k, s * (a + b) * 0.5, -L, b - a, H, 0, 91 + s + Math.round(b))
      f.add(s * (a + b) * 0.5, -L, b - a + 0.106, 0.28)
    }
    k.box(white, s * 6.796, H - 0.406, -L, 2.371, 0.823, 0.196)
    overdoor(k, s * 6.796, -L + 0.1, 2.25, H - 0.818, H, 0)
    k.box(enamel('VERANDAH CAFE'), s * 6.796, H - 0.543, -L - 0.111, 1.927, 0.294, 0.045, pi)
    for (const x of [5.631, 7.961]) {
      k.box(green, s * x, 1.304, -L, 0.122, 2.63, 0.249)
      k.box(brass, s * x, 1.318, -L - 0.085, 0.126, 0.065, 0.116)
    }
    for (const z of [-2.815, 0, 2.815]) {
      lights(k, s * 6.641, z, H)
      lit(root, s * 6.641, H - 0.98, z, 3.94, 6.41, 0xffdfac)
    }
    for (const z of [-3.531, 3.343]) {
      palm(k, s * 9.021, z, 0.91)
      f.add(s * 9.021, z, 0.65, 0.65)
    }
    const glow = lit(root, s * 9.36, 2.212, 0, 6.2, 7.82, 0xd4edff)
    ticks.push(() => (glow.intensity = dayglass.uniforms.night.value ? 0.1 : 6.2))
    teaParty(k, f, s * 8.737, 0, s > 0 ? 5 : 2, mist)
    smallTable(k, f, s * 4.201, -2.711, s, 4 + s)
    smallTable(k, f, s * 4.148, 0.353, s, 5 + s)
    smallTable(k, f, s * 7.136, 2.963, s, 6 + s)
    lights(k, s * 2.823, -5.988, H)
    lit(root, s * 4.23, H - 0.814, -5.889, 5.714, 7.121, 0xdef2ff)
  }
  steam(mist, root, ticks)
  const who = company(root, ticks, undefined, f)
  who(7.803, -2.967, 'lady', -0.831)
  who(-6.782, 1.78, 'guest', 0.643)
  who(-1.41, -5.809, 'steward', -half)
}
