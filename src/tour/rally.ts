const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// A game of squash racquets, worked out ahead stroke by stroke. Every stroke
// sends the ball to the front wall. Its way back is followed until the other
// player can reach it, and only strokes that can be reached are chosen, except
// for the last one of a rally. Metres and seconds, front wall towards -z.
export type Spot = { x: number; z: number }
export type Flight = {
  // Positions at equal steps, three numbers each.
  path: Float32Array
  // Where it struck something, in order.
  knocks: { t: number; on: 'front' | 'side' | 'floor' | 'back'; force: number }[]
}
export type Stroke = Spot & { y: number; t: number; hand: 1 | -1; stand: Spot }
export const step = 1 / 120
const radius = 0.024,
  gravity = 9.81

export function fly(
  from: number[],
  speed: number[],
  W: number,
  L: number,
  seconds: number,
  bounces = Infinity,
): Flight {
  const [p, v] = [[...from], [...speed]]
  const path: number[] = [...p],
    knocks: Flight['knocks'] = []
  let floors = 0
  for (let t = step; t < seconds; t += step) {
    v[1] -= gravity * step
    // The hollow ball is light and loses a little speed to the air.
    const drag = 1 - 0.016 * Math.hypot(v[0], v[1], v[2]) * step
    for (let i = 0; i < 3; i++) {
      v[i] *= drag
      p[i] += v[i] * step
    }
    const hit = (on: 'front' | 'side' | 'floor' | 'back', force: number) => knocks.push({ t, on, force })
    if (p[2] < radius - L) {
      hit('front', -v[2])
      p[2] = radius - L
      v[2] *= -0.72
      v[1] *= 0.92
    }
    if (p[2] > L - radius) {
      hit('back', v[2])
      p[2] = L - radius
      v[2] *= -0.6
    }
    if (Math.abs(p[0]) > W - radius) {
      hit('side', Math.abs(v[0]))
      p[0] = Math.sign(p[0]) * (W - radius)
      v[0] *= -0.68
    }
    if (p[1] < radius) {
      p[1] = radius
      if (v[1] < -0.35) {
        hit('floor', -v[1])
        v[1] *= -0.62
        if (++floors >= bounces) break
      } else v[1] = 0
      const rub = v[1] ? 0.9 : 1 - 0.55 * step
      v[0] *= rub
      v[2] *= rub
    }
    path.push(...p)
  }
  return { path: Float32Array.from(path), knocks }
}
export function ballAt({ path }: Flight, t: number, out = [0, 0, 0]) {
  const last = path.length / 3 - 1,
    at = clamp(t / step, 0, last),
    i = Math.min(last - 1, Math.floor(at)),
    u = at - i
  for (let k = 0; k < 3; k++) out[k] = path[i * 3 + k] * (1 - u) + path[i * 3 + 3 + k] * u
  return out
}

// From the middle of the body to the ball as it is struck.
export const reach = 0.79,
  behind = 0.16
const quick = 3.1

// The ball leaves `from` towards the front wall. `opponent` stands somewhere
// and has to return it. `lost` asks for a stroke that is not returned.
export function aim(
  from: number[],
  striker: Spot,
  opponent: Spot,
  W: number,
  L: number,
  random: () => number,
  lost = false,
): { flight: Flight; next?: Stroke } | undefined {
  let best: { flight: Flight; next: Stroke } | undefined,
    value = -Infinity
  for (let i = 0; i < 46; i++) {
    const x = (random() * 2 - 1) * (W - 0.35),
      y = 0.85 + random() * 1.7,
      pace = 9 + random() * 6
    const dx = x - from[0],
      dz = -L - from[2],
      time = Math.hypot(dx, dz) / pace
    const speed = [dx / time, (y - from[1]) / time + (gravity * time) / 2, dz / time]
    if (lost) return { flight: fly(from, speed, W, L, 9) }
    const flight = fly(from, speed, W, L, 3.2, 2)
    const wall = flight.knocks.findIndex(({ on }) => on === 'front')
    const first = flight.knocks.find(({ on }, i) => i > wall && on === 'floor')
    if (wall || !first) continue
    const end = (flight.path.length / 3 - 1) * step
    for (let t = first.t + 0.1; t < end; t += 0.05) {
      const [bx, by, bz] = ballAt(flight, t)
      if (by < 0.42 || by > 1.05) continue
      for (const hand of [1, -1] as const) {
        // Facing the front wall, the forehand lies towards +x.
        const stand = { x: bx - hand * reach, z: bz + behind }
        if (Math.abs(stand.x) > W - 0.42 || stand.z > 1.75 || stand.z < -2.7) continue
        const way = Math.hypot(stand.x - opponent.x, stand.z - opponent.z)
        if (way > quick * (t - 0.32)) continue
        const room = Math.hypot(stand.x - striker.x, stand.z - striker.z)
        if (room < 1.05) continue
        const score =
          hand * 0.24 -
          Math.abs(by - 0.72) * 1.4 -
          Math.max(0, way - 1.9) * 0.7 +
          Math.min(room, 2) * 0.5 -
          Math.abs(stand.z - 0.3) * 0.12 +
          random() * 0.8
        if (score > value) {
          value = score
          best = { flight, next: { x: bx, y: by, z: bz, t, hand, stand } }
        }
      }
    }
  }
  return best
}

// Where to wait after a stroke: clear of the other player's way, near the middle.
export function clearSpot(self: Spot, other: Spot, goal: Spot): Spot {
  let best = self,
    value = -Infinity
  for (const x of [-1.25, -0.55, 0.55, 1.25])
    for (const z of [-0.7, 0.2, 1.1]) {
      const dx = goal.x - other.x,
        dz = goal.z - other.z
      const u = clamp(((x - other.x) * dx + (z - other.z) * dz) / (dx * dx + dz * dz || 1))
      const gap = Math.hypot(x - other.x - u * dx, z - other.z - u * dz)
      const score =
        Math.min(gap, 1.5) * 2 - Math.hypot(x - self.x, z - self.z) * 0.45 - Math.abs(z - 0.4) * 0.3
      if (score > value) {
        value = score
        best = { x, z }
      }
    }
  return best
}
