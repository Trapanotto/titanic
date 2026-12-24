import * as T from 'three'
import { lamp } from './lampList.ts'
import { group, release, clamp, cube, finish, type Tick } from './craft.ts'
import { interior } from './rooms.ts'
import { place } from './catalog.ts'
import { sections, section, joinTank, throat, stoop, type Section } from './stokeholds.ts'
import type { Room } from './manifest.ts'
import type { Walker } from './passages.ts'
import type { Floor } from './walk.ts'

function build(root: T.Group, plan: Section) {
  const node = group(root, 0, 0, plan.origin)
  const id = plan.gate.target
  const updates: Tick[] = []
  const floor = interior(node, place(id), updates, plan.gate)
  joinTank(floor, plan)
  const lights: { source: T.PointLight; point: T.Vector3; score: number }[] = []
  node.traverse((o) => {
    if (o instanceof T.PointLight) lights.push({ source: o, point: new T.Vector3(), score: 0 })
  })
  // Sources can move and flicker even when culled. Keep the artist's
  // transforms and animate a fixed set of lights for the actual draw.
  for (const l of lights) l.source.visible = false
  node.visible = false
  return { id, node, plan, floor, updates, lights, compartment: plan.n ? plan.gate : undefined }
}
export function tankTop(root: T.Group, ticks: Tick[], id: string, gate?: Room) {
  const resident = new Map<number, ReturnType<typeof build>>()
  // Aligned openings can reveal another stokehold through the gap
  // between the boiler drums. Obscure only the far unloaded extent,
  // so no sight line ever terminates in the daylight background.
  const stops = sections.slice(1).map(({ n, origin, aft }) => {
    const { x, r } = throat(n)
    const end = new T.Mesh(cube, finish(0x1b1513))
    end.scale.set(r * 2 + 0.033, 1.731, 0.013)
    end.position.set(x, 0.854, origin + aft)
    root.add(end)
    return end
  })
  const lamps = Array.from({ length: 20 }, () => lamp(new T.PointLight(0xffffff, 0)))
  root.add(...lamps)
  function load(n: number) {
    let room = resident.get(n)
    if (!room) {
      room = build(root, sections[n])
      resident.set(n, room)
    }
    return room
  }
  function select(n: number) {
    for (const [index, room] of resident)
      if (Math.abs(n - index) > 1) {
        resident.delete(index)
        release(room.node)
      }
    return load(n)
  }
  let current = select(section(id, gate))
  function focus(id: string, gate: Room) {
    current = select(section(id, gate))
    return current
  }
  function cross(f: Floor, p: Walker) {
    if (f !== current.floor) return
    const { origin, n, aft, end } = current.plan
    const i = p.z < aft ? n - 1 : p.z > end ? n + 1 : n
    if (i === n || !sections[i]) return
    const next = load(i)
    const z = p.z + origin - next.plan.origin
    if (!next.floor.clear(p.x, z)) return
    p.z = z
    current = select(i)
    return current
  }
  let time = 0
  ticks.push((t) => {
    time = t
  })
  function present(camera: T.Camera, dt: number) {
    const { n, origin, aft, end } = current.plan
    const eye = camera.position
    const z = eye.z
    // Only the short view through the throat on the same side of the
    // boiler bank is visible. From the catwalk both views are occluded.
    const neighbours = [n]
    for (const sign of [-1, 1]) {
      if (!sections[n + sign]) continue
      const dx = Math.abs(eye.x - throat(sign > 0 ? n + 1 : n).x)
      const distance = sign > 0 ? end - z : z - aft
      if (
        distance < 1.2 ||
        (eye.y < 3.4 &&
          distance < (n ? 8.1 : 14) &&
          dx < 1.69 + distance * 1.7 &&
          (n === 0 || sign * z > 1.2)) ||
        (n === 1 && eye.y < 2.51 && dx < 1.55)
      )
        neighbours.push(n + sign)
    }
    if (n === 0 && end - z < 5.19 && Math.abs(eye.x - throat(1).x) < 2.152 && eye.y < 2.44) neighbours.push(2)
    for (const i of neighbours) load(i)
    for (const [i, stop] of stops.entries())
      stop.visible = !neighbours.includes(i) || !neighbours.includes(i + 1)
    eye.z += origin
    const lights: typeof current.lights = []
    for (const [i, room] of resident) {
      room.node.visible = neighbours.includes(i)
      if (!room.node.visible) continue
      for (const tick of room.updates) tick(time, dt)
      for (const l of room.lights) {
        if (l.source.intensity <= 0) continue
        l.source.getWorldPosition(l.point)
        l.score = (eye.distanceToSquared(l.point) + 0.05) / l.source.intensity
        lights.push(l)
      }
    }
    lights.sort((a, b) => a.score - b.score)
    const limit = lights[lamps.length]?.score ?? Infinity
    for (const [i, lamp] of lamps.entries()) {
      const l = lights[i]
      if (!l) {
        lamp.intensity = 0
        continue
      }
      lamp.position.copy(l.point)
      lamp.color.copy(l.source.color)
      lamp.distance = l.source.distance
      lamp.decay = l.source.decay
      lamp.intensity = l.source.intensity * clamp(5 * (1 - l.score / limit))
    }
  }
  function headroom(p: Walker) {
    const { n, aft, end, fore } = current.plan
    let depth = Infinity
    if (n && Math.abs(p.x - throat(n).x) < 1.08) depth = p.z - aft
    if (Math.abs(p.x - throat(n + 1).x) < 1.08) depth = Math.min(depth, (n ? fore : end) - p.z)
    return Math.max(0.23 * clamp((0.96 - depth) * 1.55), 0.57 * stoop(current.plan, p))
  }
  return {
    cross,
    present,
    headroom,
    focus,
    get current() {
      return current
    },
  }
}
