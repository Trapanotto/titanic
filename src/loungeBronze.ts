import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, half, pi, sides, type XYZ } from './craft.ts'

// A miniature casting is assembled once from closed contours in millimetres.
// Local cross-sections permit bent limbs, a contrapposto and asymmetric folds
// at the hem, without adding one draw call per curl or drapery fold.
const patina = new T.MeshStandardMaterial({ color: 0x76543b, roughness: 0.464, metalness: 0.59 })
let casting: T.BufferGeometry
type Contour = [x: number, y: number, z: number, halfWidth: number, halfDepth: number]
function model() {
  const surfaces: T.BufferGeometry[] = []
  function solid(rows: Contour[], pleats = 0) {
    const m = pleats ? 80 : 22,
      n = rows.length * 3
    const pos: number[] = [],
      index: number[] = []
    const spine = new T.CatmullRomCurve3(rows.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const radii = new T.CatmullRomCurve3(rows.map(([, , , a, b]) => new T.Vector3(a, b, 0)))
    for (let i = 0; i <= n; i++) {
      const h = i / n
      const p = spine.getPoint(h),
        r = radii.getPoint(h)
      for (let j = 0; j < m; j++) {
        const a = (j * pi * 2) / m
        const phase = pleats * a + 2.2 * h + 0.72 * Math.sin(3.2 * h + 4 * a)
        const drape = pleats ? 1 + (0.051 + 0.038 * (1 - h)) * Math.cos(phase) + 0.018 * Math.sin(phase * 2) : 1
        const hem = pleats ? (0.67 - h) * Math.cos(a + 0.21) * 15 + 4 * Math.sin(phase) * (1 - h) : 0
        const x = p.x + Math.cos(a) * r.x * drape
        const z = p.z + Math.sin(a) * r.y * drape
        pos.push(x, p.y + hem, z)
        if (i) {
          const a = i * m + j,
            b = i * m + ((j + 1) % m)
          index.push(a - m, a, b, b, b - m, a - m)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    surfaces.push(g)
  }
  function limb(path: [...XYZ, number][]) {
    const m = 16,
      n = path.length * 4,
      pos: number[] = [],
      faces: number[] = []
    const spine = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const widths = new T.CatmullRomCurve3(path.map(([, , , r], i) => new T.Vector3(r, i * 8, 0)))
    const { normals, binormals } = spine.computeFrenetFrames(n, false)
    for (let i = 0; i <= n; i++) {
      const p = spine.getPointAt(i / n),
        r = widths.getPoint(i / n).x
      for (let j = 0; j < m; j++) {
        const a = (j * 2 * pi) / m
        const q = p
          .clone()
          .addScaledVector(normals[i], r * Math.cos(a))
          .addScaledVector(binormals[i], r * Math.sin(a))
        pos.push(q.x, q.y, q.z)
        if (i) {
          const b = i * m + j,
            c = i * m + ((j + 1) % m)
          faces.push(b - m, c, b, b - m, c - m, c)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    surfaces.push(g)
  }
  function round(x: number, y: number, z: number, w: number, h: number, d: number, a = 0, b = 0) {
    const g = new T.SphereGeometry(1, 14, 10)
    g.deleteAttribute('uv')
    surfaces.push(g.scale(w, h, d).rotateZ(b).rotateY(a).translate(x, y, z))
  }
  // Tucked tunic, twisted sash and raised shoulder.
  solid(
    [
      [8, 288, 8, 0, 0],
      [4, 284, 18, 83, 55],
      [4, 299, 18, 96, 66],
      [-4, 345, 19, 79, 56],
      [-12, 381, 13, 56, 44],
      [-18, 412, 9, 43, 35],
    ],
    15,
  )
  solid(
    [
      [-16, 389, 9, 41, 32],
      [-16, 417, 10, 39, 32],
      [-19, 445, 12, 45, 37],
      [-21, 468, 14, 52, 41],
      [-24, 490, 13, 57, 34],
      [-25, 505, 12, 65, 30],
      [-27, 516, 13, 26, 24],
      [-26, 519, 15, 18, 16],
    ],
    13,
  )
  for (let i = 0; i < 3; i++)
    limb([
      [-70, 403 + i * 7, 8, 8],
      [-46, 375 + i * 7, 48, 7],
      [-5, 369 + i * 8, 57, 8],
      [30, 390 + i * 7, 42, 7],
      [42, 417 + i * 8, 14, 7],
    ])
  limb([
    [-6, 519, 34, 8],
    [-28, 489, 53, 6],
    [-57, 449, 38, 6],
    [-62, 407, 22, 6],
  ])
  // Action of the stride. The feet bear on opposite ends of the oval base.
  limb([
    [-40, 347, 14, 33],
    [-66, 274, 29, 26],
    [-78, 242, 24, 20],
    [-89, 206, 7, 21],
    [-113, 155, -26, 15],
    [-134, 111, -54, 10],
  ])
  limb([
    [10, 347, 31, 35],
    [35, 297, 48, 32],
    [48, 257, 69, 22],
    [48, 213, 57, 21],
    [50, 167, 42, 16],
    [49, 112, 41, 11],
  ])
  for (const [x, z, angle] of [
    [-131, -53, -0.33],
    [48, 41, 0.599],
  ]) {
    round(x, 109, z + 12, 14, 11, 26, angle)
    round(x, 99, z + 16, 16, 6, 33, angle)
    round(x, 128, z, 13, 5, 15)
    round(x, 145, z + 3, 14, 4, 16)
  }
  // Bare forearms, hand by the shoulder, and fingers at the stag's ear.
  limb([
    [-75, 499, 11, 21],
    [-115, 520, -5, 20],
    [-146, 542, -11, 15],
    [-125, 554, -14, 15],
    [-83, 552, -18, 10],
  ])
  round(-77, 549, -15, 15, 10, 9, 0.41)
  limb([
    [26, 495, 12, 22],
    [58, 467, 25, 19],
    [85, 443, 37, 15],
    [104, 441, 53, 16],
    [135, 424, 74, 9],
  ])
  round(143, 421, 77, 14, 8, 9)
  for (let i = 0; i < 4; i++)
    limb([
      [145, 425, 71 + i * 4, 3],
      [155, 419, 72 + i * 3, 2.5],
      [159, 414, 73 + i * 3, 1.5],
    ])
  limb([
    [-25, 500, 12, 22],
    [-29, 524, 17, 17],
    [-28, 550, 21, 16],
  ])
  // Turn the portrait separately, towards the raised arm.
  const first = surfaces.length
  solid([
    [0, 0, 12, 2, 6],
    [0, 4, 7, 13, 18],
    [0, 15, 3, 22, 22],
    [0, 29, 1, 26, 25],
    [0, 44, -1, 27, 25],
    [0, 59, -1, 22, 18],
    [0, 65, -1, 4, 5],
  ])
  round(0, 28, 25, 4, 11, 5)
  round(0, 21, 28, 5, 3, 5)
  round(0, 13, 25, 6, 2, 2)
  for (const s of sides) {
    round(11 * s, 33, 23, 9, 2, 3, 0.238 * s)
    round(11 * s, 29, 23, 6, 2.5, 2, 0.238 * s)
    round(26 * s, 25, -1, 4, 8, 4)
    round(16 * s, 52, -2, 15, 18, 32, 0.152 * s)
    for (let i = 0; i < 7; i++)
      round(s * (7 + i * 3.48), 61 - i * 3, 13 - i * 4, 6, 7, 17, 0.552 * s, 0.417 * s)
  }
  round(0, 43, -17, 28, 26, 21)
  round(0, 61, -35, 17, 16, 18)
  for (let i = 0; i < 6; i++) round(12 * Math.sin(i), 61 + 9 * Math.cos(i), -39, 7, 7, 13)
  for (const g of surfaces.slice(first)) g.rotateX(-0.106).rotateY(-1.147).translate(-29, 535, 18)
  // A single stag bounds in the same direction as the figure.
  round(102, 241, 89, 34, 39, 83, 0.592)
  round(129, 263, 117, 28, 38, 38)
  limb([
    [131, 256, 114, 27],
    [149, 298, 116, 22],
    [157, 326, 107, 14],
    [156, 352, 99, 13],
  ])
  round(156, 352, 103, 17, 16, 26, 0.44)
  round(168, 346, 120, 11, 9, 22, 0.51)
  for (const d of sides) {
    round(156 + 15 * d, 363, 91, 6, 12, 6, 0, -d * 0.681)
    limb([
      [155 + 7 * d, 361, 96, 4],
      [155 + 15 * d, 383, 82, 3],
      [145 + 16 * d, 403, 73, 1],
    ])
    limb([
      [155 + 15 * d, 379, 86, 2],
      [155 + 21 * d, 394, 99, 1],
    ])
    limb([
      [89 + 12 * d, 234, 56, 17],
      [69 + 11 * d, 182, 31 + 13 * d, 9],
      [83 + d * 31, 126, 41 + d * 18, 6],
      [79 + d * 34, 96, 42 + d * 18, 5],
    ])
    limb([
      [132 + 15 * d, 248, 112, 11],
      [149 + 17 * d, 208, 143, 7],
      [191 + 17 * d, 192, 128, 5],
      [202 + 17 * d, 172, 133, 4],
    ])
  }
  const merged = mergeGeometries(surfaces)
  if (!merged) throw new Error('Missing bronze contours')
  return merged.scale(0.001, 0.001, 0.001)
}
export function diana(k: Craft) {
  k.tube(0x311c11, 0, 0.042, 0, 0.246, 0.084, 1, 34, 0, 0, 0, 0.631)
  for (const y of [0.011, 0.067, 0.084]) k.tube(brass, 0, y, 0, 0.249, 0.013, 0.976, 34, 0, 0, 0, 0.631)
  k.tube(patina, 0, 0.093, 0, 0.232, 0.013, 0.963, 34, 0, 0, 0, 0.629)
  k.put((casting ??= model()), patina, [0, 0, 0], [1, 1, 1], [0, half * 0.095, 0])
}
