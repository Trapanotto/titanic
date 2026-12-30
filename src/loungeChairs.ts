import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, dark, half, pi, sides, tiles } from './craft.ts'
import { bouquet } from './botany.ts'
import type { Floor } from './walk.ts'
import { crest, curve, gold, moulding, rim, walnut, weave } from './loungeDecor.ts'

const cushion = new RoundedBoxGeometry(1, 1, 1, 2, 0.184)
const thumb = new T.SphereGeometry(1, 9, 6)
// The arched backs narrow at seat level. Local UVs run through the centre
// panel and wrap the edge so the upholstery follows the moulded silhouette.
function backrest(w: number) {
  const shape = new T.Shape(),
    a = w / 2
  shape.moveTo(-a + 0.03, 0.45)
  shape.bezierCurveTo(-a + 0.009, 0.67, -a - 0.04, 0.86, -a, 0.937)
  shape.bezierCurveTo(-a + 0.027, 0.992, -a + 0.116, 0.962, -a + 0.164, 1.01)
  shape.bezierCurveTo(-0.072, 1.087, 0.072, 1.087, a - 0.164, 1.01)
  shape.bezierCurveTo(a - 0.116, 0.962, a - 0.027, 0.992, a, 0.937)
  shape.bezierCurveTo(a + 0.04, 0.86, a - 0.009, 0.67, a - 0.03, 0.45)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.043,
    bevelThickness: 0.026,
    bevelSize: 0.019,
    bevelSegments: 3,
    curveSegments: 9,
  })
  return {
    geo,
    rim: new T.TubeGeometry(
      new T.CatmullRomCurve3(shape.getPoints(9).map((p) => new T.Vector3(p.x, p.y, 0))),
      48,
      0.023,
      8,
    ),
  }
}
const backs = [backrest(0.509), backrest(1.552)]
const leg = sides.map((s) =>
  curve(
    [
      [0.058 * s, -0.001, 0.038],
      [0.026 * s, 0.053, 0.013],
      [0.018 * s, 0.173, 0.01],
      [0.048 * s, 0.267, 0.013],
      [0.029 * s, 0.332, 0.01],
      [0, 0.345, 0],
    ],
    0.024,
    13,
  ),
)
const arm = curve(
  [
    [0, 0.451, -0.24],
    [0, 0.678, -0.231],
    [0, 0.69, -0.075],
    [0, 0.68, 0.099],
    [0, 0.632, 0.257],
    [0, 0.582, 0.223],
    [0, 0.61, 0.186],
    [0, 0.64, 0.199],
  ],
  0.022,
)
const riser = curve(
  [
    [0, 0.329, 0.242],
    [0, 0.471, 0.184],
    [0, 0.581, 0.19],
    [0, 0.622, 0.23],
  ],
  0.022,
)
const welt = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    [
      [-0.503, 0.33],
      [-0.451, 0.483],
      [0.451, 0.483],
      [0.503, 0.33],
      [0.503, -0.33],
      [0.451, -0.483],
      [-0.451, -0.483],
      [-0.503, -0.33],
    ].map(([x, y]) => new T.Vector3(x, 0, y)),
    true,
  ),
  32,
  0.011,
  6,
  true,
)
function frame(k: Craft, depth: number, w: number, h: number) {
  for (const [i, s] of sides.entries()) {
    for (const d of sides) {
      const a = w * s,
        b = depth * d
      k.put(leg[i], moulding, [a, 0.027, b], [1, h / 0.352, 1.23])
      k.put(thumb, gold, [a + s * 0.054, 0.021, b + 0.039], [0.034, 0.021, 0.031])
      k.put(thumb, rim, [a + s * 0.048, h * 0.84, b + 0.016], [0.035, 0.06, 0.036])
    }
    k.box(walnut, s * w, h - 0.016, 0, 0.054, 0.074, depth * 2)
    k.box(moulding, 0, h - 0.016, s * depth, w * 2 + 0.047, 0.074, 0.056)
    k.box(rim, 0, h - 0.035, s * (depth + 0.028), w * 2 + 0.032, 0.012, 0.017)
  }
}
function fauteuil(k: Craft, double: boolean, variant: number) {
  const w = double ? 1.559 : 0.526,
    fabric = weave(variant),
    a = w / 2 + 0.041
  frame(k, 0.243, w / 2, 0.36)
  const back = backs[+double]
  k.put(back.geo, fabric, [0, 0, -0.219], [1, 1, 1], [-0.123, 0, 0])
  for (const z of [-0.24, -0.152]) k.put(back.rim, moulding, [0, 0, z], [1.069, 1.016, 1], [-0.123, 0, 0])
  k.put(back.rim, gold, [0, 0, -0.152], [1.018, 1.001, 1], [-0.123, 0, 0])
  crest(k, 0, 1.049, -0.256, 0.518)
  const n = double ? 3 : 1
  for (let j = 0; j < n; j++) {
    const x = ((j - (n - 1) / 2) * w) / n
    k.put(cushion, fabric, [x, 0.444, 0.012], [w / n, 0.148, 0.577])
    k.put(welt, rim, [x, 0.454, 0.012], [w / n, 0.61, 0.572])
    k.seats.push({ x, z: 0, yaw: pi, pitch: -0.179 })
  }
  for (const s of sides) {
    k.put(arm, moulding, [s * a, 0, 0])
    k.put(riser, moulding, [s * a, 0, 0])
    k.put(cushion, fabric, [s * a, 0.699, -0.046], [0.091, 0.064, 0.367], [0.077, 0, 0])
    k.put(thumb, gold, [s * a, 0.612, 0.212], [0.023, 0.025, 0.023])
    k.put(thumb, rim, [s * a, 0.612, 0.212], [0.029, 0.011, 0.013])
    for (let j = 0; j < 6; j++) k.put(thumb, gold, [s * a, 0.69, 0.114 - 0.062 * j], [0.046, 0.007, 0.007])
  }
}
const porcelain = new T.MeshStandardMaterial({ color: 0xf2e2c2, roughness: 0.31 })
const ivory = new T.MeshStandardMaterial({ color: 0xfcf4e1, roughness: 0.73 })
const transfer = 0x173e50
const cup = new T.LatheGeometry(
  [
    [0, 0],
    [0.025, 0],
    [0.025, 0.009],
    [0.034, 0.013],
    [0.047, 0.038],
    [0.047, 0.066],
    [0.044, 0.066],
    [0.043, 0.036],
    [0, 0.016],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const pot = new T.LatheGeometry(
  [
    [0, 0],
    [0.062, 0],
    [0.057, 0.015],
    [0.084, 0.043],
    [0.096, 0.083],
    [0.087, 0.119],
    [0.061, 0.147],
    [0.062, 0.155],
    [0.069, 0.162],
    [0.061, 0.172],
    [0.025, 0.184],
    [0, 0.185],
  ].map(([x, y]) => new T.Vector2(x, y)),
  28,
)
const pour = curve(
  [
    [0.061, 0.052, 0],
    [0.127, 0.082, 0],
    [0.138, 0.145, 0],
    [0.177, 0.168, 0],
  ],
  0.017,
)
const bowlHandle = curve(
  [
    [-0.059, 0.044, 0],
    [-0.114, 0.068, 0],
    [-0.137, 0.119, 0],
    [-0.121, 0.153, 0],
    [-0.064, 0.149, 0],
  ],
  0.008,
)
function tea(k: Craft, angle: number) {
  const a = new Craft()
  a.put(pot, porcelain, [0, 0, 0])
  a.put(pour, porcelain, [0, 0, 0])
  a.put(bowlHandle, gold, [0, 0, 0])
  a.put(thumb, gold, [0, 0.196, 0], [0.017, 0.016, 0.017])
  for (const [r, y] of [
    [0.062, 0.006],
    [0.094, 0.076],
    [0.092, 0.098],
    [0.062, 0.154],
    [0.068, 0.162],
  ])
    a.ring(y === 0.076 ? transfer : gold, 0, y, 0, r, 0.003, half)
  for (let j = 0; j < 12; j++) {
    const b = (j * pi) / 6
    a.put(thumb, transfer, [Math.sin(b) * 0.094, 0.086, Math.cos(b) * 0.094], [0.006, 0.009, 0.006])
  }
  k.merge(a, 0, 0, -0.082, angle)
  for (const s of sides) {
    const b = new Craft()
    b.tube(porcelain, 0, 0.009, 0, 0.071, 0.014, 1.27, 26)
    b.ring(gold, 0, 0.016, 0, 0.086, 0.002, half)
    b.put(cup, porcelain, [0, 0.015, 0])
    b.tube(0x642512, 0, 0.069, 0, 0.044, 0.003)
    b.ring(gold, 0, 0.081, 0, 0.047, 0.002, half)
    b.ring(transfer, 0, 0.072, 0, 0.047, 0.002, half)
    b.ring(porcelain, 0.05, 0.055, 0, 0.017, 0.004)
    b.rod(brass, [-0.102, 0.02, -0.048], [-0.027, 0.02, -0.061], 0.003)
    b.put(thumb, brass, [-0.018, 0.02, -0.063], [0.016, 0.003, 0.009])
    k.merge(b, s * 0.251, 0, s * 0.126 + 0.051, angle + s * 0.416)
  }
  for (let j = 0; j < 3; j++) {
    const x = -0.045 + 0.043 * j,
      z = 0.211 + 0.021 * Math.sin(j * 3.9)
    k.put(thumb, 0xe6ad54, [x, 0.024, z], [0.027, 0.02, 0.025])
    k.tube(0xf9d488, x, 0.024, z, 0.025, 0.008)
  }
  k.tube(porcelain, 0, 0.008, 0.211, 0.08, 0.012, 1.22)
  k.ring(gold, 0, 0.015, 0.211, 0.094, 0.002, half)
}
// Waxed, not varnished: the blurred mirror image of the ceiling lay on the table
// like damp patches.
let waxed: T.MeshStandardMaterial | undefined
function tabletop() {
  waxed ??= new T.MeshStandardMaterial({
    map: tiles[31],
    color: 0xb08a72,
    roughness: 0.62,
    envMapIntensity: 0.12,
  })
  return waxed
}
const paper = new Map<string, T.MeshStandardMaterial>()
function print(s: string) {
  const cached = paper.get(s)
  if (cached) return cached
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!
  // One extra paper row at each end aligns the print with four-pixel
  // texture blocks. Keep all lettering on its original pixel grid.
  c.width = 384
  c.height = 568
  g.fillStyle = '#fff4da'
  g.fillRect(0, 0, c.width, c.height)
  g.translate(0, 1)
  g.fillStyle = '#1a1a18'
  g.textAlign = 'center'
  if (s === 'paper') {
    g.font = 'bold 52px Georgia'
    g.fillText('THE TIMES', 192, 53)
    g.fillRect(16, 61, 352, 3)
    g.font = 'bold 13px Georgia'
    g.fillText('LONDON,    WEDNESDAY,    APRIL    10,    1912.', 192, 80)
    g.fillRect(16, 85, 352, 2)
    for (let col = 0; col < 5; col++) {
      for (let j = 0; j < 108; j++) {
        const x = 17 + col * 71,
          y = 94 + 4.21 * j
        g.fillRect(x, y, Math.sin(col + j * 3) * 3 + 61, (j + col * 17) % 35 ? 1.624 : 3.64)
      }
    }
  } else {
    const symbol = s[1]
    g.fillStyle = '♦♥'.includes(symbol) ? '#a62220' : '#1a1a1f'
    g.font = 'bold 69px Georgia'
    for (let j = 0; j < 2; j++) {
      g.fillText(s[0], 45, 76)
      g.fillText(symbol, 45, 144)
      g.translate(384, 566)
      g.rotate(pi)
    }
    g.font = '240px Georgia'
    g.fillText(symbol, 192, 355)
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshStandardMaterial({ map })
  paper.set(s, mat)
  return mat
}
function cards(k: Craft) {
  for (let i = 0; i < 4; i++) {
    const a = i * half + 0.141 * Math.cos(i * 13)
    k.box(
      print(['A♠', 'K♥', 'Q♣', 'J♦'][i]),
      Math.sin(a) * 0.098,
      0.001 + i * 0.001,
      Math.cos(a) * 0.098,
      0.069,
      0.001,
      0.101,
      a,
    )
    for (let j = -1; j <= 1; j++) {
      const b = a + j * 0.16
      k.box(cream, Math.sin(b) * 0.274, 0.002 + j * 0.0014, Math.cos(b) * 0.274, 0.069, 0.0015, 0.101, b)
      k.box('8', Math.sin(b) * 0.274, 0.0028 + j * 0.0014, Math.cos(b) * 0.274, 0.064, 0.0004, 0.095, b)
    }
  }
  k.box(cream, 0.224, 0.009, -0.212, 0.069, 0.017, 0.101, 0.061)
  k.box('8', 0.224, 0.018, -0.212, 0.064, 0.001, 0.095, 0.061)
}
function writing(k: Craft) {
  k.box(print('paper'), -0.122, 0.006, 0.044, 0.233, 0.011, 0.345, -0.16)
  k.box(0x334338, 0.175, 0.026, -0.126, 0.159, 0.049, 0.22, 0.13)
  k.box(ivory, 0.174, 0.025, -0.126, 0.159, 0.035, 0.216, 0.13)
  k.box(0x712a26, 0.17, 0.065, -0.093, 0.141, 0.031, 0.214, -0.08)
  k.box(gold, 0.17, 0.081, -0.063, 0.084, 0.002, 0.004, -0.08)
  k.rod(dark, [-0.117, 0.019, 0.065], [0.023, 0.019, 0.104], 0.006)
  k.rod(gold, [0.023, 0.019, 0.104], [0.038, 0.019, 0.108], 0.005)
}
type Top = 'cards' | 'tea' | 'writing' | 'flower'
function occasional(k: Craft, r: number, d: number, style: Top, angle: number, square: boolean) {
  k.shade(0, 0, 2 * r + 0.47, 2 * d + 0.48)
  if (square) {
    frame(k, d - 0.084, r - 0.084, 0.681)
    k.put(cushion, '1', [0, 0.709, 0], [r * 2, 0.056, d * 2])
    k.box(0x234735, 0, 0.739, 0, r * 2 - 0.102, 0.005, d * 2 - 0.102)
    for (const s of sides) {
      k.box(gold, s * (r - 0.049), 0.739, 0, 0.006, 0.005, d * 2 - 0.091)
      k.box(gold, 0, 0.739, s * (d - 0.049), r * 2 - 0.091, 0.005, 0.006)
    }
  } else {
    for (const [y, r, h, q, mat] of [
      [0.119, 0.138, 0.057, 1.1, walnut],
      [0.208, 0.121, 0.129, 0.53, moulding],
      [0.289, 0.074, 0.026, 1.15, gold],
      [0.376, 0.079, 0.141, 0.62, moulding],
      [0.451, 0.065, 0.012, 1.08, gold],
      [0.563, 0.052, 0.219, 2.18, moulding],
    ] as const)
      k.tube(mat, 0, y, 0, r, h, q)
    for (let j = 0; j < 4; j++) {
      const a = pi / 4 + j * half,
        s = Math.sin(a),
        c = Math.cos(a)
      k.rod(moulding, [0, 0.144, 0], [s * r * 0.688, 0.064, d * c * 0.688], 0.037)
      k.put(thumb, gold, [s * r * 0.688, 0.032, d * c * 0.688], [0.041, 0.032, 0.041])
    }
    for (const [mat, h, y, w] of [
      [walnut, 0.08, 0.654, 0.892],
      [gold, 0.011, 0.659, 0.9],
      [moulding, 0.031, 0.703, 0.977],
      [rim, 0.011, 0.718, 1.008],
      [tabletop(), 0.021, 0.731, 1],
    ] as const)
      k.tube(mat, 0, y, 0, r * w, h, 1, 48, 0, 0, 0, d / r)
  }
  const set = new Craft()
  if (style === 'tea') tea(set, angle)
  if (style === 'cards') cards(set)
  if (style === 'writing') writing(set)
  if (style === 'flower') bouquet(set, 0, 0, 0)
  k.merge(set, 0, 0.742, 0, 0, style === 'flower' ? 1.644 : 1)
}
export function conversation(k: Craft, f: Floor) {
  const chairs = [new Craft(), new Craft(), new Craft()]
  chairs.forEach((armchair, i) => fauteuil(armchair, i === 2, i === 1 ? 2 : 1))
  let n = 0
  function seat(x: number, z: number, yaw: number, sofa = false) {
    // Armchairs are pushed about all day.
    if (!sofa) yaw += 0.16 * Math.sin(n * 2.4 + 0.7)
    k.merge(chairs[sofa ? 2 : n++ % 2], x, 0, z, yaw)
    if (sofa) {
      for (let j = -1; j <= 1; j++) {
        const a = x + 0.527 * j * Math.cos(yaw),
          b = z - 0.527 * j * Math.sin(yaw)
        k.shade(a, b, 1.01, 1.154)
        f.add(a, b, 0.624, 0.696)
      }
    } else {
      k.shade(x, z, 1.052, 1.137)
      f.add(x, z, 0.642, 0.654)
    }
  }
  function table(x: number, z: number, r: number, d: number, style: Top, square = false) {
    const a = new Craft()
    occasional(a, r, d, style, x - z, square)
    k.merge(a, x, 0, z)
    f.add(x, z, 2 * r - 0.024, 2 * d - 0.024)
  }
  table(0, -3.114, 0.767, 0.51, 'tea')
  for (const angle of [0, 1.209, 2.36, -2.36, -1.209]) {
    seat(Math.sin(angle) * 1.176, -3.114 + Math.cos(angle) * 0.901, angle + pi)
  }
  table(0, 0.773, 0.821, 0.556, 'flower')
  for (const s of sides) {
    seat(1.829 * s, -6.714, -s * 1.021, true)
    seat(2.791 * s, -8.11, -s * 0.544)
    table(s * 2.297, -3.116, 0.361, 0.352, 'cards', true)
    for (const d of sides) {
      seat(2.286 * s, -3.116 + d * 0.733, d < 0 ? 0.045 : pi - 0.12)
      // Alcoves either side of each full-height timber divider.
      for (const a of sides) seat(s * 7.079, d * (3.03 + a * 2.462), a * d < 0 ? 0 : pi, true)
      table(7.438 * s, 3.046 * d, 0.482, 0.476, d === s ? 'cards' : 'tea', d === s)
      for (const a of sides) {
        seat(7.438 * s, 3.046 * d + a * 0.862, a > 0 ? pi : 0)
        seat(s * 7.438 + a * 0.892, 3.046 * d, -a * half + 0.018)
      }
      table(7.068 * s, 7.552 * d, 0.407, 0.394, d === s ? 'writing' : 'cards', d !== s)
      for (const a of sides) seat(s * 7.068 + a * 0.802, d * 7.552, -a * half + 0.056 * d)
    }
  }
}
