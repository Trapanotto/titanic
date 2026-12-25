import * as T from 'three'
import { place } from './catalog.ts'
import { Craft, group, brass, sides, type Tick } from './craft.ts'
import { interior } from './rooms.ts'
import { across, aExits, openings, doorOffset } from './aDoors.ts'
import type { Floor } from './walk.ts'
import { doorkeeper } from './doorkeeper.ts'
import type { Walker } from './passages.ts'

function expose(id: string, f: Floor) {
  const d = openings[id]
  const [l, r, b] = f.region
  if (id === 'restaurant' || id === 'paris') {
    const left = id === 'restaurant',
      end = f.region[3]
    f.region[left ? 0 : 1] = d.x + (left ? -0.48 : 0.48)
    const u = d.x + (left ? -0.066 : 0.066)
    f.add(u, (b - d.span) / 2, 0.28, -d.span - b)
    f.add(u, (end + d.span) / 2, 0.28, end - d.span)
  } else if (id === 'writing') {
    f.region[0] = d.x - 0.48
    f.add(d.x - 0.067, (b + d.z - d.span) / 2, 0.261, d.z - d.span - b)
  } else {
    const dir = id === 'veranda' ? 1 : -1
    f.region[dir === 1 ? 3 : 2] = d.z + dir * 0.48
    f.add((l + d.x - d.span) / 2, d.z + dir * 0.058, d.x - d.span - l, 0.274)
    f.add((r + d.x + d.span) / 2, d.z + dir * 0.058, r - d.x - d.span, 0.274)
  }
}
type RoomPart = { node: T.Group; floor: Floor }
export function aSuite(root: T.Group, ticks: Tick[], first: string) {
  const rooms: Record<string, RoomPart> = {}
  const base = ['restaurant', 'paris'].includes(first)
    ? 'restaurant'
    : ['lounge', 'writing'].includes(first)
      ? 'lounge'
      : 'smoking'
  for (const id of [base, openings[base].next]) {
    const node = group(root)
    if (id !== base) {
      const transform = across(openings[id], openings[base], { x: 0, z: 0, yaw: 0, pitch: 0 })
      node.position.set(transform.x, 0, transform.z)
      node.rotation.y = transform.yaw
    }
    node.userData.station = id
    const floor = interior(node, place(id), ticks)
    // The closed leaf backs the live aperture until a visitor approaches.
    for (const door of aExits(id)) {
      if (base === 'restaurant') continue
      const frame = group(node, door.x, 0, door.z)
      frame.rotation.y = door.yaw
      const k = new Craft()
      k.box('20', 0, 1.041, 0, 1.166, 2.096, 0.109)
      for (const s of sides) {
        k.box('1', s * 0.583, 1.037, 0.047, 0.091, 2.102, 0.156)
        k.box(brass, s * 0.562, 1.054, 0.128, 0.017, 2.115, 0.022)
        for (const h of [0.507, 1.526]) {
          k.box('2', s * 0.249, h, 0.064, 0.441, 0.911, 0.039)
          for (const u of sides) {
            k.box('0', s * 0.249 + u * 0.208, h, 0.085, 0.038, 0.913, 0.045)
            k.box('0', s * 0.249, h + u * 0.438, 0.087, 0.445, 0.039, 0.044)
          }
        }
        k.box(brass, 0.393 * s, 0.991, 0.108, 0.08, 0.248, 0.015)
        k.ball(brass, 0.393 * s, 1.014, 0.145, 0.04)
      }
      k.box('1', 0, 2.102, 0.062, 1.284, 0.137, 0.168)
      k.box(brass, 0, 0.009, 0.064, 1.186, 0.02, 0.239)
      k.bake(frame)
    }
    expose(id, floor)
    rooms[id] = { node, floor }
  }
  const view = { x: 0, z: 0, yaw: 0, pitch: 0 }
  function present(id: string, camera: T.PerspectiveCamera, _dt: number) {
    const node = rooms[id].node
    camera.position.applyQuaternion(node.quaternion).add(node.position)
    camera.rotation.y += node.rotation.y
    if (base === 'lounge') return false
    // The sliding doors of the café and the revolving door of the smoking room.
    const { node: host } = rooms[base],
      frame = openings[base],
      key = base + '/' + frame.next
    const distance = Math.hypot(camera.position.x - frame.x, camera.position.z - frame.z)
    if (distance > 3) doorkeeper.forget(key)
    doorkeeper.report({ ...openings[id], id: key, half: frame.span }, host.userData.ajar ?? 0)
    if (rooms.restaurant)
      return host.userData.slide?.(doorkeeper.may(key) ? distance : Infinity, _dt) ?? false
    view.x = camera.position.x
    view.z = camera.position.z
    host.userData.tourView = doorkeeper.may(key) ? view : undefined
    return false
  }
  function cross(id: string, _f: Floor, p: Walker) {
    const from = openings[id]
    const { depth, side } = doorOffset(from, p)
    if (depth >= 0 || Math.abs(side) > from.span) return
    const next = from.next
    const mapped = across(from, openings[next], p)
    const room = rooms[next]
    if (!room.floor.clear(mapped.x, mapped.z)) return
    Object.assign(p, mapped)
    return { ...room, id: next }
  }
  return { rooms, present, cross }
}
