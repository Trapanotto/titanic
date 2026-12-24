import { ball, blend, carve, casting, hypot, limb, type Field, type P } from './sculpt.ts'

// The figure of the torchbearer without its wings. Modelled by a worker while
// the ship is being fitted out, or on the spot where there is none.
const { cos, sin, max, min, atan2 } = Math
const sides = [-1, 1]
export type Tones = { deep: P; high: P; grain: number }

function body(): Field {
  const legs = sides.map((s) => [
    limb([s * 0.052, 0.41, 0], [s * 0.062, 0.285, 0.03], 0.064, 0.047),
    limb([s * 0.062, 0.285, 0.026], [s * 0.06, 0.205, -0.008], 0.043, 0.042),
    limb([s * 0.06, 0.205, -0.008], [s * 0.06, 0.115, -0.008], 0.042, 0.026),
    ball([s * 0.062, 0.088, 0.03], [0.029, 0.022, 0.056]),
    ball([s * 0.062, 0.082, 0.07], [0.031, 0.015, 0.022]),
  ])
  const trunk = [
    ball([-0.004, 0.47, 0.018], [0.1, 0.1, 0.086]),
    ball([0, 0.585, 0], [0.105, 0.09, 0.076]),
    limb([-0.092, 0.63, -0.006], [0.1, 0.642, 0], 0.038),
    limb([0, 0.65, 0], [0.018, 0.74, 0.004], 0.04, 0.036),
    ...sides.map((s) => ball([s * 0.045, 0.6, 0.05], [0.042, 0.034, 0.03])),
  ]
  const arms = [
    limb([0.108, 0.638, 0], [0.165, 0.73, 0.045], 0.041, 0.034),
    limb([0.165, 0.73, 0.045], [0.194, 0.842, 0.098], 0.036, 0.022),
    limb([-0.108, 0.626, 0], [-0.182, 0.515, -0.006], 0.041, 0.034),
    limb([-0.182, 0.515, -0.006], [-0.125, 0.43, 0.078], 0.035, 0.022),
    ball([-0.112, 0.418, 0.09], [0.028, 0.018, 0.022]),
    ball([0.2, 0.862, 0.112], [0.024, 0.027, 0.024]),
  ]
  // Fingers closed round the shaft of the lamp, and on the hip.
  const fingers = [0, 1, 2, 3].flatMap((i) => [
    limb([0.178, 0.845 + i * 0.012, 0.12], [0.205, 0.847 + i * 0.012, 0.143], 0.0075, 0.007),
    limb([-0.112, 0.424 - i * 0.009, 0.094], [-0.082, 0.42 - i * 0.01, 0.1], 0.0075, 0.006),
  ])
  // Upper arm of each wing grows out of the shoulder blade.
  const wings = sides.flatMap((s) => [
    limb([s * 0.04, 0.6, -0.05], [s * 0.1, 0.7, -0.105], 0.034, 0.026),
    limb([s * 0.1, 0.7, -0.105], [s * 0.185, 0.8, -0.125], 0.027, 0.016),
  ])
  const band: P[] = [
    [-0.098, 0.655, -0.02],
    [-0.066, 0.625, 0.064],
    [0.01, 0.548, 0.094],
    [0.08, 0.477, 0.085],
    [0.117, 0.44, 0.02],
  ]
  const sash = band.slice(1).map((p, i) => limb(band[i], p, 0.021, 0.024))
  return (x, y, z) => {
    let d = 1
    // Limbs are only asked where they can be, with a margin for the joints.
    for (const parts of y < 0.56 ? legs : []) {
      let l = 1
      for (const f of parts) l = blend(l, f(x, y, z), 0.025)
      d = min(d, l)
    }
    if (y > 0.28) for (const f of trunk) d = blend(d, f(x, y, z), 0.04)
    d += 0.004 * Math.exp(-((x + 0.004) ** 2 + (y - 0.462) ** 2) / 0.00006) * Number(z > 0)
    if (y > 0.34) for (const f of arms) d = blend(d, f(x, y, z), 0.022)
    if (z > 0.03 && (y > 0.78 || Math.abs(y - 0.42) < 0.07))
      for (const f of fingers) d = blend(d, f(x, y, z), 0.004)
    if (z < 0.05 && y > 0.5) for (const f of wings) d = blend(d, f(x, y, z), 0.03)
    if (y < 0.21 || y > 0.72) return d
    // Pleated cloth round the hips, longer on one side.
    const t = max(0, min(1, (0.485 - y) / 0.2)),
      a = atan2(z, x)
    const pleat =
      (0.0025 + 0.011 * t) * (sin(a * 11 + 2.4 * t) + 0.45 * sin(a * 17 - 3 * t + 1)) + 0.002 * sin(a * 31)
    const w = 0.108 + 0.043 * t ** 0.8,
      q = 0.092 + 0.03 * t
    const round = (hypot(x / w, (z - 0.012) / q) - 1) * q - pleat
    d = blend(d, max(round, y - 0.487, 0.296 + 0.03 * sin(a + 0.6) + 0.007 * sin(a * 11) - y) * 0.8, 0.007)
    let c = 1
    for (const f of sash) c = blend(c, f(x, y, z), 0.012)
    c += 0.0035 * sin((y * 0.72 + x * 0.7) * 170 + 20 * z)
    return blend(d, c * 0.8, 0.006)
  }
}

function face(): Field {
  const base = [
    ball([0, 0.02, -0.008], [0.078, 0.084, 0.084]),
    ball([0, -0.032, 0.02], [0.06, 0.05, 0.056]),
    limb([0, -0.05, -0.012], [0, -0.1, -0.01], 0.04, 0.038),
    ball([0, -0.07, 0.05], [0.021, 0.017, 0.018]),
    ...sides.map((s) => ball([s * 0.036, -0.032, 0.048], [0.027, 0.025, 0.025])),
  ]
  const soft = [
    ...sides.map((s) => limb([s * 0.015, 0.014, 0.078], [s * 0.048, 0.013, 0.06], 0.006, 0.004)),
    limb([0, 0.006, 0.074], [0, -0.019, 0.088], 0.006, 0.0085),
    ...sides.map((s) => ball([s * 0.0085, -0.022, 0.08], [0.0055, 0.005, 0.007])),
  ]
  const lips = sides.flatMap((s) => [
    limb([0, -0.0415, 0.0835], [s * 0.015, -0.0435, 0.074], 0.0045, 0.002),
    limb([0, -0.051, 0.081], [s * 0.011, -0.0485, 0.074], 0.005, 0.0025),
  ])
  const ears = sides.flatMap((s) => [
    ball([s * 0.081, -0.008, -0.004], [0.009, 0.021, 0.014]),
    ball([s * 0.081, -0.023, 0.0], [0.007, 0.008, 0.007]),
  ])
  // Soft locks, each wound round its own centre.
  const curls: [number, number, number, number][] = []
  for (let i = 0; i < 58; i++) {
    const y = 1 - (i + 0.5) / 36,
      r = Math.sqrt(max(0, 1 - y * y)),
      a = i * 2.39996
    curls.push([r * cos(a), y, r * sin(a), i % 2 ? 1 : -1])
  }
  const cap = ball([0, 0.025, -0.014], [0.086, 0.085, 0.088]),
    brow = ball([0, -0.036, 0.085], [0.071, 0.083, 0.07])
  return (x, y, z) => {
    let d = 1
    for (const f of base) d = blend(d, f(x, y, z), 0.03)
    const eye = hypot(Math.abs(x) - 0.03, (y + 0.004) * 1.15, z - 0.0665)
    d = carve(d, hypot(Math.abs(x) - 0.03, (y + 0.003) * 1.5, z - 0.085) - 0.0165, 0.014)
    for (const f of soft) d = blend(d, f(x, y, z), 0.011)
    d = min(d, eye - 0.0125)
    // Lids, half lowered to look down the stairs.
    d = blend(d, max(eye - 0.0147, -(y - 0.0015)), 0.002)
    d = blend(d, max(eye - 0.014, y + 0.0125), 0.003)
    for (const f of lips) d = blend(d, f(x, y, z), 0.005)
    d = carve(d, hypot(x * 0.12, y + 0.0465, z - 0.083) - 0.0018, 0.003)
    for (const f of ears) d = blend(d, f(x, y, z), 0.006)
    let h = cap(x, y, z)
    if (h < 0.024) {
      const l = hypot(x, y - 0.025, z + 0.014) || 1,
        u = x / l,
        v = (y - 0.025) / l,
        w = (z + 0.014) / l
      let first = -1,
        second = -1,
        near = curls[0]
      for (const c of curls) {
        const e = u * c[0] + v * c[1] + w * c[2]
        if (e > first) {
          second = first
          first = e
          near = c
        } else if (e > second) second = e
      }
      const rho = Math.sqrt(max(0, 2 - 2 * first)),
        seam = min(1, (Math.sqrt(max(0, 2 - 2 * second)) - rho) * 7)
      const side = atan2(v - near[1], (u - near[0]) * near[2] - (w - near[2]) * near[0])
      h -= 0.001 + 0.009 * seam * (2 - seam) + 0.0032 * seam * cos(side * near[3] + rho * 20)
      h = carve(h, brow(x, y, z), 0.012)
      d = blend(d, h * 0.75, 0.004)
    }
    return d
  }
}
export const bearer = ({ deep, high, grain }: Tones) => [
  casting(body(), [-0.26, 0.055, -0.18], [0.26, 0.92, 0.18], 0.0078 * grain, deep, high),
  casting(face(), [-0.115, -0.115, -0.125], [0.115, 0.135, 0.115], 0.004 * grain, deep, high),
]
