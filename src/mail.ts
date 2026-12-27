import * as T from 'three'
import { Craft, group, brass, half, pi, sides, rng, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { enamel } from './yard.ts'
import { metal, zinc, slate, oak, paint, soft, door, panel, planks, overhead, lamp } from './storeFittings.ts'
import { sack, casework, scales, ledger } from './mailGoods.ts'

const waist = 0.705,
  head = -1.075,
  steps = 16
function foldingGate(k: Craft, w: number) {
  for (let i = 0; i <= 9; i++) k.box(metal, -w / 2 + (w * i) / 9, 1.055, 0.021, 0.014, 2.06, 0.023)
  for (let i = 0; i < 7; i++)
    for (const s of sides) {
      const y = 0.169 + i * 0.295
      k.box(zinc, 0, y, 0.039 + s * 0.021, Math.hypot(w, 0.298), 0.022, 0.017, 0, 0, s * Math.atan2(0.298, w))
      for (let j = 0; j < 4; j++)
        k.put(soft, brass, [s * w * (j / 3 - 0.5), y + 0.295 * (j / 3 - 0.5), 0.071], [0.01, 0.01, 0.006])
    }
}
function stairs(k: Craft, f: Floor, W: number, L: number, H: number) {
  const run = L + head,
    rise = H / steps,
    d = run / steps
  f.height = (x, z) =>
    z <= -L ? -H : z >= head || Math.abs(x) >= waist ? 0 : -H * Math.max(0, Math.min(1, (head - z) / run))
  planks(k, 0, (L + head) / 2, 2 * W, L - head)
  for (let i = 0; i < steps; i++) {
    const y = -(i + 0.5) * rise,
      z = head - (i + 0.5) * d
    k.box(oak, 0, y - 0.022, z, 2 * waist, 0.044, d + 0.021)
    k.box(slate, 0, y + 0.5 * rise, z + d * 0.5, 2 * waist, rise, 0.024)
    k.box(brass, 0, y - 0.006, z - 0.5 * d, 2 * waist, 0.016, 0.036)
    for (const x of [-0.533, -0.271, 0, 0.271, 0.533])
      k.put(soft, metal, [x, y + 0.001, z - d * 0.5], [0.007, 0.004, 0.007])
    k.shade(0, z + 0.081, 2.016, 0.099, y + 0.002)
  }
  for (const s of sides) {
    const x = ((W + waist) / 2) * s,
      w = W - waist
    planks(k, x, (-L + head) * 0.5, w, run)
    const rear = new Craft()
    panel(rear, w, H * 2)
    k.merge(rear, x, -H, -L)
    k.box(slate, s * waist, -H * 0.5, head - run * 0.5, 0.085, H, run)
    for (const offset of [0.536, 0.969]) {
      k.rod(metal, [s * 0.61, offset, head], [s * 0.61, offset - H, -L], 0.019)
      k.rod(
        offset > 0.6 ? oak : metal,
        [s * waist, offset, head],
        [s * waist, offset, -L],
        offset > 0.6 ? 0.037 : 0.021,
      )
    }
    for (let i = 0; i <= 5; i++) {
      const z = head - (i * run) / 5
      k.tube(metal, s * waist, 0.49, z, 0.027, 0.976)
      k.tube(brass, s * waist, 0.057, z, 0.047, 0.104)
      k.rod(brass, [s * waist, -0.2 - (H * i) / 5 + 0.9, z], [s * 0.61, 0.969 - (H * i) / 5, z], 0.018)
    }
    f.add(s * waist, head - run * 0.5, 0.156, run + 0.054)
    // Alongside the stair, the two lockups have folding steel gates.
    for (const q of sides) {
      const gx = x + q * 0.72
      const gate = new Craft()
      foldingGate(gate, 0.389)
      k.merge(gate, gx, 0, head)
      f.add(gx, head, 0.441, 0.164)
      k.box(metal, gx - q * 0.211, 1.04, head, 0.039, 2.083, 0.089)
      k.tube(brass, gx - q * 0.211, 0.989, head + 0.063, 0.014, 0.108)
    }
    k.box(slate, x, 2.123, head, w, 0.106, 0.112)
    k.box(enamel(s < 0 ? 'REGISTERED MAIL' : 'PARCEL POST'), x, 2.255, head + 0.033, 1.063, 0.177, 0.039)
    for (let i = 0; i < 12; i++) k.box(metal, x + (i - 5.5) * 0.162, 2.428, head, 0.017, 0.613, 0.022)
    k.merge(casework(s < 0 ? 4 : 7, 5, false), x, 0, -L + 0.136)
    f.add(x, -L + 0.518, w, 0.977)
    if (s < 0) scales(k, x, 0.944, -L + 0.686)
    else ledger(k, x, 0.944, -L + 0.684)
    for (let j = 0; j < 3; j++) {
      const z = -1.52 - j * 0.572
      k.merge(sack(j), s * (W - 0.385), 0, z, -s * 1.411)
      f.add(s * (W - 0.345), z, 0.677, 0.585)
    }
  }
  k.box(paint, 0, 1.255, -L, waist * 2, 3.04, 0.104)
  k.box(slate, 0, -0.233, -L + 0.073, waist * 2, 0.149, 0.112)
  k.box(enamel('MAIL ROOM'), 0, 0.071, -L + 0.074, 0.856, 0.203, 0.034)
}
function upper(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  door(k, W, H, L, 'G DECK')
  for (const s of sides) {
    const a = new Craft()
    panel(a, 2 * L, H)
    k.merge(a, s * W, 0, 0, -s * half)
    k.merge(casework(s < 0 ? 3 : 5, 14), s * (W - 0.133), 0, 1.495, -s * half)
    f.add(s * (W - 0.46), 1.495, 0.932, 4.267)
    k.shade(s * (W - 0.619), 1.495, 1.468, 5.716)
    k.box(
      enamel(s < 0 ? 'UNITED STATES' : 'CANADA & U.S.A.'),
      s * (W - 0.406),
      2.351,
      1.493,
      0.929,
      0.167,
      0.029,
      -s * half,
    )
    const rack = new Craft()
    for (let j = 0; j < 3; j++) {
      rack.merge(sack(j, true), -0.493 + 0.493 * j, 0, 0)
    }
    for (const q of sides) {
      rack.box(oak, 0, 0.745, q * 0.196, 1.469, 0.052, 0.029)
      for (const d of sides) rack.tube(metal, q * 0.724, 0.394, d * 0.196, 0.017, 0.788)
    }
    k.merge(rack, s * 1.391, 0, L - 0.367, pi)
    f.add(s * 1.391, L - 0.362, 1.495, 0.704)
  }
  overhead(k, W, H, -L, L)
  for (const z of [-1.855, 0.764, 2.873]) lamp(k, root, 0, H, z, 3.488)
}
function winch(k: Craft, x: number, h: number, z: number) {
  const a = new Craft()
  for (const s of sides) {
    a.box(metal, 0, -0.235, 0.093 * s, 0.114, 0.407, 0.028)
    a.tube(brass, 0, -0.397, 0.084 * s, 0.176, 0.042, 1, 26, 0, half)
    a.tube(zinc, 0, -0.397, 0.116 * s, 0.039, 0.046, 1, 10, 0, half)
    for (let j = 0; j < 17; j++)
      a.put(link, metal, [0.127 * s, -0.45 - 0.055 * j, 0], [1, 1, 1], [0, (j % 2) * half, 0])
  }
  a.tube(metal, 0, -0.397, 0, 0.149, 0.131, 1, 24, 0, half)
  a.ring(brass, 0, -1.421, 0, 0.122, 0.016)
  k.merge(a, x, h, z)
}
const link = new T.TorusGeometry(0.03, 0.006, 5, 12).scale(0.612, 1.267, 1)

function lower(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  const a = new Craft(),
    mid = -2 * L,
    end = -3 * L,
    rand = rng(957)
  f.region[2] = end + 0.213
  const b = new Craft()
  door(b, W, H - 0.12, -end, 'ORLOP DECK')
  a.merge(b, 0, 0, 0, pi)
  for (const s of sides) {
    const side = new Craft()
    panel(side, 2 * L, H)
    a.merge(side, W * s, 0, mid, -s * half)
    for (const [row, z0] of [
      [0, -5.037],
      [1, -9.533],
    ]) {
      const x = 1.964 * s
      a.box(oak, x, 0.084, z0 - 1.076, 1.334, 0.16, 2.725)
      f.add(2.024 * s, z0 - 1.076, 1.478, 2.814)
      for (const d of sides)
        for (const q of sides) {
          a.tube(metal, x + 0.622 * d, 1.093, z0 - 1.076 + q * 1.303, 0.038, 2.189)
          a.tube(brass, x + 0.622 * d, 0.174, z0 - 1.076 + q * 1.303, 0.053, 0.092)
        }
      for (let tier = 0; tier < 2; tier++) {
        const y = 0.166 + tier * 1.008
        a.box('2', x, y, z0 - 1.076, 1.337, 0.072, 2.736)
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 3; j++) {
            if (tier === 1 && j === 0 && rand() < 0.218) continue
            const px = s * (1.53 + j * 0.453),
              pz = z0 - 0.537 * i
            a.merge(
              sack(i + tier + j),
              px,
              y + 0.036,
              pz,
              -s * half + rand() * 0.57 - 0.285,
              0.901 + rand() * 0.122,
            )
          }
      }
      a.box(
        enamel(row ? 'NEW YORK' : 'BOSTON', true),
        s * 1.281,
        1.175,
        z0 - 1.076,
        0.479,
        0.08,
        0.023,
        -s * half,
      )
      a.box(oak, s * 1.32, 0.432, z0 - 1.076, 0.04, 0.059, 2.634)
    }
  }
  for (const s of sides) {
    for (let j = 0; j < 3; j++) a.merge(sack(j), s * (1.159 + 0.55 * j), 0, end + 0.386, 0.366 * rand())
    f.add(s * 1.745, end + 0.392, 1.736, 0.792)
  }
  planks(a, 0, mid, 2 * W, 2 * L)
  overhead(a, W, H - 0.12, end, -L)
  winch(a, 1.672, H - 0.12, -8.31)
  f.add(1.829, -8.32, 0.971, 1.175)
  a.merge(sack(1), 2.211, 0, -8.31, -1.41)
  a.shade(1.672, -8.31, 0.757, 0.678)

  k.merge(a, 0, -H)
  for (const z of [-5.029, -8.203, -11.57]) lamp(k, root, 0, -0.132, z, 3.758)
}

function mailHoist(root: T.Group, ticks: Tick[], height: number) {
  const bag = group(root, 1.672, -height, -8.31)
  bag.name = 'mail-bag'
  bag.rotation.y = -1.41
  sack(0, false, false).bake(bag)
  // The line runs from the lower edge of the fixed ring to the tied neck.
  const line = group(root, 1.672, -1.65, -8.31)
  const length = height - 1.65 - 0.78
  const rope = new Craft()
  rope.tube(metal, 0, -length / 2, 0, 0.012, length)
  rope.bake(line)
  let elapsed = 4
  root.userData.hoistMail = () => {
    elapsed = 0
  }
  ticks.push((_, dt) => {
    if (elapsed >= 4 || dt <= 0) return
    elapsed = Math.min(4, elapsed + dt)
    const travel = Math.min(1, elapsed / 1.5, (4 - elapsed) / 1.5)
    const lift = length * 0.57 * travel * travel * (3 - 2 * travel)
    bag.position.y = -height + lift
    line.scale.y = 1 - lift / length
  })
}

export function mail(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place, plan = false) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.spawn.z -= 1.2
  f.spawn.pitch = -0.167
  stairs(k, f, W, L, H)
  upper(k, f, root, W, L, H)
  lower(k, f, root, W, L, H)
  if (!plan) mailHoist(root, ticks, H)
  const who = company(root, ticks, undefined, f, 'clean')
  who(-1.356, 0.274, 'worker', -1.47, 0, 0, 'bundle')
  who(1.292, 2.341, 'worker', 1.471)
  who(-0.851, -8.295, 'worker', 0, 3.091, -H)
}
