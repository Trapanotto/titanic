import { cast, casting, type Company } from './cast.ts'
import { planted } from './gait.ts'
import { dress, stature } from './tailoring.ts'
import { bearing, equip, stanceNamed, type Stance } from './carried.ts'
import { restHand } from './seated.ts'
import { exchangeAt, pulse } from './dailyLife.ts'
import * as T from 'three'
import { onPhone } from './assets.ts'
import { Craft, dayglass, group, pi, clamp, type Tick } from './craft.ts'
import { traffic, type Site } from './errands.ts'
export { moveAmong } from './errands.ts'
// On a small screen buttons and fingers are lost sooner.
const sharp = onPhone() ? 0.5 : 1
// Each room begins with somebody else, else the same steward greets everywhere.
let rooms = 0
export function company(
  root: T.Object3D,
  ticks: Tick[],
  eye?: T.Vector3,
  site?: Site,
  kind: Company = false,
) {
  const assign = traffic(site, eye)
  const choose = casting(
    root,
    site === 'weather'
      ? 0
      : typeof site === 'function'
        ? 2
        : site
          ? Math.abs(Math.round(site.region[1] * 25 + site.region[3] * 8))
          : ++rooms,
    kind,
  )
  let index = 0
  return function person(
    x: number,
    z: number,
    role: 'guest' | 'lady' | 'officer' | 'steward' | 'worker',
    yaw: number,
    walk = 0,
    y = 0,
    // How the hands are held, see carried.ts. Otherwise by turns.
    stance?: string | Stance,
    // Somebody in particular instead of the next in the cast.
    someone?: number,
  ) {
    const id = index++,
      g = group(root, x, y, z)
    const identity = someone ?? choose(role)
    const member = cast[identity],
      model = member.coat
    g.userData.identity = identity
    g.userData.role = role
    const small = member.child ?? 1
    g.scale.setScalar(((model === 1 ? 0.957 : 1) + 0.022 * Math.sin(id * 23)) * small)
    const near = group(g),
      far = group(g)
    const full = dress(near, model, false, identity)
    const reduced = eye ? dress(far, model, true, identity) : full
    far.visible = false
    const hold = stance ? stanceNamed(stance) : bearing(role, id + Math.round(Math.abs(x * 3 + z)), walk > 0)
    equip(near, full.base, hold)
    if (eye) equip(far, reduced.base, hold)
    const { build, crown: grown } = stature(identity),
      // A child's head is nearly as big as its mother's.
      crown = grown * (1 + (1 - small) * 0.85)
    for (const body of eye ? [full, reduced] : [full]) {
      body.base.scale.set(build, 1, 1 + (build - 1) * 0.9)
      body.head.scale.set(
        (crown * (1 + 0.017 * Math.sin(id * 1.719))) / build,
        crown * (1 + 0.014 * Math.cos(id * 1.251)),
        crown / body.base.scale.z,
      )
    }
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
      const interaction = traveler.state.duty
      const personal =
        interaction === 'talk' || interaction === 'listen'
          ? 1.57
          : interaction === 'inspect' || interaction === 'watch'
            ? 1.92
            : 2.5
      const focus =
        distance < personal + (attention > 0.55 ? 0.27 : 0) && Math.abs(dy) < 0.96 && Math.abs(bearing) < 1.38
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
    const span = (model === 1 ? 0.803 : model === 5 ? 0.995 : 1.126) + 0.044 * Math.sin(id)
    const reach = (model === 1 ? 0.214 : role === 'steward' ? 0.31 : 0.273) + 0.027 * Math.cos(id * 3.31)
    const lean = (role === 'officer' ? 0.041 : model === 1 ? 0.048 : 0.071) + 0.01 * Math.sin(id * 2.08)
    const traveler = assign(id, g.position, yaw, walk, role, g.scale.x, span)
    g.userData.travel = traveler.state
    const footRotation = new T.Euler()
    const orientation = new T.Quaternion()
    const spot = new T.Vector3(),
      kept = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
    ticks.push((t, dt, period) => {
      const { body, feet, gait, counter, cycle, cushion, look, gesture } = traveler.advance(dt, period)
      if (site === 'weather') g.userData.stridePhase = cycle
      const steps = planted(body, feet, g.scale.x, counter, cushion)
      g.rotation.y = body.yaw
      const distant = eye && g.position.distanceToSquared(eye) > ((far.visible ? 12 : 15) * sharp) ** 2
      near.visible = !distant
      far.visible = !!distant
      const { base, head, joints, skirt, drape, blink } = distant ? reduced : full
      const beat = t * (0.944 + 0.104 * Math.sin(id * 1.632)) + id * 2.91
      const breathe = Math.sin(beat * 1.566) + 0.27 * Math.cos(beat * 2.642)
      const shift = Math.sin(beat * 0.69 + 0.627) + 0.174 * Math.sin(beat * 1.99)
      const { duty, started } = traveler.state
      const free = 1 - attention
      const cue = gesture * free
      const check = duty === 'watch' ? cue * Math.sin(clamp(started / 3.34) * pi) ** 2 : 0
      const inspect =
        duty === 'inspect'
          ? cue *
            (0.88 + 0.12 * Math.cos(beat * 2.19)) *
            (traveler.state.hold === Infinity ? clamp(0.4 + 0.91 * Math.cos(beat * 0.598)) : 1)
          : 0
      const lookout = duty === 'lookout' ? cue : 0
      const mate = !member.child && (duty === 'talk' || duty === 'listen') ? traveler.partner() : undefined
      const exchange = mate && exchangeAt(t, id, mate.id, body.x + mate.start.x)
      const speaking = exchange ? cue * exchange.voice : 0
      const listen = exchange ? cue * (1 - exchange.voice) : 0
      const response = (exchange?.nod ?? 0) * cue
      const emphasis = (exchange?.emphasis ?? 0) * cue
      const rapport = (exchange?.smile ?? 0) * cue
      const gaze = mate ? Math.atan2(mate.start.x - body.x, mate.start.z - body.z) - body.yaw : 0
      const toward = clamp(Math.atan2(Math.sin(gaze), Math.cos(gaze)), -0.78, 0.78) * cue
      const horizon =
        role === 'officer'
          ? lookout * pulse((started + id * 3.2) % 15, 2.3, 6.4, 0.89) * (1 - dayglass.uniforms.night.value)
          : 0
      const answer = Math.sin(beat * 1.79) ** 6
      const aside =
        toward +
        look * 0.83 +
        (lookout * 0.48 - 0.26 * horizon) * Math.sin(started * 0.86 - 0.94) -
        check * 0.28
      const down =
        check * 0.47 +
        inspect * 0.347 +
        listen * 0.046 * answer +
        response * 0.136 +
        speaking * 0.042 * Math.sin(3.31 * beat) -
        lookout * 0.091 +
        // What a boy finds worth watching goes on near the floor.
        (member.child ? 0.4 + 0.08 * Math.sin(beat * 0.4) : 0) * free

      const greeting = contact > 0.15 && contact < 1.24 ? Math.sin(((contact - 0.15) / 1.09) * pi) ** 2 : 0
      blink(
        t * (1 + 0.067 * Math.cos(id * 2)) + id * 1.41,
        eyeX + aside * 0.65 * free,
        eyeY - down * 0.55,
        Math.max(attention, Math.abs(aside), down),
        dt,
        speaking,
        rapport,
      )
      // Shoulders oppose the pelvis. Hands trail the shoulders, while
      // the neck steadies the head against the movement of the trunk.
      const shoulders = -steps[0].twist * 0.87 + 0.024 * counter
      const sway = 0.024 * counter - 0.008 * cycle
      const pitch = lean * gait + 0.28 * cushion
      base.rotation.y = shoulders + 0.052 * shift * (1 - attention) + 0.184 * turn + 0.16 * aside * free
      base.rotation.z = 0.013 * shift + sway
      base.position.x = steps[0].shift + 0.018 * shift * (1 - gait)
      base.position.y = steps[0].center + 0.014 + 0.0028 * breathe
      base.rotation.x =
        pitch + 0.036 * listen + 0.008 * breathe + 0.017 * greeting + 0.117 * inspect + 0.035 * check
      const scan =
        0.212 * Math.sin(beat * 0.57) + 0.167 * Math.cos(beat * 0.949) + 0.047 * Math.sin(beat * 1.63)
      head.rotation.y = (scan * (1 - 0.8 * gesture) + aside) * free + 0.732 * turn - 0.8 * shoulders
      head.rotation.x = 0.039 * breathe * free + 0.822 * nod + 0.079 * greeting - 0.76 * pitch + down
      head.rotation.z =
        0.029 * Math.cos(1.39 * beat) - 0.021 * attention * shift - 0.82 * sway + 0.062 * response
      for (const { s, arm, elbow, leg, knee, wrist, ankle } of joints) {
        const step = steps[s < 0 ? 0 : 1]
        leg.position.set(step.hipX, step.height, step.hipZ)
        leg.rotation.set(step.hip, 0, step.roll, 'ZXY')
        knee.rotation.x = step.knee
        orientation.setFromEuler(footRotation.set(step.ankle, step.yaw, 0, 'YXZ'))
        ankle.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert().multiply(orientation)
        const signal =
          s === (id % 2 ? 1 : -1)
            ? speaking * (0.32 + 0.53 * answer) +
              (1 - gait) * greeting * 0.47 +
              inspect * 0.26 +
              emphasis * 0.51
            : 0
        const formal = model === 2 || model === 3 ? gesture : 0
        const working = model === 4 ? 1 - gait : 0
        const carrying =
          inspect * (s === 1 ? 0.72 : 0.32) + working * (s === 1 ? 0.18 : 0.07) * (0.6 + 0.4 * shift)
        const rest = (model === 1 ? 0.294 : model === 4 ? 0.317 : 0.182) + formal * 0.54 + 0.66 * carrying
        const swing = s * (cycle + 0.147 * counter)
        const bend = 0.088 * gait + 0.142 * Math.max(0, s * (cycle + 0.36 * counter))
        arm.rotation.x = -reach * swing + 0.147 * gait - 0.026 + 0.022 * breathe - 0.208 * carrying
        arm.rotation.y = elbow.rotation.z = 0
        arm.rotation.z =
          s *
          (0.054 +
            working * 0.015 +
            0.019 * Math.cos(beat * 1.38) +
            signal * 0.118 -
            formal * 0.033 -
            0.032 * swing)
        elbow.rotation.order = 'YXZ'
        elbow.rotation.x = -rest - 0.076 * Math.sin(beat * 1.28 + s) - signal - bend
        elbow.rotation.y = -s * (0.195 + formal * 0.61 + 0.12 * Math.sin(beat * 0.788) + signal * 0.39)
        wrist.rotation.x = 0.055 * Math.sin(beat * 1.5 + s) - signal * 0.152 + 0.057 * s * counter
        wrist.rotation.z = -s * (0.093 + 0.064 * Math.sin(beat * 0.87 + s) + signal * 0.204)
        wrist.rotation.y =
          -s * (0.158 + 0.42 * signal + 0.076 * Math.cos(beat * 0.744 + s)) + 0.31 * s * carrying
        if (s === (id % 2 ? 1 : -1)) {
          arm.rotation.x -= 0.28 * emphasis
          elbow.rotation.y -= s * 0.24 * emphasis
          wrist.rotation.y += s * 0.67 * emphasis
        }
        // Raise a hand to shade the eyes, scan the horizon, lower it.
        if (s < 0 && horizon) {
          arm.rotation.x += (-1.82 - arm.rotation.x) * horizon
          arm.rotation.z += (0.16 - arm.rotation.z) * horizon
          elbow.rotation.x += (-1.568 - elbow.rotation.x) * horizon
          elbow.rotation.y += (0.225 - elbow.rotation.y) * horizon
          wrist.rotation.z += (1.34 - wrist.rotation.z) * horizon
          wrist.rotation.y += (0.225 - wrist.rotation.y) * horizon
        }
        const fingers = wrist.morphTargetInfluences
        if (fingers) {
          const relax = 0.31 + 0.092 * Math.sin(beat * 1.37 + s) + 0.082 * gait
          const cup = clamp(relax + 0.18 * listen + 0.37 * carrying + 0.34 * check - 0.38 * signal)
          const rate = 1 - Math.exp(-dt * 9.7)
          fingers[0] += (cup - fingers[0]) * rate
          fingers[1] += (signal * (1 - 0.6 * carrying) - fingers[1]) * rate
        }
        // On the listening beat, relax one forearm across the waistcoat.
        if (exchange && s === 1) {
          const settle = listen * (0.66 + 0.21 * Math.cos(beat * 0.938))
          arm.rotation.x -= settle * 0.131
          elbow.rotation.x -= settle * 1.289
          elbow.rotation.y -= settle * 0.75
          wrist.rotation.z -= settle * 0.3
        }
        // Bring up the left cuff, turn the wrist to catch the light.
        if (s < 0 && check) {
          arm.rotation.x -= check * 0.54
          arm.rotation.z -= check * 0.11
          elbow.rotation.x -= check * (1.33 - formal * 0.35)
          elbow.rotation.y += check * (0.57 - formal * 0.41)
          wrist.rotation.y += check * 1.17
        }
        const grip = s < 0 ? hold.right : hold.left
        if (grip) {
          // Free hands still point, wave and look at the watch.
          // From behind the back the way to the front would lead through the coat.
          const behind = grip.at[2] < 0
          const shading = s < 0 ? horizon : 0
          const busy = behind ? shading : Math.max(signal * 1.7, s < 0 ? check : 0, shading, inspect * 1.2)
          const weight = grip.firm ? 1 : 1 - clamp(busy)
          if (weight > 0.001) {
            const bones = [arm, elbow, wrist]
            for (let i = 0; i < 3; i++) kept[i].copy(bones[i].quaternion)
            const [out, up, ahead] = grip.at
            if (hold.still && grip.firm) spot.set(s * out, up + 0.93, ahead)
            else
              spot
                .set(s * out, up, ahead)
                .applyQuaternion(base.quaternion)
                .add(base.position)
            restHand(
              { s, arm, elbow, wrist },
              base,
              spot,
              grip.inward,
              grip.pitch - 0.02 * breathe,
              grip.roll,
              grip.pole,
            )
            if (weight < 1) for (let i = 0; i < 3; i++) bones[i].quaternion.slerp(kept[i], 1 - weight)
            if (fingers) fingers[0] += ((grip.curl ?? 0.3) - fingers[0]) * weight
          }
        }
      }
      if (skirt) {
        skirt.rotation.x = -0.017 * gait * Math.abs(counter) + 0.012 * breathe - base.rotation.x * 0.73
        skirt.rotation.z = -sway - 0.014 * counter
        skirt.rotation.y = -shoulders + 0.31 * steps[0].twist
        if (drape) {
          for (let j = 0; j < 2; j++) {
            const swing = steps[j].swing
            const draped = clamp(0.17 * gait + Math.max(0, swing) * 1.13)
            drape[j] += (draped - drape[j]) * (1 - Math.exp(-dt * (draped > drape[j] ? 21 : 7.2)))
          }
          drape[2] += (0.79 * counter + 0.12 * shift - drape[2]) * (1 - Math.exp(-dt * 5.3))
        }
      }
    })
  }
}
