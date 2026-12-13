import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, dark, half, pi, rng, sides } from './craft.ts'
import type { Room } from './manifest.ts'
import { metal, zinc, paint, slate, crate, soft, dunnage, tan } from './storeFittings.ts'
import { cask, shelf } from './storeGoods.ts'
import { sack } from './mailGoods.ts'
import { luggage } from './joinery.ts'
import { enamel } from './yard.ts'

const stones = [0x17191b, 0x242629, 0x222120, 0x323334].map(
  (color, i) =>
    new T.MeshStandardMaterial({ color, metalness: 0.134, roughness: 0.34 + 0.137 * i, flatShading: true }),
)
function lump(seed: number) {
  const g = seed % 2 ? new T.DodecahedronGeometry() : new T.IcosahedronGeometry()
  const v = g.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    // Give all corners shared by adjoining faces the same displacement.
    const r = 0.88 + 0.23 * Math.sin(x * 4.866 + z * 8.11 - y * 2.764 + seed * 7.73)
    v.setXYZ(i, (x + 0.15 * y) * r, y * r, z * r)
  }
  g.computeVertexNormals()
  return g
}
const fragments = [lump(1), lump(2), lump(3), lump(4)]
const mound = (() => {
  // Bulk of the seam. The smaller loose fragments sit on this broken slope.
  const g = new T.PlaneGeometry(1, 1, 42, 17),
    v = g.getAttribute('position')
  for (let j = 0; j < v.count; j++) {
    const x = v.getX(j),
      u = v.getY(j) + 0.5
    v.setXYZ(j, x, u + 0.039 * Math.sin(x * 32 + u * 9) * Math.sin(u * pi), 0.5 - u)
  }
  g.computeVertexNormals()
  return g
})()
function bunker(a: Craft, depth: number, seed: number) {
  const rand = rng(seed),
    rise = depth * (0.658 + 0.238 * rand()),
    foot = 0.294 + 0.146 * rand()
  a.put(mound, stones[0], [0, foot, 0], [3.58, rise, depth])
  for (let i = 0; i < Math.floor(depth * 319); i++) {
    const u = rand(),
      x = (rand() - 0.5) * 3.44,
      r = 0.039 + 0.096 * rand()
    const y = foot + rise * (u + 0.039 * Math.sin((x / 3.58) * 32 + u * 9) * Math.sin(u * pi)) + 0.041 * rand()
    a.put(
      fragments[i % 4],
      stones[Math.floor(rand() * 4)],
      [x, y, (0.5 - u) * depth],
      [r * 1.31, r * 0.744, r * 1.097],
      [rand() - 0.19, rand() * pi, rand() - 0.5],
    )
  }
  for (let i = 0; i < 56; i++) {
    const x = (rand() - 0.5) * 3.51,
      r = 0.013 + rand() * 0.037
    a.put(
      fragments[i % 4],
      stones[i % 3],
      [x, 0.021 + r * 0.32, depth / 2 + 0.087 + rand() * 0.149],
      [r * 1.38, r * 0.706, r],
      [rand(), rand() * pi, 0.368],
    )
  }
  const front = depth / 2 + 0.021
  a.box(0x252627, 0, foot / 2, 0, 3.542, foot, depth)
  a.box(metal, 0, foot * 0.5, front, 3.697, foot + 0.02, 0.046)
  a.box(zinc, 0, foot, front, 3.71, 0.039, 0.051)
  for (let j = -3; j <= 3; j++) {
    const x = 0.605 * j
    a.box(metal, x, foot * 0.53, front + 0.034, 0.056, foot * 1.08, 0.043)
    for (const y of [0.072, foot - 0.053]) a.put(soft, zinc, [x, y, front + 0.065], [0.014, 0.014, 0.011])
  }
  for (const s of sides) {
    // Stepped end boards follow the angle at which the coal rests.
    for (let i = 0; i < 8; i++) {
      const h = foot + (rise * (i + 1)) / 8
      a.box(0x47423a, 1.795 * s, h * 0.5, depth * (0.4375 - i / 8), 0.053, h, depth / 8 + 0.001)
    }
    a.rod(metal, [1.815 * s, foot, depth / 2], [1.815 * s, foot + rise, -depth / 2], 0.034)
  }
}

function hawser(a: Craft, x: number, y: number, z: number) {
  a.shade(x, z, 0.942, 0.938, y + 0.004)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++) a.ring(tan, x, y + 0.03 + i * 0.049, z, 0.206 + j * 0.064, 0.028, half)
  for (const s of sides) a.box(0x614223, x + s * 0.234, y + 0.211, z, 0.166, 0.433, 0.046)
}
function gear(a: Craft, x: number, pipes: boolean) {
  for (let i = 0; i < 4; i++) {
    const y = 0.173 + i * 0.442
    a.box('0', x, y, 0, 0.742, 0.064, 0.679)
    if (pipes)
      for (let j = -1; j <= 1; j++) {
        const z = j * 0.183
        a.rod(metal, [x - 0.305, y + 0.136, z], [x + 0.305, y + 0.136, z], 0.079, 12)
        for (const s of sides) a.tube(zinc, x + 0.272 * s, y + 0.136, z, 0.103, 0.039, 1, 12, 0, 0, half)
      }
    else
      for (let j = -1; j <= 1; j++) {
        const x1 = x + 0.217 * j
        a.tube(metal, x1, y + 0.166, 0, 0.097, 0.23, 1, 12)
        a.tube(brass, x1, y + 0.299, 0, 0.088, 0.036)
        a.tube(zinc, x1, y + 0.358, 0, 0.067, 0.086)
        a.ring(metal, x1, y + 0.172, 0, 0.091, 0.013, half)
      }
  }
  for (const s of sides)
    for (const d of sides) a.box(metal, x + 0.368 * s, 0.983, 0.321 * d, 0.047, 1.914, 0.043)
}
function strongbox(a: Craft, x: number) {
  a.box(slate, x, 0.866, 0, 0.832, 1.681, 0.608)
  for (let j = 0; j < 2; j++) {
    const y = 0.456 + 0.793 * j
    a.box(metal, x, y, 0.329, 0.755, 0.72, 0.058)
    a.box(0x212a2c, x, y, 0.366, 0.622, 0.573, 0.027)
    a.tube(brass, x, y, 0.399, 0.086, 0.044, 1, 18, 0, half)
    a.tube(metal, x, y, 0.428, 0.061, 0.033, 1, 16, 0, half)
    a.ring(brass, x - 0.202, y, 0.459, 0.099, 0.012)
    for (let i = 0; i < 3; i++) a.box(zinc, x - 0.202, y, 0.458, 0.201, 0.009, 0.017, 0, 0, (i * pi) / 3)
    a.rod(metal, [x - 0.202, y, 0.37], [x - 0.202, y, 0.481], 0.026)
    for (const d of sides) a.tube(brass, x + 0.365, y + 0.216 * d, 0.381, 0.022, 0.154)
  }
}
function wrapped(a: Craft, x: number, seed: number) {
  for (let i = 0; i < 3; i++)
    for (const s of sides) {
      const u = x + s * 0.208,
        y = 0.132 + i * 0.209
      a.box(i % 2 ? 0xad7949 : tan, u, y, 0, 0.39, 0.198, 0.523)
      a.box(0xe8d6ad, u, y, 0, 0.009, 0.205, 0.533)
      a.box(0xe8d6ad, u, y, 0, 0.394, 0.009, 0.539)
      a.box(enamel(seed % 2 ? 'BOSTON' : 'NEW YORK', true), u + 0.071, y + 0.043, 0.268, 0.131, 0.047, 0.006)
    }
}
function freight(a: Craft, c: Room, seed: number) {
  const title = c.title
  if (/Wert/.test(title)) {
    for (let i = -1; i <= 1; i++) strongbox(a, 1.041 * i)
    return
  }
  if (/Post/.test(title)) {
    for (let i = -3; i <= 3; i++) a.merge(sack(seed + i), i * 0.474, 0.026, 0, Math.sin(seed + i) * 0.241)
    return
  }
  if (/gepäck|Gepäck/.test(title)) {
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 3 + ((seed + i) % 3); j++)
        luggage(a, 0.678 * i, 0, 0.021 + 0.307 * j, (j + i) % 2 === 0)
    return
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.108,
      v = (seed + i + 4) % 4
    if (/Maschinen|Wellenlager/.test(title)) gear(a, x, v % 2 === 0)
    else if (/Kabel|piek|ausrüstung/.test(title)) {
      if (!i) gear(a, x, true)
      else for (let l = 0; l < 2; l++) hawser(a, x, 0.021 + 0.431 * l, 0)
    } else if (/Paket/.test(title)) wrapped(a, x, v)
    else if (v === 1 && !/Wäsche/.test(title)) a.merge(cask(), x, 0.024)
    else if (v === 2 && !/Wäsche/.test(title)) wrapped(a, x, v)
    else
      for (let j = 0; j < 2 + (v % 3); j++)
        a.merge(
          crate(
            enamel(
              /Wäsche/.test(title)
                ? 'LAUNDRY'
                : /vorräte/.test(title)
                  ? 'SHIP STORES'
                  : (seed + j) % 2
                    ? 'NEW YORK'
                    : 'W.S.L.',
              true,
            ),
          ),
          x,
          0.024 + 0.486 * j,
          0,
          0.039 * Math.sin(seed + j),
        )
  }
}
const ice = new T.MeshStandardMaterial({ color: 0xc7e3e9, roughness: 0.178, metalness: 0.157 })
const brick = new RoundedBoxGeometry(0.412, 0.26, 0.332, 1, 0.024)
const folded = new RoundedBoxGeometry(0.477, 0.082, 0.391, 1, 0.032)
const canvas = new T.MeshStandardMaterial({ color: 0xe4d9ba, roughness: 0.94 })
const wrappedMeat = new T.LatheGeometry(
  [
    [0.004, 0],
    [0.089, 0.034],
    [0.18, 0.132],
    [0.183, 0.34],
    [0.117, 0.59],
    [0.074, 0.732],
    [0.047, 0.826],
    [0.003, 0.855],
  ].map(([x, y]) => new T.Vector2(x, y)),
  12,
)
function cold(a: Craft, title: string, seed: number) {
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.152
    a.rod(zinc, [-1.693, 2.226, z], [1.693, 2.226, z], 0.036, 10)
    for (const s of sides) a.tube(metal, s * 1.535, 2.226, z, 0.048, 0.033, 1, 10, 0, 0, half)
  }
  for (const s of sides) a.box(metal, 1.532 * s, 2.233, 0, 0.077, 0.097, 0.746)
  if (/Milch/.test(title)) {
    a.merge(shelf(seed % 2 ? 2 : 3, seed, 3), 0, 0.022)
    return
  }
  a.box(slate, 0, 0.166, 0, 3.33, 0.231, 0.739)
  a.box(zinc, 0, 0.295, 0, 3.372, 0.043, 0.761)
  if (/Fleisch|Geflügel/.test(title)) {
    a.rod(metal, [-1.617, 1.992, 0], [1.617, 1.992, 0], 0.03, 10)
    const beef = /Fleisch/.test(title)
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.452,
        r = beef ? 1 : 0.713,
        y = 1.818 - 0.817 * r
      a.ring(brass, x, 1.957, 0, 0.073, 0.009, 0, half)
      a.rod(tan, [x, 1.917, 0], [x, 1.746, 0], 0.009)
      a.put(wrappedMeat, canvas, [x, y, 0], [r, r, r])
      for (const offset of [0.183, 0.324, 0.779])
        a.ring(tan, x, y + offset * r, 0, (offset > 0.5 ? 0.065 : 0.18) * r, 0.007, half)
      a.box(enamel(beef ? 'BEEF' : 'POULTRY', true), x, y + 0.225 * r, 0.189 * r, 0.134, 0.061, 0.007)
    }
    for (let i = -1; i <= 1; i++) a.merge(crate(enamel('COLD STORE', true)), i * 1.021, 0.31)
  } else {
    for (const d of sides)
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.443,
          n = 1 + ((i + seed) % 4)
        for (let j = 0; j < n; j++)
          a.put(brick, ice, [x, 0.45 + 0.265 * j, 0.182 * d], [1, 1, 1], [0, 0.052 * Math.sin(j + i), 0])
      }
    if (/Fisch/.test(title)) {
      a.box(zinc, 0, 1.371, 0, 3.371, 0.038, 0.836)
      for (const x of [-1.655, 1.655])
        for (const z of [-0.393, 0.393]) a.box(metal, x, 0.824, z, 0.041, 1.08, 0.043)
      for (let i = -1; i <= 1; i++) {
        a.merge(crate(enamel('FISH ON ICE', true), false), i * 1.032, 1.384)
        a.box(ice, i * 1.032, 1.626, 0, 0.805, 0.316, 0.443)
        for (let j = -1; j <= 1; j++) {
          a.put(soft, zinc, [i * 1.032, 1.824, j * 0.135], [0.258, 0.062, 0.061])
          a.put(soft, slate, [i * 1.032, 1.872, j * 0.135], [0.205, 0.021, 0.044])
          a.tube(zinc, i * 1.032 - 0.271, 1.828, j * 0.135, 0.079, 0.154, 0.322, 4, 0, 0, -half, 0.381)
        }
      }
    }
  }
}
function clothes(a: Craft, title: string) {
  const jacket = /Rettung/.test(title),
    robes = /Bademäntel/.test(title)
  a.rod(brass, [-1.658, 2.045, 0], [1.658, 2.045, 0], 0.021)
  for (const s of sides) a.box('0', s * 1.623, 1.153, -0.006, 0.071, 2.253, 0.629)
  a.box('0', 0, 2.223, 0, 3.322, 0.059, 0.67)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.621,
      cloth = robes ? cream : [0x293137, 0x684432, 0x474952, 0x434844, 0x302f2b][i]
    a.ring(brass, x, 2.056, 0, 0.046, 0.006)
    a.box(brass, x, 1.983, 0, 0.013, 0.067, 0.014)
    for (const s of sides) a.rod('0', [x, 1.963, 0], [x + s * 0.235, 1.851, 0], 0.016)
    if (jacket) {
      for (const s of sides) {
        for (let j = 0; j < 3; j++)
          a.put(folded, canvas, [x + 0.131 * s, 1.823 - 0.167 * j, 0], [0.478, 1.966, 0.329])
        a.box(tan, x + 0.13 * s, 1.671, 0.067, 0.054, 0.619, 0.016)
        a.rod(tan, [x + 0.224 * s, 1.433, -0.006], [x + 0.202 * s, 1.099, 0.02], 0.011)
      }
    } else {
      a.put(folded, cloth, [x, 1.294, 0], [0.88, 14.32, 0.391])
      for (const s of sides) {
        a.put(folded, cloth, [x + s * 0.19, 1.479, 0.096], [0.279, 9.27, 0.316], [0, 0, 0.121 * s])
        a.box(robes ? 0xc6b390 : dark, x + s * 0.064, 1.695, 0.081, 0.054, 0.397, 0.026, 0, 0, -s * 0.32)
      }
      a.box(robes ? tan : dark, x, 1.323, 0.082, 0.414, 0.046, 0.027)
      for (let j = 0; j < 4; j++) a.put(soft, brass, [x, 1.223 + 0.106 * j, 0.103], [0.012, 0.012, 0.008])
    }
  }
}
const sheet = (() => {
  const g = new T.PlaneGeometry(0.556, 1.32, 34, 12)
  const v = g.getAttribute('position'),
    colors = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      p = (0.66 - y) / 1.32
    const fold = Math.sin(x * 41 + p * 0.7) * 0.031 + 0.016 * Math.sin(x * 82 + p * 1.16)
    v.setXYZ(i, x, y - 0.023 * p * Math.cos(x * 21), fold * (0.17 + 0.83 * p))
    colors.push(...(y < -0.51 && y > -0.63 ? [0.694, 0.207, 0.181] : [0.946, 0.894, 0.818]))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
})()
const sheetMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.943 })
function laundry(a: Craft, drying: boolean) {
  if (!drying) {
    for (const s of sides) {
      const x = 0.829 * s
      a.tube(dunnage(), x, 0.447, 0, 0.331, 0.767, 1.09, 24)
      for (const y of [0.141, 0.412, 0.776]) a.tube(metal, x, y, 0, 0.345 + 0.038 * y, 0.026, 1, 24)
      a.tube(0x839999, x, 0.849, 0, 0.316, 0.038)
      a.box(metal, x, 1.214, -0.267, 1.085, 0.154, 0.152)
      for (const y of [1.026, 1.191]) a.tube(cream, x, y, -0.148, 0.084, 0.766, 1, 18, 0, 0, half)
      for (const q of sides) a.box(metal, x + q * 0.392, 1.009, -0.156, 0.06, 0.594, 0.149)
      a.ring(dark, x + 0.456, 1.09, -0.134, 0.221, 0.023, 0, half)
      a.tube(brass, x + 0.507, 1.165, 0.063, 0.026, 0.15, 1, 12, 0, 0, half)
    }
  } else
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.236
      a.rod(tan, [-1.712, 2.023, z], [1.712, 2.023, z], 0.013)
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * 0.611
        const h = 0.72 + 0.271 * Math.abs(Math.sin(i + j * 1.4))
        a.put(sheet, sheetMat, [x, 2.032 - 0.66 * h, z], [1, h, 1])
        for (const s of sides) a.box(tan, x + s * 0.213, 2.043, z, 0.021, 0.107, 0.035)
      }
    }
}
function linens(a: Craft, title: string, seed: number) {
  if (/Garderobe|Rettung|Bademäntel/.test(title)) {
    clothes(a, title)
    return
  }
  if (/Trockenraum|Wäscherei/.test(title)) {
    laundry(a, /Trocken/.test(title) || seed % 2 === 1)
    return
  }
  const towels = /tücher|wäsche/i.test(title) && !/Bett/.test(title),
    rand = rng(seed)
  for (const x of [-1.617, 0, 1.617]) a.box('0', x, 1.174, -0.04, 0.044, 2.309, 0.584)
  for (let i = 0; i < 5; i++) {
    const y = 0.147 + i * 0.518
    a.box('0', 0, y, -0.031, 3.306, 0.052, 0.632)
    if (i === 4) continue
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 0.528,
        n = 2 + Math.floor(rand() * 4)
      for (let q = 0; q < n; q++) {
        if (towels && i % 2) {
          if (q > 2) continue
          for (let d = -1; d <= 1; d++) {
            a.tube(cream, x + d * 0.15, y + 0.108 + q * 0.147, 0, 0.073, 0.437, 1, 12, 0, half)
            a.ring(0xb59e79, x + d * 0.15, y + 0.108 + q * 0.147, 0.221, 0.039, 0.006)
          }
        } else {
          const u = x + 0.018 * rand(),
            v = y + 0.071 + q * 0.086
          a.put(folded, q % 3 === 0 ? canvas : cream, [u, v, 0])
          a.box(0x833a31, u + 0.16, v, 0.196, 0.022, 0.071, 0.004)
        }
      }
    }
    for (const s of sides)
      a.box(enamel(towels ? 'TOWELS' : 'LINEN', true), s * 0.791, y, 0.297, 0.266, 0.061, 0.017)
  }
}

export function holds(c: Room, k: Craft, block: (x: number, z: number, w: number, d: number) => void) {
  const W = c.w / 2 - 0.065,
    coal = c.kind === 'coal',
    coldRoom = c.kind === 'cold',
    storage = c.kind === 'cargo',
    key = Number(c.key.split('-')[1])
  const wall = coal ? 0x484642 : coldRoom ? paint : storage ? 0x8b9189 : 0xdedacc
  for (const s of sides) {
    const depth = coal ? W - 0.701 : storage && W > 2 ? 1.278 : 0.918
    const x = (W - depth * 0.5) * s,
      z = -2.543
    const seed = key * 19 + (s > 0 ? 1 : 0)
    const a = new Craft()
    k.box(wall, s * (W - 0.023), 1.27, -2.314, 0.047, 2.54, 4.359)
    for (let j = 0; j < 6; j++) {
      const v = -4.376 + 0.829 * j
      k.box(coal ? dark : slate, s * (W - 0.077), 1.254, v, 0.086, 2.512, 0.041)
      for (let t = 0; t < 11; t++)
        k.put(soft, metal, [s * (W - 0.121), 0.1 + 0.214 * t, v], [0.008, 0.011, 0.011])
    }
    if (coal) bunker(a, depth, seed)
    else if (coldRoom) cold(a, c.title, seed)
    else if (storage) {
      freight(a, c, seed)
      if (W > 2) {
        const pallet = new Craft()
        pallet.box(dunnage(), 0, 0.066, 0, 3.414, 0.122, 1.177)
        for (const q of sides) pallet.box('0', q * 1.538, 0.102, 0, 0.124, 0.132, 1.211)
        k.merge(pallet, x, 0, z, -s * half)
      }
    } else linens(a, c.title, seed)
    a.shade(0, 0, 4.371, depth * 1.623, 0.026)
    k.merge(a, x, storage && W > 2 ? 0.115 : 0, z, -s * half)
    block(x, z, depth + 0.026, 3.676)
  }
  if (coldRoom) {
    for (const s of sides) {
      const x = (W - 0.361) * s
      k.rod(zinc, [x, 2.22, -4.382], [x, 0.37, -4.382], 0.051, 10)
      for (const y of [0.46, 1.633, 2.119]) k.tube(metal, x, y, -4.382, 0.076, 0.061, 1, 10)
      k.rod(metal, [x, 1.215, -4.374], [x, 1.215, -4.222], 0.029)
      k.ring(0x8b2e24, x, 1.215, -4.218, 0.134, 0.016)
      for (let j = 0; j < 3; j++) k.box(metal, x, 1.215, -4.219, 0.276, 0.013, 0.024, 0, 0, (j * pi) / 3)
    }
    k.box(enamel('COLD STORES'), 0, 1.779, -4.393, 1.079, 0.187, 0.049)
  }
  if (coal || storage || coldRoom) {
    k.box(wall, 0, 1.247, -4.462, W * 2, 2.511, 0.067)
    k.box(metal, 0, 0.155, -4.395, W * 2, 0.228, 0.069)
    k.box(metal, 0, 2.355, -4.394, W * 2, 0.141, 0.071)
    if (coal) {
      k.box(dark, 0, 0.031, -2.32, W * 2, 0.016, 4.38)
      k.box(metal, 0, 0.652, -4.384, 1.156, 1.266, 0.052)
      k.box(dark, 0, 0.652, -4.331, 0.901, 1.059, 0.041)
      k.box(enamel('COAL BUNKER'), 0, 1.769, -4.343, 1.001, 0.202, 0.038)
      for (const s of sides) {
        k.box(zinc, s * 0.476, 0.647, -4.291, 0.057, 1.21, 0.066)
        k.rod(metal, [s * 0.427, 0.822, -4.291], [s * 0.266, 0.822, -4.206], 0.022)
      }
      k.rod(tan, [0.315, 0.122, -4.104], [0.066, 1.571, -4.246], 0.02)
      k.box(metal, 0.279, 0.233, -4.112, 0.278, 0.391, 0.043, 0, 0, 0.142)
      k.ring(tan, 0.061, 1.574, -4.246, 0.084, 0.019)
      block(0, -4.278, 1.202, 0.453)
    }
  }
}
