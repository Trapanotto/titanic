import * as T from 'three'
import { Craft, brass, half, pi, rng, sides } from './craft.ts'
import { crate, painted, oak, zinc, metal, tan, soft } from './storeFittings.ts'

function lathe(points: number[][], n = 16) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    n,
  )
}
const appleBody = lathe(
  [
    [0.001, 0.008],
    [0.024, 0.004],
    [0.039, 0.026],
    [0.043, 0.053],
    [0.032, 0.073],
    [0.011, 0.079],
    [0, 0.069],
  ],
  10,
)
const leaf = new T.SphereGeometry(1, 7, 5)
const orange = 0xcf7322,
  green = 0x52683a,
  cream = 0xece3ca,
  brick = 0x8f3722
const wine = new T.MeshStandardMaterial({ color: 0x1e3226, roughness: 0.202, metalness: 0.391 })
const aqua = new T.MeshStandardMaterial({ color: 0x396d67, roughness: 0.19, metalness: 0.423 })
const bottle = lathe(
  [
    [0.003, 0.005],
    [0.037, 0],
    [0.042, 0.012],
    [0.041, 0.176],
    [0.037, 0.191],
    [0.018, 0.226],
    [0.015, 0.248],
    [0.015, 0.284],
    [0.018, 0.286],
    [0.018, 0.301],
    [0.012, 0.305],
  ],
  12,
)
const wineLabel = new T.CylinderGeometry(0.0417, 0.0417, 0.094, 12, 1, true, -1.4, 2.8)
const churn = lathe(
  [
    [0.148, 0.012],
    [0.153, 0.017],
    [0.146, 0.041],
    [0.146, 0.338],
    [0.139, 0.364],
    [0.091, 0.423],
    [0.087, 0.481],
    [0.101, 0.498],
    [0.1, 0.513],
    [0, 0.513],
  ],
  21,
)
const keg = lathe(
  [
    [0.001, 0.001],
    [0.224, 0.002],
    [0.241, 0.096],
    [0.267, 0.274],
    [0.269, 0.408],
    [0.259, 0.578],
    [0.227, 0.732],
    [0.001, 0.734],
  ],
  20,
)
const solids = lathe(
  [
    [0, 0.001],
    [0.154, 0.003],
    [0.163, 0.024],
    [0.164, 0.119],
    [0.157, 0.139],
    [0.141, 0.144],
    [0, 0.144],
  ],
  21,
)
const cheese = new T.MeshStandardMaterial({ color: 0xd2a654, roughness: 0.728 })
const wax = new T.MeshStandardMaterial({ color: 0x942c1f, roughness: 0.482 })

function mark(title: string, origin: string) {
  return painted(
    title + ' ' + origin,
    512,
    212,
    (g) => {
      g.fillStyle = '#e2ce9e'
      g.fillRect(0, 0, 512, 212)
      g.lineWidth = 7
      g.strokeStyle = '#682a24'
      g.strokeRect(12, 12, 488, 188)
      g.lineWidth = 2
      g.strokeRect(23, 23, 466, 166)
      g.textAlign = 'center'
      g.fillStyle = '#622019'
      g.font = 'bold 64px Georgia'
      g.fillText(title, 256, 118, 425)
      g.font = 'bold 29px Georgia'
      g.fillStyle = '#393627'
      g.fillText(origin, 256, 165, 385)
      g.fillStyle = '#862318'
      g.beginPath()
      g.moveTo(216, 32)
      g.lineTo(296, 32)
      g.lineTo(282, 48)
      g.lineTo(296, 64)
      g.lineTo(216, 64)
      g.fill()
      g.fillStyle = '#f5e5bf'
      g.beginPath()
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 6 : 15
        g.lineTo(252 + r * Math.cos(0.6283 * j), 48 + r * Math.sin(0.6283 * j))
      }
      g.fill()
    },
    true,
  )
}
function fruitBox(seed: number, vegetable: boolean) {
  const random = rng(seed + 21),
    type = seed % 3,
    kind = vegetable ? ['POTATOES', 'CABBAGE', 'CARROTS'][type] : ['APPLES', 'ORANGES', 'LEMONS'][type]
  const a = crate(mark(kind, 'VICTUALLING DEPT.'), false)
  const cabbage = vegetable && type === 1
  const colours = vegetable ? [0xa07a4c, 0x69824b, 0xc9712c] : [0xb3452b, orange, 0xe0ba47]
  const colour = colours[type]
  a.box(vegetable ? 0x806443 : 0x9d5931, 0, 0.212, 0, 0.811, 0.263, 0.465)
  for (let layer = 0; layer < 2; layer++) {
    const n = cabbage ? 4 : 9,
      m = cabbage ? 2 : 5
    for (let i = 0; i < n - layer; i++)
      for (let j = 0; j < m - layer; j++) {
        const x = ((i - (n - 1 - layer) * 0.5) * 0.79) / n + 0.012 * (random() - 0.5)
        const z = ((j - (m - 1 - layer) * 0.5) * 0.435) / m + 0.013 * (random() - 0.5)
        const r = 0.039 + random() * 0.009,
          y = 0.38 + layer * (cabbage ? 0.066 : 0.064) + 0.022 * random()
        if (cabbage) {
          a.put(soft, green, [x, y, z], [0.093, 0.082, 0.094])
          for (let q = 0; q < 5; q++) {
            const t = q * 1.257 + random() * 0.291
            a.put(
              leaf,
              q % 2 ? 0x586932 : 0x859a55,
              [x + 0.042 * Math.sin(t), y + 0.029, z + 0.042 * Math.cos(t)],
              [0.069, 0.08, 0.046],
              [0.39, t, 0],
            )
          }
        } else if (!vegetable && type === 0) {
          a.put(appleBody, random() < 0.169 ? green : colour, [x, y - 0.042, z])
          if (layer === 1) {
            a.rod(0x563723, [x, y + 0.021, z], [x + 0.003, y + 0.052, z], 0.002, 4)
            a.put(leaf, green, [x + 0.011, y + 0.046, z], [0.016, 0.003, 0.007], [0, random() * pi, 0.22])
          }
        } else if (vegetable && type === 2) {
          a.tube(orange, x, y, z, r * 0.758, 0.163, 0.187, 8, 0.145, 1.203)
          a.put(leaf, green, [x, y - 0.027, z - 0.082], [0.018, 0.025, 0.039])
        } else {
          const c = random() > 0.81 ? (vegetable ? 0xb08b61 : type === 1 ? 0xe69a38 : 0xe5c664) : colour
          a.put(
            soft,
            c,
            [x, y, z],
            [r, r * 0.956, r * (vegetable || type === 2 ? 1.221 : 1)],
            [0.115, random() * pi, 0.416],
          )
        }
      }
  }
  return a
}
export function milk() {
  const b = new Craft()
  b.put(churn, zinc, [0, 0, 0])
  for (const [r, h] of [
    [0.151, 0.032],
    [0.15, 0.319],
    [0.092, 0.451],
    [0.107, 0.514],
  ])
    b.tube(metal, 0, h, 0, r, 0.012)
  b.tube(zinc, 0, 0.53, 0, 0.107, 0.024, 0.81)
  for (const s of sides) {
    b.box(metal, s * 0.039, 0.551, 0, 0.009, 0.039, 0.017)
    b.box(zinc, s * 0.157, 0.326, 0, 0.042, 0.027, 0.052)
    b.ring(zinc, s * 0.179, 0.291, 0, 0.042, 0.008, 0, half)
  }
  b.box(zinc, 0, 0.571, 0, 0.087, 0.012, 0.021)
  b.box(mark('MILK', 'DAIRY'), 0, 0.227, 0.148, 0.132, 0.069, 0.006)
  return b
}
function crock() {
  const b = new Craft()
  b.tube(cream, 0, 0.158, 0, 0.143, 0.313, 0.892, 20)
  b.tube(0xb67937, 0, 0.322, 0, 0.149, 0.027, 1, 20)
  b.tube(tan, 0, 0.343, 0, 0.034, 0.031)
  for (const y of [0.047, 0.248, 0.272]) b.tube(0x284762, 0, y, 0, 0.145 - y * 0.044, 0.01, 1, 20)
  b.box(mark('BUTTER', 'FRESH'), 0, 0.151, 0.145, 0.152, 0.075, 0.005)
  return b
}
function wheel(waxed: boolean) {
  const a = new Craft()
  a.put(solids, waxed ? wax : cheese, [0, 0, 0])
  a.tube(cream, 0, 0.055, 0, 0.166, 0.026, 1, 20)
  a.tube(cream, 0, 0.146, 0, 0.102, 0.004, 1, 20)
  a.box(mark(waxed ? 'EDAM' : 'CHEDDAR', 'CHEESE'), 0, 0.15, 0, 0.155, 0.073, 0.003, 0, -half)
  return a
}
export function cask() {
  const a = new Craft()
  a.shade(0, 0, 0.877)
  a.put(keg, '2', [0, 0, 0])
  for (const [r, y] of [
    [0.234, 0.036],
    [0.254, 0.174],
    [0.273, 0.341],
    [0.264, 0.538],
    [0.244, 0.688],
  ]) {
    a.tube(metal, 0, y, 0, r, 0.036, 1, 20)
    for (let j = 0; j < 10; j++) {
      const t = pi * j * 0.2
      a.put(soft, zinc, [Math.sin(t) * r, y, Math.cos(t) * r], [0.006, 0.007, 0.006])
    }
  }
  for (let j = 0; j < 16; j++) {
    const t = (pi * j) / 8,
      s = Math.sin(t),
      c = Math.cos(t)
    a.rod(0x603921, [0.228 * s, 0, 0.228 * c], [0.272 * s, 0.359, 0.272 * c], 0.005, 4)
    a.rod(0x603921, [0.272 * s, 0.359, 0.272 * c], [0.227 * s, 0.732, 0.227 * c], 0.005, 4)
  }
  a.tube(tan, 0, 0.732, 0, 0.213, 0.012)
  a.tube(oak, 0, 0.739, 0.114, 0.031, 0.014)
  a.ring(metal, 0, 0.74, 0, 0.224, 0.01, half)
  a.box(mark('CIDER', 'SOUTHAMPTON'), 0, 0.422, 0.271, 0.186, 0.092, 0.006)
  return a
}
const wines = ['BORDEAUX', 'CHAMPAGNE', 'CLARET']
function glassBottle(mineral: boolean, seed: number) {
  const a = new Craft(),
    index = seed % 3
  a.put(bottle, mineral ? aqua : wine, [0, 0, 0])
  const label = mark(mineral ? 'WATER' : wines[index], mineral ? 'MINERAL' : 'FRANCE')
  a.put(wineLabel, label, [0, 0.116, 0])
  a.tube(mineral ? zinc : index === 1 ? brass : brick, 0, 0.272, 0, 0.017, 0.065)
  a.tube(mineral ? zinc : brass, 0, 0.301, 0, 0.019, 0.013)
  if (index === 1 && !mineral) a.tube(brass, 0, 0.217, 0, 0.034, 0.046, 0.47)
  return a
}
export const names = ['FRUIT', 'VEGETABLES', 'MILK & BUTTER', 'CHEESE', 'WINES', 'MINERAL WATER']
export function shelf(goods: number, seed: number, bays: number) {
  const w = 0.944 * bays,
    a = new Craft(),
    rand = rng(91 + seed)
  for (let i = 0; i <= bays; i++) {
    const x = (i - bays / 2) * 0.944
    for (const z of [-0.32, 0.32]) {
      a.box(oak, x, 1.003, z, 0.052, 2.006, 0.052)
      a.box(metal, x, 0.065, z, 0.067, 0.129, 0.066)
      a.box(metal, x, 1.989, z, 0.063, 0.042, 0.071)
    }
  }
  for (let j = 0; j < 3; j++) {
    const y = 0.146 + j * 0.662
    a.box('2', 0, y, 0, w, 0.054, 0.695)
    a.box(tan, 0, y + 0.046, 0.338, w, 0.063, 0.031)
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays / 2) * 0.944,
        r = (i + seed + j) % 3
      const section = new Craft()
      if (goods <= 1)
        section.merge(j === 0 ? crate(mark(names[goods], 'WHITE STAR LINE')) : fruitBox(r, goods === 1))
      if (goods === 2) {
        for (let n = 0; n < 2; n++) {
          section.merge(
            j === 1 || r === 0 ? milk() : crock(),
            (n - 0.5) * 0.401,
            0,
            0.09,
            0.158 - rand() * 0.352,
          )
        }
      }
      if (goods === 3) {
        if (!j && r !== 1) section.merge(crate(mark('CHEESE', 'VICTUALLING DEPT.')))
        else
          for (const s of sides)
            for (let n = 0; n < 1 + r; n++)
              section.merge(wheel(s < 0), s * 0.205, n * 0.158, 0.051, rand() * 0.43)
      }
      if (goods >= 4) {
        if (!j && r !== 2) section.merge(crate(mark(names[goods], 'KEEP COOL')))
        else
          for (let n = 0; n < 8; n++)
            for (let b = 0; b < 4; b++) {
              if (rand() < 0.078) continue
              section.merge(
                glassBottle(goods === 5, r),
                (n - 3.5) * 0.105,
                0,
                (b - 1.5) * 0.121,
                rand() * 0.49 - 0.22,
                1.134,
              )
            }
      }
      a.merge(section, x, y + 0.029, 0)
      for (const s of sides) a.put(soft, zinc, [x + 0.456 * s, y + 0.047, 0.356], [0.009, 0.009, 0.006])
    }
  }
  return a
}
