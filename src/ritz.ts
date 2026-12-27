import { flooring } from './floors.ts'
import * as T from 'three'
import { panels, plasterCeiling } from './ceilings.ts'
import { Craft, half, pi, sides, lit, brass, cream, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { ritzGalley } from './ritzGalley.ts'
import { gilt, trellis, posy, ritzTables } from './ritzTable.ts'
import { bronze, electrolier, portWindows, overdoor, sharedWall, suiteWall, trim } from './ritzWall.ts'
import { lobbyDoor, lobbyDepth, portBay } from './mealDoors.ts'

function buffet(k: Craft, f: Floor, L: number) {
  const b = new Craft()
  b.box('1', 0, 0.449, 0, 3.69, 0.889, 0.525)
  b.box('2', 0, 0.863, 0, 3.81, 0.078, 0.587)
  b.box(0xecd3c1, 0, 0.937, 0, 3.922, 0.087, 0.65)
  for (const u of [-0.989, 0, 0.989]) {
    for (const s of sides) {
      const x = u + 0.228 * s
      b.box('2', x, 0.438, -0.281, 0.411, 0.698, 0.042)
      trim(b, x, 0.438, -0.311, 0.354, 0.608)
      b.ball(gilt, x - 0.129 * s, 0.467, -0.346, 0.021)
    }
    if (!u) posy(b, 0, 0.98, 0)
    else {
      b.tube(gilt, u, 0.992, 0, 0.162, 0.019)
      b.tube(0xc9b5a2, u, 1.068, 0, 0.052, 0.133, 0.6)
      b.tube(gilt, u, 1.144, 0, 0.066, 0.081, 3.34)
      for (let j = 0; j < 15; j++)
        b.ball(
          j % 3 ? 0x9c3532 : 0xf4a647,
          u + (0.145 * Math.sin(j * 2.4) * j) / 14,
          1.314 - j * 0.007,
          (0.145 * Math.cos(j * 2.4) * j) / 14,
          0.048,
        )
      for (let j = 0; j < 9; j++)
        b.tube(cream, u + Math.sign(u) * 0.396, 0.992 + j * 0.012, 0, 0.102, 0.011, 1.085)
    }
  }
  k.merge(b, 3.33, 0, L - 0.393)
  f.add(3.33, L - 0.357, 4, 0.71)
}
function vestibule(k: Craft, f: Floor, root: T.Group, ticks: Tick[], W: number, L: number, H: number) {
  const hall = 14.18
  k.box(flooring('passage', W * 2, lobbyDepth), 0, -0.061, L + lobbyDepth * 0.5, W * 2, 0.122, lobbyDepth)
  // A large rug on the linoleum. Its colour is not recorded.
  k.box(trellis(true), 0, 0.004, L + lobbyDepth * 0.5, W * 1.3, 0.008, lobbyDepth * 0.62)
  k.box(panels(W * 2, lobbyDepth), 0, H + 0.061, L + lobbyDepth * 0.5, W * 2, 0.122, lobbyDepth)
  for (const s of sides) {
    const a = new Craft()
    suiteWall(a, -lobbyDepth / 2, lobbyDepth / 2, H, true, 5)
    k.merge(a, s * W, 0, L + lobbyDepth * 0.5, -s * half)
    for (const z of [L, hall]) {
      const end = s > 0 ? W : -1.15,
        start = s > 0 ? 1.15 : -W
      const surface = new Craft()
      suiteWall(surface, start, end, H, true)
      k.merge(surface, 0, 0, z)
      if (z === hall) {
        const back = new Craft()
        suiteWall(back, start, end, H, true)
        k.merge(back, 0, 0, z, pi)
      }
      k.box('0', s * 1.153, 1.152, z, 0.12, 2.309, 0.292)
      k.box(gilt, s * 1.113, 1.152, z, 0.026, 2.305, 0.321)
      f.add((start + end) * 0.5, z, end - start, 0.263)
    }
    const bench = new Craft()
    for (const a of sides) {
      bench.box('2', 0, 0.27, a * 1.548, 0.624, 0.462, 0.077)
      bench.tube(brass, -0.252, 0.371, a * 1.546, 0.036, 0.653)
      bench.ball(gilt, -0.252, 0.71, a * 1.546, 0.05)
      bench.box(0x912432, 0, 0.606, a * 1.545, 0.615, 0.195, 0.144)
    }
    bench.box('1', 0, 0.329, 0, 0.696, 0.118, 3.11)
    for (let i = -2; i <= 2; i++) bench.box(0x9c2231, 0, 0.421, i * 0.607, 0.691, 0.16, 0.593)
    for (let i = -8; i <= 8; i++) {
      bench.ball(0xa72d3b, 0.273, 0.719, i * 0.177, 0.139, 0.369, 0.117)
      for (const h of [0.619, 0.837]) bench.ball(gilt, 0.142, h, 0.177 * i, 0.013)
    }
    bench.shade(0, 0, 1.414, 4.688)
    const x = s * (W - 0.671)
    k.merge(bench, x, 0, 17.03, s > 0 ? 0 : pi)
    f.add(x, 17.03, 0.86, 3.24)
    const u = s * (W - 2.009)
    k.tube('1', u, 0.303, 17.03, 0.158, 0.556, 0.47)
    k.tube(gilt, u, 0.59, 17.03, 0.448, 0.032)
    k.tube('2', u, 0.62, 17.03, 0.435, 0.044)
    posy(k, u, 0.642, 17.03)
    f.add(u, 17.03, 0.92, 0.92)
    electrolier(k, s * 2.86, 17.13, H)
    const back = new Craft()
    suiteWall(back, s > 0 ? 0.665 : -W, s > 0 ? W : -0.665, H, true)
    k.merge(back, 0, 0, lobbyDoor, pi)
    k.box('1', s * 0.328, 1.085, lobbyDoor - 0.012, 0.654, 2.183, 0.058)
    for (const h of [0.554, 1.543]) trim(k, s * 0.322, h, lobbyDoor - 0.059, 0.492, 0.849)
    k.ball(brass, s * 0.092, 1.001, lobbyDoor - 0.105, 0.042)
  }
  for (const z of [L, hall, lobbyDoor]) {
    k.box('3', 0, H / 2 + 1.094, z, 2.37, H - 2.188, 0.133)
    k.box('1', 0, 2.245, z, 2.518, 0.154, 0.284)
    k.box(gilt, 0, 2.232, z, 2.534, 0.024, 0.309)
  }
  ritzGalley(k, f, root, ticks)
  lit(root, 0, 2.45, 17.01, 8, 8, 0xffddad)
  lit(root, 0, 2.272, 11.66, 4.8, 6)
  electrolier(k, 0, 11.66, H)
}

export function ritz(
  k: Craft,
  f: Floor,
  root: T.Group,
  ticks: Tick[],
  p: Place,
  mode: 'scene' | 'plan' = 'scene',
) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height,
    X = W + portBay
  f.region = [-W + 0.135, X - 0.265, -L + 0.142, lobbyDoor - 0.081]
  f.add((X + W) / 2, L + lobbyDepth / 2, X - W, lobbyDepth)
  f.spawn = { x: 0.07, z: L - 2.7, yaw: -0.211, pitch: -0.113 }
  k.box(trellis(true), portBay * 0.5, -0.064, 0, W + X, 0.128, 2 * L)
  if (mode === 'scene') {
    const roses = [-4.251, 2.641, 7.799].flatMap((x) =>
      [-4.025, 4.025].map((z): [number, number] => [x - portBay / 2, z]),
    )
    k.box(
      plasterCeiling('strapwork', W + X, 2 * L, 2.3, { at: roses, drop: 0.62, base: 0.66, power: 1.1 }),
      portBay * 0.5,
      H + 0.059,
      0,
      W + X,
      0.118,
      2 * L,
    )
  }
  sharedWall(k, root, W, L, H)
  portWindows(k, X, L, H)
  const front = new Craft()
  suiteWall(front, -X, -1.15, H, false, 4)
  suiteWall(front, 1.15, W, H)
  overdoor(front, 2.32, 2.3, H)
  k.merge(front, 0, 0, L, pi)
  const rear = new Craft()
  suiteWall(rear, -W, X, H, false, 4)
  k.merge(rear, 0, 0, -L)
  for (let j = 0; j < 7; j++) {
    const z = -L + ((j + 0.5) * 2 * L) / 7
    k.box(cream, portBay / 2, H - 0.043, z, W + X, 0.08, 0.108)
    for (const s of sides) k.box(gilt, portBay / 2, H - 0.085, z + s * 0.036, W + X, 0.013, 0.012)
  }
  for (const x of [-4.251, 2.641, 7.799]) {
    for (const z of [-5.318, -2.643, 2.643, 5.318]) {
      bronze(k, x, z, H)
      f.add(x, z, 0.296, 0.296)
    }
    for (const z of [-4.025, 4.025]) {
      electrolier(k, x, z, H)
      lit(root, x, H - 0.687, z, 6.9, 8.54, 0xffd8aa)
    }
    // The girder stops at each ceiling rose instead of cutting through it.
    for (const [z, length] of [
      [0, 2 * (4.025 - 0.54)],
      ...sides.map((s) => [(s * (L + 4.025 + 0.54)) / 2, L - 4.025 - 0.54]),
    ])
      k.box(cream, x, H - 0.045, z, 0.121, 0.093, length)
  }
  buffet(k, f, L)
  ritzTables(k, f, root, ticks)
  vestibule(k, f, root, ticks, W, L, H)
  const person = company(root, ticks, undefined, f, 'dinner')
  person(4.986, 0.36, 'steward', 0, 5.74)
  person(0.497, 16.414, 'steward', pi, 1.84)
  person(-2.585, 16.105, 'lady', -0.417)
  person(-2.196, 15.119, 'guest', 2.675)
  person(7.735, -0.03, 'lady', -half)
}
