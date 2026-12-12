import { Craft, brass, half, sides, pi, type XYZ } from './craft.ts'
import { enamel } from './yard.ts'
import {
  fixedY,
  axis,
  iron,
  green,
  cold,
  jacket,
  lagged,
  cast,
  copper,
  bronze,
  graphite,
  flange,
  pipe,
  oiler,
  six,
  stud,
  wheel,
} from './engineMetals.ts'
import { stations, pitch } from './engineMotion.ts'

function bedplate(k: Craft, x: number) {
  const length = pitch * 4 + 0.533
  k.box(graphite, x, 0.037, 0, 5.987, 0.074, length)
  for (const s of sides) {
    const X = x + s * 2.632
    k.box(iron, X, 0.364, 0, 0.452, 0.594, length)
    for (const [h, w] of [
      [0.107, 0.731],
      [0.699, 0.624],
    ])
      k.box(green, X, h, 0, w, 0.113, length)
    for (let j = -17; j <= 17; j++) {
      const z = j * 0.451
      const u = X + s * 0.308
      k.tube(iron, u, 0.159, z, 0.075, 0.084, 1, 6)
      k.tube(cold, u, 0.196, z, 0.037, 0.058, 1, 12)
    }
    for (let j = -11; j <= 11; j++)
      k.box(green, X + s * 0.209, 0.391, j * 0.677, 0.171, 0.534, 0.065, 0, 0, s * 0.161)
  }
  for (let j = -2; j <= 2; j++) {
    const z = j * pitch
    k.box(green, x, 0.455, z, 5.292, 0.832, 0.482)
    k.box(iron, x, 0.893, z, 5.517, 0.133, 0.594)
    k.box(green, x, 1.113, z, 1.504, 1.389, 0.677)
    k.tube(green, x, fixedY, z, 0.75, 0.683, 1, 38, 0, half)
    for (const s of sides) {
      k.tube(bronze, x, fixedY, z + s * 0.333, 0.468, 0.093, 1, 28, 0, half)
      k.ring(cold, x, fixedY, z + s * 0.389, 0.384, 0.024)
      k.box(iron, x + s * 0.712, fixedY, z, 0.465, 0.242, 0.691)
      for (const q of sides) {
        k.tube(cold, x + s * 0.828, 1.492, z + q * 0.193, 0.068, 1.084)
        six(k, x + s * 0.828, 1.933, z + q * 0.193, 0.129, 'y', bronze)
      }
      k.rod(green, [x + s * 0.661, 1.427, z], [x + s * 1.551, 0.923, z], 0.174)
    }
    k.tube(bronze, x, 2.464, z, 0.139, 0.134)
    k.tube(cold, x, 2.557, z, 0.083, 0.106)
    k.tube(brass, x, 2.618, z, 0.106, 0.024)
  }
}
function leg(k: Craft, x: number, z: number, dx: number, y: number, h: number, w: number, depth: number) {
  const d = Math.hypot(dx, h),
    roll = -Math.atan2(dx, h)
  const centre = x + dx / 2
  k.box(green, centre, y + h / 2, z, w, d, depth * 0.56, 0, 0, roll)
  for (const q of sides) {
    k.box(
      cast,
      centre + (q * (w - 0.063) * h) / (d * 2),
      y + h / 2 - (q * (w - 0.063) * dx) / (d * 2),
      z,
      0.077,
      d,
      depth,
      0,
      0,
      roll,
    )
    k.box(green, centre, y + h / 2, z + q * depth * 0.28, 0.121, d, 0.079, 0, 0, roll)
  }
}
function standard(k: Craft, x: number, z: number) {
  for (const s of sides) {
    const foot = x + s * 2.496,
      top = x + s * 1.694
    k.box(green, foot, 1.26, z, 0.962, 1.093, 0.579)
    k.box(cast, foot, 1.844, z, 1.063, 0.167, 0.778)
    k.box(iron, foot, 0.824, z, 1.117, 0.139, 0.788)
    for (const a of sides)
      for (const b of sides) {
        const X = foot + a * 0.419,
          Z = z + b * 0.284
        six(k, X, 1.989, Z, 0.073, 'y', iron)
        k.tube(cold, X, 2.046, Z, 0.041, 0.059)
        six(k, X, 0.942, Z, 0.068, 'y')
      }
    leg(k, foot, z, top - foot, 1.917, 3.296, 0.57, 0.639)
    leg(k, top, z, -s * 0.217, 5.124, 2.716, 0.572, 0.537)
    k.box(cast, top, 5.132, z, 0.778, 0.162, 0.722)
    k.box(iron, top, 5.246, z, 0.687, 0.089, 0.668)
    k.box(green, top - s * 0.216, 7.799, z, 0.929, 0.259, 0.687)
    for (const j of sides)
      for (const q of sides) six(k, top + j * 0.298, 5.187, z + q * 0.271, 0.064, 'y', bronze)
  }
  k.box(green, x, 7.855, z, 3.36, 0.285, 0.389)
  k.box(cast, x, 7.699, z, 3.899, 0.071, 0.426)
  k.box(cast, x, 7.986, z, 3.991, 0.079, 0.49)
}
function cylinder(k: Craft, s: number, station: (typeof stations)[number]) {
  const x = s * axis,
    { cover: r, z } = station
  const top = 11.281
  k.tube(jacket, x, 9.723, z, r, 3.072, 1, 52)
  for (const [h, dr, d] of [
    [8.076, 0.128, 0.138],
    [8.194, 0.093, 0.134],
    [9.62, 0.019, 0.078],
    [11.229, 0.066, 0.089],
    [11.318, 0.115, 0.084],
  ]) {
    k.tube(h === 9.62 ? iron : cast, x, h, z, r + dr, d, 1, 54)
  }
  k.tube(cast, x, 11.411, z, r + 0.024, 0.118, 0.846, 48)
  k.tube(jacket, x, 11.497, z, r * 0.85, 0.118, 0.249, 48)
  k.tube(bronze, x, 11.576, z, 0.209, 0.063, 1, 28)
  k.tube(cold, x, 11.637, z, 0.132, 0.092, 0.721, 20)
  for (let j = 0; j < 36; j++) {
    const u = (j * pi) / 18
    const X = x + (r + 0.055) * Math.sin(u),
      Z = z + (r + 0.055) * Math.cos(u)
    six(k, X, top + 0.104, Z, 0.036, 'y', iron)
    six(k, X, 8.002, Z, 0.042, 'y', iron)
    if (j % 4 === 0) {
      k.box(cast, x + r * Math.sin(u), 9.707, z + r * Math.cos(u), 0.034, 3.019, 0.017, u)
      for (let h = 8.314; h < 11.18; h += 0.337)
        stud(k, x + (r + 0.012) * Math.sin(u), h, z + (r + 0.012) * Math.cos(u), 0.018, cast)
    }
  }
  // Shoe faces are fixed. The moving slippers run between the two ways.
  for (const a of sides)
    for (const q of sides) {
      k.box(cold, x + a * 0.632, 6.101, z + q * 0.449, 0.055, 3.361, 0.217)
      k.box(green, x + a * 0.701, 6.128, z + q * 0.449, 0.092, 3.222, 0.252)
      for (const h of [4.623, 5.991, 7.439]) {
        k.box(iron, x + a * 0.731, h, z + q * 0.449, 0.228, 0.119, 0.326)
        k.rod(cast, [x + a * 0.72, h, z + q * 0.449], [x + a * 1.675, h, z + q * 1.751], 0.074)
        six(k, x + a * 0.858, h, z + q * 0.449, 0.054, 'x')
      }
    }
  for (const [y, rad, h] of [
    [7.966, 0.581, 0.219],
    [7.783, 0.326, 0.132],
    [7.692, 0.255, 0.089],
  ]) {
    k.tube(y < 7.7 ? bronze : iron, x, y, z, rad, h, 1, 24)
  }
  // The intermediate and low-pressure chests have a pair of valves.
  const c = x - s * 1.876
  const count = station.bore === 54 ? 1 : 2
  const chest = station.bore === 97
  for (let j = 0; j < count; j++) {
    const Z = z + (j ? -0.369 : 0.877)
    if (chest) {
      k.box(cast, c, 9.428, Z, 0.877, 2.813, 1.296)
      k.box(green, c - s * 0.449, 9.443, Z, 0.083, 2.591, 1.137)
      for (let i = 0; i <= 7; i++)
        for (const a of sides) six(k, c - s * 0.507, 8.29 + 0.337 * i, Z + a * 0.492, 0.041, 'x')
    } else {
      k.tube(cast, c, 9.429, Z, 0.531, 2.783, 1, 32)
      for (const y of [8.156, 9.733, 10.893]) k.tube(iron, c, y, Z, 0.611, 0.097, 1, 32)
      k.tube(cold, c, 10.988, Z, 0.249, 0.101, 1, 18)
    }
    k.rod(green, [x, 10.331, Z], [c, 10.331, Z], 0.369, 18)
    k.tube(cold, c, 7.885, Z, 0.094, 0.529)
    k.tube(bronze, c, 8.007, Z, 0.139, 0.106)
  }
  k.box(iron, c, 7.759, z + 0.433, 0.394, 0.202, 1.648)
  k.tube(brass, c, 7.611, z + 1.086, 0.14, 0.126, 1, 14)
  for (const q of sides) {
    const X = x + q * (r + 0.024)
    k.box(iron, X, 9.719, z, 0.058, 0.461, 0.982)
    k.box(enamel(station.id), X + 0.034 * q, 9.719, z, 0.028, 0.32, 0.854)
  }
}
function receivers(k: Craft, s: number) {
  const x = s * axis
  const inlet: XyzPath = [
    [s * 3.329, 11.426, 10.477],
    [s * 3.329, 11.426, 6.513],
    [s * 2.043, 11.426, 6.513],
    [s * 2.043, 11.426, 2.724],
    [s * 2.043, 10.03, 2.724],
    [s * 3.371, 10.03, 2.724],
  ]
  pipe(k, lagged, 0.27, inlet, 0.574, 24)
  for (const z of [7.456, 8.691, 9.971]) flange(k, s * 3.329, 11.426, z, 0.27, 'z')
  pipe(
    k,
    lagged,
    0.382,
    [
      [s * 3.382, 9.746, 1.488],
      [s * 2.055, 9.746, 1.488],
      [s * 2.055, 9.746, -1.123],
      [s * 3.218, 9.746, -1.123],
    ],
    0.521,
    24,
  )
  flange(k, s * 2.055, 9.746, 0.264, 0.382, 'z')
  // The exhaust is collected on the inboard face and led aft.
  k.rod(lagged, [s * 2.006, 8.429, -10.496], [s * 2.006, 8.429, 5.9], 0.488, 32)
  for (const z of [-9.43, -6.959, -4.113, -0.832, 2.173, 4.997])
    flange(k, s * 2.006, 8.429, z, 0.488, 'z', cast, 14)
  for (const z of [-5.854, 5.854]) {
    k.rod(cast, [s * 2.006, 8.429, z], [s * 3.381, 8.429, z], 0.467, 26)
    k.ball(cast, s * 2.006, 8.429, z, 0.492)
    flange(k, s * 2.523, 8.429, z, 0.396, 'x', cast)
    const X = s * 7.876
    pipe(
      k,
      lagged,
      0.238,
      [
        [x, 10.786, z],
        [X, 10.786, z],
        [X, 9.91, z],
        [X, 9.91, z - s * 0.741],
      ],
      0.493,
      22,
    )
    flange(k, s * 7.176, 10.786, z, 0.238, 'x', iron)
  }
  for (const [Y, r] of [
    [9.91, 0.239],
    [9.139, 0.237],
    [8.612, 0.104],
  ]) {
    const X = s * 7.876
    k.rod(Y < 9 ? copper : lagged, [X, Y, -10.477], [X, Y, 10.477], r, 24)
    for (const j of [-2, -1, 0, 1, 2]) flange(k, X, Y, j * pitch, r, 'z')
  }
}
type XyzPath = XYZ[]
function oilService(k: Craft, x: number, s: number, z: number) {
  const b = new Craft()
  b.box(green, 0, 1.51, 0, 0.976, 0.822, 0.121)
  b.box(iron, 0, 1.031, 0.074, 1.163, 0.082, 0.412)
  b.box(iron, 0, 1.259, 0.095, 0.966, 0.067, 0.243)
  oiler(b, 0, 1.294, 0.167, 6)
  b.box(enamel('LUBRICATION'), 0, 1.818, 0.074, 0.537, 0.124, 0.024)
  for (const a of sides) b.rod(green, [a * 0.351, 1.041, 0.266], [a * 0.351, 0.566, -0.008], 0.031)
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 0.117
    b.rod(copper, [u, 1.061, 0.18], [u, 0.641, 0.18], 0.009)
    b.rod(copper, [u, 0.641, 0.18], [u, 0.641, -0.677], 0.009)
  }
  k.merge(b, x, 0, z, -s * half)
}
export function engineBlocks(k: Craft) {
  for (const s of sides) {
    const x = s * axis
    bedplate(k, x)
    for (let j = -2; j <= 2; j++) standard(k, x, j * pitch)
    for (const v of stations) cylinder(k, s, v)
    receivers(k, s)
    for (const q of sides) {
      const out = x + s * q * 2.86
      for (const z of [-pitch, 0, pitch]) {
        oilService(k, out, -q * s, z)
        const px = x + q * s * 2.817
        k.tube(copper, px, 3.227, z + 0.279, 0.049, 4.719, 1, 13)
        k.tube(bronze, px, 2.683, z + 0.279, 0.095, 0.281)
        flange(k, px, 2.406, z + 0.279, 0.066, 'y')
        k.rod(bronze, [px, 2.686, z + 0.279], [px + q * s * 0.231, 2.686, z + 0.279], 0.031)
        const a = new Craft()
        wheel(a, 0, 0, 0, 0.138)
        k.merge(a, px + q * s * 0.238, 2.686, z + 0.279, q * s * half)
        k.rod(copper, [px, 5.578, z + 0.279], [x + q * s * 1.391, 5.578, z + 0.279], 0.049)
        k.rod(copper, [x + q * s * 1.391, 5.578, z + 0.279], [x + q * s * 1.391, 7.948, z + 0.279], 0.049)
      }
      for (const y of [0.404, 0.498, 5.582]) {
        k.rod(y < 1 ? copper : bronze, [out, y, -7.918], [out, y, 7.918], y < 1 ? 0.034 : 0.076, 12)
        for (const v of stations) flange(k, out, y, v.z, y < 1 ? 0.042 : 0.086, 'z', iron, 6)
      }
    }
  }
}
