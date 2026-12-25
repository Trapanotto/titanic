import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, cream, finish, half, light, pi, rng, sides, type XYZ } from './craft.ts'
import { border } from './joinery.ts'
import { diana } from './loungeBronze.ts'

export const gold = new T.MeshStandardMaterial({ color: 0xe7b761, metalness: 0.42, roughness: 0.32 })
export const bronze = 0x704623,
  moulding = 0x8a5a34,
  rim = 0xb47841,
  walnut = 0x5e3a22
export function oak() {
  const f = finish('0') as T.MeshStandardMaterial
  return (timber ??= Object.assign(f.clone(), { color: new T.Color(0xae825e) }))
}
let timber: T.MeshStandardMaterial | undefined
const textiles: T.MeshStandardMaterial[] = []
// A repeat of paired acanthus sprays and buds. Four rotations and a mirrored
// return give the continuous field its curled diamond outline.
export function weave(type: number) {
  if (textiles[type]) return textiles[type]
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!,
    seed = rng(681)
  c.width = c.height = 512
  g.fillStyle = ['#171b19', '#4a5b35', '#2c4532'][type]
  g.fillRect(0, 0, 512, 512)
  g.lineCap = 'round'
  function stem(x: number, y: number, w: number, h: number, a: number) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(type ? w : 1.21 * w, type ? h : h * 0.974)
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(5, -42, 59, -57, 23, -89)
    g.bezierCurveTo(45, -61, 3, -69, -4, -32)
    g.bezierCurveTo(-14, -53, -2, -64, -12, -73)
    g.bezierCurveTo(-9, -50, -38, -39, 0, 0)
    g.fillStyle = type ? '#b19b61' : '#a0753e'
    g.fill()
    g.strokeStyle = '#553a1b'
    g.lineWidth = 2
    g.stroke()
    for (const d of sides)
      for (let j = 0; j < 3; j++) {
        g.save()
        g.translate(-2 + j * 6, -12 - j * 12)
        g.scale(d, 1)
        g.rotate(0.41 + j * 0.12)
        g.fillStyle = j === 2 ? '#cba36b' : '#ad834a'
        g.beginPath()
        g.moveTo(0, 0)
        g.bezierCurveTo(15, -14, 22, 1, 37, -27)
        g.bezierCurveTo(11, -31, 1, -16, 0, 0)
        g.fill()
        g.strokeStyle = '#73502a'
        g.beginPath()
        g.moveTo(0, 0)
        g.quadraticCurveTo(19, -16, 31, -23)
        g.stroke()
        g.restore()
      }
    g.beginPath()
    g.moveTo(-3, -7)
    g.bezierCurveTo(1, -48, 27, -44, 28, -71)
    g.strokeStyle = '#dbb270'
    g.lineWidth = 4
    g.stroke()
    g.restore()
  }
  function wreath(x: number, y: number, s: number) {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    for (let i = 0; i < 4; i++) {
      g.rotate(half)
      for (const d of sides) {
        g.save()
        g.scale(d, 1)
        for (const [b, t] of [
          ['#5b3e1e', 26],
          ['#95642d', 19],
          ['#c19757', 7],
        ] as const) {
          g.beginPath()
          g.moveTo(0, -250)
          g.bezierCurveTo(0, -181, 162, -150, 121, -69)
          g.bezierCurveTo(97, -22, 45, -82, 88, -104)
          g.bezierCurveTo(100, -112, 115, -95, 97, -88)
          g.lineWidth = t
          g.strokeStyle = b
          g.stroke()
        }
        stem(47, -174, 0.83, 0.97, 1.77)
        stem(123, -110, 0.93, 0.91, 0.61)
        stem(124, -69, 0.85, 0.89, 1.47)
        stem(118, -54, 0.77, 0.75, 2.01)
        stem(2, -146, 0.61, 0.77, 0.52)
        stem(1, -56, 0.83, 0.93, 0.11)
        stem(11, -42, 0.74, 0.78, 0.77)
        for (let j = 0; j < 6; j++) {
          g.fillStyle = '#dab578'
          g.beginPath()
          g.arc(24 + j * 8, -161 + j * 9, 3.5, 0, 2 * pi)
          g.fill()
        }
        g.restore()
      }
      stem(0, -5, 0.99, 0.85, 0.79)
    }
    for (let i = 0; i < 10; i++) {
      g.rotate(0.2 * pi)
      g.fillStyle = type === 2 ? '#e4ae83' : '#ebcd8f'
      g.beginPath()
      g.ellipse(0, -22, 7, 18, 0, 0, pi * 2)
      g.fill()
    }
    g.beginPath()
    g.arc(0, 0, 13, 0, 2 * pi)
    g.fillStyle = '#af6b35'
    g.fill()
    g.restore()
  }
  function brocade(x: number, y: number) {
    g.save()
    g.translate(x, y)
    for (const s of sides) {
      g.save()
      g.scale(s, 1)
      g.fillStyle = '#a48a56'
      for (let i = 0; i < 7; i++) {
        g.beginPath()
        g.ellipse(18 + 11 * i, 215 - i * 19, 5 + i * 1.4, 21 + i, -0.69, 0, 2 * pi)
        g.fill()
      }
      for (const [width, color] of [
        [11, '#ae965e'],
        [3, '#eed193'],
      ] as const) {
        g.beginPath()
        g.lineWidth = width
        g.strokeStyle = color
        g.moveTo(0, 236)
        g.bezierCurveTo(92, 132, 206, 66, 192, 16)
        g.bezierCurveTo(173, -58, 56, 17, 148, 51)
        g.bezierCurveTo(198, 64, 172, -8, 147, 18)
        g.stroke()
        g.beginPath()
        g.moveTo(0, 195)
        g.bezierCurveTo(54, 86, 49, -30, 119, -64)
        g.bezierCurveTo(217, -111, 79, -154, 136, -87)
        g.stroke()
      }
      for (const [x, y, a] of [
        [36, 102, 0.07],
        [56, 35, 0.279],
        [47, -47, 1.04],
        [2, -171, -0.53],
        [70, -151, 0.71],
        [174, 37, 1.27],
        [116, 111, 1.43],
      ]) {
        stem(x, y, 0.652, 0.843, a)
      }
      g.restore()
    }
    g.fillStyle = '#756133'
    for (let j = 0; j < 6; j++) {
      g.beginPath()
      g.ellipse(0, -49, 9, 48, 0, 0, pi * 2)
      g.fill()
      g.rotate(pi / 3)
    }
    g.fillStyle = type === 1 ? '#e9ca91' : '#cf9178'
    for (let j = 0; j < 12; j++) {
      g.beginPath()
      g.ellipse(0, -28, 8, 24, 0, 0, pi * 2)
      g.fill()
      g.rotate(pi / 6)
    }
    g.fillStyle = '#be8f41'
    g.beginPath()
    g.arc(0, 0, 17, 0, pi * 2)
    g.fill()
    g.restore()
  }
  for (const x of [0, 512])
    for (const y of [0, 512]) {
      if (type) brocade(x, y)
      else wreath(x, y, 1)
    }
  if (type) brocade(256, 256)
  else wreath(256, 256, 1)
  g.setTransform(1, 0, 0, 1, 0, 0)
  for (let j = 0; j < 51505; j++) {
    g.fillStyle = seed() < 0.5 ? '#1b10061f' : '#faf1cc23'
    g.fillRect(512 * seed(), 512 * seed(), 0.7, 3)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 12
  map.wrapS = map.wrapT = T.RepeatWrapping
  if (!type) map.repeat.set(13, 12)
  else map.repeat.set(2.5, 2.5)
  return (textiles[type] = new T.MeshStandardMaterial({
    map,
    roughness: 0.94,
    bumpMap: map,
    bumpScale: 0.011,
    color: type ? 0xf2e1ca : 0xdcc7b0,
  }))
}

export function curve(p: XYZ[], r: number, n: number = 16, sections: number = 6) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(p.map((a) => new T.Vector3(...a))), n, r, sections)
}
// An acanthus stem that ends in a true volute. It swells in the middle, runs
// out to a point and closes on a small eye.
const curl = (() => {
  const path: XYZ[] = [
    [0, 0, 0],
    [0.03, 0.052, 0],
    [0.082, 0.094, 0],
    [0.146, 0.112, 0],
  ]
  for (let i = 0; i <= 15; i++) {
    const a = half - i * 0.56,
      r = 0.074 * (1 - i / 18.5)
    path.push([0.215 + r * Math.cos(a), 0.034 + r * Math.sin(a), 0])
  }
  const n = 52,
    m = 8
  const g = curve(path, 0.012, n, m),
    p = g.attributes.position,
    centre = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a))),
    v = new T.Vector3()
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      c = centre.getPointAt(t),
      w = 0.3 + 0.85 * Math.sin(pi * Math.min(1, 0.06 + t * 0.86)) ** 0.8
    for (let j = 0; j <= m; j++) {
      const k = i * (m + 1) + j
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(w).add(c)
      p.setXYZ(k, v.x, v.y, v.z)
    }
  }
  const eye = new T.SphereGeometry(0.017, 8, 6).translate(...path.at(-1)!),
    tip = new T.SphereGeometry(0.009, 8, 6)
  return mergeGeometries([g, eye, tip])
})()
const petal = new T.SphereGeometry(1, 7, 5)
export function crest(k: Craft, x: number, y: number, z: number, w = 1) {
  for (const s of sides) k.put(curl, gold, [x, y, z], [s * w, w, s * w])
  for (let j = -3; j <= 3; j++) {
    const a = 0.355 * j
    k.put(
      petal,
      gold,
      [x + w * Math.sin(a) * 0.072, y + 0.072 * w * Math.cos(a), z + 0.009],
      [0.014 * w, 0.076 * w, 0.016 * w],
      [0, 0, -a],
    )
  }
  k.put(petal, rim, [x, y, z + 0.012], [0.036 * w, 0.029 * w, 0.025 * w])
}
const soundbox = curve(
  [
    [-0.161, 0.137, 0],
    [-0.204, -0.041, 0],
    [-0.146, -0.167, 0],
    [0, -0.202, 0],
    [0.146, -0.167, 0],
    [0.204, -0.041, 0],
    [0.161, 0.137, 0],
  ],
  0.028,
)
const ribbon = curve(
  [
    [0, 0.183, 0],
    [0.129, 0.265, 0],
    [0.233, 0.21, 0],
    [0.198, 0.161, 0],
    [0.132, 0.195, 0],
    [0.215, 0.278, 0],
    [0.292, 0.252, 0],
  ],
  0.014,
)
function lyre(k: Craft, x: number, y: number, z: number, r: number) {
  const a = new Craft()
  a.put(soundbox, rim, [0, 0, 0])
  for (const s of sides) {
    a.put(ribbon, gold, [0, 0, 0], [s, 1, s])
    a.put(petal, brass, [0.166 * s, 0.125, 0.011], [0.038, 0.049, 0.032])
    a.rod(rim, [0.084 * s, -0.192, 0], [0.127 * s, -0.294, 0], 0.024)
    for (let j = 0; j < 10; j++) {
      const t = j * 0.167,
        b = 0.257 + 0.013 * Math.sin(t)
      const x = Math.sin(t) * s * b,
        y = -Math.cos(t) * b - 0.131
      a.put(petal, rim, [x, y, 0], [0.019, 0.047, 0.014], [0, 0, -s * (0.329 + t)])
      a.put(petal, gold, [x - s * 0.017, y + 0.003, 0.012], [0.009, 0.049, 0.009], [0, 0, -s * (1.126 + t)])
    }
  }
  for (let i = -3; i <= 3; i++) {
    a.rod(gold, [i * 0.039, -0.198, 0.003], [i * 0.039, 0.141, 0.003], 0.0031, 5)
    a.put(petal, gold, [i * 0.039, 0.156, 0.012], [0.007, 0.016, 0.011])
  }
  a.rod(gold, [-0.172, 0.135, 0.017], [0.172, 0.135, 0.017], 0.012)
  a.rod(brass, [-0.171, -0.273, 0.016], [0.171, -0.273, 0.016], 0.017)
  a.put(petal, rim, [0, -0.166, 0.016], [0.164, 0.068, 0.031])
  a.put(curl, gold, [-0.043, -0.282, 0.021], [0.421, 0.431, 1])
  k.merge(a, x, y, z, 0, r)
}
function musicPanel(k: Craft, x: number, w: number) {
  k.box(oak(), x, 2.116, 0.018, w, 2.217, 0.015)
  const r = Math.min(1.82, w * 1.13)
  lyre(k, x, 2.144, 0.086, r)
  for (const d of sides) {
    for (const s of sides)
      k.put(curl, rim, [x, 2.11 + d * 0.847, 0.044], [w * 0.68 * s, w * 0.68 * d, s * d], [0, 0, 0.1 * d * s])
    k.put(petal, rim, [x + d * w * 0.304, 2.801, 0.041], [0.016, 0.124, 0.014])
    k.put(petal, brass, [x + d * w * 0.304, 1.432, 0.041], [0.024, 0.081, 0.017])
  }
}
export function dado(k: Craft, w: number) {
  for (const [h, d, y, mat] of [
    [0.173, 0.053, 0.087, walnut],
    [0.037, 0.078, 0.182, moulding],
    [0.014, 0.083, 0.204, rim],
    [0.084, 0.069, 0.77, moulding],
    [0.017, 0.074, 0.754, rim],
    [0.036, 0.092, 0.819, walnut],
    [0.011, 0.096, 0.842, rim],
    [0.168, 0.1, 3.49, walnut],
    [0.08, 0.171, 3.581, moulding],
    [0.058, 0.206, 3.631, walnut],
    [0.025, 0.241, 3.662, rim],
    [0.021, 0.11, 3.428, gold],
  ] as const)
    k.box(mat, 0, y, d / 2, w, h, d)
  k.box('22/2/1', 0, 3.499, 0.055, w, 0.091, 0.014)
}
// Panelling faces local +z. A common 8 cm backing prevents light leaks in angled bays.
export function panelling(k: Craft, w: number, n: number, full = true) {
  k.box(oak(), 0, 1.867, -0.04, w, 3.734, 0.08)
  dado(k, w)
  const dx = w / n
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * dx
    border(k, x, 0.459, 0.014, dx - 0.124, 0.376, moulding, 0.027)
    border(k, x, 0.459, 0.022, dx - 0.19, 0.307, rim, 0.01)
    if (!full) continue
    if (n > 1 && i % 3 === 0 && dx > 1.05) musicPanel(k, x, dx - 0.176)
    else k.box('2', x, 2.121, 0.006, dx - 0.175, 2.234, 0.014)
    border(k, x, 2.115, 0.019, dx - 0.145, 2.262, walnut, 0.031)
    border(k, x, 2.115, 0.035, dx - 0.172, 2.235, rim, 0.016)
    crest(k, x, 3.187, 0.047, Math.min(1.31, dx * 1.18))
    for (const s of sides) k.put(curl, rim, [x, 0.984, 0.047], [s * 0.8, 0.8, s])
    k.put(petal, rim, [x, 0.994, 0.05], [0.02, 0.026, 0.016])
  }
}
const mount = sides.map((s) =>
  curve(
    [
      [0, 0, 0],
      [0.12 * s, -0.053, 0.075],
      [0.176 * s, 0.013, 0.116],
      [0.138 * s, 0.054, 0.126],
      [0.114 * s, 0.013, 0.143],
      [0.17 * s, 0.007, 0.182],
      [0.203 * s, 0.099, 0.197],
    ],
    0.013,
  ),
)
const bulb = new T.LatheGeometry(
  [
    [0, 0],
    [0.047, 0.015],
    [0.062, 0.044],
    [0.054, 0.108],
    [0.023, 0.133],
    [0, 0.139],
  ].map(([x, y]) => new T.Vector2(x, y)),
  14,
)
export function applique(k: Craft, x: number, y: number, z: number) {
  k.put(petal, brass, [x, y, z], [0.075, 0.224, 0.032])
  k.put(petal, gold, [x, y, z + 0.005], [0.051, 0.161, 0.042])
  for (const s of sides) {
    k.put(mount[s > 0 ? 1 : 0], brass, [x, y, z + 0.033])
    const a = x + s * 0.203
    k.tube(gold, a, y + 0.115, z + 0.23, 0.021, 0.057, 1.95, 12)
    k.put(bulb, light, [a, y + 0.138, z + 0.23])
  }
}
const arch = new T.Shape()
arch.moveTo(-0.51, 0)
arch.lineTo(-0.51, 1)
arch.lineTo(0.51, 1)
arch.lineTo(0.51, 0)
arch.bezierCurveTo(0.47, 0.39, 0.19, 0.68, 0, 0.7)
arch.bezierCurveTo(-0.19, 0.68, -0.47, 0.39, -0.51, 0)
const spandrel = new T.ExtrudeGeometry(arch, { depth: 0.053, bevelEnabled: false })
const bow = curve(
  [
    [-0.51, 0, 0],
    [-0.44, 0.28, 0],
    [-0.24, 0.555, 0],
    [0, 0.686, 0],
    [0.24, 0.555, 0],
    [0.44, 0.28, 0],
    [0.51, 0, 0],
  ],
  0.019,
  24,
)
export function crown(k: Craft, w: number, y: number, h: number, z: number) {
  k.put(spandrel, oak(), [0, y, z], [w, h, 1])
  k.put(bow, gold, [0, y, z + 0.06], [w, h, 1])
  k.put(bow, rim, [0, y + 0.048, z + 0.057], [w, h, 1])
  crest(k, 0, y + 0.64 * h, z + 0.075, Math.min(1.44, w))
}
export function lookingGlass(k: Craft, w: number, bottom: number) {
  const top = 3.33,
    h = top - bottom
  k.glass(0, bottom + h / 2, 0.068, w, h)
  border(k, 0, bottom + h / 2, 0.063, w + 0.048, h + 0.051, walnut, 0.094)
  border(k, 0, bottom + h / 2, 0.121, w + 0.036, h + 0.039, gold, 0.035)
  border(k, 0, bottom + h / 2, 0.108, w + 0.128, h + 0.106, rim, 0.021)
  crown(k, w + 0.029, top - 0.538, 0.56, 0.074)
  crest(k, 0, bottom - 0.059, 0.147, 1.36)
  for (const s of sides) {
    for (let j = 0; j < 8; j++)
      k.put(petal, gold, [s * (w / 2 + 0.073), bottom + 0.043 + j * 0.037, 0.123], [0.018, 0.024, 0.014])
    k.put(curl, gold, [s * (w / 2 + 0.014), top - 0.594, 0.151], [s * 0.67, 0.71, s])
  }
}
const chain = new T.OctahedronGeometry(1)
const frosted = new T.MeshBasicMaterial({ color: new T.Color(2.05, 1.49, 0.81) })
const branch = curve(
  [
    [0, 0, 0],
    [0, 0.126, 0.154],
    [0, 0.125, 0.272],
    [0, -0.036, 0.419],
    [0, -0.058, 0.643],
    [0, 0.039, 0.735],
    [0, 0.048, 0.67],
    [0, -0.027, 0.712],
    [0, 0.107, 0.819],
  ],
  0.011,
)
export function electrolier(k: Craft) {
  // All 49 sockets are physical, including the single centre lamp.
  k.tube(brass, 0, 3.38, 0, 0.037, 0.568)
  for (const [y, r] of [
    [3.62, 0.183],
    [3.535, 0.081],
    [3.322, 0.127],
    [3.08, 0.321],
    [2.925, 0.271],
    [2.68, 0.119],
  ]) {
    k.tube(gold, 0, y, 0, r, 0.056, 0.78, 36)
    k.tube(brass, 0, y + 0.036, 0, r * 0.78, 0.024, 1.32, 36)
  }
  for (const [n, r, y] of [
    [24, 0.968, 2.834],
    [16, 0.599, 2.778],
    [8, 0.297, 2.657],
  ]) {
    k.ring(gold, 0, y - 0.026, 0, r, 0.017, half)
    k.ring(brass, 0, y + 0.009, 0, r - 0.018, 0.014, half)
    for (let j = 0; j < n; j++) {
      const a = (2 * pi * j) / n,
        s = Math.sin(a),
        c = Math.cos(a)
      const x = r * s,
        z = r * c
      k.put(branch, brass, [0, y - 0.111, 0], [1, 1, r / 0.819], [0, a, 0])
      k.tube(gold, x, y + 0.011, z, 0.038, 0.049, 1.61, 12)
      k.put(bulb, frosted, [x, y + 0.031, z], [1.134, 1.16, 1.134])
      k.put(chain, gold, [x, y - 0.136, z], [0.024, 0.076, 0.024])
      k.put(chain, cream, [x, y - 0.218, z], [0.017, 0.042, 0.017])
      k.rod(brass, [x, y - 0.153, z], [x, y, z], 0.005)
      if (n === 24 && j % 3 === 0) {
        k.rod(brass, [s * 0.094, 3.44, c * 0.094], [x, y + 0.001, z], 0.009)
        for (let i = 0; i < 12; i++) {
          const t = i / 12
          k.put(
            petal,
            cream,
            [s * (0.094 * (1 - t) + r * t), 3.44 * (1 - t) + y * t, c * (0.094 * (1 - t) + r * t)],
            [0.021, 0.022, 0.021],
          )
        }
      }
    }
  }
  k.put(bulb, frosted, [0, 2.477, 0], [1.76, 1.45, 1.76])
}

const volumes = [0x473e2e, 0x584b39, 0x20423a, 0x492228, 0x772e16, 0x173238, 0x352423]
export function shelves(k: Craft, width: number, seed: number) {
  const random = rng(seed)
  k.box(walnut, 0, 1.863, -0.108, width + 0.017, 3.74, 0.24)
  k.box('1', 0, 0.384, 0.04, width - 0.02, 0.768, 0.084)
  border(k, 0, 0.406, 0.101, width - 0.14, 0.543, rim, 0.033)
  border(k, 0, 0.406, 0.107, width - 0.2, 0.481, walnut, 0.018)
  k.tube(gold, width * 0.231, 0.602, 0.126, 0.023, 0.087, 1, 12, 0, half)
  k.ball(gold, width * 0.231, 0.602, 0.183, 0.03)
  k.box(0x170f09, 0, 1.862, 0.015, width - 0.036, 2.218, 0.027)
  for (const s of sides) {
    k.box('1', s * (width / 2 - 0.028), 1.88, 0.132, 0.047, 2.23, 0.242)
    k.box(rim, s * (width / 2 - 0.028), 1.857, 0.259, 0.016, 2.221, 0.017)
  }
  for (let j = 0; j < 7; j++) {
    const y = 0.79 + 0.304 * j
    k.box(oak(), 0, y, 0.124, width, 0.031, 0.238)
    k.box(rim, 0, y, 0.249, width, 0.009, 0.019)
    let x = -width / 2 + 0.071
    while (x < width / 2 - 0.106) {
      const h = 0.165 + random() * 0.109,
        w = Math.min(0.025 + random() * 0.042, width / 2 - x - 0.059)
      const z = 0.195 + 0.034 * random(),
        b = x + w / 2
      k.box(
        volumes[Math.floor(random() * volumes.length)],
        b,
        y + 0.015 + h / 2,
        z - 0.077,
        w - 0.003,
        h,
        0.154,
      )
      for (const t of [0.124, 0.803, 0.916])
        k.box(t === 0.803 ? rim : gold, b, y + 0.015 + t * h, z + 0.001, w - 0.005, 0.005, 0.003)
      if (random() > 0.39) {
        k.box(0x4a221b, b, y + 0.015 + h * 0.666, z + 0.002, w * 0.791, 0.037, 0.002)
        for (let j = 0; j < 3; j++)
          k.box(
            j === 2 ? rim : gold,
            b,
            y + 0.022 + h * 0.662 - j * 0.008,
            z + 0.0031,
            w * (j ? 0.467 : 0.699),
            0.0021,
            0.001,
          )
      }
      x += w
    }
  }
  k.box('1', 0, 3.193, 0.049, width, 0.595, 0.261)
  if (seed % 3 === 0) {
    k.box(oak(), 0, 3.192, 0.187, width - 0.071, 0.417, 0.022)
    border(k, 0, 3.192, 0.214, width - 0.091, 0.397, rim, 0.019)
    lyre(k, 0, 3.228, 0.224, 0.518)
  } else k.box('2', 0, 3.192, 0.187, width - 0.071, 0.417, 0.022)
  for (const [y, h, d] of [
    [0.068, 0.136, 0.263],
    [0.784, 0.058, 0.3],
    [2.951, 0.08, 0.318],
    [3.462, 0.117, 0.305],
    [3.592, 0.164, 0.366],
    [3.697, 0.074, 0.391],
  ]) {
    k.box(walnut, 0, y, d / 2, width + 0.017, h, d)
    k.box(rim, 0, y + h * 0.23, d, width, 0.012, 0.019)
  }
}

export function chimneypiece(k: Craft) {
  panelling(k, 3.215, 1, false)
  lookingGlass(k, 1.954, 1.379)
  k.box('36', 0, 0.052, 0.377, 2.573, 0.104, 0.758)
  // Sooty firebrick at the back of the opening, see loungeFire.ts.
  k.box(0x15100e, 0, 0.502, 0.07, 1.684, 0.831, 0.1)
  k.box(0x1a1411, 0, 0.11, 0.27, 1.5, 0.02, 0.32)
  for (const [y, w, h, d] of [
    [0.925, 2.077, 0.111, 0.405],
    [1.058, 2.25, 0.171, 0.428],
    [1.189, 2.315, 0.074, 0.496],
    [1.257, 2.418, 0.064, 0.568],
  ]) {
    k.box('36', 0, y, d / 2, w, h, d)
    k.box(rim, 0, y + h * 0.261, d / 2, w + 0.027, 0.013, d + 0.014)
  }
  for (const s of sides) {
    for (const [x, w, h, y, d] of [
      [0.91, 0.371, 0.864, 0.542, 0.418],
      [0.963, 0.327, 0.373, 0.237, 0.478],
      [0.954, 0.394, 0.114, 0.889, 0.478],
      [0.917, 0.435, 0.113, 1.066, 0.482],
    ]) {
      k.box('36', s * x, y, d / 2, w, h, d)
    }
    for (let j = 0; j < 5; j++)
      k.rod(rim, [s * (0.811 + j * 0.059), 0.416, 0.419], [s * (0.811 + j * 0.059), 0.847, 0.419], 0.009)
    applique(k, s * 1.284, 2.251, 0.111)
  }
  crest(k, 0, 0.978, 0.437, 1.48)
  border(k, 0, 0.501, 0.447, 1.41, 0.756, bronze, 0.044)
  // Basket grate: two rails, upright bars and a pair of brass finials.
  for (const y of [0.19, 0.36]) k.rod(0x231a15, [-0.52, y, 0.43], [0.52, y, 0.43], 0.013, 8)
  for (let j = -7; j <= 7; j++) k.rod(0x231a15, [j * 0.07, 0.14, 0.43], [j * 0.07, 0.375, 0.43], 0.008, 7)
  for (const s of sides) {
    k.rod(0x231a15, [s * 0.52, 0.1, 0.43], [s * 0.52, 0.44, 0.43], 0.017, 8)
    k.rod(0x231a15, [s * 0.52, 0.19, 0.43], [s * 0.52, 0.19, 0.14], 0.013, 8)
    k.rod(0x231a15, [s * 0.52, 0.36, 0.43], [s * 0.52, 0.36, 0.14], 0.013, 8)
    k.ball(gold, s * 0.52, 0.465, 0.43, 0.028, 0.036, 0.028)
  }
  for (const s of sides) {
    k.tube(brass, s * 0.656, 0.33, 0.647, 0.023, 0.476)
    k.ball(gold, s * 0.656, 0.567, 0.647, 0.04, 0.056, 0.04)
  }
  k.rod(brass, [-0.656, 0.429, 0.647], [0.656, 0.429, 0.647], 0.016)
  const sculpture = new Craft()
  diana(sculpture)
  k.merge(sculpture, 0, 1.293, 0.339, 0.045, 1.121)
}
