import { Craft, brass, red, rng, clamp, sides, pi, half, cream } from './craft.ts'
import type { Floor } from './walk.ts'
import { enamel, hangingLamp } from './yard.ts'
import { planks } from './storeFittings.ts'
import { levels } from './catalog.ts'

export const squashExitZ = 8.06
export function squashEntrance(deck: number) {
  const upper = deck === 6
  return { x: upper ? 2.28 : -2.28, z: 7.16, yaw: 0, pitch: upper ? -0.18 : -0.04 }
}
const turn = 6.08,
  flight = 1.64
export const galleryRise = levels[6] - levels[7]
const surface = 0xede1cf
// A separate return behind the squash court permits walking from one level
// to the other without placing steps or railings on the playing surface.
export function racket() {
  const a = new Craft()
  const rim = (t: number): [number, number, number] => [0.105 * Math.sin(t), 0.465 + 0.13 * Math.cos(t), 0]
  for (let i = 0; i < 30; i++) a.rod('0', rim((i * pi) / 15), rim(((i + 1) * pi) / 15), 0.009)
  for (let i = -8; i <= 8; i++) {
    const u = i / 9,
      v = Math.sqrt(1 - u * u)
    a.rod(cream, [u * 0.105, 0.465 - v * 0.13, 0], [u * 0.105, 0.465 + v * 0.13, 0], 0.0016, 5)
    a.rod(cream, [v * 0.105, 0.465 - u * 0.13, 0], [-v * 0.105, 0.465 - u * 0.13, 0], 0.0016, 5)
  }
  a.tube('0', 0, 0.194, 0, 0.014, 0.328)
  a.tube('1', 0, 0.079, 0, 0.021, 0.158)
  for (const q of sides) a.rod('0', [0, 0.256, 0], [q * 0.058, 0.358, 0], 0.009)
  for (let i = 0; i < 7; i++) a.tube(0x785040, 0, 0.019 + i * 0.018, 0, 0.022, 0.005)
  return a
}
export function racquets(k: Craft, f: Floor, W: number, L: number, H: number) {
  const d = squashExitZ - L,
    hand = '20',
    y = galleryRise
  const wide = W + 1.51,
    middle = (W - 1.51) / 2
  // Out of the lobby, with the whole court and its front wall in view.
  f.spawn = { x: -1.92, z: 3.42, yaw: -0.36, pitch: 0.06 }
  f.region = [-W + 0.178, W - 0.178, -L + 0.182, squashExitZ - 0.169]
  f.height = (x, z) => (z >= turn ? y * clamp((x + flight) / (2 * flight)) : z >= L && x > -1.51 ? y : 0)
  f.add(middle, L, wide, 0.146)
  f.add(-1.51, (L + turn) / 2, 0.121, turn - L)
  f.add(0, turn, 3.421, 0.123)
  for (const h of [0.45, 1.821, 4.67]) k.box(red, 0, h, -L + 0.019, 2 * W, 0.052, 0.043)
  k.box(red, 0, 0.008, 1, 2 * W, 0.009, 0.049)
  k.box(red, 0, 0.008, 2.785, 0.048, 0.009, 3.56)
  for (const s of sides) {
    const x = s * (W - 0.02)
    k.box(red, x, 1.823, 2.496, 0.038, 0.049, 4.153)
    k.box(red, x, 3.536, 0, 0.041, 0.048, Math.hypot(2 * L, 2.268), 0, Math.atan2(2.268, 2 * L))
    k.box(red, s * (W - 0.828), 0.012, 1.826, 1.694, 0.008, 0.038)
    for (const side of sides) k.box(red, s * (W - 0.828) + side * 0.814, 0.011, 1.424, 0.037, 0.011, 0.821)
  }
  // A low solid wall fronts the spectators' gallery, with a screened
  // passage to the lower door at the left-hand side of the court.
  k.box(surface, middle, y / 2, L, wide, y, 0.139)
  k.box(surface, -1.51, H / 2, (L + turn) / 2, 0.109, H, turn - L)
  // Closely laid boards. A caulked deck would throw the ball about.
  const boards = new Craft()
  planks(boards, 0, 0, 2 * W - 0.01, 2 * L)
  k.merge(boards, 0, 0.003, 0)
  // Where balls have struck, mostly low on the front wall and at the height of a
  // drive on the sides. Shoes have dulled the boards round the middle.
  const strike = rng(77)
  for (let i = 0; i < 230; i++) {
    const front = i % 5 < 3,
      a = strike() * 2 - 1,
      r = 0.013 + 0.017 * strike(),
      y = front ? 0.6 + 2.9 * strike() ** 1.7 : 0.3 + 2.4 * strike() ** 1.3,
      tone = [0xe2d6c4, 0xd9ccba, 0xcfc2b0][Math.floor(strike() * 3)],
      long = 1 + 1.6 * strike() ** 3
    if (front) k.tube(tone, a * (W - 0.3), y, -L + 0.0014, r, 0.0016, 1, 9, 0, half, 0, long)
    else {
      const s = i % 2 ? 1 : -1
      k.tube(
        tone,
        s * (W - 0.0014),
        y,
        -L + 0.4 + (a * 0.5 + 0.5) * (2 * L - 3.4),
        r,
        0.0016,
        1,
        9,
        0,
        0,
        half,
        long,
      )
    }
  }
  const rack = racket()
  k.box('31', -1.593, 1.625, 5.325, 0.085, 0.121, 1.173)
  for (let j = -1; j <= 1; j++) {
    k.merge(rack, -1.712, 1.06, 5.325 + j * 0.356, -half)
    k.rod(brass, [-1.619, 1.635, 5.325 + j * 0.356], [-1.741, 1.635, 5.325 + j * 0.356], 0.012)
    k.ball(brass, -1.743, 1.636, 5.325 + j * 0.356, 0.022)
  }
  k.box('0', -1.51, 1.134, L, 0.124, 2.268, 0.175)
  k.box(surface, (-W - 1.51) / 2, (H + 2.226) / 2, L, W - 1.51, H - 2.226, 0.17)
  k.box(hand, (-W - 1.51) / 2, 2.239, L, W - 1.51, 0.105, 0.193)
  k.box('10/4/1', middle, y - 0.088, (L + turn) / 2, wide, 0.176, turn - L)
  k.box(hand, middle, y - 0.107, L, wide, 0.214, 0.17)
  k.box(brass, middle, y + 0.061, L, wide, 0.035, 0.043)
  k.box(hand, middle, y + 1.042, L, wide, 0.082, 0.119)
  for (let i = 0; i <= 19; i++) {
    const x = -1.507 + (i * (wide - 0.016)) / 19
    k.tube(brass, x, y + 0.514, L, 0.019, 1.003, 1, 12)
    for (const h of [0.084, 0.955]) k.ball(brass, x, y + h, L, 0.038)
  }
  for (let i = 0; i < 4; i++) {
    const x = -0.925 + i * 0.643,
      z = turn - 0.276
    k.box(hand, x, y + 0.404, z, 0.621, 0.082, 0.389)
    k.box('34', x, y + 0.471, z, 0.602, 0.075, 0.387)
    k.box(hand, x, y + 0.724, z + 0.162, 0.606, 0.581, 0.073)
    k.box('34', x, y + 0.758, z + 0.112, 0.549, 0.414, 0.041)
    for (const q of sides)
      for (const r of sides) k.tube(hand, x + q * 0.22, y + 0.204, z + r * 0.119, 0.029, 0.403)
    k.seats.push({ x, z, yaw: 0, pitch: -0.515 })
  }
  f.add(0.039, turn - 0.271, 2.578, 0.426)
  k.box('10/2/2', (-W - 1.51) / 2, -0.044, (L + turn) / 2, W - 1.51, 0.088, turn - L)
  for (const q of sides) {
    k.box(surface, q * (W + 0.063), H / 2, L + d / 2, 0.13, H, d)
    const step = q > 0 ? y : 0
    const x = (q * (flight + W)) / 2
    k.box('10/2/2', x, step - 0.055, (turn + squashExitZ) / 2, W - flight, 0.11, squashExitZ - turn)
    const door = 2.28 * q
    for (const p of sides) {
      k.box(hand, door + p * 0.544, step + 1.07, squashExitZ - 0.049, 0.124, 2.14, 0.184)
      k.box('2', door, step + 1.027 + p * 0.49, squashExitZ - 0.042, 0.821, 0.866, 0.078)
    }
    k.box('1', door, step + 1.044, squashExitZ, 0.994, 2.088, 0.054)
    k.box(hand, door, step + 2.097, squashExitZ - 0.05, 1.262, 0.148, 0.171)
    k.box(enamel(q > 0 ? 'F DECK' : 'G DECK'), door, step + 2.334, squashExitZ - 0.072, 0.919, 0.231, 0.066)
    k.ball(brass, door + 0.391, step + 1.021, squashExitZ - 0.107, 0.053)
    k.tube(brass, door, step + 2.527, turn + 0.705, 0.044, 0.218)
    hangingLamp(k, door, step + 2.276, turn + 0.705)
  }
  k.box(surface, 0, H / 2, squashExitZ + 0.079, 2 * W, H, 0.142)
  k.box('16', 0, H + 0.041, L + d / 2, W * 2, 0.089, d)
  k.box('3/3/2', 0, H / 2, turn, 3.405, H, 0.094)
  k.box(hand, 0, H - 0.112, turn, 3.501, 0.224, 0.113)
  k.box(enamel('SQUASH   RACQUETS'), -0.06, y + 1.771, turn - 0.071, 2.406, 0.323, 0.083)
  // The handrails and ideal walking slope use the same rise as the two decks.
  const n = 16,
    run = (2 * flight) / n
  for (let i = 0; i < n; i++) {
    const x = -flight + (i + 0.5) * run,
      h = ((i + 1) * y) / n
    k.box('0', x, h / 2, (turn + squashExitZ) / 2, run + 0.002, h, squashExitZ - turn)
    k.box(brass, x - 0.5 * run, h, (turn + squashExitZ) / 2, 0.036, 0.014, squashExitZ - turn - 0.186)
  }
  for (const z of [turn + 0.126, squashExitZ - 0.119]) {
    k.rod(hand, [-flight, 0.949, z], [flight, y + 0.949, z], 0.049, 16)
    for (const q of sides) {
      k.rod(
        hand,
        [q * flight, (q > 0 ? y : 0) + 0.949, z],
        [q * (flight + 0.207), (q > 0 ? y : 0) + 0.949, z],
        0.049,
        16,
      )
      k.ball(brass, q * (flight + 0.207), (q > 0 ? y : 0) + 0.949, z, 0.06)
    }
    for (let i = 0; i <= 4; i++) {
      const x = -flight + (2 * flight * i) / 4,
        h = 0.949 + (i * y) / 4
      k.rod(brass, [x, h, z], [x, h - 0.127, z + (z > 7 ? 0.124 : -0.124)], 0.019)
    }
  }
}
