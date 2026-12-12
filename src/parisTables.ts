import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, pi, half, sides, rng, type XYZ } from './craft.ts'
import type { Floor } from './walk.ts'

const cane = 0xcc995d,
  pale = 0xefcd90,
  lash = 0xc28d53,
  reed = 0xb57844,
  mahogany = 0x71442c
const silver = new T.MeshStandardMaterial({ color: 0xc7beba, metalness: 0.68, roughness: 0.2 })
const porcelain = new T.MeshStandardMaterial({ color: 0xfffaeb, roughness: 0.19 })
const evergreen = 0x275652

// Unbroken bent rails and the fans of staves share their mesh across every chair.
// The seat looks towards -Z, the axis used by Seat.yaw.
const seats: Craft[] = []
function wicker(armed: boolean) {
  const slot = +armed
  if (seats[slot]) return seats[slot]
  const k = new Craft(),
    rails: T.BufferGeometry[] = [],
    weave: T.BufferGeometry[] = []
  function bend(parts: T.BufferGeometry[], points: XYZ[], r: number, n = 12) {
    parts.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        n,
        r,
        parts === rails ? 7 : 4,
      ),
    )
  }
  const back = (u: number, v: number): XYZ => [
    u * (0.165 + 0.038 * v),
    0.444 + 0.455 * v - 0.073 * v ** 7 * Math.abs(u) ** 4,
    0.18 + 0.075 * v - 0.048 * u * u,
  ]
  const end = (u: number) => back(Math.sin(u * half), 1)
  const row = (n: number) => Array.from({ length: n }, (_, i) => (2 * i) / (n - 1) - 1)
  bend(rails, [back(-1, 0), back(-1, 0.92), ...row(9).map(end), back(1, 0.92), back(1, 0)], 0.018, 32)
  for (const u of row(23)) {
    bend(weave, [back(u, 0), back(u, 0.43), back(u, 0.86), back(u, 1)], 0.0057, 5)
  }
  for (const v of [0.04, 0.075, 0.205, 0.36, 0.485, 0.502, 0.532, 0.69, 0.794, 0.87, 0.965]) {
    bend(
      weave,
      row(7).map((u) => back(u, v)),
      0.0051,
      8,
    )
  }
  for (const s of sides) {
    for (const t of sides) {
      const x = 0.172 * s,
        z = t * 0.173
      k.rod(cane, [x * 1.13, 0.008, z * 1.115], [x, 0.434, z], 0.016)
      k.tube(reed, x * 1.125, 0.022, z * 1.11, 0.018, 0.034)
      k.tube(lash, x * 1.078, 0.182, z * 1.068, 0.018, 0.041)
      for (const l of sides) k.tube(pale, x * 1.078, 0.182 + l * 0.015, z * 1.068, 0.0184, 0.003)
    }
    bend(
      rails,
      [
        [0.187 * s, 0.225, -0.18],
        [0.187 * s, 0.342, -0.134],
        [0.187 * s, 0.392, 0],
        [0.187 * s, 0.342, 0.134],
        [0.187 * s, 0.225, 0.18],
      ],
      0.011,
    )
    bend(
      rails,
      [
        [-0.18, 0.206, s * 0.188],
        [-0.134, 0.337, s * 0.188],
        [0, 0.39, s * 0.188],
        [0.134, 0.337, s * 0.188],
        [0.18, 0.206, s * 0.188],
      ],
      0.011,
    )
    k.rod(reed, [-0.183, 0.163 + 0.008 * s, s * 0.183], [0.183, 0.163 + 0.008 * s, -s * 0.183], 0.009)
    if (armed) {
      for (const d of [0, 0.015]) {
        bend(
          rails,
          [
            [s * 0.187, 0.417, -0.171],
            [s * 0.218, 0.56, -0.185],
            [s * 0.218, 0.605 + d, -0.139],
            [s * 0.214, 0.61 + d, 0.03],
            [s * 0.184, 0.671 + d, 0.17],
          ],
          0.011,
        )
      }
      for (let j = 0; j < 15; j++) {
        const z = j * 0.021 - 0.141
        k.rod(
          j % 3 ? cane : pale,
          [s * 0.186, 0.431, z],
          [s * (0.215 - 0.027 * (j / 14) ** 3), 0.613 + 0.042 * (j / 14) ** 4, z],
          0.0049,
          4,
        )
      }
      for (const h of [0.452, 0.556, 0.568]) {
        bend(
          weave,
          [
            [s * 0.204, h, -0.157],
            [s * 0.204, h, 0],
            [s * 0.18, h + 0.019, 0.15],
          ],
          0.006,
          5,
        )
      }
    }
  }
  for (const [parts, color] of [
    [rails, pale],
    [weave, cane],
  ] as const) {
    k.put(mergeGeometries([...parts]), color, [0, 0, 0])
    for (const g of parts) g.dispose()
  }
  k.ball(reed, 0, 0.416, 0, 0.228, 0.028, 0.223)
  for (let i = -13; i <= 13; i++) {
    const a = i * 0.0147,
      l = 0.208 - 0.056 * (i / 13) ** 6
    k.rod(pale, [-l, 0.43, a], [l, 0.43, a], 0.0061, 4)
    k.rod(cane, [a, 0.428, -l], [a, 0.428, l], 0.0061, 4)
  }
  for (const l of [0.411, 0.43]) {
    const rim: T.BufferGeometry[] = []
    for (const s of sides) {
      bend(
        rim,
        [
          [0, l, -0.204 * s],
          [s * 0.156, l, -0.204 * s],
          [s * 0.206, l, -0.154 * s],
          [s * 0.206, l, 0.154 * s],
          [s * 0.156, l, 0.204 * s],
          [0, l, 0.204 * s],
        ],
        0.012,
      )
    }
    k.put(mergeGeometries(rim), lash, [0, 0, 0])
  }
  k.shade(0, 0, 0.76, 0.76)
  seats[slot] = k
  return k
}

// A fine linen hem creases more at the corners. The radial parametrisation
// changes continuously from the flat top to the hanging folded edge.
const linen: T.BufferGeometry[] = []
function cloth(round: boolean) {
  const key = +round
  if (linen[key]) return linen[key]
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const samples = 112,
    n = round ? 2 : 19
  const layers = [
    [0, 0],
    [0.42, 0],
    [0.92, 0],
    [0.998, 0],
    [1.012, 0.024],
    [1.02, 0.083],
    [1.026, 0.25],
    [1.031, 0.6],
    [1.035, 0.92],
    [1.034, 1],
  ]
  layers.forEach(([r, d], j) => {
    for (let i = 0; i <= samples; i++) {
      const a = (i * 2 * pi) / samples,
        c = Math.cos(a),
        s = Math.sin(a),
        r0 = 0.365 / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n)
      const fold = 0.67 * Math.cos(24 * a) + 0.34 * Math.cos(43 * a + 0.7)
      const R = r * r0 + d * (0.018 + 0.022 * fold)
      pos.push(R * c, 0.76 - d * (0.157 + 0.71 * (r0 - 0.365) + 0.009 * Math.cos(12 * a)), R * s)
      uv.push(0.5 + 0.86 * c * (R + d * 0.17), 0.5 + 0.86 * s * (R + d * 0.17))
      if (i && j) {
        const b = j * (samples + 1) + i,
          t = b - samples - 1
        idx.push(t - 1, t, b - 1, t, b, b - 1)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return (linen[key] = g)
}

function base(k: Craft, round: boolean, dressed: boolean) {
  const leg = round ? 0.219 : 0.277
  for (const s of sides)
    for (const t of sides) {
      const x = s * leg,
        z = t * leg
      k.tube(cane, x, 0.362, z, 0.021, 0.642, 1.32, 10)
      k.tube(mahogany, x, 0.018, z, 0.026, 0.032)
      for (const h of [0.049, 0.109, 0.584, 0.659]) k.tube(pale, x, h, z, 0.032, 0.022, 1, 12)
      k.ball(cane, x, 0.625, z, 0.038, 0.033, 0.038)
      k.rod(reed, [0, 0.274, 0], [x, 0.274, z], 0.013)
    }
  k.shade(0, 0, 1.34, 1.34)
  if (round) {
    k.tube(cane, 0, 0.709, 0, 0.361, 0.08, 1, 48)
    k.tube(evergreen, 0, 0.749, 0, 0.334, 0.005, 1, 48)
    k.ring(pale, 0, 0.748, 0, 0.344, 0.006, half)
  } else {
    k.box(cane, 0, 0.707, 0, 0.714, 0.08, 0.714)
    k.box(evergreen, 0, 0.749, 0, 0.661, 0.005, 0.661)
    for (const s of sides)
      for (const v of sides) {
        k.box(pale, 0.344 * s, 0.743, 0, 0.019, 0.014, 0.694)
        k.box(pale, 0, 0.743, 0.344 * s, 0.694, 0.014, 0.019)
        k.box(brass, 0.314 * s, 0.723, 0.358 * v, 0.019, 0.061, 0.004)
      }
  }
  if (dressed) k.put(cloth(round), '29', [0, 0, 0])
}
function service(k: Craft, i: number) {
  k.shade(0, 0.224, 0.23, 0.21, 0.002)
  k.tube(porcelain, 0, 0.009, 0.224, 0.064, 0.012, 1.32, 28)
  k.ring(evergreen, 0, 0.015, 0.224, 0.078, 0.002, half)
  k.ring(brass, 0, 0.015, 0.224, 0.073, 0.0011, half)
  if (i % 4 === 0) {
    for (const u of [-1, 1]) {
      k.tube(0xc77330, u * 0.022, 0.033, 0.225, 0.036, 0.033, 1.06, 15)
      k.tube(0xfbecb1, u * 0.022, 0.029, 0.225, 0.038, 0.007)
      k.ball(i % 3 ? 0x821827 : 0x573e28, u * 0.023, 0.051, 0.224, 0.013, 0.009, 0.014)
    }
  } else {
    k.tube(porcelain, 0, 0.052, 0.224, 0.029, 0.07, 1.61, 28)
    k.tube(i % 2 ? 0x482318 : 0x966243, 0, 0.0873, 0.224, 0.041, 0.001)
    k.ring(brass, 0, 0.087, 0.224, 0.045, 0.0017, half)
    k.ring(evergreen, 0, 0.08, 0.224, 0.044, 0.0013, half)
    k.ring(porcelain, 0.048, 0.057, 0.224, 0.018, 0.004)
    k.box(0x982433, 0, 0.062, 0.265, 0.019, 0.012, 0.001)
    k.box(0xffebc2, 0, 0.062, 0.266, 0.009, 0.002, 0.001)
  }
  k.rod(silver, [0.086, 0.005, 0.179], [0.109, 0.005, 0.294], 0.0035)
  k.ball(silver, 0.085, 0.006, 0.172, 0.011, 0.003, 0.017)
  k.box(0xfffbea, -0.109, 0.005, 0.217, 0.069, 0.008, 0.107, 0.09)
  k.box('28', -0.113, 0.011, 0.209, 0.055, 0.006, 0.088, -0.05)
  k.box(evergreen, -0.111, 0.015, 0.219, 0.057, 0.002, 0.011)
}
export function coffeePot(k: Craft) {
  k.tube(silver, 0, 0.07, 0, 0.063, 0.13, 0.67, 20)
  k.ball(silver, 0, 0.139, 0, 0.044, 0.014, 0.044)
  k.ball(mahogany, 0, 0.158, 0, 0.011)
  k.ring(mahogany, -0.057, 0.084, 0, 0.041, 0.008)
  k.rod(silver, [0.046, 0.053, 0], [0.079, 0.073, 0], 0.015)
  k.rod(silver, [0.079, 0.073, 0], [0.108, 0.134, 0], 0.01)
  k.rod(silver, [0.108, 0.134, 0], [0.121, 0.136, 0], 0.01)
}
function flowers(k: Craft, i: number) {
  k.tube(evergreen, 0, 0.047, 0, 0.042, 0.088, 0.56, 16)
  k.ring(brass, 0, 0.092, 0, 0.025, 0.003, half)
  for (let j = 0; j < 6; j++) {
    const a = 1.618 * j,
      x = 0.036 * Math.cos(a),
      z = 0.036 * Math.sin(a),
      y = 0.154 + 0.03 * Math.cos(2 * a)
    k.rod(0x24421a, [0, 0.083, 0], [x, y, z], 0.0022, 5)
    k.ball(0x50682a, x, y - 0.026, z, 0.024, 0.009, 0.011)
    for (let l = 0; l < 5; l++) {
      const b = (l * 2 * pi) / 5
      k.ball(
        (i + j) % 3 ? 0xa83847 : 0xffefd8,
        x + 0.012 * Math.cos(b),
        y,
        z + 0.012 * Math.sin(b),
        0.012,
        0.011,
        0.012,
      )
    }
    k.ball(0xe9b341, x, y + 0.008, z, 0.007)
  }
}
export function parisTables(k: Craft, f: Floor) {
  const groups: [number, number, boolean, number[]][] = []
  const both = [-1, 1],
    one = [1],
    two = [-1]
  // Offset two pairs so the aisle also opens out by the door and service counter.
  const windows = [-8.31, -6.68, -4.98, -3.34, -1.68, 0, 1.68, 3.34, 4.98, 6.68, 8.31]
  for (const [i, z] of windows.entries())
    groups.push([
      -1.43,
      z,
      i % 2 === 1 || i === 0,
      [one, one, one, two, both, both, one, one, two, two, two][i],
    ])
  for (const s of sides)
    for (const [i, m] of [1.67, 3.33, 4.99, 6.65, 8.31].entries())
      groups.push([
        1.326,
        m * s,
        i % 2 === 1,
        s > 0 ? [both, two, both, two, two][i] : [both, one, one, one, one][i],
      ])
  // A pair of backed-up chairs encloses a tiny dead pocket against the heater.
  for (const [x, z, , extra] of groups)
    if (extra.includes(1) && groups.some(([u, v, , a]) => u === x && v > z && v - z < 1.9 && a.includes(-1)))
      f.add(x * 1.48, z + 0.83, 0.64, 1.01)
  const rand = rng(310405)
  for (const [i, [x, z, round, extra]] of groups.entries()) {
    const chairs = [half, -half, ...extra.map((s) => (s > 0 ? 0 : pi))]
    const table = new Craft(),
      dressed = i % 3 !== 1,
      top = dressed ? 0.761 : 0.752
    base(table, round, dressed)
    const center = new Craft()
    if (i % 3 === 0) coffeePot(center)
    else flowers(center, i)
    table.merge(center, 0, top, 0, i * 0.71)
    f.add(x, z, 0.62, 0.612)
    for (const angle of chairs) {
      const a = angle + (rand() - 0.5) * 0.094
      const cx = x + 0.527 * Math.sin(a),
        cz = z + 0.527 * Math.cos(a)
      f.add(cx, cz, 0.394, 0.35)
      k.merge(wicker((i % 4 === 0 || i % 4 === 2) && Math.abs(angle) === half), cx, 0, cz, a)
      if (dressed || i % 2 === 0) {
        const cup = new Craft()
        service(cup, i + chairs.indexOf(angle))
        table.merge(cup, 0, top, 0, angle)
      }
      k.seats.push({ x: cx, z: cz, yaw: a, pitch: -0.31 })
    }
    k.merge(table, x, 0, z)
  }
}
