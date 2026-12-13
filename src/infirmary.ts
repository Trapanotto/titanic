import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, rng, sides, type Finish } from './craft.ts'
import type { Room } from './manifest.ts'
import { enamel } from './yard.ts'
import { chair, clock, handles, ink, ivory, nickel, oak, rail, trim, walnut } from './wirelessWorkshop.ts'

type Block = (x: number, z: number, w: number, d: number) => void

const white = 0xebece4,
  marine = 0x2c5658,
  red = 0x9b3630,
  grey = 0xabb9b4,
  sage = 0x799990
const ceramic = new T.MeshStandardMaterial({ color: 0xf4f1e5, roughness: 0.214 })
const iron = new T.MeshStandardMaterial({ color: 0xe2e4da, roughness: 0.367, metalness: 0.18 })
const amber = new T.MeshStandardMaterial({ color: 0x6e3011, roughness: 0.172 })
const teal = new T.MeshStandardMaterial({ color: 0x0f4546, roughness: 0.127 })
const cobalt = new T.MeshStandardMaterial({ color: 0x1d416e, roughness: 0.125 })
const leather = new T.MeshStandardMaterial({ color: 0x593225, roughness: 0.511 })
const labels = [
  'TINCT.',
  'SYRUP.',
  'AQ. ROS.',
  'OL. RIC.',
  'MAGNES.',
  'SOD. BIC.',
  'ZINCI',
  'PULV.',
  'BORAX',
  'GLYCER.',
  'CALC.',
  'ALUM.',
]

function vessel(k: Craft, x: number, y: number, z: number, j: number, scale = 1) {
  const bottle = new Craft(),
    jar = j % 5 === 1
  const m = jar ? ceramic : j % 7 === 6 ? teal : j % 4 === 2 ? cobalt : amber
  const r = jar ? 0.055 : 0.041
  bottle.tube(m, 0, 0.079, 0, r, 0.154, 1, 18)
  bottle.tube(m, 0, 0.166, 0, r, 0.028, jar ? 1 : 0.456, 18)
  bottle.tube(m, 0, 0.191, 0, jar ? 0.055 : 0.018, 0.039)
  bottle.tube(jar ? ceramic : nickel, 0, 0.21, 0, jar ? 0.058 : 0.023, 0.012)
  bottle.tube(jar ? ceramic : 0xb08e62, 0, 0.222, 0, jar ? 0.033 : 0.017, 0.018)
  if (jar) bottle.ball(brass, 0, 0.238, 0, 0.014)
  bottle.box(cream, 0, 0.091, r, 0.067, 0.064, 0.005)
  bottle.box(enamel(labels[j % labels.length], true), 0, 0.091, r + 0.004, 0.066, 0.033, 0.005)
  for (const s of sides) bottle.tube(jar ? marine : m, 0, 0.092 + s * 0.041, 0, r + 0.001, 0.005)
  k.merge(bottle, x, y, z, 0, scale)
}
function bottleRack(k: Craft, w: number, rows: number, colour: Finish, sparse = false) {
  const rand = rng(1912)
  const h = 0.29 * rows,
    n = Math.floor(w / 0.149)
  k.box(colour, 0, h / 2, 0.018, w, h, 0.036)
  for (const s of sides) k.box(colour, (s * w) / 2, h * 0.5, 0.119, 0.044, h, 0.242)
  k.box(colour, 0, h + 0.048, 0.125, w + 0.112, 0.071, 0.308)
  for (let j = 0; j <= rows; j++) {
    const y = 0.29 * j
    k.box(colour, 0, y, 0.118, w, 0.026, 0.251)
    if (j === rows) break
    k.rod(brass, [-w * 0.5, y + 0.044, 0.224], [w * 0.5, y + 0.044, 0.224], 0.005)
    for (let i = 0; i < n; i++) {
      const x = w * ((i + 0.5) / n - 0.5)
      if (sparse && rand() > 0.548) continue
      vessel(k, x, y + 0.014, 0.126, n * j + i, 0.672 + rand() * 0.32)
    }
  }
}
function casework(k: Craft, w: number, colour: Finish) {
  k.box(colour, 0, 0.471, 0, w, 0.842, 0.522)
  k.box(marine, 0, 0.081, 0, w, 0.102, 0.559)
  k.box('36', 0, 0.918, 0, w + 0.041, 0.063, 0.591)
  const n = Math.ceil(w / 0.564),
    pitch = w / n
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5) - w / 2
    for (let j = 0; j < 4; j++) {
      const y = 0.226 + j * 0.189
      k.box(0x5a554e, x, y, 0.268, pitch - 0.016, 0.184, 0.018)
      k.box(colour, x, y, 0.284, pitch - 0.031, 0.171, 0.021)
      handles(k, x, y - 0.022, 0.296, 0.128)
      k.box(brass, x, y + 0.043, 0.297, 0.111, 0.04, 0.006)
      k.box(cream, x, y + 0.044, 0.302, 0.083, 0.021, 0.005)
    }
  }
}
function pitcher(k: Craft, x: number, y: number, z: number, scale = 1) {
  const a = new Craft()
  a.tube(ceramic, 0, 0.112, 0, 0.091, 0.224, 0.741, 24)
  a.tube(ceramic, 0, 0.232, 0, 0.067, 0.027, 1.157)
  a.ring(marine, 0, 0.249, 0, 0.076, 0.005, half)
  a.ring(ceramic, -0.077, 0.151, 0, 0.059, 0.012)
  a.rod(ceramic, [0.061, 0.206, 0], [0.086, 0.243, 0], 0.014)
  k.merge(a, x, y, z, 0, scale)
}
function washstand(k: Craft, f: Block, x = 0) {
  const a = new Craft()
  casework(a, 1.129, paint)
  a.tube(ceramic, 0, 1.011, 0, 0.161, 0.118, 1.254, 30)
  a.tube(0xa7bebc, 0, 1.071, 0, 0.18, 0.002, 1, 30)
  a.ring(marine, 0, 1.071, 0, 0.193, 0.011, half)
  a.tube(brass, 0, 1.093, -0.213, 0.014, 0.286)
  a.rod(brass, [0, 1.204, -0.213], [0, 1.204, -0.051], 0.014)
  a.tube(brass, 0, 1.178, -0.051, 0.014, 0.061)
  a.rod(brass, [-0.054, 1.239, -0.213], [0.054, 1.239, -0.213], 0.008)
  pitcher(a, 0.39, 0.951, -0.058)
  a.box(white, -0.369, 0.974, 0.036, 0.176, 0.042, 0.119)
  a.box(0xe7d4ad, -0.37, 1.006, 0.037, 0.11, 0.031, 0.082, 0.196)
  k.merge(a, x, 0, -4.121)
  f(x, -4.121, 1.167, 0.669)
}
const paint = 0xbccdc4
function linens(k: Craft, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = new Craft()
    a.box('32', 0, 0.027, 0, 0.271, 0.051, 0.17)
    a.tube(cream, 0, 0.028, 0.082, 0.026, 0.271, 1, 12, 0, 0, half)
    for (const d of sides) a.box(marine, 0.088 * d, 0.055, 0, 0.009, 0.002, 0.169)
    k.merge(a, x, y + i * 0.054, z, 0.104 * Math.sin(i))
  }
}
function cross(k: Craft, x: number, y: number, z: number) {
  k.box(white, x, y, z, 0.398, 0.398, 0.047)
  trim(k, x, y, z + 0.024, 0.398, 0.398, marine, 0.013, 0.025)
  for (const d of sides) k.box(red, x, y, z + 0.031, d > 0 ? 0.286 : 0.076, d < 0 ? 0.286 : 0.076, 0.009)
}
// Enamelled sanitary walls stop either side of the existing brass scuttle.
function walls(k: Craft, W: number, dispensary: boolean) {
  k.box('11/2/3', 0, 0.026, -2.295, W * 2 - 0.014, 0.009, 4.442)
  for (const s of sides) {
    const wall = new Craft()
    wall.box(dispensary ? 0xe3ddc9 : 0xefece2, 0, 1.243, 0.019, 4.413, 2.481, 0.038)
    const w = 4.413 / 16
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 16; i++) {
        wall.box(j === 5 ? paint : white, (i - 7.5) * w, 0.212 + j * 0.179, 0.051, w - 0.004, 0.175, 0.024)
      }
    for (const [h, b, d] of [
      [0.086, 0.104, 0.071],
      [1.21, 0.05, 0.089],
      [2.389, 0.121, 0.081],
    ]) {
      wall.box(dispensary ? oak : marine, 0, h, d / 2, 4.414, b, d)
      wall.box(dispensary ? rail : grey, 0, h + b * 0.5, d, 4.414, 0.012, 0.013)
    }
    k.merge(wall, s * W, 0, -2.288, -s * half)
    k.box(0xedeadf, s * (W + 0.4) * 0.5, 1.271, -4.469, W - 0.4, 2.462, 0.047)
    k.box(dispensary ? walnut : sage, s * (W + 0.4) * 0.5, 1.219, -4.42, W - 0.4, 0.054, 0.057)
  }
  k.box(white, 0, 2.236, -4.464, 0.812, 0.536, 0.052)
  k.box(white, 0, 0.63, -4.464, 0.812, 1.228, 0.052)
  k.box(marine, 0, 0.106, -4.421, W * 2, 0.156, 0.048)
}
function caster(k: Craft, x: number, z: number) {
  k.tube(nickel, x, 0.133, z, 0.016, 0.081)
  k.ring(dark, x, 0.073, z, 0.039, 0.009)
  k.tube(nickel, x, 0.073, z, 0.034, 0.021, 1, 12, 0, half)
  k.tube(brass, x, 0.073, z, 0.009, 0.034, 1, 12, 0, half)
}
function furnishings(k: Craft, W: number, c: Room) {
  k.box(ivory, 0, 2.507, -2.272, 2 * W, 0.062, 4.438)
  for (const s of sides) {
    k.box(white, 0, 2.459, -2.25 + s * 1.122, 2 * W, 0.086, 0.11)
    k.rod(nickel, [-W, 2.376, -2.25 + s * 1.122], [W, 2.376, -2.25 + s * 1.122], 0.015)
    for (let j = -3; j <= 3; j++)
      k.tube(brass, 0.443 * j, 2.376, -2.25 + s * 1.122, 0.022, 0.026, 1, 12, 0, 0, half)
  }
  if (c.dir === c.side) {
    trim(k, 0, 1.64, -4.402, 0.817, 0.838, sage, 0.043, 0.033)
    trim(k, 0, 1.64, -4.382, 0.789, 0.808, white, 0.017, 0.013)
  } else {
    k.box(paint, 0, 1.639, -4.361, 1.214, 0.898, 0.05)
    trim(k, 0, 1.637, -4.32, 1.21, 0.87, iron, 0.049, 0.04)
    k.box(enamel('S U R G E R Y'), 0, 1.87, -4.319, 0.789, 0.15, 0.012)
    k.rod(nickel, [-0.512, 1.661, -4.255], [0.512, 1.661, -4.255], 0.012)
    for (let i = -1; i <= 1; i++) {
      k.box(cream, i * 0.314, 1.493, -4.247, 0.264, 0.347, 0.049)
      for (const s of sides) k.box(marine, i * 0.314, 1.374 + 0.014 * s, -4.219, 0.263, 0.011, 0.004)
    }
  }
  if (c.title === 'Krankenstation' || c.title === 'Isolierzimmer') {
    for (const s of sides) {
      if (s === 1 && c.title === 'Isolierzimmer') continue
      const b = new Craft()
      b.box(marine, 0, 1.701, 0.117, 0.432, 0.588, 0.031)
      b.box(ivory, 0, 1.701, 0.143, 0.399, 0.552, 0.024)
      b.box(enamel('WHITE STAR LINE', true), 0, 1.92, 0.161, 0.345, 0.067, 0.011)
      b.box(nickel, 0, 1.991, 0.156, 0.139, 0.05, 0.026)
      for (let j = -4; j <= 4; j++) {
        b.box(grey, 0, 1.658 + 0.042 * j, 0.161, 0.353, 0.004, 0.003)
        b.box(grey, j * 0.037, 1.659, 0.161, 0.004, 0.366, 0.003)
      }
      for (let j = 0; j < 8; j++)
        b.rod(
          red,
          [(j - 4) * 0.037, 1.661 + 0.089 * Math.sin(1.481 * j), 0.164],
          [(j - 3) * 0.037, 1.661 + 0.089 * Math.sin(1.481 * (j + 1)), 0.164],
          0.0024,
          5,
        )
      k.merge(b, s * W, 0, -2.546, -s * half)
      k.rod(nickel, [s * (W - 0.13), 1.754, -3.289], [s * (W - 0.13), 2.396, -3.289], 0.01)
      k.box(walnut, s * (W - 0.121), 1.739, -3.289, 0.121, 0.128, 0.125)
      k.ball(brass, s * (W - 0.185), 1.739, -3.289, 0.029)
    }
  }
}
function bed(k: Craft, f: Block, x: number, z: number, cover: Finish, number: number) {
  const a = new Craft()
  a.shade(0, 0, 1.375, 2.492, 0.036)
  a.box(iron, 0, 0.462, 0, 0.856, 0.079, 1.965)
  a.box('32', 0, 0.557, 0, 0.85, 0.128, 1.922)
  a.box(cover, 0, 0.677, 0.228, 0.834, 0.107, 1.462)
  for (const s of sides) {
    a.box(cover, s * 0.426, 0.593, 0.228, 0.052, 0.188, 1.451)
    a.tube(cover, s * 0.401, 0.685, 0.228, 0.045, 1.462, 1, 14, 0, half)
    a.rod(cream, [s * 0.438, 0.522, -0.483], [s * 0.438, 0.522, 0.962], 0.011)
  }
  a.box('32', 0, 0.735, -0.43, 0.864, 0.035, 0.221)
  for (let j = 0; j < 3; j++) a.box(marine, 0, 0.755, -0.404 + j * 0.018, 0.846, 0.002, 0.007)
  for (const s of sides)
    for (const t of [-1, 0, 1])
      a.box(s === 1 ? cream : marine, 0, 0.732, 0.29 + s * 0.471 + t * 0.024, 0.836, 0.002, 0.011)
  a.ball('32', 0, 0.709, -0.735, 0.394, 0.089, 0.196)
  a.box(cream, 0, 0.69, -0.746, 0.683, 0.093, 0.28)
  for (const s of sides) {
    const h = s > 0 ? 0.951 : 1.193
    for (const d of sides) {
      caster(a, d * 0.424, s * 0.981)
      a.tube(iron, d * 0.424, h / 2 + 0.075, s * 0.981, 0.021, h - 0.151)
      a.tube(nickel, d * 0.424, h - 0.033, s * 0.981, 0.026, 0.067)
      a.ball(brass, d * 0.424, h + 0.031, s * 0.981, 0.037)
      a.rod(iron, [d * 0.424, 0.394, s * 0.969], [d * 0.424, 0.231, s * 0.791], 0.014)
    }
    for (const y of [0.379, 0.607, h - 0.091]) a.rod(iron, [-0.422, y, s * 0.981], [0.422, y, s * 0.981], 0.015)
    for (let j = -3; j <= 3; j++) {
      const u = j * 0.103
      a.tube(iron, u, (h + 0.509) * 0.5, s * 0.983, 0.009, h - 0.693, 1, 10)
      a.tube(nickel, u, h - 0.164, s * 0.983, 0.014, 0.071)
      if (j < 3) a.ring(iron, u + 0.0515, h - 0.156, s * 0.983, 0.049, 0.005)
    }
  }
  a.box(enamel('No.  ' + number, true), 0, 0.812, 1.001, 0.224, 0.096, 0.018)
  a.rod(nickel, [-0.116, 0.849, 0.99], [0.116, 0.849, 0.99], 0.006)
  k.merge(a, x, 0, z)
  f(x, z, 0.917, 2.079)
}
function bedside(k: Craft, f: Block, x: number, z: number) {
  const a = new Craft()
  a.box(paint, 0, 0.422, 0, 0.469, 0.684, 0.412)
  a.box('36', 0, 0.789, 0, 0.529, 0.056, 0.461)
  for (const h of [0.37, 0.658]) {
    a.box(white, 0, h, 0.217, 0.42, h < 0.5 ? 0.354 : 0.156, 0.023)
    handles(a, 0, h, 0.227)
  }
  pitcher(a, -0.097, 0.819, -0.025, 0.703)
  a.tube(ceramic, 0.11, 0.866, 0.04, 0.039, 0.093)
  a.ring(marine, 0.11, 0.914, 0.04, 0.039, 0.003, half)
  k.merge(a, x, 0, z, pi)
  f(x, z, 0.528, 0.461)
}
function ward(k: Craft, f: Block, W: number, alone: boolean) {
  const x = W - 0.589
  bed(k, f, -x, -2.067, alone ? 0xa3bbb2 : 0x467676, 1)
  bedside(k, f, -x, -0.698)
  if (!alone) {
    bed(k, f, x, -2.067, 0x879ba5, 2)
    bedside(k, f, x, -0.698)
  } else {
    const stand = new Craft()
    casework(stand, 1.221, paint)
    linens(stand, -0.368, 0.95, 0, 4)
    for (let j = 0; j < 3; j++) vessel(stand, 0.337 - j * 0.128, 0.955, 0, 4 + j, 0.91)
    k.merge(stand, W - 0.379, 0, -3.51, -half)
    f(W - 0.379, -3.51, 0.718, 1.23)
    const screen = new Craft()
    for (let j = 0; j < 3; j++) {
      const panel = new Craft()
      for (const s of sides) {
        panel.tube(iron, 0.277 * s, 0.963, 0, 0.014, 1.752)
        panel.ball(nickel, 0.277 * s, 1.842, 0, 0.022)
        panel.rod(iron, [0.278 * s, 0.057, -0.106], [0.278 * s, 0.057, 0.106], 0.015)
      }
      for (const h of [0.262, 1.803]) panel.rod(iron, [-0.277, h, 0], [0.277, h, 0], 0.013)
      for (let n = 0; n < 21; n++) {
        const u = (n - 10) * 0.025
        panel.box(n % 2 ? 0xc4d8cf : 0xd9e6df, u, 1.039, 0, 0.038, 1.462, 0.014, n % 2 ? 0.449 : -0.449)
        if (n % 3 === 1) panel.ring(brass, u, 1.779, 0, 0.029, 0.005, 0, half)
      }
      for (const h of [0.37, 1.714]) panel.box(sage, 0, h, 0.023, 0.513, 0.022, 0.005)
      screen.merge(panel, (j - 1) * 0.515, 0, 0, j % 2 ? -0.333 : 0.333)
    }
    k.merge(screen, 0.719, 0, -1.818, -half)
    f(0.719, -1.818, 0.298, 1.659)
    k.tube(iron, 1.372, 0.365, -2.636, 0.17, 0.637, 0.958)
    k.tube(marine, 1.372, 0.678, -2.636, 0.171, 0.041)
    k.ball(nickel, 1.372, 0.711, -2.636, 0.041, 0.027, 0.041)
    f(1.372, -2.636, 0.37, 0.37)
    k.box(enamel('ISOLATION', true), W - 0.109, 1.879, -3.426, 0.786, 0.202, 0.032, -half)
  }
  washstand(k, f)
  cross(k, -1.071, 1.639, -4.385)
  clock(k, 0.938, 1.907, -4.379, 0.944)
}

function trolley(k: Craft, x: number, z: number) {
  const a = new Craft()
  for (const s of sides)
    for (const t of sides) {
      caster(a, s * 0.331, t * 0.206)
      a.tube(nickel, s * 0.331, 0.543, t * 0.206, 0.013, 0.813)
      a.ball(brass, s * 0.331, 0.962, t * 0.206, 0.018)
    }
  for (const h of [0.326, 0.851]) {
    a.box(iron, 0, h, 0, 0.671, 0.026, 0.421)
    for (const s of sides) {
      a.box(white, 0, h + 0.026, s * 0.21, 0.676, 0.041, 0.019)
      a.box(white, s * 0.337, h + 0.026, 0, 0.018, 0.041, 0.423)
    }
  }
  for (const d of sides) a.rod(nickel, [0.33 * d, 0.949, -0.205], [0.33 * d, 0.949, 0.205], 0.011)
  linens(a, -0.136, 0.341, 0, 4)
  for (let j = 0; j < 3; j++) vessel(a, 0.164 - j * 0.127, 0.866, -0.071, j, 0.614)
  a.ball(ceramic, -0.032, 0.891, 0.096, 0.163, 0.027, 0.067)
  for (let j = 0; j < 4; j++) a.tube(cream, -0.117 + j * 0.049, 0.925, 0.086, 0.023, 0.086, 1, 12, 0, half)
  k.merge(a, x, 0, z, -half)
}
function treatment(k: Craft, f: Block, W: number) {
  const x = -0.718,
    z = -2.345
  const a = new Craft()
  a.shade(0, 0, 1.503, 2.429, 0.037)
  for (const s of sides) {
    a.box(iron, 0, 0.127, s * 0.564, 0.668, 0.102, 0.112)
    for (const t of sides) {
      a.tube(dark, t * 0.286, 0.068, s * 0.564, 0.054, 0.064)
      a.tube(nickel, t * 0.286, 0.119, s * 0.564, 0.021, 0.091)
    }
    a.rod(sage, [0, 0.144, s * 0.564], [0, 0.335, s * 0.024], 0.047)
    a.box(iron, s * 0.276, 0.755, 0.089, 0.052, 0.102, 1.512)
    a.tube(nickel, s * 0.322, 0.848, -0.411, 0.073, 0.058, 1, 16, 0, 0, half)
    a.tube(brass, s * 0.361, 0.848, -0.411, 0.026, 0.037, 1, 10, 0, 0, half)
  }
  a.box(iron, 0, 0.139, 0, 0.166, 0.126, 1.136)
  a.tube(iron, 0, 0.418, 0, 0.147, 0.488, 0.79)
  a.tube(nickel, 0, 0.639, 0, 0.095, 0.213)
  for (const y of [0.252, 0.422, 0.588]) a.ring(nickel, 0, y, 0, 0.137, 0.011, half)
  a.rod(nickel, [0, 0.511, 0], [0.308, 0.511, 0], 0.016)
  a.ring(rail, 0.309, 0.51, 0, 0.131, 0.013, 0, half)
  for (let i = 0; i < 4; i++) {
    const t = i * half
    a.rod(nickel, [0.309, 0.511, 0], [0.309, 0.511 + Math.cos(t) * 0.128, Math.sin(t) * 0.128], 0.008)
  }
  for (const [depth, length, h, angle] of [
    [-0.702, 0.628, 0.972, 0.365],
    [-0.063, 0.653, 0.861, 0],
    [0.573, 0.586, 0.856, 0.037],
  ]) {
    a.box(nickel, 0, h - 0.043, depth, 0.714, 0.052, length, 0, angle)
    a.box(leather, 0, h + 0.011, depth, 0.686, 0.076, length - 0.017, 0, angle)
    for (const s of sides)
      a.tube(leather, s * 0.339, h + 0.012, depth, 0.038, length - 0.027, 1, 12, 0, half + angle)
  }
  a.box('32', 0, 0.922, 0.138, 0.689, 0.032, 0.711)
  a.tube(cream, 0, 1.113, -0.88, 0.067, 0.534, 1, 20, 0, 0, half)
  for (const s of sides) a.ring(sage, s * 0.21, 1.113, -0.88, 0.068, 0.004, 0, half)
  k.merge(a, x, 0, z)
  f(x, z, 0.782, 2.013)
  washstand(k, f, 0.324)
  trolley(k, W - 0.424, -0.701)
  f(W - 0.424, -0.701, 0.53, 0.742)
  const b = new Craft()
  casework(b, 1.761, paint)
  const shelves = new Craft()
  bottleRack(shelves, 1.576, 3, iron, true)
  b.merge(shelves, 0, 1.204, -0.221)
  linens(b, 0.56, 0.95, 0.092, 3)
  b.tube(iron, -0.306, 1.076, 0.036, 0.174, 0.244)
  b.tube(nickel, -0.306, 1.208, 0.036, 0.185, 0.031)
  b.ring(nickel, -0.306, 1.242, 0.036, 0.052, 0.008)
  b.box(enamel('DRESSINGS', true), -0.306, 1.085, 0.208, 0.138, 0.053, 0.008)
  k.merge(b, W - 0.39, 0, -2.288, -half)
  f(W - 0.39, -2.288, 0.731, 1.793)
  cross(k, -0.937, 1.669, -4.386)
  clock(k, 0.989, 1.649, -4.41)
  const chart = new Craft()
  chart.box(walnut, 0, 1.541, 0.112, 0.713, 0.942, 0.041)
  chart.box(cream, 0, 1.541, 0.143, 0.666, 0.89, 0.031)
  const letters = ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P', 'F E L O P Z D']
  for (const [j, word] of letters.entries())
    chart.box(
      enamel(word, true),
      0,
      1.842 - 0.114 * j,
      0.167,
      j === 0 ? 0.131 : 0.343,
      0.119 - j * 0.009,
      0.007,
    )
  k.merge(chart, -W, 0, -1.321, half)
}

function balance(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  a.box(rail, 0, 0.021, 0, 0.603, 0.042, 0.222)
  a.box(oak, 0, 0.051, 0, 0.561, 0.021, 0.194)
  a.tube(brass, 0, 0.089, 0, 0.073, 0.068, 0.439)
  a.tube(brass, 0, 0.279, 0, 0.016, 0.377)
  for (const h of [0.102, 0.156, 0.374, 0.428]) a.tube(brass, 0, h, 0, 0.025, 0.019)
  a.ball(brass, 0, 0.502, 0, 0.031)
  a.tube(nickel, 0, 0.45, 0, 0.023, 0.058, 1, 14, 0, half)
  a.rod(brass, [-0.249, 0.429, 0], [0, 0.45, 0], 0.008)
  a.rod(brass, [0, 0.45, 0], [0.249, 0.429, 0], 0.008)
  a.rod(nickel, [0, 0.443, 0.026], [0.011, 0.217, 0.026], 0.004)
  for (const s of sides) {
    a.ring(brass, s * 0.244, 0.415, 0, 0.016, 0.004)
    a.tube(brass, s * 0.244, 0.161, 0, 0.063, 0.024, 1.39, 24)
    a.ring(brass, s * 0.244, 0.174, 0, 0.088, 0.004, half)
    for (let i = 0; i < 3; i++) {
      const t = (2 * pi * i) / 3
      a.rod(
        nickel,
        [s * 0.244, 0.406, 0],
        [s * 0.244 + 0.086 * Math.cos(t), 0.177, 0.086 * Math.sin(t)],
        0.0019,
      )
    }
  }
  k.merge(a, x, y, z)
}
function dispensary(k: Craft, f: Block, W: number) {
  for (const s of sides) {
    const a = new Craft(),
      shelf = new Craft()
    casework(a, 2.576, oak)
    bottleRack(shelf, 2.487, 4, walnut, s === 1)
    a.merge(shelf, 0, 1.075, -0.224)
    a.box(enamel(s < 0 ? 'DISPENSARY' : 'WHITE STAR LINE'), 0, 2.289, -0.071, 1.023, 0.147, 0.021)
    if (s < 0) {
      balance(a, 0.433, 0.951, 0.106)
      a.tube(ceramic, -0.442, 1.038, 0.053, 0.093, 0.154, 1.441, 24)
      a.ring(marine, -0.442, 1.117, 0.053, 0.133, 0.006, half)
      a.rod(cream, [-0.478, 1.106, 0.053], [-0.294, 1.277, 0.03], 0.018)
      a.box(oak, 0.968, 0.984, 0.063, 0.281, 0.071, 0.197)
      for (let i = 0; i < 5; i++) {
        const x = 0.877 + i * 0.046
        a.tube(brass, x, 1.044, 0.061, 0.019, 0.065 - i * 0.007)
        a.ball(brass, x, 1.079 - i * 0.004, 0.061, 0.011)
      }
      for (let i = 0; i < 3; i++) vessel(a, -0.716 - 0.127 * i, 0.95, 0.122, i + 3, 0.761)
    } else {
      linens(a, 0.908, 0.951, 0.088, 2)
      ink(a, 0.131, 0.957, 0.085)
      for (let j = 0; j < 6; j++) {
        a.box(j % 2 ? 0xdbca9e : 0xe3d8ba, -1.052 + j * 0.107, 1.011, 0.068, 0.096, 0.121, 0.107)
        a.box(walnut, -1.052 + j * 0.107, 1.074, 0.068, 0.013, 0.004, 0.11)
      }
      a.box(cream, 0.513, 0.956, 0.056, 0.252, 0.009, 0.304)
      a.rod(rail, [0.408, 0.963, 0.084], [0.612, 0.966, 0.123], 0.005)
    }
    k.merge(a, W * s - s * 0.389, 0, -1.799, -s * half)
    f(s * (W - 0.389), -1.799, 0.738, 2.622)
  }
  washstand(k, f)
  clock(k, -1.041, 1.747, -4.393)
  cross(k, 1.037, 1.747, -4.382)
  chair(k, 0.584, -2.305, -half, true)
  f(0.584, -2.305, 0.481, 0.491)
}
export function infirmary(c: Room, k: Craft, block: Block) {
  const W = c.w / 2 - 0.077
  walls(k, W, c.title === 'Apotheke')
  furnishings(k, W, c)
  switch (c.title) {
    case 'Krankenstation':
      ward(k, block, W, false)
      break
    case 'Isolierzimmer':
      ward(k, block, W, true)
      break
    case 'Apotheke':
      dispensary(k, block, W)
      break
    case 'Behandlungszimmer':
      treatment(k, block, W)
      break
  }
}
