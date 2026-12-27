import { doorOffset, type Frame } from './aDoors.ts'
import { gateStyle, hingeDepth } from './gateLeaf.ts'
import type { Gateway } from './gateways.ts'
import type { Walker } from './passages.ts'
import type { Floor } from './walk.ts'
import { doorkeeper } from './doorkeeper.ts'

const limit = Math.PI * 0.515
// How far an open leaf and the visitor's shoulder extend into the room.
const leafReach = 1.426
function smooth(x: number) {
  const r = Math.max(0, Math.min(1, x))
  return r * r * (3 - 2 * r)
}
// The physical hinge is always on the left jamb as seen from the room.
// Passing through the portal reverses both offsets, never the door's pose.
export function roomOffsets(link: Gateway, p: { x: number; z: number }) {
  const { depth, side } = doorOffset(link.here, p)
  const s = link.fromHall ? -1 : 1
  return { depth: depth * s, side: side * s }
}
export function pin(frame: Frame, turn: number) {
  const c = Math.cos(frame.yaw),
    s = Math.sin(frame.yaw)
  return {
    x: frame.x - 0.55 * c + hingeDepth * s,
    z: frame.z + 0.55 * s + hingeDepth * c,
    yaw: frame.yaw - limit * turn,
  }
}

export class GateSwing {
  private gate?: Gateway['gate']
  private room?: Frame
  private position = 0
  private hold = 0
  get turn() {
    return smooth(this.position)
  }
  belongs(link: Gateway) {
    return this.same(link)
  }
  private same(link: Gateway) {
    const f = link.fromHall ? link.there : link.here
    return this.gate === link.gate && this.room?.x === f.x && this.room.z === f.z && this.room.yaw === f.yaw
  }
  aperture(link: Gateway, p: Walker, dt: number) {
    const { depth, side } = roomOffsets(link, p)
    const distance = Math.abs(depth)
    const near = Math.abs(side)
    if (!this.same(link)) {
      if (this.gate && this.gate !== link.gate) doorkeeper.forget(this.gate.key)
      this.gate = link.gate
      this.room = link.fromHall ? link.there : link.here
      this.position = this.hold = 0
    }
    // Ease towards the open limit, then hold through the return path.
    // Minimum clearance also covers sprinting and a frame after loading.
    const facing = Math.cos(p.yaw - link.here.yaw)
    // Someone at the helm has their back to the chart-room door. Keep a
    // closed leaf at rest until they turn or actually back into the opening.
    if (
      !link.fromHall &&
      link.gate.target === 'bridge' &&
      this.position === 0 &&
      facing < -0.38 &&
      distance > 0.53
    )
      return false
    // The open G-deck leaf spans the foot of the squash gallery stairs.
    // Let it close when someone turns toward the stairs instead of exiting.
    const passingStairs =
      !link.fromHall &&
      link.gate.target === 'squash' &&
      link.gate.deck === 7 &&
      distance > 0.55 &&
      (facing < 0.8 || side < -0.26)
    const approaching = near < 0.91 && distance < 2.427 && facing > 0.28
    const inPassage = near < 0.727 && distance < 1.523
    const pastShoulder = this.position > 0.43 && near < 0.932 && distance < 1.734
    const { key } = link.gate
    const allowed = doorkeeper.may(key)
    if (allowed && !passingStairs && (approaching || inPassage || pastShoulder)) this.hold = 0.179
    else this.hold = Math.max(0, this.hold - dt)
    const forward = this.hold > 0
    // A door opened by hand takes its time. The visitor waits in front of it.
    const guard =
      !doorkeeper.automatic || passingStairs
        ? 0
        : smooth((1.076 - near) / 0.373) * smooth((2.039 - distance) / 0.642)
    const fade = Math.min(1, (2.91 - distance) / 0.35, (1.443 - near) / 0.421)
    const before = this.position
    this.position = Math.max(
      guard,
      Math.min(Math.max(0, fade), this.position + dt * (forward ? 2.19 : -1.89)),
    )
    if (fade <= 0 || (before > 0 && this.position === 0)) doorkeeper.forget(key)
    // A closed porthole still needs the camera in the adjacent room.
    return this.turn > 0.0001 || gateStyle(link.gate) !== 'salon'
  }
  constrain(link: Gateway, p: Walker, x: number, z: number, f: Floor) {
    if (link.fromHall) return
    const a = doorOffset(link.here, { x, z }),
      b = doorOffset(link.here, p)
    // The open leaf extends from the jamb into the room. Slide along its
    // face, keeping the near plane outside the brass knob and raised panel.
    if (b.depth < -0.023 || b.depth > leafReach || b.side > -0.256 || b.side < -1.053) return
    if (!this.same(link) || this.turn < 0.73) return
    const wall = -0.55 - 0.046 * (b.depth - hingeDepth)
    const limit = a.side < -0.55 - 0.046 * (a.depth - hingeDepth) ? wall - 0.289 : wall + 0.289
    if ((b.side - limit) * (a.side < -0.55 - 0.046 * (a.depth - hingeDepth) ? -1 : 1) >= 0) return
    let side = limit - b.side,
      depth = 0
    // Someone passing by has to get around the leaf, not stand against it.
    // Turn their sideways step along its face, and hold them off its edge
    // when they come back in line.
    const across = Math.abs(b.side - a.side)
    if (a.depth >= leafReach) {
      side = 0
      depth = leafReach + 0.001 - b.depth
    } else if (across > 1.5 * Math.abs(b.depth - a.depth)) depth = across
    const u = p.x + side * Math.cos(link.here.yaw) + depth * Math.sin(link.here.yaw)
    const v = p.z - side * Math.sin(link.here.yaw) + depth * Math.cos(link.here.yaw)
    if (f.clear(u, v)) {
      p.x = u
      p.z = v
    } else {
      p.x = x
      p.z = z
    }
  }
}
