import * as T from 'three'
import { Craft, brass, cream, dayglass, half, pi, sides, lit, type Tick } from './craft.ts'
import { aperture, collar } from './lightOpenings.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import {
  arch,
  post,
  lapis,
  jade,
  teak,
  bronze,
  saffron,
  pendant,
  screen,
  tiledPanel,
  tiling,
} from './bathOrnament.ts'
import {
  dressingTable,
  fountain,
  divan,
  damascus,
  canvasChair,
  washSlab,
  lightCabinet,
  bench,
  towels,
  flask,
  shower,
  vapour,
} from './bathFittings.ts'
import { portal } from './foyer.ts'
import { company } from './company.ts'
import { entranceNotice, showerCurtain, fittings, radiator, switchboard, tiledStrip } from './bathDetails.ts'

export const bathRooms = [
  { name: 'Kühlraum', x: -3.596, z: -5.683, yaw: 0.391 },
  { name: 'Elektrisches Bad', x: 2.663, z: -9.212, yaw: -0.948 },
  { name: 'Wasch- und Massageraum 1', x: 2.348, z: -4.12, yaw: -1.289 },
  { name: 'Wasch- und Massageraum 2', x: 2.348, z: 0.38, yaw: -1.131 },
  { name: 'Temperierraum', x: 2.117, z: 4.605, yaw: -2.446 },
  { name: 'Heißluftbad', x: 2.254, z: 7.942, yaw: 3.19 },
  { name: 'Dampfbad', x: 4.781, z: 7.938, yaw: 3.161 },
]
const fountainZ = -7.43
export function bathAction(view: { x: number; z: number; yaw: number }, on = false) {
  const dx = view.x + 5.605,
    dz = view.z - fountainZ
  if (
    dx > 0 &&
    dx < 1.751 &&
    Math.abs(dz) < 0.933 &&
    dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw) > 0.585 * Math.hypot(dx, dz)
  )
    return {
      kind: 'fountain',
      target: on ? 'close' : 'open',
      label: on ? 'Trinkbrunnen schließen' : 'Trinkbrunnen öffnen',
    }
}

// Local +x faces the ship's starboard shell. The cooler is inboard of the two
// washing rooms. The centre aisle also preserves both through routes on F deck.
const passage = 1.091,
  corner = -1.524,
  recess = -2.872,
  warm = 2.077,
  hot = 7.077

function shell(k: Craft, f: Floor, p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  k.box(tiling('plain', 10, 19), 0, -0.059, 0, 2 * W, 0.118, 2 * L)
  k.box(cream, 0, H + 0.07, 0, 2 * W, 0.14, 2 * L)
  const ports = [-9.332, -7.126, -3.338, 0.693, 3.335, 5.875]
  const wall = (fixed: number, left: number, right: number, cross = false, thickness = 0.113) => {
    const a = new Craft(),
      width = right - left
    const repeats = Math.max(0.125, Math.round(width * 6) / 8)
    const tiles = tiling('plain', repeats, 2)
    if (!cross && fixed > W)
      a.put(
        aperture(
          width,
          H,
          1.882 - H / 2,
          0.278,
          ports.map((z) => -z),
        ),
        tiles,
        [0, H / 2, 0],
        [1, 1, thickness],
      )
    else a.box(tiles, 0, H / 2, 0, width, H, thickness)
    for (const [y, h, color] of [
      [0.082, 0.152, lapis],
      [0.146, 0.015, brass],
      [0.877, 0.037, jade],
      [0.924, 0.018, lapis],
      [2.491, 0.054, jade],
      [2.59, 0.086, lapis],
    ]) {
      a.box(color, 0, y, 0, width, h, thickness + 0.018)
    }
    const x = cross ? (left + right) / 2 : fixed,
      z = cross ? fixed : (left + right) / 2
    k.merge(a, x, 0, z, cross ? 0 : half)
    f.add(x, z, cross ? width : thickness, cross ? thickness : width)
  }
  for (const s of sides) {
    wall(s * (W + 0.061), -L, L)
    if (s > 0) wall(L + 0.061, -W, W, true)
    else {
      wall(-L - 0.061, -W, -0.93, true)
      wall(-L - 0.061, 0.93, W, true)
      k.box(cream, 0, (2.374 + H) / 2, -L - 0.061, 1.86, H - 2.374, 0.113)
    }
    const g = new Craft()
    portal(g, 0, 0, 0, s === 1 ? 'F DECK' : 'STAIRCASE', s === -1)
    k.merge(g, 0, 0, s * (L - 0.105), s === 1 ? 0 : pi)
  }
  type Gap = [number, string, boolean?]
  function divide(fixed: number, left: number, right: number, gaps: Gap[], cross = false) {
    let start = left
    for (const [at, title, rich = false] of gaps) {
      wall(fixed, start, at - 0.631, cross)
      const x = cross ? at : fixed,
        z = cross ? fixed : at
      const yaw = cross ? pi : fixed < 0 ? half : -half
      arch(
        k,
        x,
        z,
        yaw,
        title,
        rich,
        rich && cross ? (fixed === hot ? 'TEMPERATE ROOM' : 'STAIRCASE') : 'PASSAGE',
      )
      for (const [y, h, col] of [
        [2.491, 0.054, jade],
        [2.59, 0.086, lapis],
      ])
        k.box(col, x, y, z, cross ? 1.275 : 0.134, h, cross ? 0.134 : 1.275)
      k.box(cream, x, (2.301 + H) / 2, z, cross ? 1.282 : 0.123, H - 2.301, cross ? 0.123 : 1.282)
      for (const s of sides) f.add(x + (cross ? 0.665 * s : 0), z + (cross ? 0 : 0.665 * s), 0.151, 0.213)
      start = at + 0.631
    }
    wall(fixed, start, right, cross)
  }
  // Non-public casing alongside the baths. Its steps follow the side of the cooling room.
  f.add((-W + recess) / 2, (L + corner) / 2, W + recess, L - corner)
  wall(corner, -W, recess, true)
  wall(recess, corner, L)
  wall(warm, recess, -passage, true)
  wall(hot, recess, -passage, true)
  f.add((recess - passage) / 2, (hot + L) / 2, -passage - recess, L - hot)
  divide(-passage, -L, warm, [
    [-9.836, 'COOLING ROOM', true],
    [-2.529, 'COOLING ROOM', true],
  ])
  divide(passage, -L, warm, [
    [-9.716, 'ELECTRIC BATH'],
    [-7.09, 'LINEN'],
    [-4.234, 'SHAMPOO  I'],
    [0.374, 'SHAMPOO  II'],
  ])
  for (const z of [-8.53, -5.799, -1.893, warm]) wall(z, passage, W, true)
  divide(warm, -passage, passage, [[0, 'TEMPERATE ROOM', true]], true)
  wall(-passage, hot, L)
  tiledPanel(k, passage - 0.062, (hot + L) / 2, L - hot, -half)
  entranceNotice(k, passage - 0.191, 8.762)
  wall(passage, hot, L)
  wall(3.618, hot, L)
  divide(hot, -passage, passage, [[0, 'TEMPERATE ROOM', true]], true)
  divide(
    hot,
    passage,
    W,
    [
      [2.301, 'HOT ROOM'],
      [4.854, 'STEAM ROOM'],
    ],
    true,
  )
  // Brass sash and deep round light in the hull, separate from the simulated lights in the cooling room.
  for (const z of ports) {
    k.put(collar(0.326, 0.269), bronze, [W - 0.061, 1.882, z], [1, 1, 0.125], [0, half, 0])
    k.tube(dayglass, W - 0.131, 1.882, z, 0.276, 0.033, 1, 36, 0, 0, half)
    k.ring(brass, W - 0.159, 1.882, z, 0.299, 0.024, 0, half)
    for (let i = 0; i < 10; i++) {
      const u = Math.sin((i * pi) / 5),
        v = Math.cos((i * pi) / 5)
      k.tube(brass, W - 0.164, 1.882 + 0.316 * u, z + 0.316 * v, 0.017, 0.035, 1, 6, 0, 0, half)
    }
    for (const s of sides) {
      k.box(brass, W - 0.186, 1.882, z + 0.34 * s, 0.096, 0.084, 0.094)
      k.tube(brass, W - 0.243, 1.881, z + 0.342 * s, 0.012, 0.141)
    }
  }
  for (const s of sides) {
    k.box(teak, s * 0.86, 0.004, 0, 0.058, 0.007, 2 * L)
    k.box(brass, s * 0.755, 0.004, 0, 0.017, 0.007, 2 * L)
    k.box(teak, s * 0.993, H - 0.094, 0, 0.112, 0.174, 2 * L)
  }
  for (let i = -5; i <= 5; i++) {
    const z = i * 2.068
    k.box(teak, 0, H - 0.092, z, 2.021, 0.156, 0.101)
    k.box(brass, 0, H - 0.154, z, 2.035, 0.022, 0.123)
    if (i < 5) pendant(k, 0, H, z + 1.034, true)
  }
  // Vent grilles screen the hot-air plant next to the public entry.
  for (const z of [8.163, 9.947]) {
    k.box(teak, -0.987, 1.298, z, 0.151, 2.249, 1.553)
    k.box(0x201b19, -0.904, 1.328, z, 0.019, 1.981, 1.334)
    for (let i = 0; i < 26; i++) k.box(bronze, -0.875, 0.424 + i * 0.073, z, 0.097, 0.023, 1.32, 0, 0, 0.546)
    for (const s of sides) {
      k.box(brass, -0.896, 1.328, z + s * 0.67, 0.047, 2.01, 0.021)
      k.box(brass, -0.896, 1.328 + s, z, 0.044, 0.019, 1.365)
    }
  }
}

function cooler(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  const mid = (-W - passage) / 2,
    span = W - passage,
    depth = L + corner,
    z = (corner - L) / 2
  k.box(tiling('star', 5, 10), mid, 0.001, z, span, 0.002, depth)
  k.box(
    tiling('star', 2, 4),
    (recess - passage) / 2,
    0.001,
    (warm + corner) / 2,
    -recess - passage,
    0.002,
    warm - corner,
  )
  k.box(0x7c2925, mid, H - 0.038, z, span, 0.076, depth)
  k.box(
    0x7c2925,
    (recess - passage) / 2,
    H - 0.038,
    (warm + corner) / 2,
    -recess - passage,
    0.076,
    warm - corner,
  )
  tiledPanel(k, -W, z, depth, half)
  tiledPanel(k, mid, -L, span, 0)
  tiledPanel(k, (-W + recess) / 2, corner - 0.054, W + recess, pi)
  tiledPanel(k, recess + 0.056, (corner + warm) / 2, warm - corner, half)
  tiledPanel(k, (recess - passage) / 2, warm - 0.059, -recess - passage, pi)
  for (const [a, b] of [
    [-L, -10.595],
    [-9.068, -3.288],
    [-1.776, warm],
  ])
    tiledPanel(k, -passage - 0.059, (a + b) / 2, b - a, -half)
  for (const s of sides) {
    const x = mid + s * 0.996
    k.box(teak, x, H - 0.127, z, 0.141, 0.127, depth)
    k.box(brass, x, H - 0.17, z, 0.155, 0.041, depth)
    k.box(brass, mid + s * (span / 2 - 0.166), H - 0.151, z, 0.133, 0.153, depth)
    k.box(lapis, mid + s * (span / 2 - 0.216), 0.003, z, 0.093, 0.003, depth - 0.374)
    k.box(saffron, mid + s * (span / 2 - 0.286), 0.003, z, 0.019, 0.003, depth - 0.374)
    k.box(lapis, mid, 0.003, z + s * (depth / 2 - 0.177), span - 0.345, 0.003, 0.081)
  }
  for (let i = 0; i <= 5; i++) {
    const cz = -L + 0.128 + (i * (depth - 0.256)) / 5
    k.box(teak, mid, H - 0.117, cz, span, 0.116, 0.148)
    k.box(brass, mid, H - 0.18, cz, span, 0.035, 0.134)
    for (const s of sides) k.box(saffron, mid, H - 0.164, cz + s * 0.096, span, 0.056, 0.012)
    if (i === 5) continue
    const y = H - 0.088
    for (const axis of [-1.661, 0, 1.661]) {
      const center = mid + axis
      pendant(k, center, y, cz + 0.982, axis !== 0)
      k.tube(saffron, center, y - 0.008, cz + 0.982, 0.289, 0.023, 1, 8, pi / 8)
      k.tube(lapis, center, y - 0.021, cz + 0.982, 0.213, 0.025, 1, 8, pi / 8)
    }
  }
  for (const [x, sz] of [
    [-4.609, -4.218],
    [-2.614, -6.354],
  ]) {
    post(k, x, sz)
    f.add(x, sz, 0.208, 0.208)
  }
  for (const sz of [-9.578, -5.448, -2.981]) screen(k, -W, sz, half)
  for (const sz of [-7.662, -5.317]) screen(k, -passage - 0.057, sz, -half)
  dressingTable(k, mid, -L)
  f.add(mid, -L + 0.436, 1.794, 0.841)
  fountain(k, root, ticks, -W, fountainZ)
  f.add(-W + 0.438, fountainZ, 0.921, 1.143)
  for (const [i, [x, sz]] of [
    [-5.449, -9.617],
    [-5.449, -5.391],
    [-5.449, -2.973],
    [-1.759, -7.658],
    [-1.759, -5.195],
  ].entries()) {
    divan(k, x, sz, x < -3 ? 1 : -1, i)
    f.add(x, sz, 0.809, 1.942)
  }
  for (const [i, [x, sz]] of [
    [-5.416, -4.196],
    [-1.778, -6.416],
    [-5.443, -8.316],
    [-1.789, -3.832],
  ].entries()) {
    damascus(k, x, sz, i)
    f.add(x, sz, 0.563, 0.563)
  }
  for (const [x, sz, yaw] of [
    [-2.004, -10.863, -0.766],
    [-5.338, -10.941, 0.744],
    [-4.323, -2.051, 2.78],
  ]) {
    canvasChair(k, x, sz, yaw)
    f.add(x, sz, 0.729, 0.733)
  }
  // Two screened dressing recesses project behind the main room.
  for (const s of sides) {
    const x = (recess - passage) / 2 + s * 0.562
    k.box(teak, x, 0.285, 1.338, 0.363, 0.542, 1.016)
    k.box('1', x, 0.573, 1.338, 0.389, 0.081, 1.045)
    towels(k, x, 0.617, 1.541, 3)
    k.rod(brass, [x, 1.91, 1.023], [x, 1.91, 1.815], 0.017)
    for (let i = 0; i < 3; i++) {
      k.ring(brass, x, 1.891, 1.211 + i * 0.188, 0.056, 0.009)
      k.box('32', x, 1.505, 1.204 + i * 0.188, 0.084, 0.737, 0.164)
      k.box(jade, x, 1.201, 1.204 + i * 0.188, 0.089, 0.022, 0.167)
    }
    f.add(x, 1.338, 0.391, 1.031)
  }
  k.rod(brass, [recess, 2.281, 0.739], [-passage, 2.281, 0.739], 0.021)
  for (const s of sides)
    for (let j = 0; j < 5; j++) {
      const x = (recess - passage) / 2 + s * (0.575 + 0.043 * j)
      k.tube('26', x, 1.189, 0.743 + 0.036 * Math.cos(j), 0.047, 2.12, 0.78, 12)
      k.ring(brass, x, 2.241, 0.747, 0.05, 0.007, 0, half)
    }
  pendant(k, (recess - passage) / 2, H - 0.088, 0.421, true)
}

function outerRooms(k: Craft, f: Floor, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  for (const z of [-L, -8.53, -5.799, -1.893]) {
    const start = z === -L ? 0 : 0.059
    tiledStrip(k, (W + passage) / 2, z + start + 0.029, 0, W - passage - 0.115)
  }
  tiledStrip(k, (W + passage) / 2, warm - 0.083, pi, W - passage - 0.115)
  tiledStrip(k, W - 0.029, 0, -half, 2 * L - 0.13)
  tiledStrip(k, recess + 0.089, (hot + warm) / 2, half, hot - warm - 0.129)
  tiledStrip(k, passage + 0.086, (hot + L) / 2, half, L - hot - 0.147)
  for (const sign of sides) tiledStrip(k, 3.618 + sign * 0.089, (hot + L) / 2, sign * half, L - hot - 0.147)
  radiator(k, 2.26, L, false)
  radiator(k, 4.747, L, true)
  lightCabinet(k, 4.048, -10.383)
  switchboard(k, 4.177, -L)
  f.add(4.025, -10.483, 2.376, 1.177)
  for (const z of [-4.689, -0.711]) {
    washSlab(k, 4.094, z)
    f.add(4.094, z, 2.043, 0.855)
    shower(k, W, z + 1.693)
    k.box(teak, 2.196, 0.825, z - 0.758, 1.071, 0.082, 0.363)
    towels(k, 2.07, 0.868, z - 0.735, 3)
    for (let i = 0; i < 3; i++) flask(k, 2.361 + i * 0.082, 0.868, z - 0.689, i)
    for (const s of sides)
      k.rod(brass, [2.196 + s * 0.422, 0.426, z - 0.896], [2.196 + s * 0.422, 0.793, z - 0.627], 0.017)
    f.add(2.197, z - 0.778, 1.075, 0.428)
    k.ring(bronze, 5.402, 2.179, z + 1.69, 0.578, 0.014, half)
    showerCurtain(k, 5.402, z + 1.69, z < -2 ? 0 : 1)
    fittings(k, 4.094, (z < -2 ? -5.799 : -1.893) + 0.073, z < -2 ? 0 : 1)
  }
  for (const z of [-9.824, -7.151, -3.774, 0.14]) {
    pendant(k, 3.435, H, z, true)
    k.box(teak, 3.587, H - 0.052, z, 4.87, 0.092, 0.087)
    k.box(brass, 3.587, H - 0.088, z, 4.87, 0.017, 0.109)
  }
  // Linen alcove at the stair trunk. Each door has a small lock and a vent.
  for (const s of sides) {
    const z = -7.143 + s * 1.039
    k.box(teak, 3.323, 1.121, z, 3.247, 2.228, 0.452)
    f.add(3.323, z, 3.251, 0.464)
    for (let j = 0; j < 6; j++) {
      const x = 1.977 + j * 0.54
      for (const y of [0.638, 1.67]) {
        k.box('1', x, y, z - s * 0.239, 0.489, 0.973, 0.041)
        k.box('20', x, y, z - s * 0.263, 0.424, 0.903, 0.016)
        for (let m = 0; m < 4; m++) k.box(lapis, x, y + 0.212 + m * 0.053, z - s * 0.275, 0.257, 0.018, 0.014)
        k.box(brass, x, y, z - s * 0.279, 0.129, 0.062, 0.023)
        k.tube(bronze, x + 0.159, y - 0.076, z - s * 0.292, 0.035, 0.048, 1, 12, 0, half)
        k.ball(brass, x + 0.159, y - 0.076, z - s * 0.315, 0.029)
      }
    }
  }
  k.box(teak, 5.656, 0.412, -7.149, 0.675, 0.824, 1.881)
  k.box('36', 5.656, 0.853, -7.149, 0.711, 0.071, 1.905)
  f.add(5.656, -7.149, 0.715, 1.916)
  for (let j = 0; j < 4; j++) towels(k, 5.614, 0.889, -7.705 + j * 0.372, 2 + (j % 3))
  const seat = (x: number, z: number, yaw: number, n: number, m = false) => {
    bench(k, x, z, yaw, n, m)
    f.add(x, z, yaw ? 0.537 : n * 0.623, yaw ? n * 0.623 : 0.537)
  }
  seat(-2.509, 4.373, half, 6)
  seat(5.723, 4.339, -half, 5)
  for (const [x, z, yaw] of [
    [-1.219, 2.713, 0.297],
    [-1.318, 6.439, 2.964],
    [4.296, 2.652, -0.416],
    [3.623, 6.442, -2.864],
  ]) {
    canvasChair(k, x, z, yaw)
    f.add(x, z, 0.71, 0.73)
  }
  for (const [x, z] of [
    [-0.011, 4.496],
    [3.934, 4.537],
    [2.346, 9.485],
    [4.865, 9.478],
  ])
    pendant(k, x, H, z, true)
  seat(3.198, 9.646, -half, 5)
  seat(5.714, 9.624, -half, 5, true)
  for (const [x, z] of [
    [1.469, 9.786],
    [4.004, 9.722],
  ]) {
    k.box(lapis, x, 0.174, z, 0.474, 0.341, 2.667)
    k.box('36', x, 0.357, z, 0.49, 0.041, 2.684)
    for (let j = 0; j < 12; j++)
      k.tube(brass, x + 0.253, 0.158, z - 1.139 + j * 0.203, 0.036, 0.034, 1, 12, 0, 0, half)
    f.add(x, z, 0.493, 2.688)
  }
  for (let j = 0; j < 2; j++) {
    const x = 2.26 + j * 2.487
    k.box(lapis, x, 1.462, L - 0.084, 0.962, 0.544, 0.147)
    k.box(0x211e1c, x, 1.462, L - 0.166, 0.763, 0.409, 0.023)
    for (let m = 0; m < 8; m++) k.box(brass, x, 1.291 + m * 0.048, L - 0.193, 0.756, 0.014, 0.067, 0, 0.37)
    k.rod(brass, [x - 0.669, 0.844, L - 0.176], [x + 0.746, 0.844, L - 0.176], 0.023)
    for (const s of sides) k.tube(brass, x + s * 0.633, 0.844, L - 0.114, 0.035, 0.144, 1, 18, 0, half)
  }
  vapour(k, ticks, 4.845, 9.401)
}

export function baths(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  shell(k, f, p)
  // In the cooling room, the finest of them, and not behind the entrance door.
  f.spawn = { x: -2.4, z: -3, yaw: 1.2, pitch: -0.03 }
  cooler(k, f, root, ticks, p)
  outerRooms(k, f, ticks, p)
  const who = company(root, ticks, undefined, f)
  who(3.411, -7.179, 'steward', -half)
  for (const [x, z, power, r, tint] of [
    [-3.513, -8.676, 4.281, 6.213, 0xffcf8e],
    [-3.527, -3.913, 3.94, 6.33, 0xffd99c],
    [0.016, -0.866, 4.222, 8.174, 0xffd18c],
    [3.361, -8.149, 3.813, 7.816, 0xffd7ac],
    [3.876, -2.085, 4.324, 7.928, 0xd3e8fc],
    [2.186, 4.589, 5.791, 8.062, 0xffddb2],
    [0.278, 9.508, 4.283, 6.522, 0xffc08d],
    [4.769, 9.404, 3.587, 5.276, 0xb3e1e4],
  ])
    lit(root, x, p.height - 0.593, z, power, r, tint)
}
