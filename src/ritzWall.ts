import * as T from 'three'
import { Craft, finish, half, pi, sides, dayglass, brass, group, light, cream, type Finish } from './craft.ts'
import { cafeWindow } from './mealDoors.ts'
import { gilt } from './ritzTable.ts'
const pane = new T.MeshStandardMaterial({
  color: 0xcadee5,
  transparent: true,
  opacity: 0.063,
  depthWrite: false,
  roughness: 0.114,
})
// French walnut of a light fawn brown.
let fawn: T.MeshStandardMaterial | undefined, fawnTrim: T.MeshStandardMaterial | undefined
function walnut(trim = false) {
  if (!fawn) {
    fawn = (finish('0') as T.MeshStandardMaterial).clone()
    fawn.color.setRGB(1.25, 2.3, 2.5)
    fawnTrim = fawn.clone()
    fawnTrim.color.setRGB(0.95, 1.6, 1.7)
  }
  return trim ? fawnTrim! : fawn
}
export function trim(
  k: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  m: Finish = gilt,
  r = 0.019,
) {
  for (const s of sides) {
    k.box(m, x + (w * s) / 2, y, z, r, h + r, r * 1.28)
    k.box(m, x, y + (h * s) / 2, z, w, r, r * 1.28)
  }
}
function swag(k: Craft, x: number, y: number, z: number, w: number) {
  for (let i = -9; i <= 9; i++) {
    const t = i / 9
    k.ball(gilt, x + t * w, y + 0.147 * t * t, z, 0.025, 0.021, 0.012)
    if (i % 2 === 0)
      for (const s of sides)
        k.box(gilt, x + t * w + 0.016 * s, y + 0.147 * t * t - 0.024, z, 0.013, 0.044, 0.014, 0, 0, s * 0.55)
  }
  for (const s of sides) {
    k.ball(gilt, x + w * s, y + 0.146, z, 0.057, 0.047, 0.025)
    k.ball(brass, x + w * s, y + 0.146, z + 0.019, 0.026, 0.026, 0.012)
    k.tube(gilt, x + w * s, y + 0.048, z, 0.019, 0.115, 0.45, 8)
  }
}
const cornice = (h: number) => [
  [h - 0.334, 0.073, 0.168],
  [h - 0.228, 0.175, 0.145],
  [h - 0.132, 0.07, 0.203],
  [h - 0.06, 0.079, 0.253],
]
// Construct walls on local XY with the finished surface facing +Z.
export function panel(k: Craft, x: number, w: number, h: number, white = false, mirror = false) {
  const wood = white ? '3' : walnut(),
    dark = white ? cream : walnut(true)
  k.box(wood, x, h / 2, 0.043, w, h, 0.086)
  trim(k, x, 1.713, 0.105, w - 0.204, 1.403, dark, 0.073)
  trim(k, x, 1.713, 0.146, w - 0.201, 1.404)
  trim(k, x, 1.713, 0.117, w - 0.324, 1.296, gilt, 0.012)
  trim(k, x, 0.485, 0.106, w - 0.215, 0.497, dark, 0.048)
  trim(k, x, 0.485, 0.137, w - 0.221, 0.497, gilt, 0.012)
  for (const s of sides) {
    const u = x + ((w - 0.081) * s) / 2
    k.box(dark, u, 1.39, 0.108, 0.073, 2.78, 0.05)
    for (const a of sides) k.box(gilt, u + 0.016 * a, 1.76, 0.136, 0.007, 1.61, 0.01)
    k.box(gilt, u, 2.563, 0.139, 0.086, 0.065, 0.048)
  }
  if (mirror) k.glass(x, 1.716, 0.119, w - 0.34, 1.298)
  else if (w > 1.14) swag(k, x, 2.158, 0.139, w * 0.261)
  for (const [y, d, t] of [
    [0.09, 0.18, 0.149],
    [0.811, 0.078, 0.154],
    [0.883, 0.042, 0.182],
    ...cornice(h),
  ]) {
    k.box(dark, x, y, t / 2, w, d, t)
    k.box(gilt, x, y + d * 0.36, t, w, 0.012, 0.016)
  }
}
// The wall above a doorway, with the cornice of its neighbours carried across.
export function overdoor(k: Craft, w: number, from: number, h: number) {
  k.box(walnut(), 0, (from + h) / 2, 0.043, w, h - from, 0.086)
  const top = h - 0.39
  if (top - from > 0.2) {
    trim(k, 0, (from + top) / 2, 0.1, w - 0.3, top - from - 0.12, '1', 0.05)
    trim(k, 0, (from + top) / 2, 0.13, w - 0.3, top - from - 0.12, gilt, 0.012)
  }
  for (const [y, d, t] of cornice(h)) {
    k.box('1', 0, y, t / 2, w, d, t)
    k.box(gilt, 0, y + d * 0.36, t, w, 0.012, 0.016)
  }
}
export function suiteWall(k: Craft, a: number, b: number, h: number, white = false, mirror = -1) {
  const n = Math.max(1, Math.round((b - a) / 1.465)),
    w = (b - a) / n
  for (let j = 0; j < n; j++) panel(k, a + (j + 0.5) * w, w, h, white, mirror === j)
}

function glazed(k: Craft, x: number, y: number, w: number, h: number, z: number) {
  k.box(pane, x, y, z, w, h, 0.008)
  trim(k, x, y, z, w, h, '1', 0.059)
  trim(k, x, y, z + 0.037, w - 0.045, h - 0.043, gilt, 0.014)
  for (const s of sides) k.box(brass, x, y + h * s * 0.287, z, w, 0.018, 0.038)
  k.box('1', x, y, z, 0.036, h, 0.038)
}
export function sharedWall(k: Craft, root: T.Group, W: number, L: number, H: number) {
  const m = new Craft()
  let at = -L
  for (const c of [...cafeWindow, 0].sort((a, b) => a - b)) {
    const r = c ? 1.31 : 0.93
    suiteWall(m, at, c - r, H)
    at = c + r
    m.box(walnut(), c, (2.16 + H) * 0.5, 0.045, r * 2, H - 2.16, 0.09)
    m.box('1', c, 2.196, 0.082, r * 2 + 0.056, 0.115, 0.148)
    m.box(gilt, c, 2.17, 0.164, r * 2 + 0.043, 0.016, 0.018)
    for (const h of [H - 0.067, H - 0.27]) m.box('1', c, h, 0.088, r * 2, 0.119, 0.174)
    swag(m, c, 2.34, 0.143, 0.645)
    if (!c) continue
    m.box(walnut(), c, 0.48, 0.05, 2 * r, 0.96, 0.1)
    for (const s of sides) {
      trim(m, c + s * r * 0.5, 0.45, 0.131, 1.134, 0.57)
      glazed(m, c + s * r * 0.5, 1.56, r, 1.2, 0.093)
    }
    m.box('1', c, 0.939, 0.123, r * 2, 0.094, 0.238)
    m.box(gilt, c, 0.959, 0.243, r * 2, 0.017, 0.017)
  }
  suiteWall(m, at, L, H)
  k.merge(m, -W, 0, 0, half)
  const leaves = sides.map((s) => {
    const leaf = group(root, -W + 0.017, 0, s * 0.465)
    leaf.rotation.y = half
    const d = new Craft()
    d.box('1', 0, 0.381, 0, 0.925, 0.762, 0.061)
    for (const b of sides) {
      d.box(walnut(), 0, 0.382, b * 0.032, 0.763, 0.542, 0.035)
      trim(d, 0, 0.382, b * 0.054, 0.765, 0.547)
      d.box(gilt, s * 0.376, 1.032, b * 0.061, 0.025, 0.309, 0.024)
      for (const y of [0.892, 1.166]) d.box(brass, s * 0.376, y, b * 0.048, 0.039, 0.039, 0.087)
      d.box('1', b * 0.431, 1.447, 0, 0.063, 1.415, 0.06)
    }
    glazed(d, 0, 1.442, 0.81, 1.38, 0)
    d.bake(leaf)
    return leaf
  })
  let fraction = 0,
    open = false
  root.userData.slide = (distance: number, dt: number) => {
    if (dt <= 0) return false
    const before = open
    open = distance < (before ? 2.79 : 2.39)
    fraction = T.MathUtils.clamp(fraction + dt * (open ? 2.6 : -1.63), 0, 1)
    const shift = 0.465 + 0.952 * fraction * fraction * (3 - 2 * fraction)
    leaves.forEach((leaf, i) => (leaf.position.z = shift * sides[i]))
    root.userData.ajar = fraction
    return open !== before
  }
}
export function portWindows(k: Craft, X: number, L: number, H: number) {
  const m = new Craft(),
    q = L / 4
  const drape = new T.MeshStandardMaterial({ color: 0xc09a70, roughness: 0.68 })
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * q - L
    m.box('2', x, H / 2, 0.015, q, H, 0.03)
    m.box(dayglass, x, 1.64, 0.048, 1.386, 1.36, 0.041)
    trim(m, x, 1.64, 0.107, 1.437, 1.395, '1', 0.099)
    trim(m, x, 1.64, 0.171, 1.395, 1.36)
    trim(m, x, 0.482, 0.085, q - 0.233, 0.616)
    m.box('1', x, 1.812, 0.093, 1.394, 0.055, 0.064)
    m.box('1', x, 1.64, 0.093, 0.053, 1.39, 0.064)
    m.box('1', x, 0.919, 0.114, q, 0.089, 0.237)
    m.box(gilt, x, 0.942, 0.233, q, 0.014, 0.016)
    m.box('1', x, H - 0.172, 0.131, q, 0.225, 0.26)
    for (let j = -13; j <= 13; j++)
      m.ball(drape, x + 0.067 * j, 2.494, 0.192, 0.093, 0.194 + 0.126 * Math.cos((j * pi) / 22), 0.087)
    for (const s of sides) {
      for (let j = 0; j < 7; j++) {
        const l = 0.641 + j * 0.051
        m.rod(
          drape,
          [x + s * l, 2.501, 0.171 + 0.051 * (j % 2)],
          [x + s * (0.864 + 0.016 * j), 1.418, 0.178 + 0.033 * (j % 2)],
          0.064,
        )
        m.rod(
          drape,
          [x + s * (0.864 + 0.016 * j), 1.418, 0.178 + 0.033 * (j % 2)],
          [x + s * (l + 0.048), 0.245, 0.221 + 0.064 * (j % 2)],
          0.062,
        )
      }
      m.ball(gilt, x + s * 0.911, 1.41, 0.202, 0.135, 0.043, 0.101)
      m.box('1', x + s * (q / 2 - 0.037), 1.374, 0.128, 0.074, 2.748, 0.216)
      m.box(gilt, x + s * (q / 2 - 0.057), 1.374, 0.241, 0.017, 2.74, 0.022)
    }
  }
  k.merge(m, X, 0, 0, -half)
}

const twist = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    Array.from({ length: 73 }, (_, j) => {
      const t = (2 * pi * j) / 18
      return new T.Vector3(0.086 * Math.cos(t), j * 0.026, 0.086 * Math.sin(t))
    }),
  ),
  96,
  0.015,
  8,
)
export function bronze(k: Craft, x: number, z: number, H: number) {
  k.tube(0x775237, x, H / 2, z, 0.087, H)
  for (let j = 0; j < 5; j++) k.put(twist, gilt, [x, 0.513, z], [1, 1, 1], [0, pi * 0.4 * j, 0])
  for (const [h, r, d] of [
    [0.177, 0.147, 0.354],
    [0.39, 0.121, 0.081],
    [0.48, 0.112, 0.112],
    [2.449, 0.121, 0.135],
    [2.556, 0.152, 0.061],
    [2.668, 0.157, 0.176],
    [2.779, 0.209, 0.087],
    [2.917, 0.241, 0.262],
  ]) {
    k.tube(brass, x, h, z, r, d, 1, 28)
    k.ring(gilt, x, h + d * 0.45, z, r, 0.012, half)
  }
  for (let j = 0; j < 12; j++)
    k.ball(
      gilt,
      x + 0.155 * Math.cos((j * pi) / 6),
      2.681,
      z + 0.155 * Math.sin((j * pi) / 6),
      0.034,
      0.096,
      0.034,
    )
  k.shade(x, z, 0.819)
}

export function electrolier(k: Craft, x: number, z: number, H: number) {
  k.tube(cream, x, H - 0.031, z, 0.546, 0.059, 1, 40)
  for (const r of [0.18, 0.213, 0.387, 0.484, 0.522])
    k.ring(r < 0.4 ? gilt : cream, x, H - 0.072, z, r, 0.017, half)
  k.tube(gilt, x, H - 0.262, z, 0.048, 0.48)
  k.ball(brass, x, H - 0.448, z, 0.139, 0.102, 0.139)
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    k.rod(gilt, [x, H - 0.429, z], [x + 0.32 * s, H - 0.56, z + 0.32 * c], 0.014)
    k.rod(gilt, [x + 0.32 * s, H - 0.56, z + 0.32 * c], [x + 0.427 * s, H - 0.506, z + 0.427 * c], 0.016)
    k.tube(brass, x + 0.427 * s, H - 0.49, z + 0.427 * c, 0.041, 0.083, 1.55)
    k.ball(light, x + 0.427 * s, H - 0.381, z + 0.427 * c, 0.073, 0.099, 0.073)
    k.ball(gilt, x + 0.32 * s, H - 0.611, z + 0.32 * c, 0.021, 0.048, 0.021)
  }
  k.ball(light, x, H - 0.548, z, 0.118, 0.089, 0.118)
  k.ball(gilt, x, H - 0.643, z, 0.042, 0.029, 0.042)
}
