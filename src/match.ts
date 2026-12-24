import * as T from 'three'
import { Craft, clamp, group, pi, type Tick } from './craft.ts'
import { dress, stature } from './tailoring.ts'
import { planted } from './gait.ts'
import {
  aim,
  ballAt,
  behind,
  chance,
  clearSpot,
  fly,
  reach,
  type Flight,
  type Spot,
  type Stroke,
} from './rally.ts'
import type { Sound } from './sound.ts'

// Two gentlemen on the squash court. They play one rally after another, stop
// when a visitor walks into the game and wait until the court is free again.
type Foot = Spot & { yaw: number; up: number; tilt: number }
type Player = {
  root: T.Group
  body: ReturnType<typeof dress>
  racket: T.Group
  x: number
  z: number
  vx: number
  vz: number
  yaw: number
  goal: Spot
  feet: Foot[]
  moving: number
  swing: { t: number; time: number; from: Foot } | undefined
  // The stroke being played: when, on which side, and where the ball will be.
  stroke?: { at: number; hand: 1 | -1; ball: T.Vector3; serve?: boolean }
  hand: T.Vector3
  aim: T.Vector3
  low: number
}
const front = pi
const floorY = 0

// Keys of a stroke: seconds before or after the ball is hit, where the palm is
// and where the racket points. Local to the player, who looks along +z.
type Key = [t: number, palm: T.Vector3, racket: T.Vector3]
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const ready: [T.Vector3, T.Vector3] = [v(-0.12, 1.03, 0.36), v(0.3, 0.74, 0.5)]
const rest: [T.Vector3, T.Vector3] = [v(-0.29, 0.84, 0.12), v(-0.1, -0.62, 0.72)]
function keys(hand: 1 | -1, palm: T.Vector3, racket: T.Vector3): Key[] {
  return hand > 0
    ? [
        [-0.62, ...ready],
        [-0.24, v(-0.4, 1.42, -0.2), v(-0.2, 0.86, -0.42)],
        [0, palm, racket],
        [0.17, v(0.2, 1.24, 0.4), v(0.62, 0.42, 0.44)],
        [0.34, v(0.24, 1.42, 0.24), v(0.42, 0.78, -0.3)],
        [0.8, ...ready],
      ]
    : [
        [-0.62, ...ready],
        [-0.24, v(0.2, 1.3, 0.16), v(0.5, 0.74, -0.42)],
        [0, palm, racket],
        [0.17, v(-0.46, 1.2, 0.36), v(-0.62, 0.36, 0.42)],
        [0.34, v(-0.52, 1.36, 0.16), v(-0.5, 0.8, -0.2)],
        [0.8, ...ready],
      ]
}
const p0 = new T.Vector3(),
  p1 = new T.Vector3()
function along(list: Key[], t: number, which: 1 | 2, out: T.Vector3) {
  let i = 0
  while (i < list.length - 2 && t > list[i + 1][0]) i++
  const a = list[i],
    b = list[i + 1],
    span = b[0] - a[0],
    u = clamp((t - a[0]) / span)
  const slope = (j: number, into: T.Vector3) => {
    const k = list[j - 1],
      n = list[j + 1]
    return k && n
      ? into
          .copy(n[which])
          .sub(k[which])
          .multiplyScalar(span / (n[0] - k[0]))
      : into.set(0, 0, 0)
  }
  slope(i, p0)
  slope(i + 1, p1)
  const uu = u * u,
    uuu = uu * u
  return out
    .copy(a[which])
    .multiplyScalar(2 * uuu - 3 * uu + 1)
    .addScaledVector(p0, uuu - 2 * uu + u)
    .addScaledVector(b[which], 3 * uu - 2 * uuu)
    .addScaledVector(p1, uuu - uu)
}

const upper = 0.283,
  lower = 0.33
const inverse = new T.Matrix4(),
  basis = new T.Matrix4(),
  q = new T.Quaternion(),
  ax = new T.Vector3(),
  ay = new T.Vector3(),
  az = new T.Vector3(),
  shoulder = new T.Vector3(),
  target = new T.Vector3(),
  bow = new T.Vector3(),
  point = new T.Vector3()
type Joint = ReturnType<typeof dress>['joints'][number]
// Bends shoulder and elbow so that the palm reaches `palm`, given in the space
// of the trunk. The elbow keeps below and a little behind.
function reachFor({ arm, elbow, wrist, s }: Joint, palm: T.Vector3, racket?: T.Vector3) {
  shoulder.copy(arm.position)
  target.copy(palm).sub(shoulder)
  const far = Math.min(target.length(), upper + lower - 0.006)
  target.normalize()
  const cos = clamp((upper ** 2 + far ** 2 - lower ** 2) / (2 * upper * far), -1, 1)
  bow.set(s * 0.5, -1, -0.55)
  bow.addScaledVector(target, -bow.dot(target)).normalize()
  point
    .copy(target)
    .multiplyScalar(cos * upper)
    .addScaledVector(bow, Math.sqrt(1 - cos * cos) * upper)
  const inner = Math.acos(clamp((upper ** 2 + lower ** 2 - far ** 2) / (2 * upper * lower), -1, 1))
  ay.copy(point).multiplyScalar(-1 / upper)
  // Where the forearm goes, seen from the upper arm.
  az.copy(target).multiplyScalar(far).sub(point).normalize()
  const fore = ax.copy(az)
  az.addScaledVector(ay, -az.dot(ay)).normalize()
  const forearm = bow.copy(fore)
  ax.crossVectors(ay, az)
  arm.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, az))
  elbow.rotation.set(inner - pi, 0, 0)
  if (!racket) return
  // Turn the hand about the forearm until the handle lies across the palm.
  q.copy(arm.quaternion).multiply(elbow.quaternion).invert()
  az.copy(racket).addScaledVector(forearm, -racket.dot(forearm)).normalize().applyQuaternion(q)
  wrist.rotation.set(0, Math.atan2(az.x, az.z), 0)
}

export function squashMatch(root: T.Group, ticks: Tick[], shape: Craft, W: number, L: number) {
  const random = chance(1912)
  // Baking empties the shape, so the second racket is a copy of the first.
  const made = new T.Group()
  shape.bake(made)
  const players: Player[] = [27, 28].map((identity, i) => {
    const g = group(root, i ? -0.85 : 0.9, floorY, 0.6)
    g.userData.identity = identity
    g.userData.role = 'guest'
    // They look after the ball themselves.
    g.userData.watch = () => {}
    g.rotation.order = 'YXZ'
    const near = group(g)
    const body = dress(near, 4, false, identity)
    const { build, crown } = stature(identity)
    body.base.scale.set(build, 1, 1 + (build - 1) * 0.9)
    body.head.scale.set(crown / build, crown, crown / body.base.scale.z)
    const shade = new Craft()
    shade.shade(0, 0, 0.9, 0.6)
    shade.bake(g)
    const racket = i ? made.clone() : made
    g.add(racket)
    const { x, z } = g.position
    const feet = [-1, 1].map((s) => ({ x: x - s * 0.13, z, yaw: front, up: 0, tilt: 0 }))
    return {
      root: g,
      body,
      racket,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw: front,
      goal: { x, z },
      feet,
      moving: i,
      swing: undefined,
      hand: rest[0].clone(),
      aim: rest[1].clone(),
      low: 0,
    }
  })
  const rubber = new Craft()
  rubber.ball(0x1b1a19, 0, 0, 0, 0.026)
  const ball = new T.Group()
  rubber.bake(ball)
  root.add(ball)

  let clock = 0,
    phase: 'pause' | 'fetch' | 'serve' | 'rally' = 'pause',
    since = 0,
    server = 0,
    turn = 0,
    strokes = 0,
    wanted = 0,
    flight: Flight | undefined,
    launched = 0,
    heard = 0,
    next: Stroke | undefined,
    pause = 1.4
  const place = v(0.9, 0.03, 0.4)
  let visitor: { x: number; z: number } | undefined, audio: Sound | undefined
  root.userData.match = (who: { x: number; z: number }, sound: Sound) => {
    visitor = who
    audio = sound
  }
  const other = (i: number) => players[1 - i]
  const noise = (hz: number, to: number, loud: number, length: number) => {
    if (!audio || !visitor) return
    const near = 1 / (1 + 0.14 * Math.hypot(place.x - visitor.x, place.z - visitor.z))
    audio.tone(hz, to, loud * near, length, true)
  }
  // The visitor stands in the game, not at the back or on the gallery.
  const disturbed = () =>
    !!visitor && root.visible && visitor.z < 2.3 && visitor.z > -L && Math.abs(visitor.x) < W
  const strike = (i: number) => {
    const p = players[i],
      o = other(i)
    const from = [place.x, place.y, place.z]
    const lost = ++strokes >= wanted
    const shot = aim(from, p, o, W, L, random, lost) ?? aim(from, p, o, W, L, random, true)!
    flight = shot.flight
    next = shot.next
    launched = clock
    heard = 0
    noise(1180, 420, 0.3, 0.055)
    if (next) {
      turn = 1 - i
      o.goal = next.stand
      o.stroke = { at: clock + next.t, hand: next.hand, ball: v(next.x, next.y, next.z) }
      p.goal = clearSpot(p, o, next.stand)
    } else {
      // Too far away: the other one starts for it and gives up.
      const [bx, , bz] = ballAt(flight, 1.1)
      o.goal = { x: o.x + (bx - o.x) * 0.45, z: clamp(o.z + (bz - o.z) * 0.45, -2.4, 1.7) }
      phase = 'pause'
      since = clock
      pause = 3.1
      server = i
    }
  }
  function direct() {
    const p = players[server],
      o = other(server)
    if (phase === 'pause') {
      if (clock - since > 1 && flight) {
        // Stroll towards where the ball comes to rest.
        const [bx, , bz] = ballAt(flight, 9)
        const side = bx > p.x ? 1 : -1
        p.goal = {
          x: clamp(bx - side * 0.5, 0.45 - W, W - 0.45),
          z: clamp(bz + 0.22, 0.45 - L, 1.9),
        }
        o.goal = { x: -1.05 * Math.sign(p.goal.x || 1), z: 0.9 }
      }
      if (clock - since < pause || disturbed()) return
      phase = flight ? 'fetch' : 'serve'
      since = clock
    } else if (phase === 'fetch') {
      const near = Math.hypot(p.x - p.goal.x, p.z - p.goal.z) < 0.12
      if (!near) since = clock
      if (clock - since > 1.1) {
        flight = undefined
        phase = 'serve'
        since = clock
        p.goal = { x: 1.15, z: 0.75 }
        o.goal = { x: -1.05, z: 1.05 }
      }
    } else if (phase === 'serve') {
      if (disturbed()) {
        since = clock
        return
      }
      p.goal = { x: 1.15, z: 0.75 }
      o.goal = { x: -1.05, z: 1.05 }
      const there = [p, o].every((a) => Math.hypot(a.x - a.goal.x, a.z - a.goal.z) < 0.1)
      if (!there) since = clock
      else if (clock - since > 1.2 && !p.stroke) {
        p.stroke = {
          at: clock + 0.75,
          hand: 1,
          ball: v(p.x + reach * 0.86, 0.98, p.z - behind),
          serve: true,
        }
        strokes = 0
        wanted = 5 + Math.floor(random() * 9)
      }
    }
  }
  const look = v(0, 1, 0)
  function carry(p: Player, dt: number, playing: boolean) {
    // Run, brake in time and stop at the goal.
    const dx = p.goal.x - p.x,
      dz = p.goal.z - p.z,
      way = Math.hypot(dx, dz)
    const pace = Math.min(playing ? 3.5 : 1.25, Math.sqrt(2 * 5.2 * way) * 0.8, way * 7)
    const wx = way > 1e-4 ? (dx / way) * pace : 0,
      wz = way > 1e-4 ? (dz / way) * pace : 0
    const change = Math.min(1, ((playing ? 17 : 5) * dt) / Math.max(1e-4, Math.hypot(wx - p.vx, wz - p.vz)))
    p.vx += (wx - p.vx) * change
    p.vz += (wz - p.vz) * change
    p.x = clamp(p.x + p.vx * dt, 0.34 - W, W - 0.34)
    p.z = clamp(p.z + p.vz * dt, 0.4 - L, 2.6)
    // The feet follow one after the other. Each stays put until it is needed.
    const speed = Math.hypot(p.vx, p.vz)
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    const wide = playing ? 0.19 : 0.11
    const ahead = 0.2 * Math.min(speed, 3.4)
    const wish = (i: number) => {
      const side = i ? wide : -wide
      return {
        x: p.x + side * c + (speed > 0.05 ? (p.vx / speed) * ahead : 0),
        z: p.z - side * s + (speed > 0.05 ? (p.vz / speed) * ahead : 0),
        yaw: p.yaw + (i ? 0.16 : -0.16),
      }
    }
    if (p.swing) {
      const f = p.feet[p.moving],
        a = p.swing.from,
        w = wish(p.moving)
      p.swing.t += dt / p.swing.time
      const t = Math.min(1, p.swing.t),
        u = t * t * (3 - 2 * t)
      f.x = a.x + (w.x - a.x) * u
      f.z = a.z + (w.z - a.z) * u
      f.yaw = a.yaw + Math.atan2(Math.sin(w.yaw - a.yaw), Math.cos(w.yaw - a.yaw)) * u
      f.up = (0.035 + 0.022 * Math.min(speed, 3)) * Math.sin(t * pi) ** 2
      f.tilt = 0.32 * Math.min(1, speed / 2) * Math.sin(t * pi) * (1 - t)
      if (t === 1) {
        f.up = f.tilt = 0
        p.swing = undefined
        if (speed > 1.6) noise(150, 70, 0.045, 0.06)
      }
    }
    if (!p.swing) {
      const off = p.feet.map((f, i) => {
        const w = wish(i)
        return Math.hypot(f.x - w.x, f.z - w.z) + 0.16 * Math.abs(Math.sin((f.yaw - w.yaw) / 2))
      })
      const i = off[1 - p.moving] > 0.075 ? 1 - p.moving : off[p.moving] > 0.075 ? p.moving : -1
      if (i >= 0) {
        p.moving = i
        p.swing = { t: 0, time: clamp(0.36 - 0.055 * speed, 0.17, 0.36), from: { ...p.feet[i] } }
      }
    }
    return speed
  }
  const palm = new T.Vector3(),
    racket = new T.Vector3()
  function pose(p: Player, i: number, t: number, dt: number) {
    const { stroke } = p
    const playing = phase === 'rally'
    const speed = carry(p, dt, playing)
    const holds = i === server && phase === 'serve'
    // Side on to the ball while it is struck, facing the front wall otherwise.
    let face = front
    const s = stroke ? clock - stroke.at : 9
    const near = stroke ? clamp((s + 0.62) / 0.3) * clamp((0.75 - s) / 0.35) : 0
    if (!playing && !stroke && speed > 0.25) face = Math.atan2(p.vx, p.vz)
    if (!playing && speed <= 0.25 && disturbed() && visitor)
      face = Math.atan2(visitor.x - p.x, visitor.z - p.z)
    // The body unwinds through the stroke.
    const wind = stroke ? 0.95 - 1.15 * clamp((s + 0.2) / 0.4) : 0
    if (stroke) face = front - stroke.hand * near * wind
    const bend = Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw))
    p.yaw += bend * (1 - Math.exp(-dt * (playing || stroke ? 15 : 5)))
    const gather = phase === 'fetch' && i === server ? Math.sin(clamp((clock - since) / 1.1) * pi) ** 2 : 0
    const crouch = (playing ? 0.055 : 0.004) + near * 0.07 + gather * 0.2
    p.low += (crouch - p.low) * (1 - Math.exp(-dt * 11))
    const steps = planted({ x: p.x, z: p.z, yaw: p.yaw }, p.feet, 1, 0, p.low)
    p.root.position.set(p.x, floorY, p.z)
    p.root.rotation.y = p.yaw
    const { base, head, joints, blink } = p.body
    const breath = Math.sin(t * (playing ? 4.4 : 2.6) + i * 2)
    base.position.x = steps[0].shift
    base.position.y = steps[0].center + 0.014 + 0.003 * breath
    base.rotation.set(
      0.05 + (playing ? 0.17 : 0) + near * 0.13 + gather * 0.75 + 0.01 * breath,
      stroke ? -stroke.hand * near * wind * 0.5 : -steps[0].twist * 0.7,
      0,
    )
    for (const { s: side, leg, knee, ankle } of joints) {
      const step = steps[side < 0 ? 0 : 1]
      leg.position.set(step.hipX, step.height, step.hipZ)
      leg.rotation.set(step.hip, 0, step.roll, 'ZXY')
      knee.rotation.x = step.knee
      q.setFromEuler(new T.Euler(step.ankle, step.yaw, 0, 'YXZ'))
      ankle.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert().multiply(q)
    }
    base.updateMatrix()
    inverse.copy(base.matrix).invert()
    // Racket arm.
    if (stroke) {
      const c = Math.cos(p.yaw),
        sn = Math.sin(p.yaw)
      const bx = stroke.ball.x - p.x,
        bz = stroke.ball.z - p.z
      // The ball as the player sees it.
      const ball = v(bx * c - bz * sn, stroke.ball.y, bx * sn + bz * c)
      const from = v(-0.18 * stroke.hand, 1.28, 0)
      const line = ball.clone().sub(from)
      line.y *= 0.55
      line.normalize()
      const list = keys(stroke.hand, ball.clone().addScaledVector(line, -0.385), line)
      along(list, s, 1, palm)
      along(list, s, 2, racket).normalize()
      if (s > 0.8) p.stroke = undefined
    } else {
      const [a, b] = playing ? ready : rest
      palm.copy(a)
      racket.copy(b).normalize()
      palm.y += 0.006 * breath
    }
    const quick = stroke && Math.abs(s) < 0.62 ? 1 : 1 - Math.exp(-dt * 8)
    p.hand.lerp(palm, quick)
    p.aim.lerp(racket, quick).normalize()
    const right = joints[0],
      left = joints[1]
    palm.copy(p.hand).applyMatrix4(inverse)
    racket.copy(p.aim).transformDirection(inverse)
    reachFor(right, palm, racket)
    if (right.wrist.morphTargetInfluences) right.wrist.morphTargetInfluences[0] = 1
    // The handle runs through the closed hand.
    p.racket.position.copy(p.hand).addScaledVector(p.aim, -0.08)
    ay.copy(p.aim)
    az.set(0, 0, 1)
    if (Math.abs(ay.z) > 0.8) az.set(stroke?.hand ?? 1, 0, 0)
    az.addScaledVector(ay, -az.dot(ay)).normalize()
    ax.crossVectors(ay, az)
    p.racket.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, az))
    // The free arm balances, or holds the ball before a service.
    const out = near * (stroke?.hand ?? 0)
    palm.set(0.3 + 0.16 * out, 0.93 + (playing ? 0.1 : -0.1) + 0.12 * Math.abs(out), 0.18 + 0.1 * near)
    if (holds) palm.set(0.05, 1.02, 0.4)
    if (gather) palm.lerp(point.set(0.12, 0.2, 0.42), gather)
    palm.applyMatrix4(inverse)
    reachFor(left, palm)
    left.wrist.rotation.set(0, -0.5, 0)
    if (left.wrist.morphTargetInfluences)
      left.wrist.morphTargetInfluences[0] = holds || gather > 0.5 ? 0.9 : 0.35
    // Follow the ball, or look at whoever has walked in.
    look.copy(place)
    if (!playing && visitor && disturbed()) look.set(visitor.x, 1.55, visitor.z)
    const gx = look.x - p.x,
      gz = look.z - p.z
    const away = Math.atan2(gx, gz) - p.yaw - base.rotation.y
    const turned = clamp(Math.atan2(Math.sin(away), Math.cos(away)), -1.1, 1.1)
    const down = clamp(Math.atan2(1.55 - look.y, Math.hypot(gx, gz) + 0.3), -0.4, 0.7)
    const ease = 1 - Math.exp(-dt * 12)
    head.rotation.y += (turned * 0.85 - head.rotation.y) * ease
    head.rotation.x += (down * 0.8 - base.rotation.x * 0.8 - head.rotation.x) * ease
    blink(t + i * 2.3, turned * 0.2, 0, Math.abs(turned) * 0.4, dt, 0, playing ? 0 : 0.35)
    if (holds && !(stroke?.serve && s > -0.42)) {
      // The ball lies in the free hand.
      place.set(0.05, 1.04, 0.45)
      const c = Math.cos(p.yaw),
        sn = Math.sin(p.yaw)
      place.set(p.x + place.x * c + place.z * sn, place.y, p.z - place.x * sn + place.z * c)
      tossed.copy(place)
    } else if (stroke?.serve && s < 0) {
      // Thrown up a little and struck as it drops.
      const u = clamp((s + 0.42) / 0.42)
      place.lerpVectors(tossed, stroke.ball, u)
      place.y += 0.32 * Math.sin(u * pi)
    }
  }
  const tossed = new T.Vector3()
  ticks.push((t, delta) => {
    // A long pause between two pictures must not throw the players about.
    let left = Math.min(delta, 0.1)
    while (left > 1e-6) {
      const dt = Math.min(left, 1 / 50)
      left -= dt
      clock += dt
      if (flight) {
        const u = clock - launched
        ballAt(flight, u, spot)
        place.fromArray(spot)
        for (; heard < flight.knocks.length && flight.knocks[heard].t <= u; heard++) {
          const { on, force } = flight.knocks[heard]
          const loud = clamp(force / 13) * (on === 'floor' ? 0.16 : 0.26)
          if (loud > 0.012) noise(on === 'floor' ? 420 : 640, on === 'floor' ? 160 : 210, loud, 0.075)
        }
      }
      const who = players.findIndex(
        (p) => p.stroke && p.stroke.at <= clock && p.stroke.at > clock - dt - 1e-9,
      )
      if (who >= 0) {
        if (phase === 'rally' && disturbed()) {
          // Let! The ball runs out by itself.
          const [a, b] = [ballAt(flight!, clock - launched), ballAt(flight!, clock - launched + 0.02)]
          flight = fly(
            a,
            a.map((n, k) => (b[k] - n) / 0.02),
            W,
            L,
            9,
          )
          launched = clock
          heard = 0
          phase = 'pause'
          since = clock
          pause = 2.2
          for (const p of players) p.goal = { x: p.x, z: p.z }
        } else {
          if (phase === 'serve') phase = 'rally'
          place.copy(players[who].stroke!.ball)
          strike(who)
        }
      }
      if (phase !== 'rally') direct()
      for (const [i, p] of players.entries()) pose(p, i, t, dt)
    }
    ball.position.copy(place)
  })
  const spot = [0, 0, 0]
  return { players, turn: () => turn, state: () => phase }
}
