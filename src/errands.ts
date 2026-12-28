import { dwell, routine, type Period } from './routines.ts'
import type * as T from 'three'
import { clamp } from './craft.ts'
import { B, weatherDeck } from './hull.ts'
import { itinerary, type Role, type Duty } from './itinerary.ts'
import type { Floor } from './walk.ts'

export type Site = 'weather' | (() => Floor) | Floor
type Point = { x: number; z: number }
type Eye = Point & { y: number }
const personalSpace = 0.64
const visitors = new WeakMap<Floor, Point>()
const location = new WeakMap<Point, Floor>()

// Project onto a free tangent when the visitor walks into another person.
// Floor.move still owns walls, stairs and thresholds for every trial. A
// cabin spawn inside the radius is allowed to make progress outwards.
export function moveAmong(f: Floor, p: Point, dx: number, dz: number, room?: T.Object3D) {
  location.set(p, f)
  if (room) visitors.set(f, p)
  if (!room || (!dx && !dz)) return f.move(p, dx, dz)
  const { x, z } = p
  passAmong(f, p, dx, dz, room)
  slip(f, p, dx, dz, (p.x - x) * dx + (p.z - z) * dz, room)
}
// Whoever steps aside for somebody can end up in front of a chair at the edge
// of the aisle. If the way ahead is open a short step to the side, take it.
function slip(f: Floor, p: Point, dx: number, dz: number, gained: number, room: T.Object3D) {
  const length = Math.hypot(dx, dz)
  if (gained > 0.12 * length * length || length > 0.4) return
  const u = dz / length,
    v = -dx / length
  const y = f.height(p.x, p.z)
  const taken = (q: Point) =>
    room.children.some(
      (o) =>
        o.userData.role &&
        !o.userData.seated &&
        Math.abs(o.position.y - y) < 0.55 &&
        clearance(o.userData.travel ?? { start: o.position, end: o.position }, q) < personalSpace,
    )
  for (let reach = 0.1; reach < 1.25; reach += 0.1)
    for (const s of [1, -1]) {
      const q = { x: p.x + s * u * reach, z: p.z + s * v * reach }
      let open = !taken(q)
      for (let a = 0.05; open && a <= reach; a += 0.1) open = f.clear(p.x + s * u * a, p.z + s * v * a)
      for (let a = 0; open && a < 0.8; a += 0.1)
        open = f.clear(q.x + (dx / length) * a, q.z + (dz / length) * a)
      if (!open) continue
      const step = Math.min(length * 0.75, reach)
      const next = { x: p.x, z: p.z }
      f.move(next, s * u * step, s * v * step)
      if (!taken(next)) {
        p.x = next.x
        p.z = next.z
      }
      return
    }
}
function passAmong(f: Floor, p: Point, dx: number, dz: number, room: T.Object3D) {
  const y = f.height(p.x, p.z)
  const people: Reservation[] = []
  const length = Math.hypot(dx, dz)
  for (const o of room.children) {
    const a = o.position
    if (
      o.userData.role &&
      // The chair is an obstacle already.
      !o.userData.seated &&
      Math.abs(a.y - y) < 0.55 &&
      Math.hypot(a.x - p.x, a.z - p.z) < personalSpace + length + 0.7
    )
      people.push(o.userData.travel ?? { start: a, end: a })
  }
  if (!people.length) return f.move(p, dx, dz)
  const n = Math.ceil(length / 0.078)
  const vx = dx / n,
    vz = dz / n
  for (let i = 0; i < n; i++) {
    const { x, z } = p
    const attempt = (stepX: number, stepZ: number, least = 0) => {
      f.move(p, stepX, stepZ)
      const passed =
        Math.hypot(p.x - x, p.z - z) >= least &&
        people.every((a) => clearance(a, p) >= Math.min(personalSpace, clearance(a, { x, z })))
      if (!passed) {
        p.x = x
        p.z = z
      }
      return passed
    }
    if (attempt(vx, vz)) continue
    const near = people.map((a) => nearest(a, p)).sort((a, b) => dist(a, p) - dist(b, p))[0]
    // Which side of this person has room to pass? A shoulder that ends at a
    // wall would only lead back and forth in front of them. The side which
    // the visitor is already on comes first.
    const sides = [1, -1].map((s) => {
      const u = (s * dz) / length,
        v = (-s * dx) / length
      return {
        s,
        offset: (p.x - near.x) * u + (p.z - near.z) * v,
        open: f.clear(near.x + u * (personalSpace + 0.02), near.z + v * (personalSpace + 0.02)),
      }
    })
    sides.sort((a, b) => b.offset - a.offset)
    const open = sides.filter((q) => q.open)
    const turns = (open.length ? open : sides).map((q) => q.s)
    if (
      [0.36, 0.73, 1.12].some((angle) =>
        turns.some((t) => {
          const c = Math.cos(angle),
            s = Math.sin(angle) * t
          return attempt(c * vx + s * vz, c * vz - s * vx)
        }),
      )
    )
      continue
    // Met head on, every fixed angle still points at the person and short
    // steps never get around. Follow the circle around them instead.
    const step = length / n,
      away = dist(near, p) || 1
    const rx = ((p.x - near.x) / away) * step,
      rz = ((p.z - near.z) / away) * step
    for (const t of turns) if (attempt(-t * rz, t * rx, step * 0.5)) break
  }
}

type Posture = Point & { yaw: number }
type Reservation = { start: Point; end: Point }
type Walker = Reservation & {
  id: number
  y: number
  duty: Duty
  index: number
  started: number
  hold: number
  avoiding: boolean
}
type Footprint = Posture & { up: number; tilt: number }
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const ease = (t: number) => t * t * (3 - 2 * t)
function nearest({ start: a, end: b }: Reservation, p: Point): Point {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))
  return { x: a.x + dx * t, z: a.z + dz * t }
}
const clearance = (r: Reservation, p: Point) => dist(nearest(r, p), p)
function free(f: Floor | undefined, p: Point, m = 0.362) {
  if (!f) return true
  const { x, z } = p,
    [l, r, a, b] = f.region
  return (
    x > l + m &&
    x < r - m &&
    z > a + m &&
    z < b - m &&
    !f.blocks.some(([l, r, a, b]) => x > l - m && x < r + m && z > a - m && z < b + m)
  )
}
function interpolate(a: Posture, b: Posture, q: number): Posture {
  return { x: a.x + (b.x - a.x) * q, z: a.z + (b.z - a.z) * q, yaw: a.yaw + turn(a.yaw, b.yaw) * q }
}
function heel(p: Posture, s: number, scale: number): Footprint {
  return {
    x: p.x + Math.cos(p.yaw) * s * 0.092 * scale,
    z: p.z - Math.sin(p.yaw) * s * 0.092 * scale,
    yaw: p.yaw,
    up: 0,
    tilt: 0,
  }
}

export function traffic(site?: Site, camera?: Eye) {
  const floors =
    site === 'weather' ? { boat: weatherDeck('boat'), promenade: weatherDeck('promenade') } : undefined
  const actors: Walker[] = []
  return function assign(
    id: number,
    p: Eye,
    yaw: number,
    walk: number,
    role: Role,
    scale: number,
    span: number,
  ) {
    const district =
      site === 'weather'
        ? p.y === B
          ? 'boat'
          : 'promenade'
        : typeof site === 'function'
          ? 'passage'
          : 'room'
    const floor =
      typeof site === 'function'
        ? site
        : typeof site === 'object'
          ? () => site
          : () => (p.y === B ? floors?.boat : floors?.promenade)
    let eye = camera
    const stops = itinerary(district, p.x, p.z, yaw, walk, role, id)
    // Leave room for a swinging door and the visitor emerging behind it.
    // Both the waiting positions and their connecting paths use this lane.
    // Forward of the first-class stair, the davits leave a narrow strip.
    // The inboard edge must clear 7.332 + 1.48 m of doorway and the
    // visitor's shoulder radius. The outboard edge is at 9.92 m.
    const lane = district === 'boat' ? (p.x > 30 ? 9.51 : 8.86) : district === 'promenade' ? 11.04 : 0
    if (lane) for (const stop of stops) stop.z = Math.sign(stop.z) * Math.max(lane, Math.abs(stop.z))
    const margin = district === 'room' && role === 'steward' ? 0.33 : 0.362
    const start = stops[0],
      stride = span * scale * 0.5
    const cadence =
      (role === 'lady' ? 0.53 : role === 'guest' ? 0.52 : role === 'steward' ? 0.44 : 0.47) +
      Math.sin(id * 17.35) * 0.03
    p.x = start.x
    p.z = start.z
    const state: Walker = {
      id,
      start: p,
      end: p,
      y: p.y,
      duty: start.duty,
      index: 0,
      started: 0,
      hold: start.hold,
      avoiding: false,
    }
    actors.push(state)
    const feet = [heel(start, -1, scale), heel(start, 1, scale)]
    let body: Posture = start,
      lead: Posture = start,
      trail: Posture = start
    let moving = id % 2,
      bypass: Point | undefined
    type Step = {
      from: Posture
      to: Posture
      target: Posture
      seconds: number
      elapsed: number
      release: number
      landing: number
    }
    let step: Step | undefined
    let stopping = true,
      retry = 0,
      wait = 0
    let gait = 0,
      counter = 0,
      cycle = 0,
      cushion = 0,
      look = 0
    function permitted(f: Floor | undefined, a: Point, b: Point) {
      if (!free(f, b, margin) || !free(f, { x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5 }, margin))
        return false
      if (
        eye &&
        Math.abs(eye.y - 1.64 - state.y) < 0.8 &&
        clearance({ start: a, end: b }, eye) < Math.min(0.71, dist(a, eye) - 1e-7)
      )
        return false
      for (const actor of actors) {
        if (actor === state || Math.abs(actor.y - state.y) > 0.55 || Math.abs(a.x - actor.start.x) > 2.17)
          continue
        const space = Math.min(0.772, clearance(actor, a) - 1e-7)
        if (
          clearance(actor, b) < space ||
          clearance({ start: a, end: b }, actor.end) < space ||
          clearance({ start: a, end: b }, actor.start) < space
        )
          return false
      }
      return true
    }
    // Pass a stationary visitor by the roomier side, then rejoin the route.
    // If there is no clear shoulder, stop on both feet until it opens.
    function detour(f: Floor | undefined, target: Point) {
      if (
        !eye ||
        !f ||
        Math.abs(eye.y - 1.64 - state.y) > 0.8 ||
        dist(lead, eye) > 2.35 ||
        dist(lead, eye) > dist(lead, target) + 0.28 ||
        clearance({ start: lead, end: target }, eye) > 0.84
      )
        return
      const d = dist(lead, target)
      if (d < 0.7 || dist(target, eye) < 0.81) return
      const u = (target.x - lead.x) / d,
        v = (target.z - lead.z) / d
      const toward = (eye.x - lead.x) * u + (eye.z - lead.z) * v
      if (toward < 0.15) return
      const sign = (eye.x - lead.x) * v - (eye.z - lead.z) * u > 0 ? -1 : 1
      for (const s of [sign, -sign]) {
        const a = { x: eye.x + v * s * 1.092, z: eye.z - u * s * 1.092 }
        if (Math.abs(a.z) < lane) continue
        if (district === 'passage' && Math.abs(Math.abs(a.z) - 6) > 0.69) continue
        if (free(f, a) && permitted(f, lead, a) && free(f, { x: a.x + u * 0.49, z: a.z + v * 0.49 })) return a
      }
    }
    function plan() {
      const stop = stops[state.index],
        f = floor()
      state.y = f?.height(p.x, p.z) ?? p.y
      if (f && !camera) {
        const visitor = visitors.get(f)
        eye =
          visitor && location.get(visitor) === f
            ? { x: visitor.x, z: visitor.z, y: f.height(visitor.x, visitor.z) + 1.64 }
            : undefined
      }
      if (bypass && dist(lead, bypass) < 0.09) bypass = undefined
      bypass ??= detour(f, stop)
      state.avoiding = !!bypass
      const end = bypass ?? stop
      const distance = dist(lead, end)
      const angle = distance < 0.0001 ? stop.yaw : Math.atan2(end.x - lead.x, end.z - lead.z)
      const delta = turn(lead.yaw, angle)
      const follow = dist(lead, trail) > 0.0001 || Math.abs(turn(lead.yaw, trail.yaw)) > 0.0001
      if (!follow && distance < 0.0001 && Math.abs(delta) < 0.0001) {
        stopping = true
        state.hold = stop.hold
        state.duty = stop.duty
        state.started = 0
        return
      }
      const pivot = Math.abs(delta) > 0.53
      const catchUp = follow && (pivot || distance < 0.0001)
      const nextYaw = lead.yaw + clamp(delta, -0.88, 0.88)
      const ratio = pivot || distance < 0.0001 ? 0 : 1 / Math.ceil(distance / stride)
      let target: Posture = catchUp
        ? lead
        : {
            x: lead.x + (end.x - lead.x) * ratio,
            z: lead.z + (end.z - lead.z) * ratio,
            yaw: nextYaw,
          }
      let to = interpolate(lead, target, 0.5)
      if (!permitted(f, body, to) || !permitted(f, to, target)) {
        bypass = undefined
        if (!follow) {
          wait += 0.23
          retry = 0.23
          state.duty = 'wait'
          if (wait > 3.2 && stops.length > 1) {
            state.index = (state.index + 1) % stops.length
            wait = 0
          }
          return
        }
        // Complete the stride if the visitor has come up behind it.
        // The midpoint was reserved before lifting the trailing foot.
        if (!permitted(f, body, lead)) {
          // Keep the planted foot fixed and bring the leading foot back.
          moving = 1 - moving
          const previous = lead
          lead = trail
          trail = previous
          if (!permitted(f, body, lead)) {
            retry = 0.17
            return
          }
        }
        to = target = lead
      }
      wait = 0
      state.duty = 'walk'
      const reach = dist(body, to)
      const seconds = cadence * clamp(0.62 + (0.38 * reach) / stride, 0.64, 1.14)
      step = {
        from: body,
        to,
        target,
        seconds,
        elapsed: 0,
        release: feet[moving].tilt,
        landing: feet[1 - moving].tilt,
      }
      state.end = to
    }
    function advance(dt: number, period: Period = 'day') {
      if (stopping && state.hold === Infinity) state.duty = routine(role, period, id, state.started)
      // Carry fractional time through footfalls. A slow graphics frame must
      // neither introduce a double support pause nor change the walking speed.
      let remaining = dt
      while (remaining > 1e-8) {
        if (retry > 0) {
          const used = Math.min(retry, remaining)
          retry -= used
          remaining -= used
          continue
        }
        if (stopping) {
          const pace = dwell(role, period)
          const used = Math.min((state.hold - state.started) * pace, remaining)
          state.started += used / pace
          remaining -= used
          if (state.started >= state.hold - 1e-8) {
            stopping = false
            state.index = (state.index + 1) % stops.length
            state.started = 0
            state.duty = 'walk'
          }
          continue
        }
        if (!step) plan()
        if (!step) continue
        const { from, to, target, seconds, release, landing } = step
        const used = Math.min(seconds - step.elapsed, remaining)
        remaining -= used
        const t = clamp((step.elapsed += used) / seconds)
        const start = dist(trail, lead) < 1e-5,
          finish = dist(target, lead) < 1e-5
        const q = start && finish ? ease(t) : start ? t * t : finish ? t * (2 - t) : t
        body = interpolate(from, to, q)
        p.x = body.x
        p.z = body.z
        const sign = moving ? 1 : -1
        const foot = feet[moving]
        // The front heel lands before the rear toes release. Keep the
        // footprint still through both ends of this double-support phase.
        const swing = clamp((t - 0.095) / 0.88)
        const lift = Math.sin(swing * Math.PI) ** 2
        const path = interpolate(heel(trail, sign, scale), heel(target, sign, scale), ease(swing))
        const incoming = clamp(dist(trail, lead) / stride)
        const outgoing = clamp(dist(lead, target) / stride)
        const strength = (incoming + outgoing) * 0.5
        Object.assign(foot, path)
        foot.up = (0.033 + 0.019 * strength) * lift
        foot.tilt =
          release * (1 - ease(clamp((swing - 0.14) / 0.46))) +
          0.144 * strength * Math.sin(Math.PI * clamp(swing / 0.49)) ** 2 -
          0.165 * outgoing * ease(clamp((swing - 0.46) / 0.35))
        feet[1 - moving].tilt =
          landing * (1 - ease(clamp(t / 0.22))) + 0.25 * outgoing * ease(clamp((t - 0.75) / 0.25))
        // Opposite signs on alternate steps make a continuous stride
        // cycle even when the next stride is shorter, or ends in a halt.
        gait = incoming + (outgoing - incoming) * ease(t)
        const pivot = 0.61 * clamp(Math.abs(turn(trail.yaw, target.yaw)) / 0.88)
        counter = sign * Math.sin(t * Math.PI) * Math.max(gait, pivot)
        cycle = sign * Math.cos(t * Math.PI) * gait
        // Vertical excursion grows with the square of step length.
        const length = (gait * stride) / scale
        cushion =
          0.006 * gait + 0.059 * length ** 2 * (1 + Math.cos((t + 0.06) * 2 * Math.PI)) + 0.012 * pivot * lift
        if (t >= 1 - 1e-8) {
          state.end = p
          trail = lead
          lead = target
          moving = 1 - moving
          step = undefined
        }
      }
      const dest = stops[state.index]
      const angle = stopping
        ? 0
        : dist(body, dest) < 0.82
          ? dest.yaw
          : Math.atan2(dest.x - body.x, dest.z - body.z)
      const bias = stopping ? 0 : clamp(turn(body.yaw, angle), -0.7, 0.7)
      look += (bias - look) * (1 - Math.exp(-dt * 5.88))
      const gesture = stopping ? ease(clamp(Math.min(state.started, state.hold - state.started) * 1.66)) : 0
      return { body, feet, gait, counter, cycle, cushion, look, gesture }
    }
    const partner = () =>
      actors.find(
        (other) =>
          other !== state &&
          Math.abs(other.y - state.y) < 0.6 &&
          (other.duty === 'talk' || other.duty === 'listen') &&
          dist(other.start, p) < 1.8,
      )
    return { state, advance, partner }
  }
}
