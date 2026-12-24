import { half, pi } from './craft.ts'

export type Role = 'guest' | 'lady' | 'officer' | 'steward' | 'worker'
export type Duty = 'inspect' | 'lookout' | 'listen' | 'talk' | 'watch' | 'wait' | 'walk'
export type Stop = { x: number; z: number; yaw: number; duty: Duty; hold: number }
export type District = 'promenade' | 'boat' | 'passage' | 'room'

// A stop records where the feet are planted, where the person faces,
// what occupies their attention and how long it lasts, in seconds.
// Deck co-ordinates use the same longitudinal stations as the davits,
// entrances, chairs and lifebuoys in hull.ts. Mirror to port at the end.
export function itinerary(
  district: District,
  x: number,
  z: number,
  yaw: number,
  walk: number,
  role: Role,
  id: number,
): Stop[] {
  const side = Math.sign(z) || 1
  const stop = (x: number, z: number, hold: number, duty: Duty, yaw = 0): Stop => ({
    x,
    z: side * z,
    hold,
    duty,
    yaw: side > 0 ? yaw : pi - yaw,
  })
  const first = (hold: number, duty: Duty): Stop => ({ x, z, yaw, duty, hold })
  const delay = 0.33 + ((id * 3.491) % 4.29)
  if (district === 'room') {
    if (!walk) {
      const stationary = first(
        Infinity,
        role === 'officer' ? 'lookout' : role === 'worker' ? 'inspect' : role === 'steward' ? 'wait' : 'talk',
      )
      // The second- and third-class dining rooms have a narrower central
      // aisle than the first-class saloon. Leave room around the chairs.
      if ((x === 0.61 || x === -0.528) && z < 0) {
        stationary.x = -0.331
        stationary.z += x > 0 ? 0.254 : -0.254
        stationary.yaw = x > 0 ? pi : 0
      }
      if (x === 0.368 || x === -0.613) stationary.x = Math.sign(x) * 0.761
      return [stationary]
    }
    const at = (x: number, z: number, yaw: number, hold: number, duty: Duty): Stop => ({
      x,
      z,
      yaw,
      hold,
      duty,
    })
    if (role === 'steward' && walk > 10 && Math.abs(x) > 3) {
      // D-deck service. Patrol the length of the aisle, turn into the
      // narrow cross-aisle between place settings, return to the sideboard.
      const outward = Math.sign(x),
        az = -outward * 12.3
      return [
        first(delay, 'wait'),
        at(x, az, outward * half, 0.84, 'wait'),
        at(outward * 10.29, az, yaw, 4.93, 'inspect'),
        at(x, az, yaw + pi, 0.71, 'wait'),
        at(x, -az * 0.717, -outward * half, 3.28, 'watch'),
        at(x, -az, outward * half, 1.32, 'wait'),
        at(outward * 8.92, -az, yaw + pi, 3.87, 'inspect'),
        at(x, -az, yaw, 0.75, 'wait'),
      ]
    }
    if (role === 'steward' && x > 3 && walk > 2 && z < 0) {
      // Greet guests arriving from the grand staircase, glance towards
      // the musicians, then return to the starboard dining-room doors.
      return [
        first(delay, 'wait'),
        at(x, 5.96, -0.14, 3.56, 'wait'),
        at(0.864, 5.96, -1.19, 3.35, 'listen'),
        at(0.864, 2.37, -2.53, 2.15, 'inspect'),
        at(x, 2.37, -0.12, 2.6, 'watch'),
        at(x, -6.74, pi, 4.3, 'wait'),
      ]
    }
    if (role === 'steward' && yaw === half && z < 0) {
      // The writing desk projects into what was the old traverse.
      // Work the open aisle between the central tables instead.
      const station = z * 0.792
      return [
        at(0.41, station, pi, delay, 'wait'),
        at(-0.761, station + 0.164, -half, 4.3, 'inspect'),
        at(-0.632, station + 0.642, 0.16, 3.88, 'wait'),
        at(0.686, station + 0.23, half, 4.13, 'inspect'),
      ]
    }
    // Keep a full lane on the starboard side for visitors.
    const dining = role === 'steward' && x === 0.397
    if (dining) x = -0.34
    const visit = (along: number, hold: number, turn: number, duty: Duty): Stop => ({
      x: x + Math.sin(yaw) * along,
      z: z + Math.cos(yaw) * along,
      yaw: yaw + turn,
      hold,
      duty,
    })
    const route = [first(delay, 'wait')]
    // Break up a long service run with a short stop to check the
    // tables on the opposite side before continuing down the aisle.
    if (role === 'steward') route.push(visit(walk * 0.435, 1.42 + delay * 0.25, -1.06, 'inspect'))
    route.push(
      visit(
        walk * 0.89,
        3.7 + delay,
        role === 'officer' ? half : 1.13,
        role === 'officer' ? 'lookout' : 'inspect',
      ),
      visit(-walk * (dining ? 0.12 : 0.87), 4.8, -1.46, role === 'worker' ? 'inspect' : 'watch'),
    )
    return route
  }
  if (district === 'passage') {
    // Keep the middle of the passage clear for through traffic. Officers'
    // quarters, suite detours, stair heads and passages vary by deck.
    const lane = Math.abs(z) < 6 || id % 3 === 0 ? 5.32 : 6.68
    const door = lane > 6 ? 0 : pi
    const dir = (id % 2 ? 1 : -1) * side
    return [
      stop(x, lane, delay, 'wait', dir * half),
      stop(x + dir * 5.85, lane, role === 'steward' ? 3.8 : 1.7, 'inspect', door + 0.13),
      stop(x - dir * 7.24, lane, 3.1 + delay, role === 'worker' ? 'inspect' : 'watch', door - 0.34),
      stop(x - dir * 2.64, lane, 2.48, 'wait', dir * half),
    ]
  }
  if (district === 'promenade') {
    // Those who have found their place at the rail keep it.
    if (!walk) return [first(Infinity, 'talk')]
    const dir = (id % 2 ? 1 : -1) * side
    const lane = Math.abs(x) < 21 ? 11.94 : 10.61
    return [
      stop(x, lane, delay, 'wait', dir * half),
      stop(x + dir * 7.94, 12.91, 5.6 + delay, 'lookout', dir * 0.28),
      stop(x + dir * 1.23, 12.37, 3.28, 'watch', -dir * 1.36),
      stop(x - dir * 8.51, lane, 3.9 + delay, 'inspect', pi - 0.27),
    ]
  }
  switch (x) {
    case -63:
      return [
        first(delay, 'wait'),
        stop(-53.84, 9.1, 3.4, 'inspect', -0.26),
        stop(-64.1, 8.58, 2.4, 'watch', 2.95),
        stop(-70.82, 8.56, 4.63, 'lookout', -0.71),
      ]
    case -45:
      return [
        first(delay, 'wait'),
        stop(-38.48, 8.31, 5.7, 'watch', 1.94),
        stop(-43.7, 9.06, 4.4, 'inspect', 0.37),
        stop(-50.18, 8.43, 3.7, 'wait', -0.94),
      ]
    case -27:
      return [
        stop(-27, 10.74, delay, 'wait', 0.7),
        stop(-25.02, 12.94, 7.216, 'lookout', -0.38),
        stop(-28, 8.36, 2.53, 'watch', 2.6),
        stop(-35.5, 8.91, 5.46, 'inspect', 0.48),
      ]
    case -16:
      return [
        first(delay, 'wait'),
        stop(-13.24, 11.47, 1.4, 'watch', 1.89),
        stop(-21.08, 10.48, 4, 'inspect', pi),
        stop(-22.93, 12.71, 3.42, 'inspect', -0.51),
      ]
    case -9:
      return [
        stop(-9, 10.55, delay, 'wait', half),
        stop(-0.42, 10.79, 4, 'watch', 2.66),
        stop(-7.89, 12.8, 3.1, 'inspect', 0.59),
        stop(-11, 10.55, 4.52, 'inspect', pi),
      ]
    case 9:
      return [
        stop(9, 10.62, delay, 'wait', half),
        stop(15.6, 12.85, 6.19, 'lookout', 0.34),
        stop(16.83, 9.15, 2.31, 'wait', -1.72),
        stop(7.39, 10.82, 4.2, 'watch', -0.81),
      ]
    case 27:
      return [
        first(delay, 'wait'),
        stop(34.1, 8.38, 2.54, 'wait', 2.72),
        stop(24.21, 9.22, 4.43, 'inspect', -0.17),
        stop(20.11, 8.28, 3.4, 'watch', -1.25),
      ]
    case 45:
      return [
        first(delay, 'wait'),
        stop(54.1, 9.09, 3.2, 'inspect', 0.12),
        stop(57.2, 8.39, 2.3, 'watch', 2.62),
        stop(36.27, 8.34, 4.8, 'wait', -2.81),
      ]
    case 21:
      return [
        first(8.9 + delay, 'lookout'),
        stop(18.34, 11.26, 2.27, 'watch', -0.88),
        stop(16.42, 12.73, 6.3, 'lookout', -0.42),
        stop(21.65, 12.65, 4.4, 'inspect', 0.71),
      ]
    default: {
      // A couple converse, pause to take in the view and resume.
      // Same station, different directions. Turns use real footsteps.
      const lady = role === 'lady'
      const conversation = (hold: number, duty: Duty) =>
        stop(x, Math.abs(z), hold, duty, lady ? -2.43 : 0.711)
      return [
        conversation(lady ? 9.74 : 10.2, lady ? 'talk' : 'listen'),
        stop(x, lady ? 12.99 : 12.22, lady ? 6.14 : 5.37, 'lookout', lady ? -0.29 : -0.11),
        conversation(lady ? 8.3 : 7.25, lady ? 'listen' : 'talk'),
      ]
    }
  }
}
