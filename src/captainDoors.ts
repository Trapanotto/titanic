import type { Group } from 'three'
import { brass, clamp, Craft, cube, group, half, sides, type Finish } from './craft.ts'
import { layouts, type Room } from './manifest.ts'
import type { Floor, Rect } from './walk.ts'
import { doorkeeper } from './doorkeeper.ts'

// Inboard and outboard rooms have opposite local axes. The first room in
// each pair carries the hinges on its local +X jamb, nearest the passage.
const depth = 1.5,
  radius = 0.56,
  height = 2.078
const pivot = depth - radius
type Link = { rooms: [Room, Room]; x: number; z: number }
function connect(host: string, other: string): Link {
  const a = layouts[0].find((c) => c.title === host)
  const b = layouts[0].find((c) => c.title === other)
  if (!a || !b || a.z !== b.z || a.dir !== b.dir || Math.abs((a.x - b.x) * a.dir - (a.w + b.w) * 0.5) > 1e-6)
    throw new Error('Missing shared bulkhead between ' + host + ' and ' + other)
  return { rooms: [a, b], x: a.x - (a.dir * a.w) / 2, z: a.z + a.dir * depth }
}
const links = [
  connect('Privatbad des Kapitäns', 'Schlafzimmer des Kapitäns'),
  connect('Navigationszimmer', 'Kapitänskajüte'),
]
export function captainLink(c: Room | undefined) {
  if (c?.deck === 0) return links.find((link) => link.rooms.some((room) => room.key === c.key))
}
export function linkFloor(c: Room, floor: Floor, worldSide: number) {
  const link = captainLink(c)
  if (!link || (link.x - c.x) * worldSide < 0) return false
  // Both wall skins share a single collider. Trim extends past both skins.
  if (link.rooms[0] === c) {
    for (const [start, end] of [
      [0, pivot],
      [depth + radius, 4.645],
    ]) {
      floor.add(link.x, c.z + (c.dir * (start + end)) / 2, 0.197, end - start)
    }
  }
  return true
}

// Cut all three pieces out of the same full-size wainscot. Repeating the
// whole texture on each piece would squash four panels into the lintel.
function panel(start: number, end: number, bottom = 0) {
  const piece = cube.clone()
  const { position, normal, uv } = piece.attributes
  for (let i = 0; i < uv.count; i++) {
    const depth = start + (0.5 - position.getZ(i)) * (end - start)
    const u = (depth + 0.019) / 4.59
    if (normal.getX(i)) uv.setX(i, normal.getX(i) > 0 ? u : 1 - u)
    uv.setY(i, 1 - (1 - uv.getY(i)) * (1 - bottom / 2.54))
  }
  return { piece, y: (bottom + 2.54) / 2, z: -(start + end) / 2, h: 2.54 - bottom, length: end - start }
}
const panels = [panel(-0.019, pivot), panel(pivot, depth + radius, height), panel(depth + radius, 4.571)]

export function linkWall(c: Room, k: Craft, side: number, finish: Finish, closedLeaf?: Craft) {
  const link = captainLink(c)
  if (!link || (c.x - link.x) * c.dir * side < 0) return false
  const x = side * (c.w / 2 - 0.027),
    frame = side * (c.w / 2 - 0.076)
  for (const { piece, y, z, h, length } of panels) k.put(piece, finish, [x, y, z], [0.055, h, length])
  for (const d of sides) {
    const z = -(depth + d * (radius + 0.044))
    k.box('20', frame, 1.074, z, 0.087, 2.148, 0.088)
    k.box('1', frame - side * 0.024, 1.041, z - d * 0.026, 0.074, 2.082, 0.019)
    k.box(brass, frame - side * 0.045, 1.043, z + d * 0.03, 0.012, 2.086, 0.006)
    k.box('20', frame, 0.102, z, 0.115, 0.202, 0.096)
  }
  k.box('20', frame, 2.124, -depth, 0.097, 0.093, 1.328)
  k.box('1', frame, 2.189, -depth, 0.135, 0.046, 1.384)
  k.box(brass, frame - side * 0.052, 2.151, -depth, 0.011, 0.009, 1.318)
  if (side === 1) {
    // One continuous sill across the join, with the hinge pins fixed to the frame.
    k.box('20', c.w / 2, 0.009, -depth, 0.244, 0.026, 1.123)
    k.box(brass, c.w / 2, 0.023, -depth, 0.15, 0.006, 1.111)
    for (const y of [0.261, 1.038, 1.808]) k.tube(brass, c.w / 2 - 0.062, y, -pivot, 0.019, 0.118, 1, 12)
  }
  // The isolated window preview has no player present to open the door.
  if (closedLeaf) k.merge(closedLeaf, (side * c.w) / 2 - 0.062, 0.029, -pivot, half, 0.996)
  return true
}

function hingedLeaf(link: Link, base: Group, floor: Floor, model: Craft) {
  const host = link.rooms[0],
    dir = host.dir
  const x = link.x + dir * 0.062,
    z = host.z + dir * pivot
  const leaf = group(base, x, 0.029, z)
  leaf.name = host.title + ' · Verbindungstür'
  leaf.scale.setScalar(0.996)
  const copy = new Craft()
  copy.merge(model)
  copy.bake(leaf)
  const rest: Rect = [0, 0, 0, 0]
  const sweep: Rect[] = Array.from({ length: 9 }, () => [0, 0, 0, 0])
  let phase = 0,
    moving = false,
    near = false,
    byHand = false
  floor.blocks.push(rest)
  function pose(next: number, passable = false) {
    phase = next
    const angle = half * phase * phase * (3 - 2 * phase)
    leaf.rotation.y = angle - dir * half
    // Opened by hand, the leaf never stands in the way of the guidance. The
    // doorkeeper stops the visitor instead.
    if (passable) return cover(half, [rest])
    // The collision boxes follow the leaf's angle, including at low frame
    // rates. On reaching a jamb collapse them into one so the navigator
    // sees the newly passable opening and invalidates its distance field.
    const turning = phase > 0 && phase < 1
    if (turning !== moving) {
      if (turning) floor.blocks.splice(floor.blocks.indexOf(rest), 1, ...sweep)
      else floor.blocks.splice(floor.blocks.indexOf(sweep[0]), sweep.length, rest)
      moving = turning
    }
    cover(angle, turning ? sweep : [rest])
  }
  function cover(angle: number, boxes: Rect[]) {
    const dx = (dir * Math.sin(angle) * 1.106) / boxes.length,
      dz = (dir * Math.cos(angle) * 1.106) / boxes.length
    for (const [i, rect] of boxes.entries()) {
      const u = x + i * dx,
        v = z + i * dz
      rect[0] = Math.min(u, u + dx) - 0.082
      rect[1] = Math.max(u, u + dx) + 0.082
      rect[2] = Math.min(v, v + dz) - 0.082
      rect[3] = Math.max(v, v + dz) + 0.082
    }
  }
  pose(0)
  return (active: Link | undefined, p: { x: number; z: number }, dt: number) => {
    const id = host.key + '/inner'
    if (!doorkeeper.automatic) {
      if (active !== link) doorkeeper.forget(id)
      const before = phase
      const next = clamp(phase + dt * (active === link && doorkeeper.may(id) ? 3.48 : -1.98))
      leaf.visible = active === link || next > 0
      if (active === link) doorkeeper.report({ id, x: link.x, z: link.z, yaw: half, half: radius }, next)
      if (next !== before || !byHand) pose(next, true)
      byHand = true
      return next !== before
    }
    byHand = false
    const entering = active === link
    const next = clamp(phase + dt * (entering ? 3.48 : -1.98))
    // On a direct room start there is no approach. Normal walking always
    // plays the whole swing, without jumping when crossing the threshold.
    const target = entering && !near && (p.z - host.z) * dir > 0.06 ? 1 : next
    near = entering
    // The exterior window preview has its own closed leaf. The live one is
    // hidden behind two closed passage doors while the suite is unloaded.
    leaf.visible = near || target > 0
    if (target === phase) return false
    pose(target)
    return true
  }
}
export function captainDoors(base: Group, floor: Floor, model: Craft) {
  const actions = links.map((link) => hingedLeaf(link, base, floor, model))
  return (link: Link | undefined, p: { x: number; z: number }, dt: number) => {
    let moving = false
    for (const step of actions) if (step(link, p, dt)) moving = true
    return moving
  }
}
