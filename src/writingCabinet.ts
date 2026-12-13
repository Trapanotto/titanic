import * as T from 'three'
import { Craft, brass, half, pi, sides, rng, cream, light, type Finish } from './craft.ts'
import { bouquet } from './botany.ts'
import { stationery, writingDesk } from './writingLetter.ts'
import type { Floor } from './walk.ts'

const mahogany = '1',
  walnut = 0x492617,
  gold = 0xbf9052
export const dais = 0.144
const damask: T.MeshStandardMaterial[] = []
function silk(blue: boolean) {
  const i = +blue
  if (damask[i]) return damask[i]
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = blue ? '#6e8996' : '#cdac79'
  ctx.fillRect(0, 0, 512, 512)
  const random = rng(7436)
  ctx.fillStyle = 'rgba(250,235,210,.125)'
  for (let k = 0; k < 512; k += 3) ctx.fillRect(k, 0, 1, 512)
  ctx.strokeStyle = blue ? '#a6bbc1' : '#e9c997'
  ctx.lineWidth = 3
  for (let i = -2; i <= 5; i++) {
    ctx.beginPath()
    ctx.moveTo(i * 128, 0)
    for (let j = 0; j < 4; j++) {
      const dx = j % 2 ? -56 : 56
      ctx.bezierCurveTo(i * 128 + dx, j * 128 + 31, i * 128 + dx, j * 128 + 98, i * 128, (j + 1) * 128)
    }
    ctx.stroke()
  }
  for (let y = 64; y < 512; y += 128)
    for (let x = 64; x < 512; x += 128) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((x - y) * 0.013)
      for (let n = 0; n < 9; n++) {
        ctx.rotate(2.39)
        ctx.fillStyle = n % 2 ? '#7a7654' : '#8d926e'
        ctx.beginPath()
        ctx.ellipse(22, 0, 24, 5, 0.25, 0, 2 * pi)
        ctx.fill()
      }
      for (let j = 0; j < 3; j++) {
        ctx.save()
        ctx.rotate(j * 2.1)
        ctx.translate(16, 7)
        for (let k = 0; k < 14; k++) {
          ctx.fillStyle = (j % 2 ? ['#92514b', '#c38371', '#e7ad8b'] : ['#cfa986', '#ffeecc', '#fff5de'])[k % 3]
          ctx.rotate(2.399)
          ctx.beginPath()
          ctx.ellipse(13 - k * 0.78, 0, 7 - k * 0.32, 5 + random() * 3, 0.27, 0, 2 * pi)
          ctx.fill()
        }
        ctx.restore()
      }
      ctx.restore()
    }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(0.942, 0.942)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return (damask[i] = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.0028, roughness: 0.612 }))
}
export function mould(profile: number[][], n = 16) {
  return new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    n,
  )
}
export const bobbin = mould(
  [
    [0.016, 0],
    [0.018, 0.019],
    [0.024, 0.028],
    [0.024, 0.049],
    [0.018, 0.061],
    [0.026, 0.188],
    [0.032, 0.195],
    [0.033, 0.215],
    [0.02, 0.226],
    [0.029, 0.249],
    [0.033, 0.284],
    [0.028, 0.3],
  ],
  12,
)
const pillar = mould([
  [0.076, 0],
  [0.087, 0.031],
  [0.068, 0.044],
  [0.06, 0.097],
  [0.083, 0.128],
  [0.078, 0.143],
  [0.052, 0.154],
  [0.041, 0.224],
  [0.082, 0.354],
  [0.084, 0.386],
  [0.051, 0.434],
  [0.045, 0.462],
  [0.067, 0.487],
  [0.065, 0.516],
  [0.06, 0.531],
  [0.073, 0.654],
  [0.1, 0.675],
])
const foot = mould(
  [
    [0.032, 0.009],
    [0.039, 0.046],
    [0.027, 0.065],
    [0.037, 0.098],
    [0.049, 0.132],
    [0.046, 0.162],
    [0.027, 0.186],
    [0.032, 0.24],
    [0.041, 0.261],
    [0.039, 0.294],
  ],
  10,
)
// Upholstery is cut into six panels. Use the physical length of each panel
// for the UV repeat so a rose stays the same size on an arm or a long sofa.
const panels = new Map<string, T.BoxGeometry>()
function upholstered(width: number, height: number, depth: number, arched = false) {
  const key = [width, height, depth, arched].join('/')
  if (panels.has(key)) return panels.get(key)!
  const g = new T.BoxGeometry(2, 2, 2, arched ? 16 : 9, arched ? 11 : 7, arched ? 5 : 9)
  const { position, normal, uv } = g.attributes
  const pow = (x: number, n: number) => Math.sign(x) * Math.abs(x) ** n
  const norm = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i),
      w = position.getZ(i)
    const nx = normal.getX(i),
      ny = normal.getY(i)
    const r = (Math.abs(u) ** 5 + Math.abs(v) ** 5 + Math.abs(w) ** 5) ** -0.2
    const x = u * r,
      y = v * r,
      z = w * r
    const edge = arched ? x * x : 0
    position.setXYZ(i, x * width, y * height * (1 - 0.133 * edge), z * depth - 0.094 * edge)
    norm.set(pow(x, 4) / width, pow(y, 4) / height, pow(z, 4) / depth)
    if (arched) {
      norm.y /= 1 - 0.133 * edge
      norm.x += ((0.188 * norm.z + 0.266 * height * y * norm.y) * x) / width
    }
    norm.normalize()
    normal.setXYZ(i, norm.x, norm.y, norm.z)
    const horizontal = nx ? -w * nx * depth : u * width
    const vertical = ny ? -w * ny * depth : v * height
    uv.setXY(i, 0.51 + horizontal, 0.542 + vertical)
  }
  panels.set(key, g)
  return g
}
function braid(width: number) {
  const curve = new T.CurvePath<T.Vector3>()
  const w = width - 0.069,
    d = 0.241,
    r = 0.068
  const p = (x: number, z: number) => new T.Vector3(x, 0, z)
  const points = []
  for (let i = 0; i < 4; i++) {
    const a = -half + half * i
    const x = i === 0 || i === 1 ? w : -w
    const z = i === 0 || i === 3 ? -d : d
    for (let j = 0; j <= 5; j++)
      points.push(p(x + r * Math.cos(a + (j * half) / 5), z + r * Math.sin(a + (j * half) / 5)))
  }
  for (let i = 0; i < points.length; i++)
    curve.add(new T.LineCurve3(points[i], points[(i + 1) % points.length]))
  return new T.TubeGeometry(curve, 60, 0.0039, 5, true)
}
const braidByType = [braid(0.327), braid(0.266)]
const trims = new Map<number, T.TubeGeometry>()
function crest(w: number) {
  if (!trims.has(w)) {
    const nodes = Array.from({ length: 21 }, (_, i) => {
      const t = (i - 10) / 10
      return new T.Vector3(t * (w * 0.5 - 0.067), 1.095 - 0.075 * t * t, 0.265 - 0.064 * t * t)
    })
    trims.set(w, new T.TubeGeometry(new T.CatmullRomCurve3(nodes), 24, 0.019, 7))
  }
  return trims.get(w)!
}

function fauteuil(blue: boolean, sofa: boolean) {
  const c = new Craft(),
    cover = silk(blue),
    w = sofa ? 1.796 : 0.854
  for (const i of sides)
    for (const j of sides) {
      const x = i * (w / 2 - 0.124),
        z = j * 0.245
      c.put(foot, mahogany, [x, 0, z])
      c.tube(brass, x, 0.034, z, 0.037, 0.023)
      c.shade(x, z, 0.243)
    }
  c.put(upholstered(w * 0.496, 0.057, 0.347), walnut, [0, 0.271, 0])
  c.put(upholstered(w * 0.492, 0.089, 0.352), cover, [0, 0.327, 0.012])
  c.put(upholstered(w * 0.51, 0.397, 0.091, true), cover, [0, 0.697, 0.31], [1, 1, 1], [-0.111, 0, 0])
  c.put(crest(w), walnut, [0, 0, 0])
  for (const s of sides) {
    const x = (w / 2 - 0.049) * s
    c.put(upholstered(0.079, 0.163, 0.325), cover, [x, 0.481, -0.007])
    c.put(upholstered(0.084, 0.072, 0.319), cover, [x, 0.649, 0.006], [1, 1, 1], [-0.062, 0, 0])
    c.box(walnut, x, 0.643, -0.076, 0.081, 0.039, 0.455, 0, 0.009)
    c.ball(mahogany, x, 0.629, -0.306, 0.064, 0.052, 0.057)
    c.ring(brass, x, 0.632, -0.354, 0.027, 0.004)
    c.ball(brass, x, 0.632, -0.36, 0.012)
    c.rod(mahogany, [x, 0.297, -0.201], [x, 0.621, -0.284], 0.026, 12)
    c.tube(brass, x, 0.303, -0.207, 0.034, 0.024)
    c.rod(mahogany, [x, 0.587, 0.263], [s * (w * 0.5 - 0.067), 1.016, 0.201], 0.022)
    c.ball(gold, s * (w * 0.5 - 0.067), 1.016, 0.201, 0.024)
  }
  for (let i = 0; i < (sofa ? 3 : 1); i++) {
    const width = (w - 0.2) / (sofa ? 3 : 1),
      x = sofa ? (i - 1) * width : 0
    c.put(upholstered(width * 0.513, 0.079, 0.31), cover, [x, 0.437, -0.065])
    c.put(braidByType[+sofa], blue ? 0x697c80 : 0xba9059, [x, 0.464, -0.065])
    c.seats.push({ x, z: -0.047, yaw: 0, pitch: -0.142 })
  }
  const studs = sofa ? 19 : 9
  for (let j = 0; j < studs; j++) {
    const x = (j / (studs - 1) - 0.5) * (w - 0.164)
    c.ball(gold, x, 0.302, -0.334, 0.0077)
  }
  c.shade(0, 0, w + 0.731, 1.343)
  return c
}

const silver = new T.MeshStandardMaterial({ color: 0xf0e9df, metalness: 0.9, roughness: 0.199 }),
  porcelain = new T.MeshStandardMaterial({ color: 0xfdfcf3, roughness: 0.198 }),
  ink = new T.MeshStandardMaterial({ color: 0x0b1b29, roughness: 0.14 }),
  lacquer = new T.MeshStandardMaterial({ color: 0x1d3327, roughness: 0.334 })
const pot = mould(
  [
    [0.03, 0],
    [0.067, 0.01],
    [0.074, 0.025],
    [0.113, 0.053],
    [0.12, 0.094],
    [0.106, 0.123],
    [0.077, 0.143],
    [0.059, 0.146],
    [0.041, 0.164],
    [0.002, 0.173],
  ],
  24,
)
const cup = mould(
  [
    [0, 0],
    [0.024, 0.001],
    [0.026, 0.014],
    [0.045, 0.038],
    [0.05, 0.061],
    [0.048, 0.063],
    [0.042, 0.032],
    [0.02, 0.012],
    [0, 0.009],
  ],
  24,
)
const saucer = mould(
  [
    [0.079, 0.011],
    [0.075, 0.014],
    [0.058, 0.011],
    [0.034, 0.006],
    [0, 0.005],
  ],
  24,
)
const crook = new T.TorusGeometry(0.029, 0.005, 8, 22, pi)
const spout = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    new T.Vector3(0.073, 0.072, 0),
    new T.Vector3(0.129, 0.081, 0),
    new T.Vector3(0.168, 0.131, 0),
    new T.Vector3(0.184, 0.141, 0),
  ]),
  22,
  0.015,
  8,
)
function tea(a: Craft, y: number) {
  a.put(pot, silver, [0, y, 0])
  a.put(spout, silver, [0, y, 0])
  a.put(crook, silver, [-0.106, y + 0.092, 0], [1.36, 1.75, 1.18], [0, 0, half])
  a.ball(walnut, 0, y + 0.178, 0, 0.018)
  a.ring(brass, 0, y + 0.145, 0, 0.074, 0.004, half)
  a.shade(0, 0, 0.283, 0.265, y + 0.001)
  for (const sign of sides) {
    const x = 0.146 * sign,
      z = 0.175 * sign
    a.put(saucer, porcelain, [x, y, z])
    a.ring(brass, x, y + 0.013, z, 0.072, 0.0019, half)
    a.put(cup, porcelain, [x, y + 0.007, z])
    a.ring(gold, x, y + 0.068, z, 0.049, 0.002, half)
    a.tube(0x783b1e, x, y + 0.061, z, 0.043, 0.002)
    a.put(crook, porcelain, [x + 0.039, y + 0.044, z], [0.711, 0.78, 0.737], [0, 0, -half])
    a.box(silver, x - 0.096, y + 0.005, z, 0.009, 0.006, 0.104)
    a.ball(silver, x - 0.096, y + 0.007, z - 0.052, 0.013, 0.004, 0.022)
    a.shade(x, z, 0.224, 0.217, y + 0.001)
  }
}
const lampshade = mould(
  [
    [0.161, 0],
    [0.154, 0.012],
    [0.099, 0.185],
    [0.099, 0.2],
  ],
  48,
)
const shadePos = lampshade.attributes.position
for (let j = 0; j < shadePos.count; j++) {
  const r = j % 2 === 0 ? 1 : 0.921
  shadePos.setXYZ(j, shadePos.getX(j) * r, shadePos.getY(j), shadePos.getZ(j) * r)
}
lampshade.computeVertexNormals()
const blush = new T.MeshStandardMaterial({
  color: 0xffcbab,
  emissive: 0xdc7f42,
  emissiveIntensity: 0.785,
  side: T.DoubleSide,
})
function lamp(a: Craft, x: number, y: number, z: number) {
  a.tube(brass, x, y + 0.022, z, 0.089, 0.044, 0.791)
  a.tube(brass, x, y + 0.201, z, 0.016, 0.341)
  for (const h of [0.061, 0.166, 0.314]) a.ball(brass, x, y + h, z, 0.029, 0.043, 0.029)
  a.ball(light, x, y + 0.413, z, 0.048, 0.069, 0.048)
  a.put(lampshade, blush, [x, y + 0.349, z])
  for (const [h, r] of [
    [0.35, 0.161],
    [0.539, 0.1],
  ])
    a.ring(brass, x, y + h, z, r, 0.0043, half)
  for (let j = 0; j < 32; j++)
    a.ball(
      gold,
      x + 0.154 * Math.cos((pi * j) / 16),
      y + 0.328,
      z + 0.154 * Math.sin((pi * j) / 16),
      0.006,
      0.022,
      0.006,
    )
}

function book(k: Craft, x: number, y: number, z: number, cover: Finish, yaw: number) {
  const a = new Craft()
  for (const h of [0, 0.045]) {
    a.box(cover, 0, h, 0, 0.172, 0.006, 0.231)
    if (h > 0)
      for (const sign of sides) {
        a.box(brass, 0.067 * sign, 0.049, 0, 0.0018, 0.0019, 0.201)
        a.box(brass, 0, 0.049, 0.099 * sign, 0.134, 0.0019, 0.0019)
      }
  }
  a.box(cream, 0, 0.022, 0, 0.151, 0.041, 0.213)
  a.tube(cover, -0.079, 0.022, 0, 0.023, 0.231, 1, 12, 0, half, 0, 0.62)
  for (const h of [-0.071, -0.063, 0.063, 0.071])
    a.tube(brass, -0.079, 0.022, h, 0.024, 0.004, 1, 12, 0, half, 0, 0.64)
  a.box(brass, 0, 0.05, -0.027, 0.082, 0.0015, 0.009)
  a.box(gold, 0, 0.05, -0.014, 0.061, 0.0015, 0.006)
  k.merge(a, x, y + 0.003, z, yaw)
}
const seal = (() => {
  const shape = new T.Shape()
  for (let n = 0; n < 10; n++) {
    const r = n % 2 ? 0.0046 : 0.011
    const x = r * Math.sin((n * pi) / 5),
      y = r * Math.cos((n * pi) / 5)
    if (!n) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return new T.ShapeGeometry(shape)
})()
const fountainNib = new T.ConeGeometry(1, 1, 8)
const giltBlotter = mould(
  [
    [0, 0],
    [0.027, 0.004],
    [0.03, 0.027],
    [0.021, 0.037],
    [0.021, 0.058],
    [0.031, 0.063],
    [0.023, 0.072],
  ],
  16,
)
function desk(k: Craft, f: Floor) {
  const a = new Craft()
  for (const s of sides) {
    for (const q of sides) {
      const x = s * 0.801,
        z = q * 0.308
      a.put(bobbin, mahogany, [x, 0, z], [1.23, 1.974, 1.23])
      a.tube(brass, x, 0.056, z, 0.032, 0.031)
    }
    for (const j of [0, 1]) {
      a.box(mahogany, s * 0.656, 0.636 - j * 0.109, 0, 0.488, 0.109, 0.693)
      a.box('2', s * 0.656, 0.636 - j * 0.109, 0.364, 0.452, 0.084, 0.033)
      a.ball(brass, s * 0.656, 0.636 - j * 0.109, 0.401, 0.024)
    }
  }
  a.box(mahogany, 0, 0.685, 0, 1.788, 0.132, 0.715)
  a.box(mahogany, 0, 0.757, 0, 1.917, 0.057, 0.831)
  a.box(brass, 0, 0.774, 0, 1.934, 0.006, 0.836)
  a.box(lacquer, 0, 0.788, 0, 1.642, 0.009, 0.68)
  for (const s of sides) {
    a.box(gold, s * 0.798, 0.795, 0, 0.004, 0.004, 0.649)
    a.box(gold, 0, 0.795, s * 0.321, 1.59, 0.004, 0.004)
  }
  a.box(mahogany, 0, 0.862, -0.32, 1.873, 0.148, 0.171)
  for (let j = -2; j <= 2; j++) {
    a.box('2', j * 0.367, 0.859, -0.229, 0.351, 0.116, 0.017)
    a.ball(brass, j * 0.367, 0.866, -0.208, 0.013)
  }
  a.box(mahogany, 0, 0.946, -0.313, 1.916, 0.032, 0.201)
  a.box(cream, 0.019, 0.796, 0.111, 0.294, 0.004, 0.342, -0.112)
  a.box(stationery(), 0, 0.799, 0.084, 0.242, 0.002, 0.331, 0.016)
  a.box(mahogany, 0.305, 0.813, -0.062, 0.237, 0.039, 0.171)
  for (const s of sides) {
    const x = 0.305 + s * 0.062
    a.put(giltBlotter, silver, [x, 0.831, -0.063])
    a.tube(ink, x, 0.902, -0.063, 0.021, 0.004)
    a.ring(brass, x, 0.898, -0.063, 0.027, 0.003, half)
    a.ring(brass, x, 0.859, -0.063, 0.03, 0.002, half)
    a.shade(x, -0.063, 0.113, 0.102, 0.834)
  }
  a.rod(ink, [0.181, 0.801, 0.017], [0.272, 0.801, 0.183], 0.008, 12)
  a.put(fountainNib, brass, [0.172, 0.801, 0.001], [0.009, 0.033, 0.01], [-half, 0.495, 0])
  a.rod(brass, [0.25, 0.801, 0.143], [0.254, 0.801, 0.15], 0.0086, 11)
  a.box(mahogany, -0.298, 0.813, 0.067, 0.133, 0.041, 0.109, 0.184)
  a.tube(brass, -0.298, 0.842, 0.067, 0.024, 0.017, 0.52)
  a.ball(brass, -0.298, 0.869, 0.067, 0.026, 0.033, 0.026)
  const envelope = new Craft()
  envelope.box(cream, 0, 0.002, 0, 0.172, 0.004, 0.106)
  for (const s of sides) {
    envelope.rod(0xb48f6e, [s * 0.083, 0.004, -0.05], [0, 0.004, 0.011], 0.00082)
    envelope.rod(0xb48f6e, [s * 0.083, 0.004, 0.05], [s * 0.025, 0.004, -0.007], 0.00074)
  }
  envelope.tube(0x84202a, 0, 0.007, 0.01, 0.018, 0.006, 1, 28)
  envelope.ring(0xa33532, 0, 0.01, 0.01, 0.014, 0.002, half)
  envelope.put(seal, 0xc36242, [0, 0.0104, 0.01], [1, 1, 1], [-half, 0, 0])
  a.merge(envelope, -0.314, 0.793, 0.213, 0.135)
  for (const [x, z, w, d] of [
    [-0.591, -0.036, 0.289, 0.283],
    [-0.298, 0.067, 0.246, 0.198],
    [-0.314, 0.213, 0.302, 0.173],
    [0.019, 0.111, 0.493, 0.581],
    [0.305, -0.062, 0.413, 0.261],
    [0.604, 0.083, 0.372, 0.428],
  ])
    a.shade(x, z, w, d, 0.7934)
  for (let i = 0; i < 10; i++) a.shade(0.181 + i * 0.01, 0.017 + i * 0.018, 0.039, 0.039, 0.7934)
  lamp(a, -0.591, 0.793, -0.036)
  book(a, 0.604, 0.793, 0.083, 0x5c192b, 0.374)
  book(a, 0.622, 0.844, 0.066, ink, 0.208)
  a.shade(0, 0, 2.595, 1.36)
  const { x, z } = writingDesk
  k.merge(a, x, dais, z)
  f.add(x, z, 1.925, 0.836)
}

export function furnishing(k: Craft, f: Floor) {
  const seating = [fauteuil(false, false), fauteuil(true, false), fauteuil(false, true), fauteuil(true, true)]
  function place(x: number, z: number, yaw: number, type: number) {
    const couch = type > 1,
      w = couch ? 1.824 : 0.91,
      d = 0.757
    const s = Math.abs(Math.sin(yaw)),
      c = Math.abs(Math.cos(yaw))
    k.merge(seating[type], x, f.height(x, z), z, yaw)
    f.add(x, z, c * w + s * d, s * w + c * d)
  }
  function table(x: number, z: number, r: number, kind: 'tea' | 'roses' | 'books' | 'lamp') {
    const a = new Craft()
    a.put(pillar, mahogany, [0, 0, 0])
    for (const dy of [0.142, 0.489]) a.tube(gold, 0, dy, 0, 0.077, 0.009)
    for (let j = 0; j < 3; j++) {
      const u = (2 * pi * j) / 3,
        dx = Math.sin(u),
        dz = Math.cos(u)
      a.rod(mahogany, [0, 0.119, 0], [dx * 0.221, 0.047, dz * 0.221], 0.031, 12)
      a.ball(brass, dx * 0.231, 0.039, dz * 0.231, 0.039)
    }
    a.tube(walnut, 0, 0.662, 0, r - 0.03, 0.068, 1.05, 36)
    a.tube(mahogany, 0, 0.704, 0, r, 0.038, 1, 48)
    a.ring(brass, 0, 0.724, 0, r - 0.034, 0.0021, half)
    a.shade(0, 0, 1.262)
    if (kind === 'tea') tea(a, 0.724)
    if (kind === 'roses') bouquet(a, 0, 0.724, 0)
    if (kind === 'books') {
      book(a, -0.063, 0.724, 0.004, 0x233941, 0.234)
      book(a, 0.012, 0.774, -0.009, 0x682432, -0.207)
    }
    if (kind === 'lamp') lamp(a, 0, 0.724, 0)
    k.merge(a, x, f.height(x, z), z)
    f.add(x, z, 2 * r, 2 * r)
  }
  // The flanking window group, fireplace chairs and centre tables follow plate 80.
  place(-2.261, -5.495, pi, 3)
  for (const s of sides) table(-2.26 + 1.355 * s, -5.066, 0.318, s > 0 ? 'lamp' : 'books')
  place(-5.594, -3.142, -half, 2)
  table(-2.238, -3.241, 0.438, 'tea')
  place(-3.221, -3.117, -half, 0)
  place(-1.218, -3.117, half, 1)
  place(-2.238, -2.223, 0, 0)
  table(-3.82, 0.086, 0.298, 'books')
  place(-3.616, -1.033, 2.79, 1)
  place(-3.616, 1.204, 0.352, 0)
  place(-5.311, 4.755, -0.682, 1)
  table(-4.315, 4.554, 0.361, 'tea')
  place(-2.221, 5.648, 0, 2)
  table(-2.27, 3.315, 0.486, 'roses')
  place(-3.299, 3.136, -half, 0)
  place(-1.224, 3.315, half, 1)
  place(-2.281, 2.252, pi, 1)
  place(1.192, 4.206, half, 2)
  place(1.192, 1.389, half, 3)
  table(1.199, 2.795, 0.34, 'lamp')
  // Raised right-hand bay.
  desk(k, f)
  place(4.355, -3.405, 0, 1)
  place(5.672, -2.624, half, 2)
  table(3.93, -1.411, 0.47, 'tea')
  place(2.904, -0.781, -1.012, 0)
  place(3.944, -0.398, 0, 1)
}
