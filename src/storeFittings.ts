import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, sides, light, lit, rng, type Finish } from './craft.ts'
import { enamel } from './yard.ts'
export const metal = new T.MeshStandardMaterial({ color: 0x576465, metalness: 0.571, roughness: 0.369 })
export const zinc = new T.MeshStandardMaterial({ color: 0xb2b7b5, metalness: 0.694, roughness: 0.305 })
export const slate = 0x435857,
  paint = 0xe6e0cd,
  tan = 0xb48c52,
  oak = '2'
const textures = new Map<string, T.MeshStandardMaterial>()
export const soft = new T.SphereGeometry(1, 9, 6)
export function painted(
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
  relief = false,
) {
  if (!textures.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d')!)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const mat = new T.MeshStandardMaterial({ map, roughness: 0.823 })
    if (relief) {
      mat.bumpMap = map
      mat.bumpScale = 0.007
    }
    textures.set(key, mat)
  }
  return textures.get(key)!
}
export function dunnage() {
  return painted(
    'planks',
    512,
    1024,
    (g) => {
      const r = rng(401)
      for (let i = 0; i < 6; i++) {
        const x = (i * 512) / 6
        g.fillStyle = ['#956d48', '#9b734e', '#97714f'][i % 3]
        g.fillRect(x, 0, 86, 1024)
        for (let j = 0; j < 650; j++) {
          g.fillStyle = r() < 0.47 ? '#4021101d' : '#dbc19324'
          g.fillRect(x + r() * 84, r() * 1024, 0.6 + r() * 2, r() * 128)
        }
        g.fillStyle = '#392919'
        g.fillRect(x, 0, 2, 1024)
        const y = i % 2 ? 88 : 723
        g.fillRect(x, y, 86, 2)
        for (const dx of [12, 74])
          for (const s of sides) {
            g.beginPath()
            g.arc(x + dx, y + 10 * s, 2.1, 0, 2 * pi)
            g.fill()
          }
      }
    },
    true,
  )
}
export function planks(k: Craft, x: number, z: number, w: number, d: number) {
  const n = Math.round(w / 1.27),
    m = Math.max(1, Math.round(d / 2.92))
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      k.box(
        dunnage(),
        x + ((i + 0.5 - n / 2) * w) / n,
        -0.064,
        z + ((j + 0.5 - m / 2) * d) / m,
        w / n,
        0.128,
        d / m,
        ((i + j) % 2) * pi,
      )
}
export function panel(k: Craft, w: number, h: number, insulated = false) {
  k.box(paint, 0, h / 2, -0.044, w, h, 0.091)
  k.box(slate, 0, 0.431, 0.007, w, 0.856, 0.028)
  k.box(metal, 0, 0.064, 0.033, w, 0.126, 0.055)
  k.box(zinc, 0, 0.857, 0.028, w, 0.028, 0.04)
  const n = Math.max(1, Math.round(w / (insulated ? 0.186 : 1.27)))
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5 - n * 0.5) * w) / n
    if (insulated) {
      k.box(0xaaa69a, x, h / 2, 0.012, 0.009, h, 0.024)
      k.box(0x283a3c, x, 0.42, 0.021, 0.008, 0.84, 0.019)
      for (const y of [0.126, 0.808, 0.921, h - 0.14])
        k.put(soft, metal, [x + 0.026, y, 0.031], [0.011, 0.011, 0.009])
    } else {
      k.box(0xb0afa1, x, h / 2, 0.023, 0.106, h, 0.023)
      k.box(paint, x, h / 2, 0.072, 0.03, h, 0.098)
      k.box(slate, x, 0.43, 0.073, 0.032, 0.86, 0.104)
      for (let j = 0; j < 14; j++)
        k.put(soft, metal, [x + 0.037, 0.079 + (j * h) / 14, 0.04], [0.012, 0.012, 0.009])
    }
  }
}
export function door(k: Craft, w: number, h: number, L: number, deck: string) {
  const wall = new Craft()
  for (const s of sides) {
    const segment = new Craft()
    panel(segment, w - 0.55, h)
    wall.merge(segment, (w + 0.55) * 0.5 * s)
    wall.box(slate, s * 0.596, 1.038, 0.028, 0.092, 2.076, 0.161)
    wall.box(metal, s * 0.614, 1.038, 0.116, 0.026, 2.076, 0.033)
  }
  wall.box(paint, 0, (h + 2.04) / 2, -0.018, 1.13, h - 2.04, 0.154)
  wall.box(slate, 0, 2.092, 0.064, 1.321, 0.108, 0.113)
  wall.box(enamel(deck), 0, 2.257, 0.079, 0.787, 0.181, 0.016)
  wall.box('2', 0, 1.017, 0.007, 1.096, 2.03, 0.109)
  for (let i = -3; i <= 3; i++) wall.box('0', i * 0.148, 1.016, 0.063, 0.146, 2.011, 0.017)
  for (const y of [0.179, 0.883, 1.797]) {
    wall.box(0x654026, 0, y, 0.083, 1.073, 0.126, 0.036)
    wall.box(metal, 0.301, y, 0.104, 0.495, 0.051, 0.022)
    wall.tube(zinc, 0.548, y, 0.105, 0.017, 0.142)
    for (const x of [0.104, 0.295, 0.482]) wall.put(soft, zinc, [x, y, 0.119], [0.014, 0.014, 0.012])
  }
  wall.box(brass, -0.448, 1.036, 0.097, 0.063, 0.208, 0.051)
  wall.rod(brass, [-0.448, 1.066, 0.12], [-0.448, 1.066, 0.184], 0.021)
  wall.rod(brass, [-0.448, 1.066, 0.184], [-0.328, 1.066, 0.184], 0.019)
  wall.tube(dark, -0.448, 1.002, 0.124, 0.01, 0.009, 1, 9, 0, half)
  k.merge(wall, 0, 0, L, pi)
}
export function overhead(k: Craft, w: number, h: number, z0: number, z1: number) {
  const c = (z0 + z1) / 2,
    d = z1 - z0,
    n = Math.round(d / 1.087)
  k.box(paint, 0, h + 0.062, c, 2 * w, 0.124, d)
  for (let i = 0; i < n; i++) {
    const z = z0 + (d * (i + 0.5)) / n
    k.box(0xb3b4a9, 0, h - 0.056, z, w * 2, 0.109, 0.039)
    k.box(cream, 0, h - 0.113, z, w * 2, 0.021, 0.138)
    for (let j = -1; j <= 1; j++) {
      const x = j * w * 0.686
      for (const s of sides) k.put(soft, metal, [x, h - 0.129, z + s * 0.044], [0.012, 0.009, 0.012])
    }
  }
  for (const s of sides)
    for (let j = 0; j < 2; j++) {
      const x = s * (w - 0.371 - j * 0.136)
      k.rod(j === 0 ? metal : zinc, [x, h - 0.193, z0], [x, h - 0.193, z1], j === 0 ? 0.041 : 0.026, 12)
      for (let i = 0; i < n; i++)
        k.tube(brass, x, h - 0.193, z0 + (d * (i + 0.5)) / n, j === 0 ? 0.049 : 0.033, 0.044, 1, 12, 0, half)
    }
}
export function lamp(k: Craft, root: T.Group, x: number, h: number, z: number, power: number, cold = false) {
  const b = new Craft()
  b.tube(metal, 0, -0.089, 0, 0.026, 0.208)
  b.tube(cream, 0, -0.173, 0, 0.075, 0.081, 0.78)
  b.tube(slate, 0, -0.201, 0, 0.145, 0.061, 0.369)
  b.tube(cream, 0, -0.233, 0, 0.142, 0.007)
  b.ball(light, 0, -0.31, 0, 0.06, 0.087, 0.06)
  for (let j = 0; j < 8; j++) {
    const t = (j * pi) / 4,
      c = Math.cos(t),
      s = Math.sin(t)
    b.rod(metal, [0.093 * c, -0.222, 0.093 * s], [0.089 * c, -0.381, 0.089 * s], 0.004, 5)
    b.rod(metal, [0.089 * c, -0.381, 0.089 * s], [0.031 * c, -0.418, 0.031 * s], 0.004, 5)
  }
  for (const y of [-0.259, -0.376]) b.ring(metal, 0, y, 0, 0.091, 0.005, half)
  b.tube(metal, 0, -0.413, 0, 0.041, 0.017)
  k.merge(b, x, h, z)
  lit(root, x, h - 0.453, z, power, 6.2, cold ? 0xe2f0ff : 0xffcf92)
}
export function crate(label: Finish, closed = true) {
  const a = new Craft()
  a.shade(0, 0, 1.153, 0.782)
  a.box(dunnage(), 0, 0.029, 0, 0.833, 0.058, 0.532)
  for (const s of sides) {
    for (const d of sides) {
      a.box('2', s * 0.385, 0.24, d * 0.227, 0.065, 0.466, 0.068)
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.112 + i * 0.142
      a.box(dunnage(), 0, y, s * 0.264, 0.88, closed ? 0.142 : 0.101, 0.032)
      a.box(dunnage(), s * 0.431, y, 0, 0.026, closed ? 0.142 : 0.101, 0.537)
      for (const d of sides) a.put(soft, metal, [d * 0.388, y, 0.284 * s], [0.009, 0.009, 0.006])
    }
    a.box('2', s * 0.388, 0.242, 0.291, 0.039, 0.453, 0.021)
  }
  if (closed) {
    a.box(dunnage(), 0, 0.469, 0, 0.88, 0.026, 0.568)
    a.box('2', 0, 0.261, 0.309, 0.844, 0.056, 0.03, 0, 0, 0.418)
  }
  a.box(label, 0, 0.259, 0.333, 0.311, 0.121, 0.007)
  return a
}
