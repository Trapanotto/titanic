import type { Group } from 'three'
import { MeshStandardMaterial } from 'three'
import { Craft, half, brass, cream, sides, group, clamp } from './craft.ts'
import { aft, fore, shell, service } from './parlours.ts'
import { handle } from './joinery.ts'
import { doorkeeper } from './doorkeeper.ts'
import type { Walker } from './passages.ts'

export const windowPitch = (fore - aft) / 12
export const serviceDoor = (s: number, i: number) => s > 0 && i === 1
export const windowX = (i: number) => aft + (i + 0.5) * windowPitch
const key = (side: number, i: number) => side + '-window-' + i
const glass = new MeshStandardMaterial({
  color: 0x8da8b7,
  roughness: 0.15,
  metalness: 0.35,
  transparent: true,
  opacity: 0.075,
  depthWrite: false,
})

// Trace the centre of the visitor's gaze up to the sliding sash.
export function windowAt(p: Walker) {
  const side = Math.sign(p.z)
  const facing = -Math.cos(p.yaw) * side
  if (facing < 0.52) return
  const t = (shell - 0.12 - Math.abs(p.z)) / facing
  if (t < 0 || t > 2.22) return
  const x = p.x - t * Math.sin(p.yaw)
  const i = Math.floor((x - aft) / windowPitch)
  const y = 1.633 + Math.tan(p.pitch) * t
  if (i < 0 || i >= 12 || Math.abs(x - windowX(i)) > 0.567 || y < 0.76 || y > 2.23 || serviceDoor(side, i))
    return
  return key(side, i)
}
export function suiteMotion(root: Group, side: number, opened: Set<string>) {
  const windows: { id: string; node: Group; x: number; u: number }[] = []
  for (let i = 0; i < 12; i++) {
    if (serviceDoor(side, i)) continue
    const id = key(side, i)
    const x = windowX(i)
    const node = group(root, x, 0, side * (shell - 0.088))
    const k = new Craft()
    // Slender astragal, handles and fittings descend behind the dado.
    k.box(glass, 0, 1.51, 0, windowPitch - 0.24, 1.278, 0.012)
    k.box('20', 0, 1.818, 0, windowPitch - 0.192, 0.043, 0.064)
    for (const y of [0.916, 1.839, 2.121]) k.box(brass, 0, y, 0, windowPitch - 0.186, 0.018, 0.083)
    for (const q of sides) {
      const x = q * 0.309
      k.box(brass, x, 1.971, -side * 0.037, 0.044, 0.144, 0.043)
      k.rod(brass, [x, 1.987, -side * 0.047], [x, 1.987, -side * 0.093], 0.011)
      k.ball(brass, x, 1.987, -side * 0.106, 0.026)
    }
    k.bake(node)
    windows.push({ id, node, x, u: opened.has(id) ? 1 : 0 })
  }
  const doors: { node: Group; x: number; z: number; dir: number; angle: number; wide: number }[] = []
  for (const [x, z, width, dir] of [
    [12.16, 5.72, 0.85, 1],
    [service, 5.72, 0.85, 1],
    [14.42, 5.72, 0.85, 1],
    [service, 6.98, 0.97, -1],
  ]) {
    const node = group(root, x - width / 2 + 0.03, 0, z * side)
    const k = new Craft(),
      w = width - 0.06
    k.box('20', w / 2, 1.04, 0, w, 2.08, 0.049)
    for (const q of sides) {
      k.box('2', w / 2, 0.47, q * 0.032, w - 0.11, 0.724, 0.026)
      k.box(dir < 0 ? '5' : '3', w / 2, 1.476, q * 0.032, w - 0.11, 1.021, 0.026)
      k.box(cream, w / 2, 0.899, q * 0.029, w - 0.104, 0.021, 0.021)
    }
    handle(k, w - 0.092)
    k.bake(node)
    doors.push({ node, x, z, dir, angle: 0, wide: width })
  }
  const leaves = sides.map((q) => {
    const node = group(root, fore, 0, side * 11.685 - q * 0.717)
    const k = new Craft()
    k.box('20', 0, 1.033, q * 0.358, 0.079, 2.066, 0.716)
    for (const back of sides) {
      k.box('2', back * 0.047, 0.49, q * 0.358, 0.031, 0.728, 0.609)
      k.box('5', back * 0.047, 1.468, q * 0.358, 0.031, 1.017, 0.609)
      k.ball(brass, back * 0.108, 1.026, q * 0.647, 0.039)
    }
    k.bake(node)
    return { node, q }
  })
  let wide = 0
  let first = true
  return (p: Walker, dt: number) => {
    let air = 0
    for (const window of windows) {
      const step = dt / 0.89
      window.u = clamp(window.u + (opened.has(window.id) ? step : -step))
      const amount = window.u ** 2 * (3 - 2 * window.u)
      window.node.position.y = -1.306 * amount
      const distance = Math.hypot(p.x - window.x, Math.abs(p.z) - shell)
      air = Math.max(air, amount * clamp(1.28 - distance * 0.278))
    }
    for (const [i, door] of doors.entries()) {
      const id = 'b-suite/' + side + '/' + i
      const dist = Math.abs(p.z) - door.z
      const approach = Math.abs(p.x - door.x) < 0.716 && Math.abs(dist) < 1.34
      const desired = approach && doorkeeper.may(id) ? 1 : 0
      if (!approach) doorkeeper.forget(id)
      door.angle = first ? desired : clamp(door.angle + clamp(desired - door.angle, -dt * 3.19, dt * 4.98))
      door.node.rotation.y = side * door.dir * half * door.angle
      doorkeeper.report({ id, x: door.x, z: side * door.z, yaw: 0, half: door.wide / 2 }, door.angle)
    }
    const pair = 'b-suite/' + side + '/pair'
    const beside = Math.abs(p.x - fore) < 1.62 && Math.abs(p.z - side * 11.685) < 1.17
    const enter = beside && doorkeeper.may(pair)
    if (!beside) doorkeeper.forget(pair)
    wide = first ? (enter ? 1 : 0) : clamp(wide + (enter ? dt * 3.3 : -dt * 1.72))
    doorkeeper.report({ id: pair, x: fore, z: side * 11.685, yaw: half, half: 0.717 }, wide)
    for (const { node, q } of leaves) node.rotation.y = wide * half * q
    first = false
    return air
  }
}
