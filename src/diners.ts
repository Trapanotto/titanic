import * as T from 'three'
import { clamp, group, pi, rng, type Tick } from './craft.ts'
import { onPhone } from './assets.ts'
import { statue } from './figure.ts'
import type { Seat } from './walk.ts'

export type Sitting = {
  // How many, and how far from the start they may sit.
  count: number
  within: number
  // People keep together. Length of the stretch of table that a party shares.
  party: number
  // Homespun and washed-out colours only.
  plain?: boolean
  // The smoking room is for gentlemen.
  men?: boolean
  // Seats further out than this from the middle stay free, for whoever wants to
  // sit down and write.
  desks?: number
}
// Up to this many metres the guests at table are drawn in full detail.
const closeUp = { reach: 6 }
export const seatDetail = (high: boolean) => (closeUp.reach = onPhone() ? 2.4 : high ? 6 : 3)
// Dyes over the few cuts and cloths there are, so that nobody meets a double.
const dyes = [
  [
    [1, 1, 1],
    [1.3, 1.02, 0.8],
    [1.45, 0.8, 0.56],
    [0.72, 0.74, 0.8],
    [1.2, 1.2, 1.24],
  ],
  [
    [1, 1, 1],
    [0.62, 0.36, 0.38],
    [0.6, 0.66, 0.86],
    [1.3, 1.1, 0.84],
    [0.4, 0.41, 0.44],
    [1.5, 1.42, 1.32],
    [0.78, 0.86, 0.74],
  ],
]
const homespun = [
  dyes[0],
  [
    [0.86, 0.74, 0.62],
    [0.62, 0.5, 0.42],
    [0.55, 0.56, 0.6],
    [0.8, 0.74, 0.62],
    [0.46, 0.42, 0.44],
    [0.72, 0.84, 0.72],
  ],
]
// Dresses and seats one of them.
type Settle = (g: T.Group, id: number, identity: number, distant: boolean) => void

// The rest of the company at table. A few people, each in one pose and in two
// levels of detail, are drawn once for every place they take. However many
// there are, they cost the same few draws. They sway and lean to each other as
// a whole; those who look up and talk are the individual guests in seated.ts.
export function diners(
  root: T.Object3D,
  seats: Seat[],
  ticks: Tick[],
  from: { x: number; z: number },
  { count, within, party, plain, men, desks = 1e3 }: Sitting,
  settle: Settle,
  eye: T.Vector3,
  who: Record<'guest' | 'lady', readonly number[]>,
  // Those who sit there already, in their own clothes.
  known: { seat: Seat; identity: number }[],
) {
  const random = rng(415)
  const tables = new Map<string, number>()
  const chosen = seats
    .map((seat) => ({ seat, d: Math.hypot(seat.x - from.x, seat.z - from.z) }))
    .filter(({ seat, d }) => {
      const key = Math.round(seat.x / party) + ':' + Math.round(seat.z / 2.6)
      if (!tables.has(key)) tables.set(key, random())
      return (
        !seat.taken &&
        Math.abs(seat.x) < desks &&
        d > 3.2 &&
        d < within &&
        tables.get(key)! < 0.62 &&
        random() < 0.74
      )
    })
    .sort((a, b) => a.d - b.d)
    // A phone shows a smaller company, the nearest first.
    .slice(0, onPhone() ? Math.ceil(Math.min(count, 44) * 0.6) : count)
  if (!chosen.length) return
  // A handful of people, each busy with something else. See the poses in seated.ts.
  const variety = onPhone() ? (count < 20 ? 2 : 3) : count > 30 ? 10 : count > 20 ? 8 : 6
  const looks = Array.from({ length: variety }, (_, i) => {
    const list = who[i % 2 && !men ? 'lady' : 'guest'],
      // Those with a seat of their own come first in the list. Begin after them.
      from = known.filter(({ identity }) => list.includes(identity)).length
    return list[(from + (men ? i : i >> 1)) % list.length]
  })
  const colours = plain ? homespun : dyes
  type Person = { seat: Seat; look: number; dye: number[]; phase: number; size: number }
  const people: Person[] = []
  const around = known.map((one) => ({
    ...one,
    look: -1,
    lady: who.lady.includes(one.identity),
    distance: 0,
    dye: colours[who.lady.includes(one.identity) ? 1 : 0][0],
  }))
  for (const { seat } of chosen) {
    seat.taken = true
    // All candidate outfits for this seat have the same neighbours.
    for (const other of around)
      other.distance = 1 + Math.hypot(other.seat.x - seat.x, other.seat.z - seat.z) ** 2
    // Whoever is least like the neighbours.
    let best = Infinity,
      look = 0,
      dye = colours[0][0]
    for (let id = 0; id < looks.length; id++)
      for (const tone of colours[id % 2]) {
        let likeness = random() * 0.12
        for (const other of around) {
          const d = other.distance
          // The same coat counts most, then its colour, the face and the pose.
          if (other.identity === looks[id]) likeness += (other.dye === tone ? 9 : 1.1) / d
          else if (other.dye === tone) likeness += 0.7 / d
          if (other.look === id) likeness += 1.2 / d
          if (other.lady === !!(id % 2)) likeness += 0.35 / d
        }
        if (likeness < best) [best, look, dye] = [likeness, id, tone]
      }
    const identity = looks[look]
    around.push({ seat, identity, look, dye, lady: who.lady.includes(identity), distance: 0 })
    people.push({ seat, look, dye, phase: random() * 40, size: 0.97 + random() * 0.05 })
  }
  const company = group(root)
  const sets = looks.map((identity, id) => {
    const own = people.filter(({ look }) => look === id)
    const [near, far] = [false, true].map((distant) => {
      const model = new T.Group()
      settle(model, id, identity, distant)
      const matrix = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, own.length) * 16), 16)
      // Moves all the time, so leave it out of what is joined or thinned.
      matrix.setUsage(T.DynamicDrawUsage)
      const color = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, own.length) * 3), 3)
      color.setUsage(T.DynamicDrawUsage)
      const meshes = statue(model).map(({ geometry, material, cloth }) => {
        const mesh = new T.InstancedMesh(geometry, material, 0)
        mesh.instanceMatrix = matrix
        if (cloth) mesh.instanceColor = color
        mesh.frustumCulled = false
        mesh.receiveShadow = true
        mesh.userData.unique = true
        mesh.count = 0
        mesh.visible = false
        company.add(mesh)
        return mesh
      })
      // A person sways each frame, but the dye at a given instance slot
      // changes only when the near and distant groups are rearranged.
      const tones: number[][] = []
      return { matrix, color, meshes, tones, recolour: false }
    })
    return { own, near, far }
  })
  const place = new T.Matrix4(),
    turn = new T.Quaternion(),
    angles = new T.Euler(0, 0, 0, 'YXZ'),
    at = new T.Vector3(),
    size = new T.Vector3()
  const small = onPhone()
  let odd = 0
  ticks.push((t) => {
    if (small && ++odd % 2) return
    const limit = closeUp.reach
    for (const { own, near, far } of sets) {
      let n = 0,
        f = 0
      for (const { seat, phase, size: s, dye } of own) {
        const close = Math.hypot(seat.x - eye.x, seat.z - eye.z) < limit
        const beat = t * 0.6 + phase
        angles.set(
          0.018 * Math.sin(beat * 0.7) + 0.012,
          seat.yaw + pi + 0.09 * Math.sin(beat * 0.31) + 0.05 * clamp(Math.sin(beat * 0.17) * 3, -1),
          0.012 * Math.sin(beat * 0.53),
        )
        place.compose(at.set(seat.x, 0, seat.z), turn.setFromEuler(angles), size.set(s, s, s))
        const set = close ? near : far,
          slot = close ? n++ : f++
        place.toArray(set.matrix.array, 16 * slot)
        if (set.tones[slot] !== dye) {
          set.tones[slot] = dye
          set.color.array.set(dye, 3 * slot)
          set.recolour = true
        }
      }
      for (const [set, c] of [
        [near, n],
        [far, f],
      ] as const) {
        if (c) set.matrix.needsUpdate = true
        if (set.recolour) {
          set.color.needsUpdate = true
          set.recolour = false
        }
        for (const mesh of set.meshes) {
          mesh.count = c
          mesh.visible = c > 0
        }
      }
    }
  })
}
