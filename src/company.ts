import { stride } from './gait.ts'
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
    far.visible = false
    full.head.scale.set(1 + 0.024 * Math.sin(id * 1.719), 1 + 0.02 * Math.cos(id * 1.251), 1)
    let attention = 0,
      turn = 0,
      nod = 0,
      eyeX = 0,
      eyeY = 0,
      contact = 0
    g.userData.watch = (dx: number, dy: number, dz: number, dt: number) => {
      const distance = Math.hypot(dx, dz)
      const diff = Math.atan2(-dx, -dz) - g.rotation.y
      const bearing = Math.atan2(Math.sin(diff), Math.cos(diff))
      const pitch = Math.atan2(dy, distance)
      const focus =
        distance < (attention > 0.55 ? 2.77 : 2.5) && Math.abs(dy) < 0.96 && Math.abs(bearing) < 1.38
      contact = focus ? contact + dt : 0
      // Glance first, then turn towards the visitor. Break eye contact briefly
      // during a long encounter rather than staring straight through them.
      const glance = contact > 4.6 && contact % 5.27 > 4.36
      const engage = focus ? (glance ? 0.54 : 1) : 0
      const rate = 1 - Math.exp(-dt * 5.4)
      attention += (engage - attention) * rate
      const headTurn = clamp(bearing, -1.04, 1.04) * (glance ? 0.89 : 1)
      turn += ((focus ? headTurn : 0) - turn) * rate
      nod += ((focus ? clamp(pitch, -0.327, 0.421) : 0) - nod) * rate
      eyeX = focus ? clamp((bearing - turn * 0.892) * 2.2 + (glance ? 0.465 : 0), -0.784, 0.784) : 0
      eyeY = focus ? clamp((nod * 0.822 - pitch) * 2.5 - (glance ? 0.458 : 0), -0.647, 0.647) : 0
    }
    const shade = new Craft()
    shade.shade(0, 0, 0.9, 0.6)
    shade.bake(g)
    ticks.push((t, dt) => {
      const radius = Math.abs(walk)
      const time = t / (radius + 0.05) + id * 0.91
      const amount = walk ? Math.sin(time) : 0
      const gait = clamp(Math.abs(amount) * 4.3)
      const along = walk * Math.cos(time)
      const distance = radius * (2 * Math.floor(time / pi) + 1 - Math.cos(time % pi))
      const span = (model === 1 ? 0.843 : model === 5 ? 0.995 : 1.126) + 0.044 * Math.sin(id)
      const phase = (distance / span) % 1
      g.position.set(x + Math.sin(yaw) * along, y, z + Math.cos(yaw) * along)
      g.rotation.y = yaw + (walk ? pi * 0.5 * (1 + Math.tanh(amount * Math.sign(walk) * 9)) : 0)
      const distant = eye && g.position.distanceToSquared(eye) > (far.visible ? 22 ** 2 : 25 ** 2)
      near.visible = !distant
      far.visible = !!distant
      const { base, head, joints, skirt, blink } = distant ? reduced : full
      const beat = t * (0.944 + 0.104 * Math.sin(id * 1.632)) + id * 2.91
      const breathe = Math.sin(beat * 1.566) + 0.27 * Math.cos(beat * 2.642)
      const shift = Math.sin(beat * 0.69 + 0.627) + 0.174 * Math.sin(beat * 1.99)
      const counter = Math.sin(phase * 2 * pi) * gait
      const greeting = contact > 0.15 && contact < 1.24 ? Math.sin(((contact - 0.15) / 1.09) * pi) ** 2 : 0
      blink(t * (1 + 0.067 * Math.cos(id * 2)) + id * 1.41, eyeX, eyeY, attention, dt)
      base.rotation.y = 0.085 * counter + 0.052 * shift * (1 - attention) + 0.184 * turn
      base.rotation.z = 0.013 * shift + 0.011 * counter
      base.position.x = 0.014 * counter + 0.018 * shift * (1 - gait)
      base.rotation.x = 0.018 * gait + 0.008 * breathe + 0.017 * greeting
      const free = 1 - attention
      const scan =
        0.212 * Math.sin(beat * 0.57) + 0.167 * Math.cos(beat * 0.949) + 0.047 * Math.sin(beat * 1.63)
      head.rotation.y = scan * free + 0.732 * turn - 0.078 * counter
      head.rotation.x = 0.039 * breathe * free + 0.822 * nod + 0.079 * greeting - 0.024 * gait
      head.rotation.z = 0.029 * Math.cos(1.39 * beat) - 0.021 * attention * shift
      for (const { s, arm, elbow, leg, knee, wrist, ankle } of joints) {
        const step = stride(phase, span, gait, s)
        base.position.y = step.height + 0.014 + 0.0028 * breathe
        leg.position.y = step.height
        leg.rotation.x = step.hip
        leg.rotation.y = s * (0.063 - 0.041 * gait)
        knee.rotation.x = step.knee
        ankle.rotation.x = step.ankle
        const signal =
          !walk && s === (id % 2 ? 1 : -1) ? Math.sin(beat * 0.473) ** 12 * 0.67 + greeting * 0.51 : 0
        const formal = !walk && (model === 2 || model === 3)
        const rest = formal ? 0.722 : model === 1 ? 0.294 : 0.182
        arm.rotation.x = 0.183 * step.swing - 0.026 + 0.022 * breathe
        arm.rotation.z = s * (0.054 + 0.019 * Math.cos(beat * 1.38) + signal * 0.118 - (formal ? 0.033 : 0))
        elbow.rotation.order = 'YXZ'
        elbow.rotation.x = -rest - 0.076 * Math.sin(beat * 1.28 + s) - signal - 0.126 * Math.max(0, -step.swing)
        elbow.rotation.y = -s * (formal ? 0.96 : 0.195 + 0.12 * Math.sin(beat * 0.788) + signal * 0.39)
        wrist.rotation.x = 0.055 * Math.sin(beat * 1.5 + s) - signal * 0.152
        wrist.rotation.z = -s * (0.093 + 0.064 * Math.sin(beat * 0.87 + s) + signal * 0.204)
        wrist.rotation.y = -s * (0.158 + 0.19 * signal + 0.076 * Math.cos(beat * 0.744 + s))
      }
      if (skirt) {
        skirt.rotation.x = 0.028 * gait * Math.cos(phase * 4 * pi) + 0.012 * breathe
        skirt.rotation.z = -0.022 * counter
      }
    })
  }
}
