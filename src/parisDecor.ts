import * as T from 'three'
import { brass, Craft, cream, dayglass, half, light, lit, pi, rng, sides, type XYZ } from './craft.ts'
import { coffeePot } from './parisTables.ts'
import type { Place } from './catalog.ts'

// White walls behind a white trellis. The green comes from the plants.
const sage = 0xefe9da,
  jade = 0xe3dcc8,
  teal = 0xd6cdb7,
  chalk = 0xf8f0de,
  recess = 0xf1ebdc
// All wall modules face local +Z. Clip both families of diagonals at the exact
// stile and rail lines so they never continue into door or window apertures.
function trellis(
  k: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  pitch = 0.23,
  paint = cream,
  overhead = false,
) {
  for (const sign of sides) {
    const length = w + h
    const divisions = Math.ceil(length / pitch)
    for (let i = 1; i < divisions; i++) {
      const u = (i * length) / divisions,
        a = Math.max(0, u - h),
        b = Math.min(w, u)
      const X = x + (a + b - w) / 2,
        Y = y + sign * (u - (a + b) / 2 - h / 2)
      if (overhead) k.box(paint, X, z + sign * 0.009, Y, 1.41421 * (b - a), 0.018, 0.033, (sign * pi) / 4)
      else k.box(paint, X, Y, z + sign * 0.009, 1.41421 * (b - a), 0.033, 0.018, 0, 0, (-sign * pi) / 4)
    }
  }
}
function cornice(k: Craft, span: number, H: number) {
  k.box(teal, 0, H - 0.202, 0.127, span, 0.237, 0.052)
  for (const [h, w, d] of [
    [0.037, 0.082, 0.211],
    [0.093, 0.029, 0.192],
    [0.299, 0.021, 0.18],
    [0.326, 0.048, 0.191],
    [0.36, 0.017, 0.163],
  ]) {
    k.box(h === 0.093 || h === 0.36 ? sage : chalk, 0, H - h, d / 2, span, w, d)
  }
  const count = Math.floor(span / 0.118)
  for (let i = 0; i < count; i++) {
    k.ring(cream, span * ((i + 0.5) / count - 0.5), H - 0.195, 0.17 + (i % 2) * 0.005, 0.101, 0.012)
  }
}
// Folding leaves radiate from a raised spine. Lobes and colour vary independently.
const lobes = [
  [-0.013, 0.015],
  [-0.036, 0.002],
  [-0.045, -0.024],
  [-0.024, -0.029],
  [-0.044, -0.058],
  [-0.017, -0.048],
  [0, -0.086],
  [0.015, -0.052],
  [0.045, -0.059],
  [0.022, -0.028],
  [0.041, -0.021],
  [0.032, 0.006],
  [0.008, 0.016],
  [0, 0],
]
const leaf = new T.BufferGeometry()
leaf.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [0, -0.035, 0.014, ...lobes.flatMap(([x, y], i) => [x, y, Math.sin(i * 2.6) * 0.007])],
    3,
  ),
)
leaf.setIndex(lobes.flatMap((_, i) => [0, i + 1, ((i + 1) % lobes.length) + 1]))
leaf.computeVertexNormals()
const greens = [0x385f24, 0x608039, 0x3d5925, 0x92a549, 0x274b22].map(
  (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.56, side: T.DoubleSide }),
)
function ivy(k: Craft, x: number, z: number, y: number, seed: number, direction = -1) {
  const rand = rng(seed)
  for (let j = 0; j < 7; j++) {
    const height = 0.56 + rand() * 1.44,
      stride = rand() * 0.48 - 0.24
    let prev: XYZ = [x, y, z]
    for (let n = 1; n <= 21; n++) {
      const t = n / 21
      const a = x + t * stride + 0.08 * Math.sin(j * 1.84 + 4 * t) + 0.045 * Math.sin(15 * t)
      const b = y + direction * t * height,
        c = z + rand() * 0.021 + 0.048 * Math.sin(pi * t)
      const next: XYZ = [a, b, c]
      k.rod(0x4c5731, prev, next, 0.0043, 4)
      prev = next
      for (const s of sides) {
        const scale = 0.8 + 0.58 * rand() - 0.26 * t
        k.put(
          leaf,
          greens[Math.floor(rand() * greens.length)],
          [a + s * 0.012, b, c],
          [scale, scale, scale],
          [rand() * 0.98 - 0.5, rand() * 0.8 - 0.4, s * rand() * 1.5],
        )
      }
    }
  }
  k.box(teal, x, y + 0.04 * direction, z - 0.033, 0.451, 0.105, 0.157)
  k.box(jade, x, y + 0.064 * direction, z - 0.023, 0.481, 0.022, 0.17)
  for (const s of sides) k.box(chalk, x + s * 0.163, y + 0.04 * direction, z + 0.048, 0.023, 0.106, 0.01)
}
function arch(k: Craft, x: number, w: number, h: number) {
  const radius = (w - 0.056) / 2,
    top = h - radius
  k.box(0xa7b69a, x, (h + 0.22) / 2, 0.116, w, h - 0.22, 0.026)
  for (let j = 0; j < 4; j++) {
    const r = radius * (1 - j * 0.207)
    for (const s of sides) k.box(cream, x + s * r, (top + 0.21) / 2, 0.154, 0.025, top - 0.21, 0.025)
    for (let m = 0; m < 18; m++) {
      const a = ((m + 0.5) * pi) / 18
      k.box(
        chalk,
        x + r * Math.cos(a),
        top + r * Math.sin(a),
        0.154,
        0.028,
        2 * r * Math.tan(pi / 36) + 0.003,
        0.027,
        0,
        0,
        a,
      )
    }
  }
  for (let j = 1; j <= 8; j++) {
    const a = (pi * j) / 9
    k.box(
      cream,
      x + radius * 0.675 * Math.cos(a),
      top + radius * 0.675 * Math.sin(a),
      0.166,
      radius * 0.65,
      0.021,
      0.018,
      0,
      0,
      a,
    )
  }
  for (let y = 0.282; y < top; y += 0.158) k.box(sage, x, y, 0.142, 2 * radius, 0.018, 0.025)
  for (const s of sides) k.box(chalk, x + s * w * 0.5, (h + 0.2) / 2, 0.164, 0.056, h - 0.2, 0.072)
}
function frame(k: Craft, x: number, y: number, z: number, w: number, h: number, b = 0.049, paint = cream) {
  for (const s of sides) {
    k.box(paint, x + (s * w) / 2, y, z, b, h + b, 0.048)
    k.box(paint, x, y + (s * h) / 2, z, w, b, 0.048)
  }
}
function bay(k: Craft, x: number, H: number) {
  // A wide centre sash flanked by two returns to the bulkhead.
  k.box(recess, x, 0.48, 0.12, 2.62, 0.96, 0.097)
  k.box(jade, x, (H + 2.16) / 2, 0.12, 2.62, H - 2.16, 0.097)
  for (const s of [-1, 0, 1]) {
    const part = new Craft(),
      w = s ? 0.61 : 1.43
    part.box(sage, 0, 0.44, 0.003, w, 0.86, 0.052)
    trellis(part, 0, 0.443, 0.054, w, 0.661, 0.234)
    part.box(sage, 0, 2.25, 0.004, w, 0.185, 0.05)
    frame(part, 0, 1.564, 0.018, w, 1.212, 0.083, jade)
    frame(part, 0, 1.564, 0.052, w - 0.084, 1.12)
    frame(part, 0, 1.564, 0.082, w - 0.129, 1.073, 0.011)
    for (let a = 1; a < (s ? 2 : 4); a++)
      part.box(cream, (a / (s ? 2 : 4) - 0.5) * (w - 0.114), 1.56, 0.012, 0.025, 1.078, 0.067)
    part.box(chalk, 0, 1.71, 0.015, w - 0.137, 0.033, 0.071)
    part.box(chalk, 0, 0.917, 0.037, w, 0.086, 0.171)
    part.box(teal, 0, 0.857, 0.054, w, 0.031, 0.102)
    for (let a = 0; a < w - 0.04; a += 0.052)
      part.box(cream, a + 0.024 - w / 2, 0.787, 0.079, 0.03, 0.11, 0.024)
    part.box(cream, 0, 0.123, 0.051, w, 0.118, 0.114)
    part.box(jade, 0, 0.187, 0.071, w, 0.031, 0.091)
    for (const q of sides) {
      part.ball(brass, q * 0.086, 1.022, 0.073, 0.014)
      part.rod(brass, [q * 0.086, 1.022, 0.072], [q * 0.086, 1.022, 0.121], 0.009)
    }
    part.rod(brass, [-0.086, 1.022, 0.121], [0.086, 1.022, 0.121], 0.008)
    k.merge(part, x + s * 1.007, 0, s ? 0.204 : 0.298, s * 0.311)
  }
}
function restaurant(k: Craft, L: number, H: number) {
  for (const s of sides) {
    for (const u of [2.67, 6.48]) bay(k, u * s, H)
    for (const [a, b] of [
      [0.93, 1.36],
      [3.98, 5.17],
      [7.79, L],
    ]) {
      const x = ((a + b) / 2) * s,
        w = b - a
      k.box(recess, x, H / 2, 0.097, w, H, 0.021)
      if (w > 0.6 && a > 7) arch(k, x, w - 0.082, H - 0.402)
      else trellis(k, x, 1.237, 0.145, w, 2.164, 0.203)
      for (const d of sides) k.box(chalk, x + (d * w) / 2, 1.215, 0.132, 0.046, 2.135, 0.049)
    }
    k.box(teal, ((L + 0.93) / 2) * s, 0.081, 0.139, L - 0.93, 0.151, 0.1)
    k.box(cream, ((L + 0.93) / 2) * s, 0.157, 0.149, L - 0.93, 0.032, 0.092)
    ivy(k, s * 4.573, 0.218, 0.248, s * 431, 1)
    k.box(chalk, s * 0.985, 1.151, 0.154, 0.109, 2.302, 0.123)
    k.box(jade, s * 1.057, 1.151, 0.152, 0.023, 2.302, 0.109)
  }
  k.box(chalk, 0, 2.25, 0.124, 1.914, 0.18, 0.104)
  cornice(k, L * 2, H)
}
function sea(k: Craft, L: number, H: number) {
  const count = 15,
    w = (L * 2) / count
  k.box(dayglass, 0, 1.526, -0.063, L * 2, 1.824, 0.029)
  k.box(jade, 0, 0.437, 0.014, L * 2, 0.872, 0.093)
  k.box(recess, 0, (H + 2.198) * 0.5, 0.027, L * 2, H - 2.198, 0.084)
  for (let i = 0; i < count; i++) {
    const x = w * (i + 0.5) - L
    const a = x - w / 2
    k.box(sage, a, 1.559, 0.043, 0.315, 1.654, 0.106)
    trellis(k, a, 1.251, 0.115, 0.279, 2.108, 0.196)
    for (const t of sides) k.box(chalk, a + t * 0.137, 1.197, 0.125, 0.038, 2.315, 0.052)
    frame(k, x, 1.539, 0.083, w - 0.32, 1.374, 0.068)
    frame(k, x, 1.539, 0.036, w - 0.406, 1.288, 0.024, 0xa99565)
    for (const t of sides) {
      k.box(teal, x + (t * (w - 0.334)) / 2, 1.523, 0.116, 0.016, 1.405, 0.022)
      k.box(brass, x + t * 0.22, 0.922, 0.109, 0.038, 0.091, 0.018)
      k.box(0x543926, x + t * 0.22, 0.954, 0.135, 0.063, 0.014, 0.062)
    }
    k.box(cream, x, 0.826, 0.095, w - 0.292, 0.064, 0.212)
    k.box(chalk, x, 0.797, 0.078, w - 0.32, 0.019, 0.181)
    trellis(k, x, 0.474, 0.096, w - 0.334, 0.554)
    // Cast iron perforated ventilator cover at the foot of each sash
    k.box(0x453f34, x, 0.052, 0.18, w, 0.104, 0.163)
    for (let j = 0; j < 17; j++) k.box(0x927a53, x + w * (j / 17 - 0.5), 0.111, 0.181, 0.032, 0.016, 0.171)
    if ([2, 6, 10, 13].includes(i)) ivy(k, a, 0.169, H - 0.397, 649 + i)
  }
  k.box(sage, L, 1.559, 0.04, 0.31, 1.654, 0.106)
  cornice(k, L * 2, H)
}
function ceiling(k: Craft, W: number, L: number, H: number) {
  k.box(recess, 0, H + 0.06, 0, 2 * W, 0.12, 2 * L)
  const step = L / 10,
    beam = 0.379
  for (let i = 0; i < 20; i++) {
    const z = -L + (i + 0.5) * step
    for (const s of sides) {
      const w = W - s * beam,
        x = beam + (s * w) / 2
      trellis(k, x, z, H - 0.026, w - 0.142, step - 0.077, 0.267, chalk, true)
      k.box(cream, x, H - 0.061, z + step / 2, w, 0.101, 0.098)
      k.box(sage, x, H - 0.115, z + step / 2, w, 0.022, 0.137)
      k.box(chalk, x, H - 0.141, z + step / 2, w, 0.031, 0.103)
      k.ring(cream, x, H - 0.061, z, 0.269, 0.018, half)
      k.ring(chalk, x, H - 0.076, z, 0.089, 0.013, half)
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5
        k.box(cream, x + 0.175 * Math.cos(a), H - 0.062, z + 0.175 * Math.sin(a), 0.176, 0.028, 0.031, -a)
      }
      if (i % 2 === (s + 1) / 2) {
        k.tube(cream, x, H - 0.071, z, 0.104, 0.037, 1.2)
        k.tube(brass, x, H - 0.125, z, 0.029, 0.084, 2.12)
        k.ball(light, x, H - 0.207, z, 0.059, 0.071, 0.059)
      }
    }
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        k.box(sage, beam + s * 0.079, H - 0.144, z + ((j - 1.5) * step) / 4, 0.012, 0.076, 0.17)
      }
  }
  k.box(chalk, beam, H - 0.118, 0, 0.151, 0.236, L * 2)
  k.box(cream, beam, H - 0.251, 0, 0.188, 0.029, L * 2)
  k.box(chalk, beam, H - 0.271, 0, 0.121, 0.013, L * 2)
}
function pantry(k: Craft) {
  k.box('20/2/1', 0, 0.433, 0.208, 1.311, 0.837, 0.411)
  for (const s of sides) {
    frame(k, s * 0.316, 0.418, 0.427, 0.543, 0.641, 0.037, 0xc39763)
    k.ball(brass, s * 0.093, 0.646, 0.456, 0.021)
  }
  k.box(0x664128, 0, 0.84, 0.24, 1.418, 0.046, 0.504)
  k.box('36', 0, 0.882, 0.235, 1.407, 0.044, 0.491)
  k.box(teal, 0, 1.477, 0.133, 1.234, 1.124, 0.166)
  for (let j = 0; j < 4; j++) {
    const y = 1.152 + j * 0.293
    k.box(cream, 0, y, 0.232, 1.357, 0.038, 0.254)
    if (j === 3) break
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const x = s * (0.089 + i * 0.144)
        k.tube(chalk, x, y + 0.064, 0.256, 0.044, 0.089, 1.28, 14)
        k.ring(jade, x, y + 0.097, 0.256, 0.055, 0.003, half)
        k.ring(chalk, x + 0.059, y + 0.073, 0.256, 0.018, 0.004)
      }
      k.rod(brass, [-0.645, y + 0.049, 0.344], [0.645, y + 0.049, 0.344], 0.009)
      k.box(cream, s * 0.659, 1.475, 0.244, 0.037, 1.156, 0.247)
    }
  }
  for (let j = 0; j < 9; j++) k.tube(chalk, -0.408, 0.916 + j * 0.014, 0.301, 0.127, 0.017, 1.11, 20)
  for (const x of [0.056, 0.367]) {
    const pot = new Craft()
    coffeePot(pot)
    k.merge(pot, x, 0.905, 0.326)
  }
}
function endWall(k: Craft, W: number, H: number, entrance: boolean) {
  for (const s of sides) {
    const w = W - 0.55,
      x = (W + 0.55) * s * 0.5
    k.box(recess, x, H / 2, 0.029, w, H, 0.071)
    trellis(k, x, 1.161, 0.083, w, 2.2)
    arch(k, s * 1.645, 0.926, H - 0.438)
    k.box(teal, x, 0.079, 0.127, w, 0.157, 0.12)
    k.box(chalk, x, 0.169, 0.123, w, 0.024, 0.11)
    ivy(k, s * 0.967, 0.179, H - 0.401, 41 + (s + 1) * 142 + (entrance ? 613 : 0))
  }
  if (entrance) {
    k.box(recess, 0, (2.04 + H) * 0.5, 0.036, 1.1, H - 2.04, 0.078)
    k.box('1', 0, 1.02, 0.063, 1.1, 2.04, 0.069)
    for (const s of sides) {
      k.box(chalk, 0.593 * s, 1.066, 0.093, 0.089, 2.132, 0.121)
      frame(k, s * 0.246, 0.523, 0.121, 0.403, 0.844, 0.034, 0x935c36)
    }
    k.box(chalk, 0, 2.083, 0.096, 1.1, 0.086, 0.123)
    // The lobby lies behind it, not the sea: ground glass with lamplight on it.
    k.tube(0xd9c7a0, 0, 1.496, 0.124, 0.21, 0.014, 1, 40, 0, half)
    for (const r of [0.218, 0.254]) k.ring(brass, 0, 1.496, 0.144, r, 0.016)
    for (let i = 0; i < 16; i++)
      k.ball(0x9e7138, 0.236 * Math.cos((i * pi) / 8), 1.496 + 0.236 * Math.sin((i * pi) / 8), 0.151, 0.007)
    k.box(brass, 0.452, 1.025, 0.122, 0.082, 0.266, 0.031)
    k.ball(brass, 0.453, 1.078, 0.179, 0.038)
  } else {
    k.box(recess, 0, H / 2, 0.029, 1.1, H, 0.071)
    pantry(k)
  }
  cornice(k, W * 2, H)
}

export function parisShell(k: Craft, root: T.Group, p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  k.box('10/3/9', 0, -0.049, 0, W * 2, 0.098, L * 2)
  for (const s of sides) {
    const wall = new Craft(),
      end = new Craft()
    if (s < 0) sea(wall, L, H)
    else restaurant(wall, L, H)
    k.merge(wall, s * W, 0, 0, -half * s)
    endWall(end, W, H, s > 0)
    k.merge(end, 0, 0, s * L, s > 0 ? pi : 0)
  }
  ceiling(k, W, L, H)
  for (const z of [-6.83, -2.28, 2.28, 6.83]) lit(root, -1.079, H - 0.336, z, 3.62, 6.27, 0xfff3db)
}
