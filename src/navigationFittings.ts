import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, dark, half, light, pi, rng, sides } from './craft.ts'
import { metal, painted, soft, zinc } from './storeFittings.ts'
import { bed, chair, desk, table } from './furniture.ts'
import { basin } from './basin.ts'
import { luggage } from './joinery.ts'
import type { Room } from './manifest.ts'
import { leafModel } from './gateLeaf.ts'
import { navigationDoor, navigationRoom } from './wheelhousePlan.ts'
import { enamel } from './yard.ts'

type Block = (x: number, z: number, w: number, d: number) => void
const wood = '1',
  oak = '0',
  leather = 0x365249,
  black = 0x262321,
  blue = 0x18384c,
  paper = 0xf3e6c6
const page = new T.PlaneGeometry(1, 1)
const softPad = new RoundedBoxGeometry(1, 1, 1, 3, 0.14)
const circular = new T.CircleGeometry(1, 48)

function dial(clock: boolean) {
  return painted('navigation-' + clock, 384, 384, (g) => {
    g.fillStyle = '#f4ead0'
    g.fillRect(0, 0, 384, 384)
    g.translate(192, 192)
    g.fillStyle = g.strokeStyle = '#241d19'
    g.textAlign = 'center'
    g.font = 'bold 31px Georgia'
    for (let i = 0; i < 60; i++) {
      g.rotate(pi / 30)
      g.fillRect(-1.8, -178, 3.6, i % 5 === 4 ? 18 : 9)
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i * pi) / 6
      g.fillText(String(clock ? i : i * 10), 134 * Math.sin(a), 10 - 134 * Math.cos(a))
    }
    g.font = 'bold 16px Georgia'
    g.fillText(clock ? 'LIVERPOOL' : 'VOLTS', 0, -47)
    for (const [a, h] of clock
      ? [
          [1.92, 84],
          [-2.08, 126],
        ]
      : [[0.84, 145]]) {
      g.save()
      g.rotate(a)
      g.fillRect(-4, -h, 8, h + 16)
      g.restore()
    }
    g.beginPath()
    g.arc(0, 0, 10, 0, 2 * pi)
    g.fill()
  })
}
function instrument(k: Craft, x: number, y: number, z: number, r: number, clock = true) {
  k.tube(black, x, y, z, r, 0.06, 1, 32, 0, half)
  k.put(circular, dial(clock), [x, y, z + 0.031], [r * 0.91, r * 0.91, 1])
  k.ring(brass, x, y, z + 0.038, r * 0.96, r * 0.067)
  for (const s of sides) k.ball(brass, x + s * r, y, z + 0.012, r * 0.06)
}

// An original drawing for the chart table, in the idiom of a plotting sheet.
// Coordinates refer to the ocean grid. This is decorative, not a pilot chart.
function plottingSheet() {
  return painted(
    'north-atlantic-sheet',
    1536,
    896,
    (g) => {
      const rand = rng(1412)
      g.fillStyle = '#eee1bb'
      g.fillRect(0, 0, 1536, 896)
      g.fillStyle = '#53371916'
      for (let i = 0; i < 28000; i++) g.fillRect(rand() * 1536, rand() * 896, rand() * 3, rand() * 3)
      const ink = '#464b42'
      g.strokeStyle = ink
      g.lineWidth = 2
      g.strokeRect(27, 28, 1482, 840)
      g.strokeRect(36, 37, 1464, 822)
      g.fillStyle = ink
      g.font = '18px Georgia'
      for (let x = 88; x < 1490; x += 68) {
        g.fillStyle = '#595d5148'
        g.fillRect(x, 39, 1, 818)
        g.fillStyle = ink
        g.fillText(Math.round(75 - (x - 88) / 20.4) + '°', x - 14, 63)
      }
      for (let y = 86; y <= 835; y += 47) {
        g.fillStyle = '#595d5148'
        g.fillRect(37, y, 1462, 1)
        g.fillStyle = ink
        g.fillText(Math.round(58 - (y - 86) / 30) + '°', 44, y)
      }
      const islands = [
        [
          [72, 95],
          [444, 95],
          [412, 171],
          [339, 229],
          [282, 307],
          [237, 342],
          [297, 376],
          [350, 342],
          [381, 383],
          [293, 419],
          [235, 460],
          [159, 467],
          [118, 548],
          [73, 562],
        ],
        [
          [440, 275],
          [482, 361],
          [527, 404],
          [452, 398],
          [411, 413],
          [418, 352],
        ],
        [
          [1382, 235],
          [1411, 269],
          [1371, 340],
          [1306, 328],
          [1330, 269],
        ],
        [
          [1479, 124],
          [1432, 169],
          [1430, 236],
          [1451, 287],
          [1405, 343],
          [1479, 324],
        ],
      ]
      for (const poly of islands) {
        g.beginPath()
        poly.forEach(([x, y], i) => {
          if (!i) g.moveTo(x, y)
          else {
            const [a, b] = poly[i - 1]
            for (let j = 1; j <= 23; j++)
              g.lineTo(
                a + ((x - a) * j) / 23 + (rand() - 0.5) * 13,
                b + ((y - b) * j) / 23 + (rand() - 0.5) * 13,
              )
          }
        })
        g.closePath()
        g.fillStyle = '#b3ad89'
        g.fill()
        g.stroke()
      }
      g.fillStyle = ink
      g.font = 'italic 19px Georgia'
      for (const [text, x, y] of [
        ['Newfoundland', 472, 338],
        ['Queenstown', 1306, 370],
        ['New York', 82, 617],
        ['Grand Banks', 516, 486],
      ] as const)
        g.fillText(text, x, y)
      g.font = 'bold 32px Georgia'
      g.fillText('N O R T H    A T L A N T I C', 550, 150)
      g.font = 'italic 23px Georgia'
      g.fillText('Westbound  ·  April 1912', 684, 192)
      g.strokeStyle = '#8e382a'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(1312, 356)
      g.quadraticCurveTo(690, 685, 132, 584)
      g.stroke()
      g.save()
      g.translate(1160, 643)
      g.strokeStyle = ink
      g.fillStyle = ink
      for (const r of [71, 96, 101]) {
        g.beginPath()
        g.arc(0, 0, r, 0, pi * 2)
        g.stroke()
      }
      for (let i = 0; i < 64; i++) {
        g.rotate(pi / 32)
        g.fillRect(-1, 79, 2, i % 4 ? 9 : 15)
        if (i % 4 === 3) {
          g.beginPath()
          g.moveTo(0, i % 16 === 15 ? -84 : -61)
          g.lineTo(11, -10)
          g.lineTo(0, 0)
          g.closePath()
          g.fill()
        }
      }
      g.restore()
      g.font = '17px Georgia'
      g.fillText('WHITE STAR LINE', 690, 818)
    },
    true,
  )
}
function shelves(k: Craft, width: number, bookcase: boolean, seed: number) {
  const r = rng(seed)
  k.box(wood, 0, 1.006, -0.142, width, 1.97, 0.085)
  for (const s of sides) k.box(wood, s * (width / 2 - 0.023), 1, 0, 0.048, 1.93, 0.346)
  for (const y of [0.06, 0.675, 1.076, 1.516, 1.971]) {
    k.box(wood, 0, y, 0, width + 0.025, 0.048, 0.37)
    k.box(brass, 0, y + 0.006, 0.189, width, 0.006, 0.007)
  }
  for (const s of sides) {
    const x = s * width * 0.234
    k.box(oak, x, 0.377, 0.142, width * 0.461, 0.546, 0.059)
    k.box(wood, x, 0.377, 0.171, width * 0.373, 0.454, 0.018)
    k.ball(brass, s * 0.077, 0.421, 0.21, 0.026)
  }
  for (let j = 0; j < 3; j++) {
    const y = [0.702, 1.103, 1.543][j]
    const n = bookcase ? Math.floor(width * 14) : Math.floor(width * 6.9)
    const step = (width - 0.128) / n
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * step
      if (bookcase) {
        const h = 0.234 + r() * 0.104
        const c = [0x541f1d, leather, blue, 0x7b4931, 0x574030][Math.floor(r() * 5)]
        k.box(c, x, y + h / 2, 0.029, step - 0.004, h, 0.226)
        for (const a of [0.18, 0.72, 0.815]) k.box(brass, x, y + a * h, 0.144, step - 0.01, 0.005, 0.004)
      } else {
        for (let b = 0; b < 2; b++) {
          const u = y + 0.069 + b * 0.147
          k.tube(paper, x, u, 0.012, 0.061, 0.349, 0.96, 14, 0, half)
          k.tube(0x816c47, x, u, 0.188, 0.036, 0.006, 1, 14, 0, half)
          k.ring(cream, x, u, 0.19, 0.047, 0.004)
        }
      }
    }
    k.rod(brass, [-width / 2, y + 0.112, 0.198], [width / 2, y + 0.112, 0.198], 0.009)
  }
}
function sidecase(k: Craft, block: Block, W: number, s: number, z: number, width: number, books: boolean) {
  const a = new Craft()
  shelves(a, width, books, Math.round(z * 100))
  k.merge(a, s * (W - 0.219), 0, z, -s * half)
  block(s * (W - 0.23), z, 0.46, width + 0.05)
}
function navigation(k: Craft, block: Block, W: number, chart: boolean, lit: boolean) {
  const z = -3.857
  k.box(wood, 0, 0.446, z, 2.264, 0.833, 1.081)
  for (let i = 0; i < 6; i++) {
    const y = 0.141 + i * 0.123
    k.box(oak, 0, y, z + 0.566, 2.194, 0.113, 0.054)
    for (const s of sides) {
      const x = s * 0.719
      k.rod(brass, [x - 0.105, y, z + 0.628], [x + 0.105, y, z + 0.628], 0.011)
      for (const t of sides) k.ball(brass, x + t * 0.094, y, z + 0.61, 0.019, 0.018, 0.029)
    }
    k.box(brass, 0, y, z + 0.598, 0.192, 0.061, 0.009)
    k.box(paper, 0, y, z + 0.604, 0.167, 0.036, 0.005)
  }
  k.box(wood, 0, 0.901, z, 2.438, 0.108, 1.19)
  k.box(leather, 0, 0.96, z, 2.331, 0.015, 1.108)
  k.put(page, plottingSheet(), [0, 0.971, z], [1.614, 0.942, 1], [-half, 0, 0])
  for (const x of [-0.788, 0.788]) k.tube(paper, x, 0.987, z, 0.026, 0.941, 1, 20, 0, half)
  for (const s of sides) {
    k.box(oak, 0.161, 1.004, z + 0.29 + s * 0.042, 0.61, 0.017, 0.053, -0.19)
    k.rod(brass, [-0.333, 0.978, z - 0.01], [-0.36 + s * 0.071, 0.978, z + 0.216], 0.008)
    k.rod(
      brass,
      [0.14 + s * 0.19, 1.022, z + 0.207 + s * 0.037],
      [0.11 + s * 0.19, 1.022, z + 0.297 + s * 0.037],
      0.008,
    )
  }
  k.ball(brass, -0.333, 0.989, z - 0.01, 0.021)
  const base = chart ? -0.985 : 0.963
  k.tube(brass, base, 1.002, z, 0.112, 0.058)
  k.tube(brass, base, 1.186, z, 0.018, 0.38)
  k.tube(leather, base, 1.391, z, 0.169, 0.139, 0.56, 32)
  k.ball(lit ? light : cream, base, 1.33, z, 0.091, 0.051, 0.091)
  k.ring(brass, base, 1.32, z, 0.17, 0.008, half)
  block(0, z, 2.465, 1.249)
  if (chart) {
    // Store rolled charts upright in the two narrow recesses beside the drawers.
    for (const s of sides) {
      const x = s * (W + 1.23) * 0.5
      k.box(wood, x, 0.264, z, W - 1.24, 0.466, 0.95)
      for (let i = -2; i <= 2; i++) {
        const h = 0.47 + 0.087 * ((i + 3) % 3)
        k.tube(paper, x, 0.49 + h * 0.5, z + i * 0.177, 0.067, h)
        k.ring(brass, x, 0.49 + h * 0.38, z + i * 0.177, 0.067, 0.006, half)
        k.tube(0x695340, x, 0.491 + h, z + i * 0.177, 0.042, 0.003)
      }
      block(x, z, W - 1.23, 0.99)
    }
  }
  if (chart) sidecase(k, block, W, -1, -1.76, 2.374, false)
  else {
    const x = navigationRoom.x - navigationDoor.x
    const edge = navigationRoom.z - navigationDoor.z
    k.merge(leafModel('salon', true), x - 0.155, 0, edge + 0.55, half)
    for (const side of sides) k.box(wood, x - 0.114, 1.036, edge + side * 0.59, 0.207, 2.09, 0.088)
    k.box(wood, x - 0.114, 2.08, edge, 0.207, 0.091, 1.288)
    k.box(enamel('WHEELHOUSE'), x - 0.099, 2.237, edge, 0.871, 0.164, 0.079, half)
    sidecase(k, block, W, -1, -2.746, 0.84, true)
  }
  // Only the chart room has uninterrupted shelving on the right.
  if (chart) sidecase(k, block, W, 1, -1.32, 1.48, true)
  const a = new Craft()
  a.box(oak, 0, 1.579, 0, 0.981, 0.633, 0.085)
  instrument(a, -0.211, 1.588, 0.069, 0.203)
  instrument(a, 0.221, 1.588, 0.069, 0.134, false)
  k.merge(a, W - 0.058, 0, -2.708, -half)
  if (chart) {
    k.box(wood, 0, 1.633, -4.416, 1.751, 1.025, 0.072)
    k.put(page, plottingSheet(), [0, 1.633, -4.376], [1.67, 0.955, 1])
  } else {
    for (const i of [-1, 1]) {
      k.box(wood, -0.996, 1.009, z + 0.238 * i, 0.244, 0.09, 0.225)
      k.tube(brass, -0.996, 1.057, z + 0.238 * i, 0.09, 0.058, 1, 28)
      k.put(circular, dial(true), [-0.996, 1.087, z + 0.238 * i], [0.079, 0.079, 1], [-half, 0, 0])
      k.ring(brass, -0.996, 1.088, z + 0.238 * i, 0.084, 0.006, half)
    }
  }
}

function captain(k: Craft, block: Block, W: number, lit: boolean) {
  desk(k, 0, -4, lit)
  block(0, -4, 1.763, 0.805)
  block(0, -3.228, 0.538, 0.616)
  sidecase(k, block, W, -1, -3.292, 2.107, true)
  const a = new Craft()
  a.box(wood, 0, 0.259, 0, 1.889, 0.411, 0.705)
  for (const s of sides) {
    for (const q of sides) a.tube(brass, s * 0.839, 0.078, q * 0.277, 0.039, 0.114)
    a.put(softPad, leather, [s * 0.434, 0.486, 0], [0.861, 0.182, 0.668])
    a.put(softPad, leather, [s * 0.93, 0.595, 0], [0.161, 0.447, 0.745])
  }
  a.put(softPad, leather, [0, 0.761, -0.313], [1.87, 0.702, 0.168], [-0.118, 0, 0])
  for (let i = -4; i <= 4; i++)
    for (const y of [0.745, 0.942])
      a.put(soft, 0x162d2b, [0.191 * i, y, -0.229 - (y - 0.745) * 0.119], [0.016, 0.016, 0.01])
  k.merge(a, W - 0.454, 0, -1.975, -half)
  block(W - 0.441, -1.975, 0.889, 2.086)
  for (const z of [-2.351, -1.599]) k.seats.push({ x: W - 0.543, z, yaw: half, pitch: -0.193 })
  k.box(wood, W - 0.089, 1.72, -1.988, 0.081, 0.872, 1.322)
  k.box(brass, W - 0.141, 1.72, -1.988, 0.032, 0.795, 1.24)
  k.box('12', W - 0.163, 1.72, -1.988, 0.021, 0.733, 1.162)
  const time = new Craft()
  instrument(time, 0, 1.915, 0, 0.185)
  k.merge(time, -1.166, 0, -4.38)
  // Leather-bound log book and a desk inkstand with a dip pen.
  k.box(0x712e1f, -0.186, 0.849, -3.951, 0.332, 0.042, 0.258, 0.127)
  k.box(paper, -0.186, 0.875, -3.951, 0.311, 0.022, 0.242, 0.127)
  k.box(0x712e1f, -0.186, 0.89, -3.951, 0.332, 0.01, 0.258, 0.127)
  for (const x of [-0.285, -0.084]) k.box(brass, x, 0.896, -3.951, 0.005, 0.003, 0.123, 0.127)
  k.tube(blue, 0.682, 0.872, -4.122, 0.06, 0.103)
  k.ring(brass, 0.682, 0.924, -4.122, 0.052, 0.007, half)
  k.rod(black, [0.682, 0.883, -4.122], [0.603, 1.189, -4.206], 0.008)
}
function bedroom(k: Craft, block: Block, W: number, lit: boolean) {
  const x = 0.57 - W
  bed(k, x, -3.245, false, 1.11)
  block(x, -3.245, 1.158, 2.136)
  k.box(wood, x, 1.014, -4.379, 1.302, 1.858, 0.126)
  k.put(softPad, leather, [x, 1.164, -4.278], [1.18, 1.132, 0.111])
  for (const s of sides) k.box(brass, x + s * 0.573, 1.257, -4.211, 0.018, 0.878, 0.019)
  k.box(wood, x + 0.918, 0.357, -4.026, 0.538, 0.664, 0.62)
  k.box('0', x + 0.918, 0.713, -4.026, 0.599, 0.061, 0.642)
  for (let i = 0; i < 3; i++) {
    k.box('0', x + 0.918, 0.168 + i * 0.191, -3.708, 0.491, 0.178, 0.062)
    k.ball(brass, x + 0.918, 0.168 + i * 0.191, -3.655, 0.024)
  }
  block(x + 0.918, -4.026, 0.61, 0.704)
  k.tube(brass, x + 0.918, 0.928, -4.026, 0.021, 0.377)
  k.tube(brass, x + 0.918, 0.761, -4.026, 0.111, 0.038)
  k.ball(lit ? light : cream, x + 0.918, 1.115, -4.026, 0.081)
  k.tube(paper, x + 0.918, 1.189, -4.026, 0.167, 0.218, 0.591, 32)
  k.ring(brass, x + 0.918, 1.079, -4.026, 0.169, 0.006, half)
  const cabinet = new Craft()
  cabinet.box(wood, 0, 1.074, 0, 1.561, 2.06, 0.547)
  for (const s of sides) {
    cabinet.box('0', s * 0.383, 1.074, 0.292, 0.739, 1.898, 0.047)
    for (const y of [0.497, 1.408]) {
      cabinet.box(wood, s * 0.383, y, 0.326, 0.644, y < 1 ? 0.571 : 1.063, 0.022)
      cabinet.box('0', s * 0.383, y, 0.343, 0.578, y < 1 ? 0.512 : 1.006, 0.016)
    }
    cabinet.ball(brass, s * 0.081, 1.082, 0.364, 0.034)
  }
  cabinet.box(wood, 0, 2.133, 0, 1.664, 0.083, 0.658)
  k.merge(cabinet, W - 0.344, 0, -2.884, -half)
  block(W - 0.367, -2.884, 0.743, 1.685)
  chair(k, W - 0.457, -1.469, -half, leather)
  block(W - 0.457, -1.469, 0.591, 0.561)
  luggage(k, W - 0.486, -0.689, 0.033, true)
  block(W - 0.486, -0.689, 0.968, 0.586)
}
let bathShape: T.LatheGeometry | undefined
function privateBath(k: Craft, block: Block, W: number, running: boolean) {
  const x = 0.548 - W
  // Cast iron bath. Open rolled rim, recessed enamel and solid feet.
  const profile = [
    [0, 0.147],
    [0.372, 0.147],
    [0.393, 0.172],
    [0.439, 0.55],
    [0.451, 0.592],
    [0.451, 0.619],
    [0.427, 0.648],
    [0.394, 0.637],
    [0.385, 0.601],
    [0.317, 0.231],
    [0.29, 0.197],
    [0, 0.197],
  ]
  if (!bathShape) {
    const tubGeometry = new T.LatheGeometry(
      profile.map(([a, b]) => new T.Vector2(a, b)),
      64,
    )
    const p = tubGeometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const v = p.getZ(i)
      p.setZ(i, v * 1.16 + Math.tanh(v * 19) * 0.449)
    }
    tubGeometry.computeVertexNormals()
    bathShape = tubGeometry
  }
  k.put(bathShape, cream, [x, 0, -3.296])
  for (const s of sides) {
    for (const t of sides)
      k.put(soft, brass, [x + s * 0.265, 0.105, -3.296 + t * 0.611], [0.064, 0.081, 0.064])
    const X = x + s * 0.143
    k.tube(zinc, X, 0.452, -4.332, 0.024, 0.806)
    k.rod(zinc, [X, 0.84, -4.332], [X, 0.84, -4.084], 0.021)
    k.tube(zinc, X, 0.801, -4.084, 0.028, 0.101)
    k.ring(brass, X, 0.876, -4.281, 0.064, 0.009, half)
    k.tube(s === 1 ? blue : 0x932a23, X, 0.879, -4.281, 0.026, 0.019)
  }
  k.tube(zinc, x, 0.204, -3.987, 0.053, 0.009)
  block(x, -3.29, 1.059, 2.282)
  const a = new Craft()
  a.box(wood, 0, 0.451, 0, 1.11, 0.828, 0.476)
  a.box(cream, 0, 0.881, 0.041, 1.187, 0.068, 0.623)
  const washstand = new Craft()
  basin(washstand, running)
  a.merge(washstand, 0, -0.036, 0.068)
  a.box(wood, 0, 1.661, -0.188, 0.913, 1.077, 0.091)
  a.box(brass, 0, 1.661, -0.125, 0.837, 1, 0.041)
  a.glass(0, 1.661, -0.101, 0.786, 0.949, 0)
  for (const s of sides) {
    a.box('0', s * 0.272, 0.455, 0.254, 0.5, 0.689, 0.027)
    a.ball(brass, s * 0.066, 0.659, 0.299, 0.023)
  }
  k.merge(a, W - 0.306, 0, -2.85, -half)
  block(W - 0.34, -2.85, 0.697, 1.23)
  const seatX = W - 0.603
  k.box(cream, seatX, 1.752, -4.292, 0.609, 0.491, 0.272)
  k.tube(zinc, seatX, 1.006, -4.331, 0.037, 1.135)
  k.rod(brass, [seatX - 0.232, 1.762, -4.144], [seatX - 0.232, 1.074, -4.144], 0.006)
  k.ball(wood, seatX - 0.232, 1.066, -4.144, 0.034, 0.061, 0.034)
  k.tube(cream, seatX, 0.266, -3.94, 0.163, 0.458, 1.57, 28, 0, 0, 0, 1.26)
  k.tube(dark, seatX, 0.499, -3.94, 0.157, 0.017, 1, 28, 0, 0, 0, 1.28)
  k.ring(wood, seatX, 0.51, -3.94, 0.219, 0.046, half)
  block(seatX, -4.012, 0.624, 0.877)
  k.rod(zinc, [-W + 0.104, 1.458, -1.717], [-W + 0.104, 1.458, -0.586], 0.018)
  for (let i = 0; i < 8; i++)
    k.tube(
      '33',
      -W + 0.116 + Math.sin(i * 2.4) * 0.018,
      1.17,
      -1.571 + i * 0.1,
      0.052,
      0.589,
      1,
      12,
      0,
      0,
      0,
      1.38,
    )
}

function electrical(k: Craft, block: Block, W: number, battery: boolean) {
  const copper = 0xb16138
  for (const side of sides) {
    const a = new Craft()
    if (battery) {
      for (let j = 0; j < 3; j++) {
        const y = 0.253 + j * 0.516
        a.box(wood, 0, y - 0.039, 0, 2.773, 0.083, 0.557)
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 0.288
          a.box(0x314642, x, y + 0.161, 0, 0.239, 0.319, 0.404)
          a.box(black, x, y + 0.324, 0, 0.266, 0.031, 0.439)
          a.tube(cream, x, y + 0.354, 0, 0.043, 0.035)
          for (const s of sides) a.tube(copper, x + s * 0.082, y + 0.363, 0.11, 0.019, 0.054, 1, 8)
          if (i < 8) a.rod(copper, [x + 0.082, y + 0.383, 0.11], [x + 0.206, y + 0.383, 0.11], 0.015)
        }
        a.rod(brass, [-1.44, y + 0.154, 0.267], [1.44, y + 0.154, 0.267], 0.012)
      }
      for (const t of sides)
        for (const q of sides) a.box(wood, t * 1.413, 0.928, q * 0.249, 0.062, 1.815, 0.069)
    } else if (side < 0) {
      a.box(metal, 0, 0.194, 0, 2.661, 0.306, 0.751)
      for (const s of sides) {
        const x = s * 0.579
        a.box(black, x, 0.428, 0, 0.754, 0.162, 0.634)
        a.rod(metal, [x - 0.4, 0.791, 0], [x + 0.4, 0.791, 0], 0.351, 36)
        for (let i = 0; i < 10; i++) {
          const u = x + (i - 4.5) * 0.078
          a.rod(i === 0 || i === 9 ? brass : black, [u - 0.012, 0.791, 0], [u + 0.012, 0.791, 0], 0.37, 32)
        }
        a.rod(copper, [x + s * 0.406, 0.791, 0], [x + s * 0.547, 0.791, 0], 0.215, 28)
        a.box(brass, x, 1.171, 0, 0.283, 0.048, 0.194)
        a.box(wood, x, 1.703, -0.263, 0.476, 0.606, 0.091)
        instrument(a, x, 1.77, -0.162, 0.162, false)
      }
      a.rod(zinc, [-0.19, 0.791, 0], [0.19, 0.791, 0], 0.076, 20)
      a.rod(brass, [-0.032, 0.791, 0], [0.032, 0.791, 0], 0.146, 20)
    } else {
      a.box(wood, 0, 1.094, -0.173, 2.764, 1.898, 0.156)
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.504
        a.box(black, x, 1.156, -0.069, 0.482, 1.616, 0.086)
        instrument(a, x, 1.682, 0.023, 0.132, false)
        for (const s of sides) {
          a.rod(copper, [x + s * 0.127, 0.689, 0.069], [x + s * 0.127, 1.427, 0.069], 0.018)
          for (let j = 0; j < 3; j++)
            a.tube(cream, x + s * 0.127, 0.748 + j * 0.294, 0.056, 0.041, 0.114, 1, 16, 0, half)
        }
        a.rod(black, [x, 0.784, 0.021], [x, 1.021, 0.259], 0.034)
        a.box(brass, x, 1.076, 0.082, 0.241, 0.061, 0.037)
      }
    }
    k.merge(a, side * (W - 0.446), 0, -2.326, -side * half)
    block(side * (W - 0.42), -2.326, 0.85, 2.92)
  }
}
export function commanders(c: Room, k: Craft, block: Block, lit: boolean, running = false) {
  if (c.deck !== 0) return false
  const W = c.w / 2 - 0.074
  switch (c.title) {
    case 'Schlafzimmer des Kapitäns':
      bedroom(k, block, W, lit)
      break
    case 'Privatbad des Kapitäns':
      privateBath(k, block, W, running)
      break
    case 'Kapitänskajüte':
      captain(k, block, W, lit)
      break
    case 'Kartenraum':
    case 'Navigationszimmer':
      navigation(k, block, W, c.title === 'Kartenraum', lit)
      break
    case 'Funkmaschinenraum':
    case 'Akkumulatoren':
      electrical(k, block, W, c.title === 'Akkumulatoren')
      break
    case 'Offiziersmesse': {
      table(k, 0, -2.98, 0.627, 4, 'dining')
      block(0, -2.98, 1.347, 1.347)
      for (const q of sides) for (const s of sides) block(s * 0.696, -2.98 + q * 0.696, 0.57, 0.58)
      sidecase(k, block, W, -1, -1.096, 1.362, true)
      const a = new Craft()
      a.box(wood, 0, 1.227, 0, 1.291, 0.972, 0.041)
      a.box(leather, 0, 1.227, 0.036, 1.152, 0.834, 0.033)
      for (const s of sides) {
        a.box(paper, 0.242 * s, 1.286, 0.064, 0.375, 0.504, 0.006, 0, 0, 0.05 * s)
        for (let i = 0; i < 17; i++) a.box(0x806a52, 0.242 * s, 1.101 + i * 0.022, 0.069, 0.267, 0.003, 0.002)
        a.ball(brass, s * 0.242, 1.491, 0.076, 0.011)
      }
      k.merge(a, W - 0.042, 0, -1.173, -half)
      break
    }
    default:
      return false
  }
  return true
}
