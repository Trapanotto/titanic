import { Craft, brass, cream, half, sides, rng } from './craft.ts'
import { gear, peeler } from './dutyGear.ts'
import { boatFittings } from './boatFittings.ts'
import { metal, zinc, slate, soft } from './storeFittings.ts'
import { shelf, milk } from './storeGoods.ts'
import { enamel } from './yard.ts'
import { luggage } from './joinery.ts'
import { bed } from './furniture.ts'
import type { Room } from './manifest.ts'

type Block = (x: number, z: number, w: number, d: number) => void
const pine = '2',
  satin = '20',
  blue = 0x253d56,
  tile = 0xf3f0df
function crew(k: Craft, c: Room, role: string, block: Block) {
  const label = role === 'kitchen' ? 'GALLEY' : role === 'waiter' ? 'SALOON' : 'STEWARDS'
  for (const s of sides) {
    const x = s * (c.w / 2 - 0.578)
    bed(k, x, -3.079, true, 0.917)
    block(x, -3.078, 0.983, 2.113)
    const a = new Craft()
    // Suspended kit shelf, vented locker and lifebelt on the upper shelf.
    a.box(pine, 0, 1.001, -0.051, 0.855, 1.913, 0.619)
    for (const t of sides) {
      const dx = t * 0.206
      a.box(satin, dx, 1.007, 0.267, 0.391, 1.847, 0.041)
      for (let i = 0; i < 5; i++) a.box(0x281810, dx, 1.612 + i * 0.044, 0.291, 0.246, 0.017, 0.014)
      a.box(enamel(label), dx, 1.443, 0.297, 0.277, 0.067, 0.027)
      a.box(brass, dx - t * 0.114, 1.025, 0.312, 0.044, 0.117, 0.039)
      a.ball(brass, dx - t * 0.114, 1.055, 0.345, 0.032)
      for (const h of [0.241, 1.67]) a.tube(brass, dx + t * 0.182, h, 0.286, 0.016, 0.111)
      a.box(cream, t * 0.171, 2.061, -0.038, 0.314, 0.192, 0.432)
      a.box(blue, t * 0.171, 2.068, -0.038, 0.057, 0.196, 0.454)
    }
    k.merge(a, x, 0, -1.403, -s * half)
    block(x, -1.403, 0.835, 0.867)
    const kit = new Craft()
    kit.box(pine, 0, 2.035, -0.165, 1.913, 0.038, 0.534)
    kit.rod(brass, [-0.934, 2.191, 0.104], [0.934, 2.191, 0.104], 0.012)
    for (const d of sides) kit.tube(brass, 0.921 * d, 2.116, 0.102, 0.014, 0.173)
    luggage(kit, -0.486, -0.17, 2.062, (s + c.deck) % 2 === 0)
    for (let j = 0; j < 3; j++) {
      const y = 2.091 + j * 0.077
      kit.box((j + c.deck) % 2 ? tile : blue, 0.474, y, -0.134, 0.485, 0.072, 0.403)
      kit.box(0xc2ab83, 0.476, y, 0.072, 0.48, 0.011, 0.015)
    }
    k.merge(kit, x, 0, -3.079, -s * half)
    for (const y of [0.59, 1.581]) {
      k.box(
        role === 'kitchen' ? 0x97594b : role === 'waiter' ? blue : slate,
        x,
        y - 0.041,
        -2.523,
        0.848,
        0.056,
        0.615,
      )
      for (const t of sides) k.box(cream, x, y - 0.01, -2.466 + t * 0.193, 0.843, 0.01, 0.027)
    }
  }
}

function rack(a: Craft, bags: boolean, seed: number) {
  const random = rng(seed)
  for (const x of [-1.491, -0.751, 0, 0.751, 1.491])
    for (const z of [-0.298, 0.298]) {
      a.box(pine, x, 1.024, z, 0.042, 2.044, 0.044)
      a.box(metal, x, 0.062, z, 0.053, 0.124, 0.063)
    }
  for (let j = 0; j < 4; j++) {
    const y = 0.121 + j * 0.582
    a.box(pine, 0, y, 0, 3.031, 0.051, 0.651)
    a.box(brass, 0, y + 0.082, 0.309, 3.013, 0.011, 0.015)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.751
      if (bags) {
        luggage(a, x, 0, y + 0.027, random() > 0.51)
        a.box(tile, x + 0.08, y + 0.132, 0.207, 0.118, 0.087, 0.009, 0, 0, 0.141)
        for (let l = 0; l < 3; l++)
          a.box(blue, x + 0.08, y + 0.117 + l * 0.015, 0.213, 0.072, 0.005, 0.004, 0, 0, 0.141)
      } else {
        const copies = 2 + Math.floor(random() * 4)
        for (let f = 0; f < copies; f++) {
          const dy = y + 0.079 + f * 0.095
          a.box(i === 2 ? 0xd8d7ce : tile, x, dy, 0, 0.551, 0.092, 0.471)
          a.box(seed % 2 === 0 ? blue : 0x914136, x, dy + 0.008, 0.237, 0.553, 0.012, 0.012)
          a.put(soft, tile, [x + 0.011, dy + 0.024, 0.22], [0.264, 0.022, 0.015])
        }
      }
    }
  }
}
function bench(a: Craft, role: string, seed: number) {
  const wood = role === 'peeler' ? metal : satin
  a.box(wood, 0, 0.469, 0, 3.106, 0.882, 0.646)
  a.box(role === 'peeler' ? zinc : '36', 0, 0.926, 0, 3.171, 0.052, 0.754)
  for (let n = -2; n <= 2; n++) {
    const x = 0.613 * n
    a.box(wood, x, 0.383, 0.333, 0.587, 0.603, 0.03)
    a.box(wood, x, 0.787, 0.336, 0.587, 0.157, 0.034)
    a.ball(brass, x + 0.185, 0.565, 0.361, 0.026)
    a.rod(brass, [x - 0.084, 0.786, 0.376], [x + 0.084, 0.786, 0.376], 0.014)
    for (const d of sides) a.box(brass, x + d * 0.078, 0.786, 0.366, 0.029, 0.048, 0.036)
  }
  if (role === 'peeler') return peeler(a)
  // Service shelf with folded side towels, coffee cups and brass fiddle.
  for (const x of [-1.403, 0, 1.403]) a.box(pine, x, 1.947, -0.269, 0.055, 0.508, 0.198)
  for (const h of [1.729, 2.104]) {
    a.box(pine, 0, h, -0.171, 2.891, 0.04, 0.352)
    a.rod(brass, [-1.395, h + 0.078, 0.013], [1.395, h + 0.078, 0.013], 0.011)
    for (const x of [-1.395, 0, 1.395]) a.tube(brass, x, h + 0.041, 0.013, 0.013, 0.09)
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.237
      if (i <= -3) {
        for (let j = 0; j < 3; j++) a.box(tile, x, h + 0.042 + j * 0.044, -0.163, 0.201, 0.04, 0.231)
      } else {
        a.tube(cream, x, h + 0.031, -0.147, 0.089, 0.021, 1.18, 16)
        a.tube(tile, x, h + 0.084, -0.147, 0.047, 0.089, 1.254, 16)
        a.tube(0xc6bab0, x, h + 0.13, -0.147, 0.052, 0.006, 1, 16)
        a.ring(tile, x + 0.056, h + 0.082, -0.147, 0.031, 0.008)
      }
    }
  }
  if (role === 'still' || role === 'drinks') {
    a.box('0', 0, 0.992, 0, 1.931, 0.074, 0.583)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.623
      a.tube(zinc, x, 1.045, 0, 0.24, 0.046, 1.14)
      a.ball(zinc, x, 1.066, 0, 0.213, 0.129, 0.213)
      a.ball(brass, x, 1.208, 0, 0.03)
    }
  } else {
    a.merge(milk(), 1.037, 0.954, 0)
    for (const x of [-0.92, -0.316]) {
      const m = seed % 2 ? brass : zinc
      a.tube(m, x, 1.247, 0, 0.159, 0.334, 1, 24)
      a.tube(m, x, 1.077, 0, 0.124, 0.216, 0.91)
      a.tube(m, x, 1.432, 0, 0.178, 0.054, 0.48)
      a.ball(0x2a1a14, x, 1.482, 0, 0.034)
      for (const d of sides) a.ring(m, x + d * 0.162, 1.333, 0, 0.049, 0.012)
      a.rod(brass, [x, 1.151, 0.159], [x, 1.151, 0.238], 0.015)
      a.tube(brass, x, 1.137, 0.238, 0.02, 0.086)
      a.box(0x231a14, x, 1.191, 0.238, 0.112, 0.024, 0.031)
      a.tube(cream, x, 0.998, 0.253, 0.046, 0.081, 1.202)
    }
  }
}

export function dutyFit(c: Room, k: Craft, block: Block) {
  const role = c.kind.slice(5)
  if (role === 'club') {
    boatFittings({ ...c, kind: 'engineers' }, k, block)
    // Keep the aft sash free. The four seats are part of the settees.
    k.box(enamel('OFFICERS ONLY'), 0, 2.319, -0.149, 0.843, 0.127, 0.041, Math.PI)
    for (const s of sides) {
      const x = s * (c.w / 2 - 0.579)
      k.box(satin, x, 1.856, -0.144, 0.656, 0.118, 0.066)
      for (const d of sides) {
        k.ball(brass, x + d * 0.292, 1.857, -0.178, 0.014)
        k.rod(brass, [x + d * 0.21, 1.852, -0.162], [x + d * 0.21, 1.876, -0.269], 0.012)
        k.ball(brass, x + d * 0.21, 1.876, -0.27, 0.019)
      }
      if (s < 0) continue
      const cap = new Craft()
      cap.tube(blue, 0, 0.078, 0, 0.128, 0.104, 1.195, 28)
      cap.tube(0x19191c, 0, 0.05, 0, 0.137, 0.053, 1, 28)
      cap.ball(0x211b19, 0, 0.027, 0.107, 0.126, 0.015, 0.087)
      cap.rod(brass, [-0.101, 0.056, 0.099], [0, 0.046, 0.147], 0.007)
      cap.rod(brass, [0.101, 0.056, 0.099], [0, 0.046, 0.147], 0.007)
      cap.ball(brass, 0, 0.084, 0.147, 0.019, 0.023, 0.008)
      k.box(pine, x, 1.507, -0.31, 0.656, 0.039, 0.367)
      k.merge(cap, x, 1.51, -0.315, 2.881)
    }
    return
  }
  if (['steward', 'waiter', 'kitchen'].includes(role)) return crew(k, c, role, block)
  const width = 0.893
  for (const s of sides) {
    const a = new Craft(),
      x = s * (c.w / 2 - 0.076 - width / 2),
      z = -2.38
    const seed = Math.floor(Math.abs(c.x) * 101 + c.deck * 27 + s)
    if (!gear(a, role, s)) {
      if (role === 'trunks' || role === 'linen') rack(a, role === 'trunks', seed)
      else if (s > 0 && role !== 'larder') bench(a, role, seed)
      else {
        const product =
          role === 'larder'
            ? s > 0
              ? 3
              : 0
            : role === 'drinks'
              ? 4
              : role === 'tea'
                ? c.deck < 3
                  ? 5
                  : 2
                : role === 'still'
                  ? 3
                  : 1
        a.merge(shelf(product, seed, 3))
      }
    }
    k.merge(a, x, 0.025, z, -s * half)
    block(x, z, width, 3.254)
  }
}
