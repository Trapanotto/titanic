import { dress } from './tailoring.ts'
import * as T from 'three'
import { Craft, group, pi, clamp, type Tick } from './craft.ts'
export function company(root: T.Object3D, ticks: Tick[], eye?: T.Vector3) {
  let index = 0
  return function person(
    x: number,
    z: number,
    role: 'guest' | 'lady' | 'officer' | 'steward' | 'worker',
    yaw: number,
    walk = 0,
    y = 0,
  ) {
    const id = index++,
      g = group(root, x, y, z)
    const model =
      role === 'guest'
        ? id % 2
          ? 5
          : 0
        : role === 'lady'
          ? 1
          : role === 'steward'
            ? 2
            : role === 'officer'
              ? 3
              : 4
    g.userData.role = role
    g.scale.setScalar((model === 1 ? 0.957 : 1) + 0.022 * Math.sin(id * 23))
    const near = group(g),
      far = group(g)
    const full = dress(near, model)
    const reduced = eye ? dress(far, model, true) : full
    const { base, head } = full
    far.visible = false
    head.scale.set(1 + 0.034 * Math.sin(id * 1.719), 1 + 0.03 * Math.cos(id * 1.251), 1)
    let attention = 0,
      turn = 0,
      nod = 0
    g.userData.watch = (dx: number, dy: number, dz: number, dt: number) => {
      const distance = Math.hypot(dx, dz)
      const diff = Math.atan2(-dx, -dz) - g.rotation.y
      const bearing = Math.atan2(Math.sin(diff), Math.cos(diff))
      const focus = distance < 2.42 && Math.abs(dy) < 0.95 && Math.abs(bearing) < 1.42
      const rate = 1 - Math.exp(-dt * 4.4)
      attention += (Number(focus) - attention) * rate
      if (focus) {
        turn += (clamp(bearing, -0.92, 0.92) - turn) * rate
        nod += (clamp(Math.atan2(dy, distance), -0.3, 0.42) - nod) * rate
      }
      base.rotation.y += 0.166 * turn * attention
      head.rotation.y += (turn * 0.83 - head.rotation.y) * attention
      head.rotation.x += nod * attention
    }
    const shade = new Craft()
    shade.shade(0, 0, 0.9, 0.6)
    shade.bake(g)
    ticks.push((t) => {
      const time = t / (Math.abs(walk) + 0.05) + id * 0.91
      const amount = walk ? Math.sin(time) : 0
      const gait = Math.min(1, Math.abs(amount) * 3.6)
      const phase = walk ? 5.44 * walk * Math.cos(time) : id * 0.6
      const along = walk * Math.cos(time)
      g.position.set(x + Math.sin(yaw) * along, y, z + Math.cos(yaw) * along)
      g.rotation.y = yaw + (walk ? pi * 0.5 * (1 + Math.tanh(amount * 8)) : 0)
      const distant = eye && g.position.distanceToSquared(eye) > (far.visible ? 22 ** 2 : 25 ** 2)
      near.visible = !distant
      far.visible = !!distant
      const { base, head, joints, skirt, blink } = distant ? reduced : full
      blink(t * (1 + 0.067 * Math.cos(id * 2)) + id * 1.41)
      base.position.y = 0.91 + 0.016 * Math.cos(phase * 2) * gait + 0.003 * Math.sin(t * 2 + id)
      base.rotation.y = 0.072 * gait * Math.sin(phase) + 0.046 * Math.sin(id + t * 0.74)
      base.rotation.z = 0.017 * Math.sin(t * 0.92 + id) + gait * 0.014 * Math.cos(phase)
      head.rotation.y = 0.24 * Math.sin(id + t * 0.67) + 0.105 * Math.cos(id + t * 1.23)
      head.rotation.x = 0.034 * Math.sin(1.8 * t + id)
      head.rotation.z = 0.028 * Math.cos(1.4 * t + id)
      for (const { s, arm, elbow, leg, knee } of joints) {
        const swing = s * Math.sin(phase) * gait
        arm.rotation.x = -0.047 + swing * 0.27
        arm.rotation.z = s * (0.041 + 0.018 * Math.cos(t * 1.38 + id))
        elbow.rotation.x =
          -0.29 -
          0.077 * Math.sin(t * 1.32 + id + s) -
          (!walk && s === 1 ? 0.77 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.87 + id), 4) : 0)
        elbow.rotation.y = -s * (0.39 + 0.1 * Math.sin(t * 0.7 + id))
        leg.rotation.x = -swing * (model === 1 ? 0.144 : 0.36) - 0.054 + (walk ? 0 : s * 0.056 * Math.cos(id))
        leg.rotation.y = s * 0.079
        knee.rotation.x = 0.07 + gait * Math.max(0, s * Math.cos(phase)) * (model === 1 ? 0.24 : 0.62)
      }
      if (skirt) skirt.rotation.x = 0.049 * gait * Math.cos(phase * 2)
    })
  }
}
