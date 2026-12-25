import * as T from 'three'
import { Craft, type Tick, half, pi, sides, brass, light, dark, lit, rng } from './craft.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { enamel } from './yard.ts'
import { stokeAtmosphere } from './stokeAtmosphere.ts'
import { catwalks } from './catwalk.ts'
import { scotch } from './scotch.ts'
import { throat, type Section } from './stokeholds.ts'

const H = 8.68
const iron = 0x444345,
  coal = 0x201e20,
  ribs = 0x716d60,
  copper = 0x9d5735
const clinker = new T.DodecahedronGeometry(1, 0)
const cage = new T.MeshBasicMaterial({ color: new T.Color(3.3, 3.51, 3.66) })
function lantern(k: Craft, x: number, y: number, z: number, warm = true) {
  k.tube(iron, x, y + 0.258, z, 0.143, 0.103, 1, 14)
  k.tube(ribs, x, y + 0.171, z, 0.28, 0.107, 0.42, 24)
  k.tube(brass, x, y + 0.113, z, 0.285, 0.018, 1, 24)
  k.ball(warm ? light : cage, x, y, z, 0.082, 0.141, 0.082)
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    k.rod(
      iron,
      [x + 0.117 * Math.sin(a), y + 0.132, z + 0.117 * Math.cos(a)],
      [x + 0.081 * Math.sin(a), y - 0.162, z + 0.081 * Math.cos(a)],
      0.006,
    )
  }
  for (const i of [-1, 1]) k.ring(iron, x, y + i * 0.093, z, 0.1, 0.008, half)
  k.tube(iron, x, y - 0.16, z, 0.089, 0.026, 1, 16)
}
function plates(k: Craft, q: Section) {
  const { width: w, length, aft, fore } = q
  const nx = Math.ceil(w * 1.25),
    nz = Math.ceil(length / 1.19)
  const dx = (2 * w) / nx,
    dz = length / nz
  k.box(coal, 0, -0.125, aft + length / 2, 2 * w, 0.18, length)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * dx - w,
        z = aft + (j + 0.5) * dz
      k.box('24', x, -0.039, z, dx - 0.009, 0.078, dz - 0.009, ((i + j) % 2) * pi)
      if ((Math.abs(x) < q.bank - 1 && Math.abs(z) < 2) || z > fore + 0.2) continue
      for (const s of sides)
        for (const b of sides)
          k.tube(iron, x + s * (dx / 2 - 0.059), 0.002, z + b * (dz / 2 - 0.062), 0.018, 0.007, 1, 6)
    }
  const Z = q.barrel + 1.02
  for (const d of q.single ? [1] : sides) {
    k.box(coal, 0, 0.004, Z * d, q.bank * 2, 0.007, 0.298)
    for (const s of sides) k.box(ribs, 0, 0.011, Z * d + s * 0.151, 2 * q.bank, 0.015, 0.027)
    for (let x = -q.bank; x < q.bank; x += 0.068) k.box(iron, x, 0.011, Z * d, 0.033, 0.016, 0.28)
  }
}
function hopper(k: Craft, x: number, seed: number) {
  const random = rng(seed)
  const lip = 0.354
  k.box(iron, x, 1.022, 0.056, 1.343, 2.042, 0.124)
  k.box(coal, x, 0.811, 0.126, 1.06, 1.575, 0.041)
  k.box('24', x, 1.516, 0.169, 1.04, 0.948, 0.075)
  for (const h of [1.12, 1.81]) k.box(ribs, x, h, 0.222, 1, 0.063, 0.067)
  for (const s of sides) {
    k.box(ribs, x + s * 0.577, 1.036, 0.207, 0.089, 2.062, 0.125)
    k.box(iron, x + s * 0.546, 0.24, 0.32, 0.06, 0.439, 0.588, 0, 0.319)
    for (let j = 0; j < 9; j++)
      k.tube(iron, x + s * 0.577, 0.121 + 0.22 * j, 0.28, 0.022, 0.031, 1, 8, 0, half)
  }
  k.ring(brass, x, 1.457, 0.231, 0.077, 0.019)
  k.box(iron, x, 0.059, 0.32, 1.114, 0.077, 0.642, 0, 0.1)
  k.shade(x, 0.45, 1.88, 1.21, 0.026)
  for (let j = 0; j < 108; j++) {
    const dx = random() - 0.5,
      dz = random()
    const size = 0.047 + 0.058 * random()
    const h = (1 - dz) * (0.66 + random() * 0.34) * (1 - 0.87 * Math.abs(dx)) + 0.026
    k.put(
      clinker,
      j % 6 === 0 ? iron : coal,
      [x + dx, h, 0.157 + 0.46 * dz],
      [size * 1.3, size, size * 0.797],
      [j, j * 2, 0.3],
    )
  }
  for (let j = 0; j < 14; j++) {
    const size = 0.018 + 0.029 * random()
    k.put(
      clinker,
      coal,
      [x + (random() - 0.5) * 1.39, 0.022, lip + 0.296 + 0.49 * random()],
      [size, size * 0.73, size * 1.21],
      [j, j * 2, 0.3],
    )
  }
}
function implementsAt(k: Craft, x: number) {
  for (const s of sides) {
    const X = x + 0.146 * s
    k.box(iron, X, 0.186, 0.231, 0.225, 0.347, 0.033, 0, 0.27)
    for (const a of sides) k.box(ribs, X + a * 0.109, 0.186, 0.247, 0.014, 0.327, 0.055, 0, 0.27)
    k.rod('0', [X, 0.235, 0.229], [X + s * 0.061, 1.31, 0.126], 0.024)
    k.rod(iron, [X, 0.224, 0.229], [X + s * 0.016, 0.559, 0.197], 0.031)
    for (const a of sides)
      k.rod(iron, [X + s * 0.06, 1.296, 0.126], [X + s * 0.066 + 0.076 * a, 1.422, 0.119], 0.012)
    k.rod('0', [X + s * 0.066 - 0.076, 1.429, 0.119], [X + s * 0.066 + 0.076, 1.429, 0.119], 0.022)
  }
}
function hatch(k: Craft, x: number, r: number, letter: string) {
  const h = 1.6764
  for (const s of sides) {
    const X = x + s * (r + 0.102)
    k.box(iron, X, 1.844, 0.073, 0.19, 3.688, 0.141)
    k.box(ribs, X - s * 0.065, 1.844, 0.152, 0.031, 3.688, 0.032)
    for (let i = 0; i < 18; i++)
      k.tube(dark, X + s * 0.021, 0.115 + 0.2 * i, 0.151, 0.024, 0.031, 1, 6, 0, half)
  }
  k.box('24', x, h + 0.893, 0.082, 2 * r + 0.024, 1.786, 0.14)
  for (let i = 0; i < 6; i++) k.box(iron, x, h + 0.112 + i * 0.298, 0.191, r * 2 + 0.03, 0.116, 0.092)
  k.box(ribs, x, h + 0.024, 0.133, r * 2, 0.048, 0.18)
  k.tube(iron, x, 4.225, 0.136, 0.096, 1.69)
  k.tube(brass, x, 3.691, 0.136, 0.132, 0.326)
  k.box(enamel('BULKHEAD   ' + letter, true), x, h + 0.85, 0.254, r * 1.74, 0.223, 0.038)
  k.box(iron, x + r + 0.351, 1.24, 0.114, 0.256, 0.461, 0.169)
  k.tube(brass, x + r + 0.351, 1.317, 0.213, 0.091, 0.063, 1, 16, 0, half)
  k.rod(0xac3520, [x + r + 0.351, 1.309, 0.257], [x + r + 0.433, 1.119, 0.318], 0.027)
}
function wall(k: Craft, f: Floor, q: Section, side: number) {
  const b = new Craft(),
    w = q.width
  const front = side === 1,
    z = front ? q.fore : q.aft
  const i = front ? q.n + 1 : q.n
  const { x, r } = throat(i)
  const X = -side * x,
    h = 1.6764
  const left = X - r,
    right = X + r
  b.box('15/10/4', 0, (H + h) / 2, -0.068, 2 * w, H - h, 0.136)
  b.box('15/4/1', (left - w) / 2, h / 2, -0.068, left + w, h, 0.136)
  b.box('15/4/1', (w + right) / 2, h / 2, -0.068, w - right, h, 0.136)
  for (let a = -w + 0.184; a < w; a += 1.271) {
    const low = Math.abs(a - X) < r + 0.34 || Math.abs(a) < 1.21 ? 3.75 : 0
    b.box(iron, a, (H + low) / 2, 0.033, 0.085, H - low, 0.104)
    b.box(ribs, a, (H + low) / 2, 0.091, 0.154, H - low, 0.033)
    for (let j = low + 0.15; j < H; j += 0.297) b.tube(iron, a, j, 0.121, 0.019, 0.037, 1, 6, 0, half)
  }
  for (const y of [3.818, 5.381, 7.62]) b.box(iron, 0, y, 0.119, w * 2, 0.142, 0.231)
  // The sliding doors E–J stood at the stokehold end of the
  // watertight box through the bunker, aft of the structural bulkhead.
  if (front || q.single) hatch(b, X, r, front ? 'LKJHGFED'[i] : q.bulkhead)
  else {
    for (const v of sides) b.box(iron, X + v * (r + 0.053), h / 2, 0.031, 0.106, h, 0.101)
    b.box(iron, X, h + 0.045, 0.031, r * 2 + 0.212, 0.09, 0.103)
    b.box(enamel('PASSAGE   ' + q.bulkhead, true), X, 2.001, 0.135, 1.043, 0.211, 0.042)
  }
  if (front) {
    const depth = q.bunker
    for (const s of sides) {
      const start = s < 0 ? -w : x + r,
        stop = s < 0 ? x - r : w
      f.add((start + stop) / 2, z + depth / 2, stop - start, depth + 0.026)
      k.box('24/2/1', x + s * (r + 0.06), h / 2, z + depth / 2, 0.12, h, depth)
    }
    k.box(iron, x, h + 0.052, z + depth / 2, r * 2, 0.104, depth)
    for (let j = 0.098; j < depth; j += 0.73) {
      for (const s of sides) k.box(ribs, x + s * (r - 0.017), h / 2, z + j, 0.038, h, 0.088)
      k.box(ribs, x, h - 0.013, z + j, r * 2, 0.026, 0.086)
    }
    k.box(iron, 0, H / 2 + 1.12, z + depth / 2, 2 * w, H - 2.24, depth)
    if (i === 7) k.box(enamel('FIREMEN'), x, 2.072, z - 0.26, 1.087, 0.218, 0.041, pi)
    // A separate gang entrance preserves access from the longitudinal walk.
    const end = q.hall
    if (i === 7) k.box(iron, 0, 0.833, end + 0.051, r * 2, 1.69, 0.105)
    for (const s of sides) {
      k.box(
        '24',
        s * (i === 7 ? 0.266 : 0.422),
        i === 7 ? 0.818 : 1.118,
        end - 0.103,
        i === 7 ? 0.526 : 0.828,
        i === 7 ? 1.636 : 2.236,
        0.14,
      )
      k.box(
        iron,
        s * (i === 7 ? 0.517 : 0.846),
        i === 7 ? 0.82 : 1.128,
        end - 0.151,
        0.101,
        i === 7 ? 1.64 : 2.256,
        0.179,
      )
      k.ball(brass, 0.085 * s, 1.067, end - 0.218, 0.046)
    }
    if (i !== 7) k.box(iron, 0, 2.244, end - 0.116, 1.846, 0.121, 0.19)
  }
  const y = front && q.n === 6 ? 3.137 : 2.619
  b.box(brass, 0, y, front && q.n === 6 ? 0.269 : 0.158, 1.994, 0.408, 0.122)
  b.box(enamel('BOILER ROOM   No. ' + q.n), 0, y, front && q.n === 6 ? 0.342 : 0.231, 1.937, 0.352, 0.04)
  if (q.single && front) b.box(enamel('AUXILIARY', true), 0, 3.047, 0.16, 1.072, 0.247, 0.122)
  if (front || !q.single) {
    for (const j of [-2, -1, 1, 2]) {
      const u = j * 4.668
      hopper(b, u, 751 + q.n * 92 + j * side)
      const centre = -side * u
      f.add(centre, z - side * 0.315, 1.223, 0.65)
      if ((q.n + j + side) % 3 === 0) implementsAt(b, u + 0.99)
    }
  }
  k.merge(b, 0, 0, z + (!front && q.single ? 0.102 : 0), front ? pi : 0)
}
function crowns(k: Craft, root: T.Group, q: Section) {
  const L = q.barrel
  for (const [i, x] of q.centres.entries()) {
    const live = q.single || (q.n === 2 && i >= 3)
    k.tube(live ? copper : ribs, x, 6.058, 0, 0.123, 1.035)
    for (const y of [5.73, 6.291]) k.tube(iron, x, y, 0, 0.176, 0.082)
    for (const s of q.single ? [1] : sides) {
      k.box('24/1/2', x, 6.486, s * L, 1.244, 1.81, 0.836)
      for (const y of [5.736, 6.61, 7.29]) {
        k.box(iron, x, y, s * L, 1.342, 0.107, 0.92)
        for (let i = -3; i <= 3; i++)
          k.tube(ribs, x + i * 0.176, y, s * (L + 0.47), 0.022, 0.031, 1, 6, 0, half)
      }
      const W = q.n === 6 ? 3.496 : 4.48
      const X = (x * W) / 10
      k.box('24', X, 7.938, s * L, W, 0.898, 1.062, 0, 0, x * 0.034)
    }
  }
  k.box('24/4/1', 0, 8.078, 0, 10.94, 1.232, 2 * L + 1.32)
  for (const s of sides) {
    const Z = s * (L + (q.single ? 0.848 : 1.451))
    for (const [j, r] of [0.183, 0.081, 0.053].entries()) {
      const z = Z + s * j * 0.281,
        y = 4.29 - j * 0.316
      k.rod(j === 1 ? copper : ribs, [-q.width, y, z], [q.width, y, z], r, 20)
      for (let i = -6; i <= 6; i++) {
        k.tube(iron, i * 2.019, y, z, r + 0.048, 0.109, 1, 16, 0, 0, half)
        k.tube(brass, i * 2.019, y, z, r + 0.05, 0.017, 1, 16, 0, 0, half)
        if (!j) k.rod(iron, [i * 2.019, y, z], [i * 2.019, H, z], 0.027)
      }
    }
    for (let j = -3; j <= 3; j++) {
      const x = j * 3.43,
        y = q.single ? 3.023 : 3.206,
        z = Z + s * 0.469
      k.rod(iron, [x, y + 0.182, z], [x, H, z], 0.022)
      lantern(k, x, y, z, j % 2 === 0)
      lit(root, x, y - 0.204, z, 14, 7.61, j % 2 === 0 ? 0xffc58a : 0xe3dfd6)
    }
    const width = q.width
    k.box('15/6/4', s * (width + 0.081), H / 2, (q.fore + q.aft) / 2, 0.162, H, q.fore - q.aft + 0.25)
    for (let z = q.aft + 0.31; z < q.fore; z += 1.189) {
      k.box(iron, s * (width - 0.083), H / 2, z, 0.176, H, 0.085)
      k.box(ribs, s * (width - 0.174), H / 2, z, 0.044, H, 0.19)
    }
    for (const h of [1.93, 2.16, 2.307, 5.4, 7.961]) {
      const x = s * (width - 0.231)
      k.rod(h === 2.16 ? copper : iron, [x, h, q.aft], [x, h, q.fore], 0.056, 12)
      for (let z = q.aft + 0.79; z < q.fore; z += 1.91) k.tube(brass, x, h, z, 0.082, 0.055, 1, 12, 0, half)
    }
    for (const y of [2.67, 5.313, 7.265]) lit(root, s * (q.bank + 0.789), y, 0, 7.77, 6.6, 0xe6dfd3)
  }
  const auxiliary = [1, 2, 4].includes(q.n),
    emergency = [2, 3, 5].includes(q.n)
  for (const [i, z] of [0, ...(auxiliary ? [0.58] : []), ...(emergency ? [-0.58] : [])].entries()) {
    k.rod(!i ? ribs : copper, [-q.width, 6.617, z], [q.width, 6.617, z], i ? 0.124 : 0.223, 28)
    for (let x = -12; x <= 12; x += 2) k.tube(iron, x, 6.617, z, i ? 0.163 : 0.29, 0.097, 1, 16, 0, 0, half)
  }
}
export function stokeholdRoom(k: Craft, f: Floor, root: T.Group, ticks: Tick[], q: Section) {
  const { width: w, aft, end, fore, bank, single } = q
  f.region = [-w + 0.199, w - 0.199, aft, end]
  f.spawn = {
    x: 0,
    z: fore - (single ? 0.704 : 0.939),
    yaw: q.n === 6 ? -0.811 : q.single ? 0.055 : -0.157,
    pitch: q.n === 6 ? 0.139 : -0.103,
  }
  const L = q.barrel
  // The saddles are narrower than the widest part of each drum.
  // Visitors can duck through every bay between adjoining saddles.
  for (const [i, x] of q.centres.entries()) {
    const left = i === 0 ? -bank : x - 2.076
    const right = i === q.centres.length - 1 ? bank : x + 2.076
    f.add((left + right) / 2, single ? 0.3125 : 0, right - left, 2 * L + (single ? 0.965 : 1.59))
  }
  plates(k, q)
  k.box('15/8/5', 0, H + 0.047, (fore + aft) / 2, w * 2, 0.094, fore - aft)
  for (const s of sides) wall(k, f, q, s)
  crowns(k, root, q)
  stokeAtmosphere(root, ticks, q)
  catwalks(k, f, w, (fore - aft) / 2, false, bank, (fore + aft) / 2)
  // The five single-ended boilers of room 1 were never lit on this voyage.
  root.userData.cold = single
  q.centres.forEach((x, i) => scotch(k, root, ticks, x, single, i))
  const worker = company(root, ticks, undefined, f)
  if (!single) {
    worker(q.n === 6 ? 4.74 : q.n % 2 ? 8.45 : 4.25, 5.21, 'worker', 2.45, 0, 0, 'shovel')
    worker(q.n === 6 ? -7.318 : q.n % 2 ? -4.25 : -8.72, -5.26, 'worker', 0.41, 0, 0, 'shovel')
  }
  for (const side of sides) {
    const t = throat(side < 0 ? q.n : q.n + 1)
    const z = side < 0 ? aft + 0.42 : fore - 0.426
    lit(root, t.x, 2.35, z, 4, 4, 0xffb759)
    if (side > 0) lit(root, t.x, 1.492, (fore + end) / 2, 1.69, 3.2, 0xffc785)
  }
}
