import * as T from 'three'
import { Craft, pi, rng } from './craft.ts'
import { props } from './clutterProps.ts'
import type { Room } from './manifest.ts'

// Small things for the cabins. No two are furnished alike, so the free places
// are found on the spot: all triangles are drawn into a height map from above.
const cell = 0.04
type Area = { x0: number; z0: number; x1: number; z1: number }
const p = new T.Vector3()
function relief(k: Craft, { x0, z0, x1, z1 }: Area) {
  const W = Math.ceil((x1 - x0) / cell),
    H = Math.ceil((z1 - z0) / cell),
    top = new Float32Array(W * H)
  let at = new Float32Array(3000)
  for (const { geometry: g, transforms } of k.bins.values()) {
    const pos = g.attributes.position,
      index = g.index,
      n = index?.count ?? pos.count
    if (!g.boundingBox) g.computeBoundingBox()
    if (at.length < pos.count * 3) at = new Float32Array(pos.count * 3)
    for (const m of transforms) {
      const box = new T.Box3().copy(g.boundingBox!).applyMatrix4(m)
      if (
        box.max.y < 0.04 ||
        box.min.y > 1.9 ||
        box.max.x < x0 ||
        box.min.x > x1 ||
        box.max.z < z0 ||
        box.min.z > z1
      )
        continue
      for (let i = 0; i < pos.count; i++)
        p.fromBufferAttribute(pos, i)
          .applyMatrix4(m)
          .toArray(at, i * 3)
      for (let i = 0; i < n; i += 3) {
        const a = 3 * (index ? index.getX(i) : i),
          b = 3 * (index ? index.getX(i + 1) : i + 1),
          c = 3 * (index ? index.getX(i + 2) : i + 2),
          y = Math.max(at[a + 1], at[b + 1], at[c + 1])
        if (y < 0.04 || y > 1.9) continue
        const ax = (at[a] - x0) / cell,
          az = (at[a + 2] - z0) / cell,
          bx = (at[b] - x0) / cell,
          bz = (at[b + 2] - z0) / cell,
          cx = (at[c] - x0) / cell,
          cz = (at[c + 2] - z0) / cell
        const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
        const u1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx))),
          v1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz)))
        for (let v = Math.max(0, Math.floor(Math.min(az, bz, cz))); v <= v1; v++)
          for (let u = Math.max(0, Math.floor(Math.min(ax, bx, cx))); u <= u1; u++) {
            let h = y
            if (Math.abs(area) > 1.5) {
              const s = ((bx - u - 0.5) * (cz - v - 0.5) - (cx - u - 0.5) * (bz - v - 0.5)) / area,
                t = ((cx - u - 0.5) * (az - v - 0.5) - (ax - u - 0.5) * (cz - v - 0.5)) / area
              if (s < 0 || t < 0 || s + t > 1) continue
              h = s * at[a + 1] + t * at[b + 1] + (1 - s - t) * at[c + 1]
            }
            const o = v * W + u
            if (h > top[o]) top[o] = h
          }
      }
    }
  }
  return { W, H, top }
}

type Habit = { table: string; bed: string; floor: string; count: [number, number, number] }
const wealthy: Habit = {
    table:
      'gloves letter postcards book spectacles tea bag fan news handkerchief binoculars pipe whisky wine fruit',
    bed: 'hatBlue hatRose shawl coat bookOpen news bag bowler towel gloves scarf',
    floor: 'slippers shoes hatbox suitcase loosePage valise boots luggage',
    count: [5, 4, 4],
  },
  modest: Habit = {
    table: 'letter book spectacles mug news handkerchief pipe postcards gloves',
    bed: 'shawl coat cap news bookOpen towel boater knitting scarf',
    floor: 'shoes suitcase valise slippers boots bag',
    count: [4, 3, 3],
  },
  plain: Habit = {
    table: 'mug letter pipe cards handkerchief news',
    bed: 'cap shawl coat bear news knitting towel scarf',
    floor: 'boots suitcase bear toyBall blocks shoes valise luggage bag',
    count: [3, 4, 4],
  },
  work: Habit = {
    table: 'mug letter news pipe rag crumbs glovesDark spectacles',
    bed: 'coat cap towel news',
    floor: 'boots shoes bucket',
    count: [3, 2, 2],
  }
const habits: Record<string, Habit> = {
  class1: wealthy,
  suite: wealthy,
  officers: modest,
  class2: modest,
  class3: plain,
  crew: work,
}
const small = new Set(
  'tea wine whisky mug handkerchief crumbs spectacles book pipe binoculars letters'.split(' '),
)

export function strew(c: Room, k: Craft, area?: Area) {
  const habit = habits[c.kind ?? ''] ?? (c.kind?.startsWith('duty-') ? work : undefined)
  if (!habit) return
  lay(
    k,
    habit,
    c.number * 97 + c.deck * 1009 + Math.round(c.x * 13),
    area ?? { x0: -c.w / 2, x1: c.w / 2, z0: -(c.depth ?? 4.4), z1: 0 },
  )
}
export function strewSuite(k: Craft, area: Area, seed: number) {
  lay(k, { ...wealthy, count: [75, 40, 16] }, seed, area, true)
}
// Whoever waits for the lift leaves something behind.
const waiting: Habit = {
  table: 'letter postcards tea spectacles news handkerchief',
  bed: 'news gloves hatBlue book shawl cane fan bowler bag parasol',
  floor: 'suitcase valise umbrella hatbox luggage toyBall',
  count: [3, 3, 3],
}
export function strewLobby(k: Craft, seed: number) {
  lay(k, waiting, seed, { x0: -1.5, x1: 1.5, z0: -0.45, z1: 0.62 })
}
function lay(k: Craft, habit: Habit, seed: number, area: Area, wide = false) {
  const { W, H, top } = relief(k, area),
    random = rng(seed)
  random()
  const laid: { x: number; z: number; r: number }[] = [],
    used = new Set<string>()
  const add = new Craft()
  const kinds: [string, number, number, number, number][] = [
    [habit.table, habit.count[0], 0.635, 1.25, 0.007],
    [habit.bed, habit.count[1], 0.36, 0.66, 0.055],
    [habit.floor, habit.count[2], 0, 0.001, 0.001],
  ]
  for (const [names, count, low, high, lie] of kinds) {
    let left = count - Math.floor(random() * 2)
    const list = names.split(' ')
    for (let tries = 0; tries < (wide ? 9000 : 900) && left > 0; tries++) {
      const u = Math.floor(random() * W),
        v = Math.floor(random() * H),
        y = top[v * W + u]
      if (y < low || y > high) continue
      const x = area.x0 + (u + 0.5) * cell,
        z = area.z0 + (v + 0.5) * cell
      const fits = (r: number) => {
        const n = Math.ceil(r / cell)
        for (let a = -n; a <= n; a++)
          for (let b = -n; b <= n; b++) {
            if (a * a + b * b > n * n) continue
            const s = u + a,
              t = v + b
            if (s < 0 || t < 0 || s >= W || t >= H || Math.abs(top[t * W + s] - y) > lie) return false
          }
        return true
      }
      const r = fits(0.18) ? 0.18 : high > 1 && fits(0.09) ? 0.09 : 0
      if (!r || laid.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r)) continue
      if (!high || high < 0.01) {
        // On the floor only beside something that stands there, never in the
        // way from the door.
        if (!wide && Math.abs(x) < 0.5 && z > -2) continue
        let beside = false
        for (let a = 0; a < 6.28 && !beside; a += 0.4) {
          const s = Math.floor(u + (Math.sin(a) * 0.36) / cell),
            t = Math.floor(v + (Math.cos(a) * 0.36) / cell)
          beside = s < 0 || t < 0 || s >= W || t >= H || top[t * W + s] > 0.3
        }
        if (!beside) continue
      }
      const open = list.filter((n) => (wide || !used.has(n)) && (r > 0.1 || small.has(n)))
      const name = open[Math.floor(random() * open.length)]
      if (!name) continue
      used.add(name)
      laid.push({ x, z, r })
      add.merge(props[name](), x, y, z, random() * 2 * pi)
      left--
    }
  }
  k.merge(add)
}

// Outside the cabin doors: shoes put out for cleaning, a breakfast tray, the
// morning's paper. `z` is the wall, `out` points into the corridor.
export function beforeDoor(k: Craft, c: Room, z: number) {
  const seed = rng(c.number * 577 + c.deck * 8191 + Math.round(c.x * 7) + (c.z > 0 ? 3 : 0))
  seed()
  const rich = c.kind === 'class1' || c.kind === 'suite',
    chance = seed()
  const simple = !rich && c.kind !== 'class2'
  if (c.w < 1.75) return
  // Below, people keep their boots inside. Ship's things stand about instead.
  const working = [
    'bucket',
    'fireBuckets',
    'boots',
    'bundle',
    'crate',
    'suitcase',
    'broomLeft',
    'towels',
    'cap',
    '',
  ]
  const name = simple
    ? chance < 0.42
      ? working[Math.floor((chance / 0.42) * working.length)]
      : ''
    : chance < 0.2
      ? 'shoes'
      : chance < 0.34
        ? 'boots'
        : chance < 0.46
          ? 'news'
          : rich && chance < 0.55
            ? 'tray'
            : chance < 0.6
              ? 'letters'
              : chance < 0.64
                ? 'suitcase'
                : chance < 0.7
                  ? 'towels'
                  : chance < 0.73
                    ? 'hatbox'
                    : ''
  if (!name) return
  const s = seed() < 0.5 ? -1 : 1,
    off = name === 'tray' ? 0.3 : 0.21
  k.merge(
    props[name](),
    c.x + s * (name === 'news' || name === 'letters' ? 0.3 : 0.74),
    0.013,
    z - c.dir * off,
    (c.dir > 0 ? 0 : pi) + (seed() - 0.5) * 0.5,
  )
}
