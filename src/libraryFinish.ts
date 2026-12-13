import * as T from 'three'
import { Craft, brass, cream, half, pi, rng, sides, type Finish, type XYZ } from './craft.ts'

export const darkwood = 0x3a1911,
  fillet = 0x854322,
  cherry = 0x612012,
  gilt = 0xc18d51,
  maple = 0xd1ac7c,
  plaster = 0xf4e7d1
export const polished = new T.MeshStandardMaterial({ color: 0x5a1e15, roughness: 0.262 })
export const glint = new T.MeshStandardMaterial({ color: 0xb58040, metalness: 0.38, roughness: 0.247 })
export const pearl = new T.SphereGeometry(1, 7, 5)
export function pipe(points: XYZ[], radius: number, steps = 12, n = 6) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), steps, radius, n)
}
export function turned(points: number[][], n = 20) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    n,
  )
}
let grain: T.MeshStandardMaterial
const textiles: T.MeshStandardMaterial[] = []
export function sycamore() {
  if (grain) return grain
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')!,
    r = rng(11452)
  g.fillStyle = '#ead1a9'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1700; i++) {
    const x = r() * 512,
      a = r() * 6,
      b = r() * 11
    g.strokeStyle = r() < 0.5 ? '#a35f2b10' : '#fffae52b'
    g.lineWidth = r() * 2.87 + 0.3
    g.beginPath()
    for (let j = 0; j <= 32; j++)
      g.lineTo(x + 4 * Math.cos(a + (2 * pi * j) / 32) + 0.92 * Math.sin(b + (6 * pi * j) / 32), j * 16)
    g.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 6
  return (grain = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.008, roughness: 0.37 }))
}
// Different scales for the Wilton weave and the two smaller upholstery repeats.
export function fabric(style = 0) {
  if (textiles[style]) return textiles[style]
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!,
    r = rng(19771)
  const ground = ['#3e2927', '#575c4c', '#81584b'][style],
    yellow = style ? '#c8ad7d' : '#8e5839',
    pale = style ? '#ddd1af' : '#af784a'
  g.fillStyle = ground
  g.fillRect(0, 0, 512, 512)
  function bell(x: number, y: number, a: number, s: number) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(s, s)
    g.fillStyle = yellow
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-12, -14, -18, -31, -8, -47)
    g.quadraticCurveTo(-3, -39, 1, -64)
    g.bezierCurveTo(15, -45, 18, -12, 0, 0)
    g.fill()
    g.fillStyle = '#705132'
    g.beginPath()
    g.ellipse(0, -26, 5, 18, 0.035, 0, 2 * pi)
    g.fill()
    g.fillStyle = pale
    g.fillRect(-1, -48, 3, 32)
    g.restore()
  }
  function rosette(x: number, y: number) {
    g.save()
    g.translate(x, y)
    for (let j = 0; j < 4; j++) {
      g.rotate(half)
      g.lineWidth = style ? 7 : 13
      g.strokeStyle = style ? '#b19869' : '#6e4526'
      g.beginPath()
      g.moveTo(0, -244)
      g.lineTo(110, -115)
      g.bezierCurveTo(157, -45, 86, -37, 83, -77)
      g.bezierCurveTo(81, -101, 115, -85, 99, -78)
      g.stroke()
      for (const d of sides) {
        g.beginPath()
        g.moveTo(0, -237)
        g.quadraticCurveTo(d * 117, -98, d * 239, 0)
        g.stroke()
        for (let u = 0; u < 6; u++) bell(d * (20 + 14 * u), -201 + 19 * u, d * 0.109 - 0.331 * d, 0.641)
        bell(d * 30, -46, d * 0.429, 0.927)
        bell(0, -146, d * 0.312, 0.812)
        if (!style) {
          bell(d * 89, -23, d * 0.886, 0.921)
          bell(d * 127, -61, d * 0.514, 0.872)
        }
      }
      bell(0, -29, 0, 1.18)
    }
    for (let j = 0; j < 8; j++) {
      g.rotate(pi / 4)
      g.fillStyle = pale
      g.beginPath()
      g.ellipse(0, -21, 8, 19, 0, 0, pi * 2)
      g.fill()
    }
    g.fillStyle = '#8e4332'
    g.beginPath()
    g.arc(0, 0, 12, 0, pi * 2)
    g.fill()
    g.restore()
  }
  for (const x of [0, 512]) for (const y of [0, 512]) rosette(x, y)
  rosette(256, 256)
  for (let j = 0; j < 49137; j++) {
    g.fillStyle = r() > 0.5 ? '#2d1f1324' : '#ffdfb635'
    g.fillRect(r() * 512, r() * 512, 0.92, 3.44)
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 12
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(style ? 6 : 23, style ? 4 : 16)
  return (textiles[style] = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.011,
    roughness: 0.937,
  }))
}

const palmette = pipe(
  [
    [0, 0, 0],
    [0.059, 0.048, 0],
    [0.117, 0.044, 0],
    [0.161, 0.018, 0],
    [0.139, -0.012, 0],
    [0.118, 0.007, 0],
  ],
  0.0052,
)
export function anthemion(k: Craft, x: number, y: number, z: number, s = 1, mat: Finish = maple) {
  for (const d of sides) k.put(palmette, mat, [x, y, z], [d * s, s, d * s])
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.324
    k.put(
      pearl,
      mat,
      [x + Math.sin(a) * 0.041 * s, y + Math.cos(a) * 0.042 * s, z],
      [0.008 * s, 0.041 * s, 0.009 * s],
      [0, 0, -a],
    )
  }
  k.put(pearl, gilt, [x, y, z], [0.014 * s, 0.011 * s, 0.013 * s])
}
const fluted = turned(
  [
    [0.114, 0],
    [0.113, 0.036],
    [0.089, 0.048],
    [0.084, 0.087],
    [0.077, 0.097],
    [0.067, 0.896],
    [0.083, 0.912],
    [0.082, 0.951],
    [0.109, 0.969],
    [0.117, 1],
  ],
  24,
)
export function column(k: Craft, x: number, z: number, H: number) {
  k.shade(x, z, 0.826, 0.791)
  k.box(darkwood, x, 0.398, z, 0.292, 0.796, 0.292)
  for (const s of sides) {
    k.box('1', x + s * 0.144, 0.407, z, 0.018, 0.551, 0.198)
    k.box('1', x, 0.407, z + s * 0.144, 0.198, 0.551, 0.018)
    for (const d of sides) {
      k.box(fillet, x + s * 0.108, 0.406, z + d * 0.146, 0.012, 0.565, 0.014)
      k.box(fillet, x + d * 0.146, 0.406, z + s * 0.108, 0.014, 0.565, 0.012)
    }
  }
  for (const [y, h, w, m] of [
    [0.038, 0.076, 0.364, darkwood],
    [0.088, 0.031, 0.341, polished],
    [0.11, 0.017, 0.318, fillet],
    [0.714, 0.013, 0.311, gilt],
    [0.769, 0.067, 0.326, polished],
    [0.818, 0.022, 0.355, cream],
    [0.856, 0.052, 0.297, plaster],
    [H - 0.204, 0.061, 0.266, cream],
  ] as const)
    k.box(m, x, y, z, w, h, w)
  const len = H - 1.101
  k.put(fluted, plaster, [x, 0.879, z], [1, len, 1])
  for (let j = 0; j < 18; j++) {
    const a = (2 * pi * j) / 18,
      c = Math.cos(a),
      s = Math.sin(a)
    k.rod(cream, [x + 0.074 * s, 0.96, z + 0.074 * c], [x + 0.067 * s, H - 0.361, z + 0.067 * c], 0.009, 6)
    k.put(pearl, gilt, [x + 0.101 * s, H - 0.265, z + 0.101 * c], [0.012, 0.021, 0.012])
  }
  for (const [y, r] of [
    [0.969, 0.082],
    [H - 0.354, 0.079],
    [H - 0.235, 0.11],
  ])
    k.tube(brass, x, y, z, r, 0.015, 1, 24)
}
