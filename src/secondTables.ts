import * as T from 'three'
import { foliage, leaves, petalMaterial, rose } from './botany.ts'
import { Craft, brass, half, pi, sides, rng, type XYZ } from './craft.ts'
import { props } from './clutterProps.ts'
import { crystal } from './crystal.ts'
import { pattern } from './secondPatterns.ts'
import type { Floor } from './walk.ts'

export function profile(rows: number[][], n = 12) {
  return new T.LatheGeometry(
    rows.map(([r, y]) => new T.Vector2(r, y)),
    n,
  )
}
export function curve(points: XYZ[], r: number, segments = 10, n = 5) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), segments, r, n)
}
const mahogany = new T.MeshStandardMaterial({ color: 0x57271a, roughness: 0.276 }),
  carving = 0x844332,
  iron = 0x27211d,
  silver = new T.MeshStandardMaterial({ color: 0xf4ede5, metalness: 0.826, roughness: 0.177 }),
  china = new T.MeshStandardMaterial({ color: 0xfffdf7, roughness: 0.29 }),
  satin = new T.MeshStandardMaterial({ color: 0xf8f3e8, side: T.DoubleSide, roughness: 0.963 }),
  small = new T.SphereGeometry(1, 7, 5)

const seatRim = profile(
  [
    [0.017, 0.379],
    [0.185, 0.389],
    [0.221, 0.405],
    [0.223, 0.423],
    [0.221, 0.437],
    [0.18, 0.441],
    [0, 0.441],
  ],
  18,
)
const pad = profile(
  [
    [0.182, 0.437],
    [0.19, 0.454],
    [0.182, 0.479],
    [0.151, 0.489],
    [0, 0.497],
  ],
  18,
)
const swivel = profile(
  [
    [0.075, 0.135],
    [0.079, 0.169],
    [0.055, 0.206],
    [0.042, 0.251],
    [0.055, 0.262],
    [0.033, 0.273],
    [0.043, 0.336],
    [0.077, 0.377],
    [0.095, 0.394],
  ],
  10,
)
const leg = curve(
  [
    [0.009, 0.168, 0],
    [0.075, 0.154, 0],
    [0.11, 0.117, 0],
    [0.147, 0.05, 0],
    [0.196, 0.029, 0],
  ],
  0.025,
  7,
)
const upright = curve(
  [
    [0.186, 0.408, 0.032],
    [0.221, 0.453, 0.01],
    [0.238, 0.592, -0.012],
    [0.268, 0.698, -0.056],
  ],
  0.024,
  7,
)
const arm = curve(
  [
    [0.27, 0.706, -0.129],
    [0.244, 0.716, -0.098],
    [0.218, 0.714, 0.036],
    [0.169, 0.715, 0.121],
    [0.098, 0.762, 0.161],
    [0.09, 0.865, 0.194],
    [0.113, 0.868, 0.212],
  ],
  0.026,
  11,
)
const crest = curve(
  [
    [-0.103, 0.867, 0.207],
    [-0.083, 0.808, 0.184],
    [-0.106, 0.714, 0.171],
    [-0.071, 0.63, 0.162],
    [-0.078, 0.514, 0.153],
    [-0.116, 0.433, 0.145],
  ],
  0.033,
  9,
)
const sprig = curve(
  [
    [0.007, 0.748, 0.173],
    [0.032, 0.815, 0.186],
    [0.067, 0.834, 0.191],
    [0.071, 0.819, 0.183],
    [0.057, 0.82, 0.186],
  ],
  0.0054,
  9,
  4,
)
const lyre = curve(
  [
    [0.013, 0.736, 0.153],
    [0.088, 0.718, 0.147],
    [0.123, 0.657, 0.143],
    [0.115, 0.567, 0.133],
    [0.15, 0.476, 0.105],
  ],
  0.014,
  9,
)
const back = (() => {
  const s = new T.Shape()
  s.moveTo(-0.105, 0.872)
  s.lineTo(0.105, 0.872)
  s.bezierCurveTo(0.057, 0.826, 0.104, 0.729, 0.18, 0.726)
  s.lineTo(0.18, 0.695)
  s.lineTo(-0.18, 0.695)
  s.lineTo(-0.18, 0.726)
  s.bezierCurveTo(-0.104, 0.729, -0.057, 0.826, -0.105, 0.872)
  return new T.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelSize: 0.004,
    bevelThickness: 0.003,
    bevelSegments: 1,
    curveSegments: 5,
  })
})()
// InstancedMesh requires positive determinant transforms. A reflected mesh
// needs reversed winding as well as an inverted X coordinate.
const mirrored = new Map<T.BufferGeometry, T.BufferGeometry>()
function hand(g: T.BufferGeometry, sign: number) {
  if (sign > 0) return g
  if (!mirrored.has(g)) {
    const copy = g.clone().scale(-1, 1, 1),
      index = copy.index!
    for (let i = 0; i < index.count; i += 3)
      index.setXYZ(i, index.getX(i + 2), index.getX(i + 1), index.getX(i))
    mirrored.set(g, copy)
  }
  return mirrored.get(g)!
}
{
  const v = pad.getAttribute('position'),
    uv = pad.getAttribute('uv')
  for (let j = 0; j < v.count; j++) uv.setXY(j, 0.5 + v.getX(j) * 2.75, 0.5 + v.getZ(j) * 2.75)
}
function armchair() {
  const a = new Craft()
  a.shade(0, 0, 0.764, 0.695)
  a.put(swivel, iron, [0, 0, 0])
  a.put(seatRim, mahogany, [0, 0, 0])
  a.put(pad, pattern('damask'), [0, 0, 0])
  for (let j = 0; j < 3; j++) {
    const t = (2 * pi * j) / 3,
      x = 0.184 * Math.cos(t),
      z = -0.184 * Math.sin(t)
    a.put(leg, iron, [0, 0, 0], [1, 1, 1], [0, t, 0])
    a.tube(iron, x, 0.014, z, 0.047, 0.027, 1, 8)
    a.tube(brass, x, 0.032, z, 0.011, 0.008, 1, 6)
  }
  a.tube(brass, 0, 0.268, 0, 0.047, 0.014, 1, 10)
  for (const s of sides) {
    a.put(hand(upright, s), mahogany, [0, 0, 0])
    a.put(hand(arm, s), mahogany, [0, 0, 0])
    a.put(hand(crest, s), mahogany, [0, 0, 0])
    a.put(hand(lyre, s), mahogany, [0, 0, 0])
    a.put(hand(sprig, s), carving, [0, 0, 0.029])
    a.put(hand(sprig, s), carving, [0, 0, -0.014])
    a.tube(carving, s * 0.109, 0.862, 0.194, 0.023, 0.026, 1, 10, 0, half)
    a.tube(mahogany, s * 0.108, 0.862, 0.203, 0.015, 0.057, 1, 8, 0, half)
    a.tube(carving, 0.259 * s, 0.705, -0.106, 0.028, 0.076, 1, 8, 0, 0, half)
    a.tube(mahogany, 0.262 * s, 0.705, -0.107, 0.04, 0.064, 0.97, 10, 0, 0, half)
  }
  a.put(back, mahogany, [0, 0.024, 0.038], [1, 1, 1], [0.175, 0, 0])
  a.tube(mahogany, 0, 0.879, 0.203, 0.021, 0.225, 1, 10, 0, 0, half)
  a.box(mahogany, 0, 0.633, 0.163, 0.023, 0.455, 0.024, 0, 0.122)
  // Forward of the pierced back, or coat tails show through it.
  a.seats.push({ x: 0, z: -0.085, yaw: 0, pitch: -0.398 })
  return a
}
const glass = profile(
  [
    [0, 0],
    [0.029, 0.001],
    [0.028, 0.005],
    [0.003, 0.009],
    [0.004, 0.073],
    [0.021, 0.081],
    [0.036, 0.1],
    [0.035, 0.143],
    [0.032, 0.15],
  ],
  20,
)
const rim = new T.RingGeometry(0.031, 0.033, 14).rotateX(-half)
export const plate = (() => {
  const g = profile(
    [
      [0.136, 0.015],
      [0.138, 0.021],
      [0.133, 0.024],
      [0.102, 0.021],
      [0.083, 0.009],
      [0, 0.0085],
    ],
    24,
  )
  const p = g.getAttribute('position'),
    uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.276, 0.5 - p.getZ(i) / 0.276)
  return g
})()
const bladeShape = new T.Shape()
bladeShape.moveTo(-0.005, 0.006)
bladeShape.lineTo(0.005, 0.006)
bladeShape.lineTo(0.011, -0.094)
bladeShape.bezierCurveTo(0.003, -0.096, -0.009, -0.089, -0.01, -0.075)
bladeShape.lineTo(-0.009, -0.013)
bladeShape.closePath()
const bladeMesh = new T.ExtrudeGeometry(bladeShape, {
  depth: 0.002,
  bevelSize: 0.0008,
  bevelThickness: 0.0008,
  bevelSegments: 1,
  curveSegments: 3,
}).rotateX(half)
const handle = profile(
  [
    [0.001, -0.061],
    [0.006, -0.052],
    [0.009, -0.04],
    [0.004, 0.004],
    [0.006, 0.052],
    [0.004, 0.069],
    [0, 0.072],
  ],
  6,
).rotateX(-half)
const fold = (() => {
  const g = new T.BufferGeometry(),
    pos = []
  for (let j = -7; j <= 7; j++) {
    const a = j / 7,
      t = a * 0.816,
      d = j % 2 ? 0.024 : 0
    pos.push(
      0.031 * a,
      0.014,
      d * 0.72,
      Math.sin(t) * 0.061,
      0.089 + 0.038 * Math.cos(t),
      0.009 + d,
      Math.sin(t) * 0.112,
      0.073 + 0.137 * Math.cos(t),
      0.054 + d,
    )
  }
  const tri = []
  for (let k = 0; k < 42; k += 3)
    for (let j = k; j < k + 2; j++) tri.push(j, j + 3, j + 1, j + 3, j + 4, j + 1)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
})()
const lily = (() => {
  const g = new T.BufferGeometry(),
    p: number[] = [],
    t: number[] = []
  for (let j = 0; j <= 24; j++) {
    const angle = (pi * j) / 12,
      v = (1 + Math.cos(4 * angle - 0.642)) * 0.5,
      s = Math.sin(angle),
      c = Math.cos(angle)
    p.push(
      0.032 * s,
      0.011,
      0.024 * c,
      0.048 * s,
      0.092,
      0.042 * c,
      (0.036 + v * 0.063) * s,
      0.096 + v * 0.077,
      (0.034 + v * 0.051) * c,
    )
    for (let k = 0; k < 2 && j < 24; k++) {
      const i = 3 * j + k
      t.push(i, i + 3, i + 1, i + 1, i + 3, i + 4)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(t)
  g.computeVertexNormals()
  return g
})()
for (const g of [fold, lily]) g.userData.napkin = true
function placeSetting(fan: boolean) {
  const a = new Craft()
  a.shade(0, 0, 0.425, 0.401, 0.0018)
  a.shade(0.009, 0.014, 0.312, 0.291, 0.003)
  a.shade(0.007, 0.012, 0.217, 0.211, 0.027)
  a.put(plate, pattern('china'), [0, 0, 0])
  if (fan) a.put(fold, satin, [0, 0, -0.029], [1, 0.821, 1])
  else a.put(lily, satin, [0, 0, 0])
  a.put(small, satin, [0, 0.033, -0.004], [0.054, 0.026, 0.039])
  a.tube(silver, 0, 0.044, -0.006, 0.054, 0.019, 1, 14, 0, 0, 0, 0.783)
  a.put(glass, crystal, [0.135, 0, -0.154])
  a.put(rim, silver, [0.135, 0.151, -0.154])
  a.shade(0.135, -0.154, 0.11, 0.094, 0.003)
  for (const x of [-0.194, -0.156, 0.159, 0.195]) {
    const blade = x === 0.159,
      spoon = x > 0.17
    a.shade(x, 0.025, 0.048, 0.266, 0.002)
    a.put(handle, silver, [x, 0.006, 0.067], [1, 0.542, 1])
    a.box(silver, x, 0.006, 0.013, 0.015, 0.008, 0.007)
    if (blade) a.put(bladeMesh, silver, [x, 0.009, 0])
    else a.box(silver, x, 0.007, -0.019, 0.008, 0.004, 0.062)
    if (x < 0) {
      a.box(silver, x, 0.009, -0.043, 0.023, 0.005, 0.026)
      for (let j = 0; j < 4; j++) a.box(silver, x + (j - 1.5) * 0.0065, 0.011, -0.069, 0.0026, 0.003, 0.038)
    }
    if (spoon) a.put(small, silver, [x, 0.009, -0.062], [0.018, 0.009, 0.032])
  }
  return a
}

const petal = rose(9, 4, 4),
  roseLeaf = leaves(4),
  pink = petalMaterial(0xf59d92),
  red = petalMaterial(0xc02439)
const bud = profile(
  [
    [0.041, 0.003],
    [0.042, 0.011],
    [0.024, 0.016],
    [0.019, 0.054],
    [0.029, 0.076],
    [0.042, 0.097],
    [0.044, 0.114],
    [0.027, 0.158],
    [0.029, 0.171],
    [0.039, 0.18],
    [0.036, 0.187],
    [0.028, 0.187],
  ],
  13,
)
const pot = profile(
  [
    [0.026, 0.002],
    [0.033, 0.022],
    [0.026, 0.063],
    [0.019, 0.075],
    [0.017, 0.089],
  ],
  9,
)
function flowers() {
  const a = new Craft()
  a.shade(0, 0, 0.188, 0.171, 0.002)
  a.put(bud, silver, [0, 0, 0])
  for (let i = 0; i < 7; i++) {
    const angle = 2.39996 * i,
      y = 0.323 - 0.012 * i,
      x = Math.cos(angle) * 0.015 * i,
      z = Math.sin(angle) * 0.015 * i
    a.rod(0x31502b, [0, 0.158, 0], [x, y, z], 0.002, 4)
    a.put(roseLeaf, foliage, [x * 0.6, y - 0.04, z * 0.6], [0.062, 0.062, 0.062], [0.2, angle + 1, 0])
    a.put(
      petal,
      i % 3 === 0 ? pink : red,
      [x, y - 0.014, z],
      [0.036, 0.037, 0.036],
      [0.1 + 0.09 * i, pi / 2 - angle, 0],
    )
  }
  return a
}
function cruet() {
  const a = new Craft()
  a.shade(0, 0, 0.29, 0.135, 0.002)
  a.box(silver, 0, 0.009, 0, 0.173, 0.017, 0.095)
  for (const s of sides) {
    a.put(pot, s > 0 ? china : 0x76472c, [s * 0.045, 0.018, 0])
    a.put(small, silver, [s * 0.045, 0.109, 0], [0.019, 0.014, 0.019])
    a.tube(silver, s * 0.045, 0.102, 0, 0.022, 0.017, 1, 9)
    a.tube(silver, s * 0.045, 0.067, 0, 0.033, 0.007, 1, 10)
    a.tube(silver, s * 0.045, 0.034, 0, 0.036, 0.009, 1, 10)
  }
  a.rod(silver, [0, 0.018, 0], [0, 0.119, 0], 0.004, 5)
  a.tube(silver, 0, 0.125, 0, 0.018, 0.009, 1, 10)
  return a
}
// `folds`: the short ends take fewer, broader folds. Squeezed into their width,
// those of the long sides gave the hem a saw-tooth edge.
function drape(folds: number, columns: number) {
  const g = new T.PlaneGeometry(1, 1, columns, 4),
    v = g.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      t = 0.5 - v.getY(i),
      wave =
        Math.sin(x * 89 * folds + 0.6 * t) +
        0.3 * Math.sin(x * 131 * folds + t * 0.25) +
        Math.sin(x * 41 * folds)
    v.setXYZ(
      i,
      x,
      // The long sides stop above the laps and fall to full length at the corners.
      -t *
        (1 + (folds === 1 ? 0.95 * Math.abs(x * 2) ** 26 : 0)) *
        (1 + 0.004 * wave + 0.016 * Math.cos(x * 22 * folds)),
      0.015 * wave * t * t * (1 - Math.pow(x * 2, 14)),
    )
  }
  g.computeVertexNormals()
  return g
}
const cloth = drape(1, 180),
  endCloth = drape(0.2, 48)
export function tables(k: Craft, f: Floor) {
  const chair = armchair(),
    fan = placeSetting(true),
    lilyFold = placeSetting(false),
    blooms = flowers(),
    shakers = cruet(),
    random = rng(1843)
  for (const s of sides)
    for (const z of [-7.8, -4.68, -1.56, 1.56, 4.68, 7.8])
      for (const outside of [false, true]) {
        const short = !outside && z < -3,
          head = short && z < -6,
          x0 = outside ? 7.55 : short ? 2.37 : 0.824,
          x1 = outside ? 13.004 : 6.052,
          mid = (x0 + x1) / 2,
          w = x1 - x0,
          n = outside ? 9 : short ? 6 : 8,
          step = (w - (head ? 0.329 : 0)) / n
        // The steward starts clearing at the far end.
        const back = z < -4 !== (s > 0 && outside)
        const a = new Craft()
        a.shade(0, 0, w * 1.345, 2.607)
        a.box('2', 0, 0.721, 0, w - 0.036, 0.068, 0.874)
        a.box(pattern('napery'), 0, 0.761, 0, w, 0.012, 0.91)
        for (const d of sides) {
          a.put(cloth, pattern('napery'), [0, 0.765, d * 0.453], [w, 0.15, 0.433], [0, d < 0 ? pi : 0, 0])
          a.put(endCloth, pattern('napery'), [d * w * 0.5, 0.765, 0], [0.915, 0.29, 0.274], [0, d * half, 0])
          for (let i = 0; i < n; i++) {
            const x = (i + 0.5) * step - w * 0.5,
              yaw = d < 0 ? pi : 0
            // Some places are cleared, some never laid. Whoever got up there has
            // left the chair as it stood.
            const laid = random(),
              left = laid < (back ? 0.62 : 0.3)
            a.merge(
              chair,
              x,
              0,
              d * (0.691 + (left ? 0.05 + 0.17 * random() : 0)),
              yaw + (0.5 - random()) * (left ? 1.1 : 0.14),
            )
            if (left) {
              // What is left of the meal, until the steward comes round.
              const trace = Math.floor(random() * 7),
                things = [
                  ['mealDone'],
                  ['napkin', 'crumbs'],
                  ['tea', 'crumbs'],
                  ['mealHalf'],
                  ['crumbs'],
                  ['napkin'],
                  [],
                ][trace]
              for (const [j, thing] of things.entries())
                a.merge(
                  props[thing](),
                  x + (j ? 0.12 : 0) + (random() - 0.5) * 0.08,
                  0.767,
                  d * (0.25 + 0.05 * random()),
                  yaw + (thing.startsWith('meal') ? 0 : random() * 6),
                )
              continue
            }
            a.merge(random() > 0.54 ? fan : lilyFold, x, 0.767, d * 0.259, yaw + (0.5 - random()) * 0.072)
          }
        }
        for (const x of [-w * 0.36, 0, w * 0.36]) {
          a.tube(mahogany, x, 0.345, 0, 0.077, 0.682, 1.16, 10)
          a.tube(iron, x, 0.041, 0, 0.153, 0.076, 0.62, 12)
        }
        for (let i = 1; i < n; i++) {
          if (i % 3 === 0 || i % 3 === 1)
            a.merge(
              i % 3 === 1 ? blooms : shakers,
              i * step - w * 0.5,
              0.767,
              0,
              random() * 0.61,
              0.83 + random() * 0.17,
            )
        }
        if (head) {
          a.merge(chair, w * 0.5 + 0.251, 0, 0, half)
          a.merge(lilyFold, w * 0.5 - 0.19, 0.767, 0, half)
          f.add(s * (x1 + 0.238), z, 0.535, 0.605)
        }
        k.merge(a, s * mid, 0, z, s < 0 ? pi : 0)
        f.add(s * mid, z, w + 0.042, 1.919)
      }
}
