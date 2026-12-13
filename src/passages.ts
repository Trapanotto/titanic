import * as T from 'three'
import { aftC, foreC, cPlan } from './cSuitePlan.ts'
import { cDoors, cCorridor, cInterior } from './cSuite.ts'
import { cObscured, obscured, onHall, suitePlan, turnAft, turnFore } from './parlours.ts'
import { suiteMotion } from './sashes.ts'
import { suiteCorridor, suiteInterior } from './suite.ts'
import { Floor } from './walk.ts'
import { sideFloor, sidePassage } from './sidePassages.ts'
import { Craft, half, brass, light, group, release, sides, pi, cream, dark, clamp } from './craft.ts'
import { code, layouts, trunks, halfLength, depthScale, roomDepth, type Room } from './manifest.ts'
import { decks, levels } from './catalog.ts'
import { lightSource, partition, sashPanel } from './insidePane.ts'
import { aperture } from './lightOpenings.ts'
import { indexLights, lightPassage } from './passageLight.ts'
import { cabinLight } from './cabinLight.ts'
import { captainDoors, captainLink, linkFloor, linkWall } from './captainDoors.ts'
import { gateLeaf } from './gateLeaf.ts'
import { frame, handle, rose } from './joinery.ts'
import { bunk } from './pullman.ts'
import { fittings as furnitureOptions } from './lodging.ts'
import { fit, roomSide, roomLining } from './fitout.ts'
import { enamel } from './yard.ts'

const stairSide = (upper: number) => (upper % 2 ? -1 : 1)
const wall = 0.096
const flight = (d: number, z: number) => (Math.sign(z) === stairSide(d) ? d : d - 1)
const run = 2.44
export function above(x: number, z: number, d: number) {
  for (const mid of trunks)
    if (Math.abs(z) < 2.62 && Math.abs(x - mid) < run) {
      const up = flight(d, z)
      if (up >= 0 && up < 9)
        return levels[up + 1] + (levels[up] - levels[up + 1]) * clamp(0.5 + (x - mid) / (run * 2))
    }
  return levels[d]
}
export function crossing(x: number, z: number, d: number) {
  for (const mid of trunks)
    if (Math.abs(z) < 2.62 && Math.abs(x - mid) < run) {
      const up = flight(d, z)
      if (up >= 0 && up < 9) return x > mid ? up : up + 1
    }
  return d
}
function stair(k: Craft, d: number, x: number) {
  const H = levels[d] - levels[d + 1],
    z = stairSide(d) * 1.31
  const deck = d >= 6 ? '24' : '0'
  const count = Math.ceil(H / 0.169)
  for (let i = 0; i < count; i++) {
    const u = x - run + (2 * run * (i + 0.5)) / count,
      y = ((i + 1) * H) / count - H
    k.box(deck, u, y - 0.092, z, (2 * run) / count + 0.005, 0.184, 2.55)
    k.box(brass, u - run / count, y, z, 0.042, 0.017, 2.546)
  }
  for (const s of sides) {
    const b = z + 1.262 * s
    for (const h of [0.08, 0.58, 0.988])
      k.rod(h > 0.8 ? '20' : brass, [x - run, h - H, b], [x + run, h, b], h > 0.8 ? 0.054 : 0.023)
    for (let j = 0; j <= 14; j++) {
      const u = x - run + (2 * run * j) / 14,
        y = (H * j) / 14 - H
      k.tube(dark, u, y + 0.477, b, 0.022, 0.971)
      if (d < 6) k.ring(brass, u, y + 0.48, b, 0.128, 0.014)
      if (j % 14 === 0) k.ball(brass, u, y + 0.984, b, 0.076)
    }
  }
}
function floorPlan(d: number) {
  const end = halfLength[d]
  const f = new Floor(2 * end, d === 2 || d === 3 ? 28.04 : 23.48)
  f.spawn = { x: 33.57, z: -6, yaw: half, pitch: 0 }
  f.height = (x, z) => above(x, z, d)
  for (const mid of trunks) {
    for (const z of [-2.62, 0, 2.62]) f.add(mid, z, 4.91, 0.09)
    for (const s of sides) {
      const z = s * 1.31,
        up = flight(d, z)
      if (up < 0 || up > 8) continue
      f.add(mid + (up === d ? -1 : 1) * run, z, 0.04, 2.57)
    }
  }
  if (d === 2) for (const side of sides) suitePlan(f, side)
  if (d === 3) for (const side of sides) cPlan(f, side)
  for (const c of layouts[d]) {
    if (!onHall(c)) continue
    const { x, z, w } = c
    if (sideFloor(c, f)) continue
    if (c.kind && c.kind !== 'gate') {
      for (const s of sides) f.add(x + (s * (w + 1.12)) / 4, z, (w - 1.12) / 2, 0.185)
      if (c.area) continue
      for (const side of sides)
        if (!linkFloor(c, f, side)) f.add(x + (side * w) / 2, z + c.dir * 2.32, 0.104, 4.65)
      const voidDepth = roomDepth - (c.depth ?? roomDepth)
      f.add(x, z + c.dir * (roomDepth - voidDepth / 2), w, 0.118 + voidDepth)
    } else {
      // A blank panel has no floor behind it. Public doors lead to a
      // separate room, reached only through the threshold in Floor.clear.
      f.add(x, z + 2.31 * c.dir, w, 4.817)
    }
  }
  for (const mid of trunks) for (const side of sides) f.add(mid + side * 5, 0, 0.104, 9.6)
  // The centre seam is enclosed by the backs of the inboard cabins. The
  // transverse landings cut right through it. B and C extend outboard only
  // along the two pairs of apartments.
  let from = -end
  for (const mid of [...trunks, end + 5]) {
    f.add((from + mid - 5) / 2, 0, mid - 5 - from, 0.46)
    from = mid + 5
  }
  if (d === 2) f.add((turnAft + turnFore) / 2, 0, turnFore - turnAft, 2.92)
  if (d === 2 || d === 3)
    for (const s of sides) {
      const left = aftC,
        right = d === 2 ? turnFore : foreC
      f.add((-end + left) / 2, s * 12.897, left + end, 2.316)
      f.add((end + right) / 2, s * 12.897, end - right, 2.316)
      if (d === 2) f.add((turnAft + left) / 2, s * 9.47, left - turnAft, 4.54)
    }
  return f
}
export { floorPlan }
function signs(root: T.Group, cells: Room[]) {
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 2048
  const a = sheet.getContext('2d')!
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  const pos: number[] = [],
    uv: number[] = [],
    ind: number[] = []
  cells
    .filter((c) => c.kind && onHall(c))
    .forEach((c, i) => {
      const u = (i % 8) * 256,
        v = Math.floor(i / 8) * 64
      a.fillStyle = '#211914'
      a.fillRect(u, v, 256, 64)
      a.strokeStyle = '#d4ae6c'
      a.lineWidth = 2
      a.strokeRect(u + 4, v + 4, 248, 56)
      a.fillStyle = '#f3dc9f'
      a.font = c.number ? 'bold 42px Georgia' : 'bold 28px Georgia'
      a.fillText(c.number ? code(c) : c.title, u + 128, v + 35, 235)
      const j = pos.length / 3
      for (const [s, h] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push(c.x - s * c.dir * (c.number ? 0.289 : 0.573), 2.286 + h * 0.102, c.z - c.dir * 0.163)
        uv.push((u + 128 + s * 126) / 2048, 1 - (v + 32 - h * 30) / 2048)
      }
      ind.push(j, j + 1, j + 2, j, j + 2, j + 3)
    })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ind)
  const map = new T.CanvasTexture(sheet)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  const labels = new T.Mesh(g, new T.MeshBasicMaterial({ map }))
  labels.userData.unique = labels.userData.privateMap = true
  root.add(labels)
}
export function cabinLeaf(d: number) {
  const k = new Craft()
  k.box('20', 0.555, 1.028, 0, 1.11, 2.056, 0.076)
  handle(k, 0.988)
  for (const s of sides)
    for (const h of [0.506, 1.529]) {
      for (const r of sides) {
        k.box('1', 0.556 + r * 0.439, h, s * 0.071, 0.027, 0.851, 0.029)
        k.box('1', 0.556, h + r * 0.41, s * 0.071, 0.913, 0.039, 0.029)
      }
    }
  for (const h of [0.506, 1.529]) k.box(d < 5 ? '2' : cream, 0.55, h, 0, 0.908, 0.823, 0.122)
  for (const a of sides) {
    k.box(brass, 0.988, 1, a * 0.069, 0.088, 0.251, 0.023)
  }

  return k
}
// All cabin doors stay in the scene, including the opposite end of a long hall.
// Batch one stretch of wall at a time so camera culling remains useful. Only
// the matrices of the swinging leaves need to change after installation.
export function cabinDoors(base: T.Group, d: number) {
  const leaf = cabinLeaf(d)
  const batches = new Map<string, Room[]>()
  for (const c of layouts[d]) {
    if (!c.kind || c.kind === 'gate' || !onHall(c)) continue
    const key = c.z + '/' + Math.floor(c.x / 29)
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key)!.push(c)
  }
  const hinge = new T.Matrix4(),
    matrix = new T.Matrix4()
  const doors = new Map<Room, { phase: number; set: (phase: number) => void }>()
  for (const batch of batches.values()) {
    const root = group(base)
    const k = new Craft()
    for (const c of batch) k.merge(leaf, c.x + c.dir * 0.56, 0, c.z, c.dir === 1 ? pi : 0)
    k.bake(root)
    lightPassage(root, d)
    // Craft.merge appends each part in leaf order, then bake creates one mesh per bin.
    const parts = Array.from(leaf.bins.values(), ({ transforms }, j) => {
      const mesh = root.children[j] as T.InstancedMesh
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.computeBoundingSphere()
      mesh.boundingSphere!.radius += 1.4
      return { mesh, transforms }
    })
    batch.forEach((c, index) => {
      doors.set(c, {
        phase: 0,
        set(phase) {
          const angle = phase * phase * (3 - 2 * phase) * half
          hinge.makeRotationY((c.dir === 1 ? pi : 0) + angle).setPosition(c.x + c.dir * 0.56, 0, c.z)
          for (const { mesh, transforms } of parts) {
            const offset = index * transforms.length
            for (const [j, local] of transforms.entries())
              mesh.setMatrixAt(offset + j, matrix.multiplyMatrices(hinge, local))
            mesh.instanceMatrix.needsUpdate = true
          }
        },
      })
    })
  }
  return {
    doors,
    update(active: Room | undefined, z: number, dt: number) {
      let moving = false
      for (const [c, door] of doors) {
        if (c !== active && door.phase === 0) continue
        let phase = clamp(door.phase + dt * (c === active ? 3.65 : -1.96))
        if (c === active) phase = Math.max(phase, clamp((1.09 - Math.abs(c.z - z)) / 0.72))
        if (phase !== door.phase) {
          door.set(phase)
          moving = true
        }
        door.phase = phase
      }
      return moving
    },
  }
}
export function roomWalls(c: Room, closedLeaf?: Craft) {
  const { w, kind } = c,
    rich = c.deck < 5,
    trim = rich ? '0' : dark,
    panel = rich ? '3' : '16'
  const a = new Craft()
  frame(a, w, rich, kind === 'gate' ? 1 : -1)
  for (const s of sides) {
    const width = (w - 1.12) / 2
    a.box(panel, s * (0.56 + width / 2), 1.283, 0, width, 2.566, wall)
    a.box(trim, s * 0.603, 1.072, 0, 0.103, 2.15, 0.233)
    for (const h of [0.091, 0.803])
      a.box(
        h < 0.5 ? trim : brass,
        s * (0.586 + width / 2),
        h,
        0.056,
        width - 0.051,
        h < 0.5 ? 0.161 : 0.043,
        0.099,
      )
    a.box(cream, s * (w * 0.5 - 0.045), 1.26, 0.073, 0.084, 2.52, 0.08)
  }
  a.box(panel, 0, 2.315, 0, 1.12, 0.484, wall)
  a.box(trim, 0, 2.098, 0, 1.327, 0.128, 0.248)
  a.box(brass, 0, 2.284, 0.106, c.number ? 0.62 : 1.194, 0.241, 0.101)
  if (kind === 'gate') {
    gateLeaf(a, c)
  } else if (!c.area) {
    const scale = depthScale(c)
    const lining = roomLining(kind)
    const source = lightSource(c)
    const back = lining ?? (rich ? '3/3/1' : panel)
    if (source === 'window' || source === 'porthole') {
      const hole = source === 'window' ? sashPanel(w, 2.55, 1.269) : aperture(w, 2.55, 1.64 - 1.269, 0.27)
      a.put(hole, back, [0, 1.269, -4.574], [1, 1, 0.11])
    } else a.box(back, 0, 1.269, -4.574 * scale, w, 2.55, 0.11)
    for (const side of sides) {
      const fabric = lining ?? (rich ? '3/4/1' : panel)
      if (!linkWall(c, a, side, fabric, closedLeaf))
        a.box(fabric, side * (w / 2 - 0.027), 1.27, -2.276 * scale, 0.055, 2.54, 4.59 * scale)
    }
    a.box('10/2/3', 0, -0.052, -2.305 * scale, w, 0.106, 4.615 * scale)
    const overhead = lining ? '16/2/2' : rich ? '14/2/3' : cream
    if (source === 'skylight')
      a.put(
        aperture(w, 4.615, 3.285 - 2.305, 0.293),
        overhead,
        [0, 2.599, -2.305],
        [1, 1, 0.114],
        [-half, 0, 0],
      )
    else a.box(overhead, 0, 2.599, -2.305 * scale, w, 0.114, 4.615 * scale)
    a.box(brass, 0, 0.012, 0, 1.114, 0.021, 0.141)
  }

  return a
}
function shell(root: T.Group, d: number) {
  const k = new Craft(),
    end = halfLength[d],
    rich = d < 5,
    trim = rich ? '0' : dark
  const panel = rich ? '3' : '16',
    ground = rich ? '8/5/1' : d > 6 ? '24' : '10/4/1'
  for (const s of sides) {
    k.box(rich ? '3/19/1' : panel, s * end, 1.3, 0, 0.15, 2.6, 23.48)
    const z = s * 6
    if (d === 2) suiteCorridor(k, s)
    if (d === 3) cCorridor(k, s)
    const spans =
      d === 2
        ? [
            [-end, turnAft],
            [turnFore, end],
          ]
        : [[-end, end]]
    for (const [a, b] of spans)
      for (let x = a; x < b; x += 4) {
        const n = Math.min(4, b - x)
        k.box(ground, x + n / 2, -0.046, z, n, 0.1, 2.4)
        k.box(rich ? '14/2/1' : cream, x + n / 2, 2.603, z, n, 0.116, 2.53)
        k.tube(brass, x + n / 2, 2.476, z, 0.192, 0.161)
        k.ball(light, x + n / 2, 2.36, z, 0.149, 0.112, 0.149)
        rose(k, x + n / 2, z, rich)
        for (const a of sides) {
          k.box(brass, x + n / 2, 0.01, z + a * 0.91, n, 0.013, 0.024)
          k.box(trim, x + n / 2, 2.42, z + a * 1.099, n, 0.198, 0.18)
          if (!rich)
            k.rod(a === 1 ? dark : brass, [x, 2.35, z + a * 0.76], [x + n, 2.35, z + a * 0.76], 0.061)
        }
      }
  }
  for (const mid of trunks) {
    for (const s of sides) {
      k.box(rich ? '3/5/1' : panel, mid + 5 * s, 1.3, 0, 0.14, 2.6, 9.6)
      for (const h of [0.11, 0.93, 2.39]) k.box(trim, mid + 4.91 * s, h, 0, 0.112, 0.126, 9.61)
      for (let i = -2; i <= 2; i++) {
        k.box(trim, mid + 4.91 * s, 1.25, i * 1.84, 0.118, 2.51, 0.151)
        k.box(brass, mid + 4.817 * s, 1.721, i * 1.84, 0.11, 0.424, 0.078)
        k.ball(light, mid + 4.7 * s, 1.898, i * 1.84, 0.088, 0.155, 0.088)
      }
      k.box(panel, mid + run * s, 2.88, 0, 0.079, 0.686, 5.24)

      // The central pilaster carries a lamp. Mount the plaque below its shoe
      // and in front of the timber, with clearance at both oblique angles.
      k.box(trim, mid + 4.81 * s, 1.326, 0, 0.104, 0.441, 1.948)
      k.box(enamel(decks[d].toUpperCase()), mid + 4.738 * s, 1.326, 0, 0.06, 0.36, 1.84)
      const span = 5 - run
      for (const y of [-0.063, 2.61])
        k.box(y < 0 ? '11/2/6' : cream, mid + (run + span / 2) * s, y, 0, span, 0.126, 9.6)
      for (const y of [-0.063, 2.61]) k.box(y < 0 ? '11/3/2' : cream, mid, y, 3.71 * s, run * 2, 0.126, 2.18)
      const up = flight(d, s)
      if (up < 0 || up > 8) {
        for (const y of [-0.063, 2.61])
          k.box(y < 0 ? '11/3/2' : cream, mid, y, 1.31 * s, run * 2, 0.126, 2.62)
      } else {
        const down = up === d,
          a = down ? 1 : -1
        k.box(
          enamel((down ? '↓ ' : '↑ ') + decks[down ? d + 1 : d - 1]),
          mid + a * (run - 0.16),
          2.192,
          s * 1.31,
          0.052,
          0.32,
          1.432,
        )
        k.box(down ? cream : '11/3/2', mid, down ? 2.61 : -0.063, s * 1.31, run * 2, 0.126, 2.62)
        k.box(panel, mid - a * run, 1.28, s * 1.31, 0.077, 2.56, 2.59)
      }
      k.tube(brass, mid, 2.408, s * 3.78, 0.082, 0.284)
      k.ball(light, mid, 2.243, s * 3.78, 0.149)
      k.box(enamel('TREPPEN   ·   ' + decks[d].toUpperCase()), mid, 2.307, s * 4.768, 1.82, 0.349, 0.082)
    }
    if (d < 9) {
      stair(k, d, mid)
      for (const z of [0, stairSide(d) * 2.62]) {
        for (const h of [0.1, 0.9, 0.98])
          k.rod(h === 0.98 ? '1' : brass, [mid - run, h, z], [mid + run, h, z], h === 0.98 ? 0.052 : 0.023)
        for (let i = 0; i <= 16; i++) {
          const x = mid - run + (run * i) / 8
          k.tube(dark, x, 0.51, z, 0.021, 0.944)
          k.ring(brass, x, 0.51, z, 0.116, 0.013)
          k.ball(brass, x, 0.783, z, 0.041)
        }
      }
    }
  }
  for (const c of layouts[d]) {
    if (!onHall(c)) continue
    const { x, dir, kind } = c
    const z = sidePassage(c, k)
    if (!kind) {
      partition(z === c.z ? c : { ...c, z }, k, rich)
      continue
    }
    const a = roomWalls(c)
    k.merge(a, x, 0, z, dir === 1 ? pi : 0)
  }
  indexLights(k, d)
  k.bakeSections(root)
  lightPassage(root, d)
  signs(root, layouts[d])
}
export type Walker = { x: number; z: number; yaw: number; pitch: number }
// Register entry just beyond the jamb. On the way out wait until the
// eye actually clears it, so a turn at the sill cannot replay both sounds.
export function localRoom(d: number, p: Walker, previous?: Room) {
  return layouts[d].find(
    (c) =>
      c.kind &&
      c.kind !== 'gate' &&
      Math.abs(c.x - p.x) <= c.w / 2 + 1e-6 &&
      (p.z - c.z) * c.dir <= (c.depth ?? roomDepth) + 1e-6 &&
      Math.sign(p.z) === c.side &&
      (p.z - c.z) * c.dir > (c.area && !c.number ? -1e-6 : c === previous ? 0 : 0.06),
  )
}
export function facingDoor(d: number, p: Walker) {
  return layouts[d].find(
    (c) =>
      c.kind &&
      onHall(c) &&
      Math.abs(c.x - p.x) < Math.min(1.37, c.w * 0.48) &&
      Math.abs(c.z - p.z) < 2.4 &&
      -Math.cos(p.yaw) * c.dir > 0.46 &&
      (p.z - c.z) * c.dir < 0.15,
  )
}
export function passage(
  root: T.Group,
  deck: number,
  off: Set<string>,
  opened: Set<string>,
  taps = new Set<string>(),
  extra = new Set<string>(),
  exterior = false,
) {
  let motion: ReturnType<typeof suiteMotion> | undefined,
    breeze = 0
  const floors = new Map<
    number,
    {
      group: T.Group
      floor: Floor
      leaves: ReturnType<typeof cabinDoors>
      inner?: ReturnType<typeof captainDoors>
    }
  >()
  let live = '',
    fittings: T.Group | undefined,
    occupied: Room | undefined,
    last: Room | undefined

  let upper: ReturnType<typeof bunk> | undefined
  // Keep a small working set of cabin furniture on each resident deck.
  // Retain its seats and moving berth along with the instanced meshes.
  // Parenting hidden sets to the deck lets release() reclaim them on unload.
  type Furnishings = { node: T.Group; seats: Floor['seats']; berth: typeof upper }
  const stores = new WeakMap<T.Group, Map<string, Furnishings>>()
  let retained = false
  // A separate exterior passage only shows the fixed lights in the corridor.
  // Cabin lights are part of the individual room behind its own window.
  const illuminate = exterior ? undefined : cabinLight(root, false, off)
  function load(d: number) {
    if (!floors.has(d)) {
      const g = group(root, 0, levels[d])
      shell(g, d)
      const floor = floorPlan(d)
      floors.set(d, {
        group: g,
        floor,
        leaves: cabinDoors(g, d),
        inner: d === 0 ? captainDoors(g, floor, cabinLeaf(d)) : undefined,
      })
    }
    return floors.get(d)!
  }
  function update(d: number, p: Walker, dt: number, throughPorthole = false) {
    const { floor: f, group: base, leaves, inner } = load(d)
    // A closed outside door looks into the level side passage. Do not
    // submit adjacent decks for the secondary view through its small pane.
    const stairwell = !exterior && !throughPorthole && trunks.some((x) => Math.abs(p.x - x) < 12)
    if (stairwell) {
      if (d > 0) load(d - 1)
      if (d < 9) load(d + 1)
    }
    for (const [n, v] of floors) {
      v.group.visible = n === d || (stairwell && Math.abs(n - d) === 1)
      if (Math.abs(n - d) > 1) {
        release(v.group)
        floors.delete(n)
      }
    }
    const current = localRoom(d, p, occupied)
    occupied = current
    const front = facingDoor(d, p)
    const requested =
      current ??
      layouts[d].find(
        (c) =>
          c.kind &&
          onHall(c) &&
          c.kind !== 'gate' &&
          Math.abs(c.x - p.x) < 0.92 &&
          Math.abs(c.z - p.z) < 2.08 &&
          (c === front || Math.abs(c.z - p.z) < 0.48),
      )
    // A hinge belongs to its jamb, including after the player passes it.
    const depth = current ? (p.z - current.z) * current.dir : 0
    const towardsExit = current && Math.cos(p.yaw) * current.dir > 0.32
    const swing = !current || depth < 1.16 || (towardsExit && depth < 1.94)
    const swinging = leaves.update(swing ? requested : undefined, p.z, dt)
    // Keep the last furnishings visible until the closing leaf covers the opening.
    const near: Room | undefined = requested ?? (last && leaves.doors.get(last)?.phase ? last : undefined)
    last = near
    const open = near?.key || ''
    const features = near ? furnitureOptions(near) : undefined
    const pair = captainLink(near)
    const linking = inner?.(pair, p, dt)
    const identifier = pair
      ? pair.rooms.map((c) => c.key + Number(off.has(c.key)) + Number(taps.has(c.key))).join('/')
      : near?.area
        ? 'parlour' + near.deck + '-' + near.side + '-' + [...off, ...taps].join('|')
        : open +
          (features?.sofa && extra.has(open) ? 'made' : '') +
          (off.has(open) ? 'off' : '') +
          (taps.has(open) ? 'tap' : '')
    const replaced = live !== identifier
    if (replaced) {
      live = identifier
      if (fittings) {
        if (retained) fittings.visible = false
        else release(fittings)
        fittings = undefined
      }
      retained = !!near && !near.area
      const store = stores.get(base) ?? new Map<string, Furnishings>()
      if (retained) stores.set(base, store)
      const ready = retained && store.get(identifier)
      upper = undefined
      motion = undefined
      f.seats = []
      if (ready) {
        store.delete(identifier)
        store.set(identifier, ready)
        fittings = ready.node
        fittings.visible = true
        f.seats = ready.seats
        upper = ready.berth
      } else if (pair) {
        // Keep the entire connected space, its mirror and each tap/light
        // alive while crossing the threshold in either direction.
        fittings = group(base)
        const both = new Craft()
        for (const c of pair.rooms) {
          const k = new Craft()
          const add = !base.userData[c.key]
          fit(
            c,
            k,
            !off.has(c.key),
            (x, z, w, h) => {
              if (add) f.add(c.x - x * c.dir, c.z - z * c.dir, w, h)
            },
            taps.has(c.key),
          )
          both.merge(k, c.x, 0, c.z, c.dir === 1 ? pi : 0)
          base.userData[c.key] = true
        }
        f.seats = both.seats
        both.bake(fittings)
      } else if (near?.area) {
        fittings = group(base)
        const k = new Craft()
        const tag = 'parlour' + near.deck + '-' + near.side
        const install = near.deck === 3 ? cInterior : suiteInterior
        install(k, near.side, off, taps, base.userData[tag] ? undefined : f)
        f.seats = k.seats
        k.bake(fittings)
        motion = near.deck === 3 ? cDoors(fittings, near.side) : suiteMotion(fittings, near.side, opened)
        for (const obj of fittings.children)
          if (obj.userData.lookingGlass) obj.userData.occluded = near.deck === 3 ? cObscured : obscured
        base.userData[tag] = true
      } else if (near) {
        fittings = group(base, near.x, 0, near.z)
        fittings.rotation.y = near.dir === 1 ? pi : 0
        const k = new Craft()
        const add = !base.userData[near.key]
        fit(
          near,
          k,
          !off.has(open),
          (x, z, w, h) => {
            if (add) f.add(near.x - x * near.dir, near.z - z * near.dir, w, h)
          },
          taps.has(open),
          extra.has(open),
        )
        if (features?.pullman) upper = bunk(fittings, near.w, roomSide(near), extra.has(open))
        f.seats = k.seats.map((a) => ({
          x: near.x - a.x * near.dir,
          z: near.z - a.z * near.dir,
          yaw: a.yaw + fittings!.rotation.y,
          pitch: a.pitch,
        }))
        k.bake(fittings)
        base.userData[near.key] = true
      }
      if (retained && !ready && fittings) {
        store.set(identifier, { node: fittings, seats: f.seats, berth: upper })
        if (store.size > 8) {
          const oldest = store.keys().next().value!
          release(store.get(oldest)!.node)
          store.delete(oldest)
        }
      }
    }
    breeze = motion?.(p, dt) ?? 0
    upper?.(extra.has(open), dt)
    illuminate?.(near, !!near && !off.has(open), swinging || !!linking || replaced || !!motion || !!upper)
    return { current, front }
  }
  return {
    floor: (d: number) => load(d).floor,
    update,
    initial: load(deck).floor,
    taps,
    extra,
    // A window is in view as soon as its door swings open, even when the
    // observer is still in the passage. Keep it with its furnishings.
    get furnished() {
      return last
    },
    get breeze() {
      return breeze
    },
  }
}
