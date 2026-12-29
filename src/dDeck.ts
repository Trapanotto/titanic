import * as T from 'three'
import { Craft, group, brass, cream, clamp, pi, sides, type Tick } from './craft.ts'
import { place } from './catalog.ts'
import { interior } from './rooms.ts'
import { wellY } from './landings.ts'
import { visibleRails } from './foyer.ts'
import { saloonSight } from './saloonSight.ts'
import { diningAxis, diningSpan, stairOpening, bathAxis, bathSpan } from './saloonDoors.ts'
import type { Floor } from './walk.ts'
import type { Walker } from './passages.ts'
import { doorkeeper } from './doorkeeper.ts'

const stairs = place('stairs').length / 2
const lobby = place('reception').length / 2
const dining = place('dining').length / 2
const pool = place('pool').length / 2
const bath = place('bath').length / 2
const dHeight = wellY(4) - wellY(6)
const axes: Record<string, T.Vector3> = {
  pool: new T.Vector3(),
  bath: new T.Vector3(-2 * bathAxis, 0, bath - pool),
  stairs: new T.Vector3(-bathAxis, -wellY(6), -pool - stairs),
  reception: new T.Vector3(-bathAxis, dHeight, lobby - pool),
  dining: new T.Vector3(-bathAxis, dHeight, 2 * lobby + dining - pool),
}
const direction = (id: string) => (id === 'reception' ? -1 : 1)
const glass = new T.MeshStandardMaterial({
  color: 0xe6f1ec,
  metalness: 0.12,
  transparent: true,
  opacity: 0.097,
  roughness: 0.16,
  depthWrite: false,
})
function doorLeaves(root: T.Group, axis: number) {
  const hinges: T.Group[] = []
  for (const s of sides) {
    const k = new Craft(),
      pivot = group(root, axis + s * diningSpan, 0, -lobby)
    hinges.push(pivot)
    const x = -s * diningSpan * 0.5
    k.box(cream, x, 0.357, 0, diningSpan - 0.008, 0.711, 0.07)
    k.box(cream, x, 2.283, 0, diningSpan - 0.008, 0.128, 0.07)
    k.box(glass, x, 1.47, 0, 0.937, 1.481, 0.023)
    for (const a of sides) {
      k.box(cream, x + a * 0.512, 1.47, 0, 0.111, 1.51, 0.07)
      k.box(brass, x, 1.47 + a * 0.738, 0, 1.068, 0.032, 0.08)
      k.box(brass, x + a * 0.462, 1.47, 0, 0.024, 1.468, 0.056)
      k.box(brass, x + a * 0.279, 1.47, 0, 0.013, 1.479, 0.029)
      k.box(brass, x, 1.47 + a * 0.472, 0, 0.919, 0.018, 0.031)
      k.box('29', x, 0.37, a * 0.042, 0.951, 0.491, 0.018)
      k.box(brass, x, 0.073, a * 0.04, 1.097, 0.09, 0.012)
      k.box(brass, x * 1.868, 1.068, a * 0.042, 0.072, 0.323, 0.023)
      k.box(brass, x * 1.868, 1.063, a * 0.104, 0.033, 0.244, 0.039)
      for (const v of sides) {
        k.rod(brass, [x * 1.868, 1.064 + v * 0.102, 0], [x * 1.868, 1.064 + v * 0.102, a * 0.118], 0.019)
        k.rod(brass, [x + a * 0.284, 1.47, 0], [x, 1.47 + v * 0.472, 0], 0.012)
        k.ring(brass, x + a * 0.177, 1.47 + v * 0.341, 0, 0.09, 0.009)
      }
    }
    for (const r of [0.136, 0.182]) k.ring(brass, x, 1.47, 0, r, 0.012)
    k.tube(brass, x, 1.47, 0, 0.052, 0.048, 1, 10, 0, pi / 2)
    const body = group(pivot)
    k.bake(body)
  }
  let phase = 0
  const key = 'saloon/' + axis
  // `local` translates into the room that the visitor is in.
  return (eye: T.Vector3, dt: number, local?: (p: Walker) => Walker) => {
    const proximity = Math.hypot(eye.x - axis, eye.z + lobby)
    const byHand = !doorkeeper.automatic
    const target =
      Math.abs(eye.y) > 3.6
        ? 0
        : byHand
          ? Number(proximity < 3.4 && doorkeeper.may(key))
          : clamp((5.08 - proximity) / 2.58)
    if (proximity > 3.4) doorkeeper.forget(key)
    const sound = phase === 0 && target > 0
    phase += clamp(target - phase, -dt * 1.12, dt * 2.73)
    // Keep the leaves ahead of a running visitor even after a long frame.
    if (!byHand && proximity < 2.2 && target === 1) phase = 1
    if (local && proximity < 4)
      doorkeeper.report(
        { ...local({ x: axis, z: -lobby, yaw: 0, pitch: 0 }), id: key, half: diningSpan },
        phase,
      )
    for (const [i, h] of hinges.entries()) h.rotation.y = sides[i] * 1.553 * phase * phase * (3 - 2 * phase)
    return sound
  }
}

// The pool is the world origin so the refraction pass can use the physical
// water level. Each interior retains its local coordinates for interactions.
export function dPoint(id: string, p: { x: number; y: number; z: number }, out = new T.Vector3()) {
  const dir = direction(id)
  return out.set(p.x * dir, p.y, p.z * dir).add(axes[id])
}
export function adjacentAt(id: string, tier: number, z: number, x: number) {
  if (id === 'stairs' && tier === 3 && z > stairs) return 'reception'
  if (id === 'stairs' && tier === 5 && z > stairs) return x < 0 ? 'bath' : 'pool'
  if ((id === 'pool' && z < -pool) || (id === 'bath' && z < -bath)) return 'stairs'
  if (id === 'reception' && z > lobby) return 'stairs'
  if (id === 'reception' && z < -lobby) return 'dining'
  if (id === 'dining' && z < -dining) return 'reception'
}
export function localAcross(id: string, next: string, p: Walker): Walker {
  const from = axes[id],
    to = axes[next]
  const sign = direction(id) * direction(next)
  return {
    ...p,
    x: p.x * sign + (from.x - to.x) * direction(next),
    z: p.z * sign + (from.z - to.z) * direction(next),
    yaw: p.yaw + ((direction(next) - direction(id)) * pi) / 2,
  }
}
// Neighbouring floor charts overlap by a small band. Outside the
// openings the wall is continuous, including at an oblique approach.
function exposeEnd(f: Floor, z: number, spans: number[][]) {
  const a = f.region[0],
    b = f.region[1],
    sign = Math.sign(z)
  f.region[z > 0 ? 3 : 2] = z + 0.47 * sign
  let start = a
  for (const [left, right] of [...spans, [b, b]]) {
    f.add((left + start) / 2, z + 0.132 * sign, left - start, 0.54)
    start = right
  }
}
type Segment = { node: T.Group; floor: Floor }
export function buildSalons(root: T.Group, ticks: Tick[], lazy = false) {
  // Keep the nodes stable for visibility and door tests. On small devices
  // furnish each lower deck only when it is first visible or entered directly.
  const rooms: Record<string, Segment> = {}
  for (const [id, origin] of Object.entries(axes)) {
    const node = group(root, origin.x, origin.y, origin.z)
    if (direction(id) < 0) node.rotation.y = pi
    node.userData.station = id
    let floor: Floor | undefined
    rooms[id] = {
      node,
      get floor() {
        if (floor) return floor
        floor = interior(node, place(id), ticks)
        const arch = [[-stairOpening, stairOpening]]
        const doors = sides.map((s) => [s * diningAxis - diningSpan, s * diningAxis + diningSpan])
        if (id === 'stairs') {
          exposeEnd(floor.well!.get(3)!, stairs, arch)
          exposeEnd(
            floor.well!.get(5)!,
            stairs,
            sides.map((s) => [s * bathAxis - bathSpan, s * bathAxis + bathSpan]),
          )
        } else if (id === 'reception') {
          exposeEnd(floor, lobby, arch)
          exposeEnd(floor, -lobby, doors)
        } else if (id === 'dining') exposeEnd(floor, -dining, doors)
        else exposeEnd(floor, id === 'pool' ? -pool : -bath, [[-bathSpan, bathSpan]])
        return floor
      },
    }
    if (!lazy || id === 'stairs') void rooms[id].floor
  }
  const doors = sides.map((s) => doorLeaves(rooms.reception.node, s * diningAxis))
  const inLobby = new T.Vector3()
  // Both in the coordinates of the whole model.
  const sight = saloonSight(
    { dining: rooms.dining, reception: rooms.reception, stairs: rooms.stairs },
    sides.map((s) => ({
      x: axes.reception.x + s * diningAxis,
      z: axes.reception.z + lobby,
      half: diningSpan,
      base: dHeight,
      height: 2.6,
    })),
    { x: axes.reception.x, z: axes.reception.z - lobby, half: stairOpening, base: dHeight, height: 4.6 },
  )
  // Keep the original light rig attached to each visible room. Its power
  // never depends on where the visitor is standing.
  function present(id: string, camera: T.PerspectiveCamera, dt: number) {
    const eye = dPoint(id, camera.position, camera.position)
    if (direction(id) < 0) camera.rotation.y += pi
    inLobby.set(-eye.x - bathAxis, eye.y - dHeight, lobby - pool - eye.z)
    const atLanding = inLobby.y > -1.05 && inLobby.y < 4.48
    const lower = eye.y < 4.05
    if (lazy && atLanding) {
      void rooms.reception.floor
      void rooms.dining.floor
    }
    if (lazy && lower) {
      void rooms.bath.floor
      void rooms.pool.floor
    }
    rooms.bath.node.visible = lower && (id !== 'pool' || eye.z < -pool)
    rooms.pool.node.visible = lower && (id !== 'bath' || eye.z < -pool)
    rooms.dining.node.visible = atLanding
    rooms.reception.node.visible = atLanding
    rooms.stairs.node.visible = true
    visibleRails(rooms.stairs.node, eye.y - axes.stairs.y)
    let opening = false
    const local =
      id === 'reception'
        ? (p: Walker) => p
        : id === 'dining'
          ? (p: Walker) => localAcross('reception', id, p)
          : undefined
    for (const update of doors) if (update(inLobby, dt, local)) opening = true
    return opening
  }
  function cross(id: string, f: Floor, p: Walker) {
    const dest = adjacentAt(id, f.tier, p.z, p.x)
    if (!dest) return
    const { node, floor } = rooms[dest]
    const landing = dest === 'stairs' ? floor.well!.get(id === 'reception' ? 3 : 5)! : floor
    const mapped = localAcross(id, dest, p)
    if (!landing.clear(mapped.x, mapped.z)) {
      const edge = (Math.sign(p.z) * place(id).length) / 2
      p.z = edge - Math.sign(edge) * 0.001
      return
    }
    Object.assign(p, mapped)
    return { id: dest, node, floor: landing }
  }
  return { rooms, present, cross, sight }
}
