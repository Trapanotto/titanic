import type { Room } from './manifest.ts'
import { Craft, brass, cream, dark, half, pi, sides, rng } from './craft.ts'
import { metal, zinc, soft, crate, painted } from './storeFittings.ts'
import { enamel } from './yard.ts'
import { shelf } from './storeGoods.ts'

const paint = 0x325651,
  copper = 0xb16e45
const labels: Record<string, string> = {
  brine: 'BRINE RETURN',
  evaporators: 'EVAPORATORS',
  compressors: 'J. & E. HALL',
  work: 'BRINE PUMPS',
  champagne: 'CHAMPAGNE',
  soda: 'MINERAL WATER',
  florist: 'FLOWERS',
  mutton: 'MUTTON',
  greens: 'VEGETABLES',
  restaurantstores: 'À LA CARTE',
  pantry: 'BACON & CHEESE',
}
export const coldPlant = new Set(['brine', 'evaporators', 'compressors'])
export const coldStores = new Set(['champagne', 'soda', 'florist', 'mutton', 'greens', 'restaurantstores'])

// Circular instrument dials are shared, pointers are geometry so readings differ by station.
function gauge(a: Craft, x: number, y: number, z: number, t: number) {
  const face = painted('pressure scale', 256, 256, (g) => {
    g.fillStyle = '#f5eed6'
    g.fillRect(0, 0, 256, 256)
    g.strokeStyle = g.fillStyle = '#232b2c'
    g.textAlign = 'center'
    for (let i = 0; i <= 40; i++) {
      const v = pi * (i / 25 - 0.8),
        s = Math.sin(v),
        c = -Math.cos(v)
      const r = i % 5 ? 102 : 92
      g.lineWidth = i % 5 ? 1 : 3
      g.beginPath()
      g.moveTo(128 + 112 * s, 128 + 112 * c)
      g.lineTo(128 + r * s, 128 + r * c)
      g.stroke()
      if (i % 5 === 0) {
        g.font = 'bold 19px Georgia'
        g.fillText(String(i * 4), 128 + 76 * s, 134 + 76 * c)
      }
    }
    g.font = 'bold 16px Georgia'
    g.fillText('LBS.', 128, 176)
  })
  a.tube(brass, x, y, z, 0.129, 0.087, 1, 24, 0, half)
  a.tube(face, x, y, z + 0.046, 0.119, 0.007, 1, 24, 0, half)
  a.rod(dark, [x, y, z + 0.058], [x + 0.093 * Math.sin(t), y + 0.093 * Math.cos(t), z + 0.058], 0.004)
  a.tube(brass, x, y, z + 0.058, 0.016, 0.019, 1, 12, 0, half)
}
function wheel(a: Craft, x: number, y: number, z: number, r: number) {
  a.ring(0x8c3221, x, y, z, r, 0.014)
  for (let j = 0; j < 5; j++) {
    const t = pi * j * 0.4
    a.rod(metal, [x, y, z], [x + r * Math.sin(t), y + r * Math.cos(t), z], 0.009)
  }
  a.tube(brass, x, y, z - 0.051, 0.036, 0.156, 1, 12, 0, half)
}
function coolingUnit(a: Craft, kind: string, index: number) {
  const horizontal = kind === 'compressors',
    pump = kind === 'work'
  const w = horizontal ? 3.12 : pump ? 1.22 : 1.416
  a.box(metal, 0, 0.118, 0, w, 0.196, 0.818)
  for (const s of sides)
    for (const d of sides) a.tube(zinc, s * (w / 2 - 0.062), 0.218, d * 0.349, 0.022, 0.039, 1, 6)
  if (horizontal) {
    // Two parallel lines of steam cylinders, piston rods and crossheads per machine.
    for (const d of sides) {
      const z = d * 0.219
      a.box(dark, 0, 0.297, z, 2.956, 0.211, 0.29)
      for (const s of sides) {
        a.tube(paint, s * 0.974, 0.567, z, 0.193, 0.841, 1, 20, 0, 0, half)
        for (const x of [0.56, 0.62, 1.328, 1.393])
          a.tube(x === 0.62 ? brass : metal, s * x, 0.567, z, 0.207, 0.037, 1, 20, 0, 0, half)
        a.tube(copper, s * 1.242, 0.916, z, 0.046, 0.381)
        a.tube(brass, s * 1.242, 0.816, z, 0.071, 0.051)
        a.tube(metal, s * 0.5, 0.567, z, 0.099, 0.111, 1, 12, 0, 0, half)
      }
      a.tube(zinc, 0, 0.567, z, 0.039, 1.041, 1, 12, 0, 0, half)
      const offset = d * 0.156
      a.box(paint, offset, 0.569, z, 0.214, 0.21, 0.192)
      a.tube(brass, offset, 0.569, z + 0.092, 0.041, 0.078, 1, 12, 0, half)
      a.tube(metal, 0, 1.107, z, 0.047, 2.592, 1, 12, 0, 0, half)
    }
    a.box(enamel('J. & E. HALL'), 0, 0.186, 0.42, 0.697, 0.136, 0.021)
    for (const s of sides) {
      a.tube(copper, s * 0.923, 1.173, 0.182, 0.024, 0.827)
      gauge(a, s * 0.923, 1.607, 0.222, s * 0.738)
      wheel(a, s * 1.242, 0.973, 0.344, 0.128)
    }
    return
  }
  if (pump) {
    // Independent paired plungers connect to a common delivery main.
    for (const d of sides) {
      const x = d * 0.237
      a.tube(paint, x, 0.48, 0, 0.164, 0.526)
      a.tube(zinc, x, 1.028, 0, 0.04, 0.623)
      a.tube(brass, x, 1.026 + d * 0.106, 0, 0.077, 0.099)
      for (const z of [-0.145, 0.145]) a.tube(metal, x, 1.029, z, 0.022, 0.636)
      a.tube(paint, x, 1.604, 0, 0.193, 0.612)
      for (const y of [0.262, 0.704, 1.309, 1.896]) a.tube(metal, x, y, 0, 0.212, 0.063)
      a.tube(copper, x, 2.039, 0, 0.043, 0.235)
    }
    a.rod(zinc, [-0.514, 2.149, 0], [0.514, 2.149, 0], 0.041)
    a.rod(copper, [0, 0.535, 0], [0, 1.073, 0], 0.023)
    gauge(a, 0, 1.11, 0.073, index * 0.26 - 0.261)
    wheel(a, 0, 0.487, 0.238, 0.136)
    return
  }
  const tank = kind === 'brine'
  if (tank) {
    a.box(paint, 0, 0.905, 0, 1.266, 1.371, 0.71)
    a.box(metal, 0, 1.611, 0, 1.327, 0.063, 0.766)
    for (const d of sides) {
      a.box(zinc, 0.581 * d, 0.896, 0.364, 0.047, 1.363, 0.021)
      for (let j = 0; j < 10; j++)
        a.put(soft, metal, [0.581 * d, 0.264 + j * 0.139, 0.379], [0.014, 0.014, 0.011])
      a.tube(copper, d * 0.35, 1.851, 0, 0.057, 0.467)
      a.tube(brass, d * 0.35, 1.674, 0, 0.088, 0.093)
    }
    a.box(dark, 0.292, 0.892, 0.364, 0.116, 1.082, 0.052)
    a.box(cream, 0.292, 0.892, 0.396, 0.047, 1.022, 0.019)
    a.box(0x347076, 0.292, 0.682, 0.409, 0.042, 0.601, 0.012)
    a.box(enamel('RETURN  ' + index), -0.183, 1.173, 0.368, 0.564, 0.137, 0.022)
    wheel(a, -0.215, 0.591, 0.43, 0.148)
    return
  }
  a.tube(metal, 0, 1.092, 0, 0.377, 1.746, 1, 28)
  for (let j = 0; j <= 12; j++)
    a.tube(j === 0 || j === 12 ? paint : zinc, 0, 0.263 + j * 0.138, 0, 0.392, 0.051, 1, 24)
  for (const d of sides) {
    a.tube(copper, d * 0.479, 1.293, 0, 0.048, 1.728)
    for (const y of [0.432, 1.781]) {
      a.rod(copper, [0, y, 0], [0.483 * d, y, 0], 0.051)
      a.tube(brass, d * 0.479, y + 0.084, 0, 0.069, 0.038)
    }
  }
  gauge(a, 0, 1.503, 0.384, index * 0.183 - 0.526)
  wheel(a, 0.479, 0.947, 0.136, 0.122)
}
function plantSide(a: Craft, kind: string, s: number) {
  const count = kind === 'compressors' ? 1 : kind === 'work' && s === 1 ? 1 : 2
  for (let j = 0; j < count; j++) {
    const unit = new Craft()
    coolingUnit(unit, kind, j + 1 + (s === 1 ? (kind === 'compressors' ? 1 : 2) : 0))
    a.merge(unit, (j - (count - 1) / 2) * 1.641)
  }
  // Pipe return rail and shut-offs run above the machinery.
  for (const x of [-1.645, 1.645]) {
    a.tube(metal, x, 1.129, -0.153, 0.052, 2.236)
    for (const y of [0.209, 1.317, 2.072]) a.tube(brass, x, y, -0.153, 0.081, 0.038)
  }
  for (const y of [2.079, 2.247]) {
    a.rod(copper, [-1.653, y, -0.153], [1.653, y, -0.153], 0.047)
  }
}

function flowerStand(a: Craft, s: number) {
  const random = rng(841 + s)
  for (const u of sides) for (const d of sides) a.box('2', u * 1.495, 0.765, d * 0.302, 0.069, 1.499, 0.072)
  for (const y of [0.157, 1.014]) {
    a.box('2', 0, y, 0, 3.244, 0.066, 0.697)
    a.box(zinc, 0, y + 0.042, 0.333, 3.244, 0.064, 0.034)
    for (let n = 0; n < 5; n++) {
      const x = (n - 2) * 0.578
      a.tube(zinc, x, y + 0.197, 0, 0.113, 0.319, 1.272, 14)
      a.tube(0x263525, x, y + 0.355, 0, 0.138, 0.007, 1, 14)
      a.ring(metal, x, y + 0.358, 0, 0.143, 0.008, half)
      const pink = [0xb05156, 0xf1bc96, 0x992931, 0xf4e2bb][Math.floor(random() * 4)]
      for (let i = 0; i < 9; i++) {
        const t = i * 2.4,
          r = 0.036 + i * 0.021,
          h = y + 0.735 - 0.015 * i + random() * 0.092
        const u = x + r * Math.sin(t),
          v = r * Math.cos(t)
        a.rod(0x435726, [x, y + 0.279, 0], [u, h, v], 0.004, 5)
        a.put(
          soft,
          i % 2 ? 0x455430 : 0x658149,
          [(u + x) / 2, h - 0.111, v * 0.782],
          [0.037, 0.082, 0.017],
          [0.82, t, 0],
        )
        for (let p = 0; p < 4; p++) {
          const o = p * half + t
          a.put(
            soft,
            pink,
            [u + 0.021 * Math.sin(o), h, v + 0.021 * Math.cos(o)],
            [0.029, 0.033, 0.015],
            [0.72, o, 0],
          )
        }
        a.put(soft, 0xe9ad47, [u, h + 0.013, v], [0.018, 0.017, 0.018])
      }
    }
  }
}
function bottleRack(a: Craft) {
  for (const x of [-1.451, -0.492, 0.492, 1.451]) a.box('2', x, 0.978, 0, 0.061, 1.895, 0.427)
  for (let row = 0; row <= 8; row++) {
    const y = 0.087 + 0.227 * row
    a.box('2', 0, y, 0, 2.962, 0.051, 0.431)
    if (row === 8) break
    for (let i = -10; i <= 10; i++) {
      if (Math.abs(i) === 4) continue
      const x = i * 0.136
      // Raised dividers secure the bottles against rolling in a swell.
      if (i < 10 && i !== -5 && i !== 3) a.box('2', x + 0.068, y + 0.053, 0, 0.018, 0.06, 0.371)
      if (row > 5 && (i + row) % 5 === 0) continue
      a.tube(0x293c26, x, y + 0.085, -0.052, 0.058, 0.272, 1, 10, 0, half)
      a.tube(cream, x, y + 0.085, -0.033, 0.059, 0.109, 1, 10, 0, half)
      a.tube(0x293c26, x, y + 0.085, 0.112, 0.058, 0.063, 0.47, 10, 0, half)
      a.tube(brass, x, y + 0.085, 0.186, 0.027, 0.104, 1, 10, 0, half)
      a.tube(0x913829, x, y + 0.085, 0.237, 0.028, 0.012, 1, 10, 0, half)
    }
    if (row === 5) a.box(enamel('CHAMPAGNE'), 0, y, 0.225, 0.315, 0.062, 0.012)
  }
}
function meatRail(a: Craft, bacon: boolean, s: number) {
  a.rod(metal, [-1.57, 1.991, 0], [1.57, 1.991, 0], 0.034)
  for (const d of sides) a.tube(zinc, d * 1.565, 1.013, 0, 0.029, 1.986)
  a.box(metal, 0, 0.085, 0, 3.21, 0.121, 0.621)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 0.482,
      y = 1.248 + 0.054 * Math.cos(j * 2 + s)
    a.ring(metal, x, 1.993, 0, 0.061, 0.009)
    a.rod(zinc, [x, 1.934, 0], [x, y + 0.266, 0], 0.011)
    if (bacon) {
      a.box(0x9c513f, x, y, 0, 0.359, 0.986, 0.194)
      for (let i = 0; i < 4; i++)
        a.box(0xeabda1, x - 0.141 + i * 0.091, y, 0.097, 0.026, 0.977, 0.017, 0, 0, 0.041)
    } else {
      a.put(soft, j % 2 ? cream : 0xddc9b3, [x, y, 0], [0.206, 0.506, 0.209], [0, 0, s * 0.052])
      a.tube(cream, x, y + 0.423, 0, 0.161, 0.336, 0.283, 10)
    }
    a.box(enamel(bacon ? 'BACON' : 'MUTTON', true), x, y, bacon ? 0.111 : 0.211, 0.197, 0.069, 0.01)
    for (const d of sides) {
      if (bacon) a.box(0x624529, x, y + d * 0.148, 0, 0.361, 0.014, 0.215)
      else a.ring(0x624529, x - d * s * 0.008, y + d * 0.148, 0, 0.198, 0.007, half)
    }
  }
}
function stacks(a: Craft, label: string) {
  const box = crate(enamel(label, true))
  for (let j = 0; j < 3; j++)
    for (let level = 0; level < 4 - j; level++)
      a.merge(box, (j - 1) * 0.981, 0.029 + level * 0.487, 0, Math.sin(j + level) * 0.047)
}
function storeSide(a: Craft, kind: string, s: number) {
  if (kind === 'florist') flowerStand(a, s)
  else if (kind === 'champagne' && s < 0) bottleRack(a)
  else if (kind === 'soda' && s < 0) a.merge(shelf(5, 6, 2))
  else if (kind === 'mutton' || (kind === 'pantry' && s > 0)) meatRail(a, kind === 'pantry', s)
  else if (kind === 'pantry') a.merge(shelf(3, 3, 3))
  else if (kind === 'greens' && s < 0) a.merge(shelf(1, 7, 3))
  else if (kind === 'restaurantstores') a.merge(shelf(s < 0 ? 2 : 0, 6, 3))
  else stacks(a, labels[kind])
  // Insulated provision chambers. The brine pipes run in pairs above the racks.
  for (const y of [2.148, 2.288]) a.rod(zinc, [-1.676, y, -0.213], [1.676, y, -0.213], 0.036)
  for (const x of [-1.664, 1.664]) {
    a.tube(metal, x, 2.217, -0.213, 0.038, 0.162)
    a.tube(brass, x, 2.252, -0.213, 0.046, 0.028)
  }
}
export function buildCold(
  c: Room,
  k: Craft,
  w: number,
  block: (x: number, z: number, w: number, d: number) => void,
) {
  const plant = coldPlant.has(c.kind) || c.kind === 'work'
  const depth = plant ? 1.09 : 0.86
  k.box(plant ? '16/2/2' : '11/3/4', 0, 0.028, -2.311, 2 * w, 0.009, 4.349)
  k.box(enamel(labels[c.kind], !plant), 0, 1.642, -4.441, 1.062, 0.236, 0.044)
  for (const s of sides) {
    const a = new Craft(),
      x = s * (w - depth / 2)
    if (plant) plantSide(a, c.kind, s)
    else storeSide(a, c.kind, s)
    k.merge(a, x, 0.015, -2.502, -s * half)
    k.shade(x, -2.502, depth * 1.35, 3.95, 0.036)
    block(x, -2.502, depth, 3.557)
  }
}
