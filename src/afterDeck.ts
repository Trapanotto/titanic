import { props } from './clutterProps.ts'
import { Craft, brass, coal, cream, dark, half, pi, sides } from './craft.ts'
import { cowl, skylight } from './deckGear.ts'
import { hangingLamp, windlass } from './yard.ts'

// Fittings of the poop: bollards along the sides, two electric cranes, the
// ensign staff and the instruments on the docking bridge.
export const poopBlocks: [x: number, z: number, w: number, d: number][] = [
  [-107.4, 5.9, 1.5, 1.5],
  [-107.4, -5.9, 1.5, 1.5],
  [-115.2, 7, 1.5, 0.7],
  [-115.2, -7, 1.5, 0.7],
  [-126.4, 4, 1.5, 0.7],
  [-126.4, -4, 1.5, 0.7],
  // Benches for the third class, capstans, skylight and ventilators.
  [-113, 3.4, 2.5, 1.25],
  [-113, -3.4, 2.5, 1.25],
  [-124, 6.6, 1.9, 1.9],
  [-124, -6.6, 1.9, 1.9],
  [-126.6, 0, 2.5, 2],
  [-104.6, 3.3, 1, 1],
  [-104.6, -3.3, 1, 1],
  // The ladders up to the docking bridge.
  [-117.75, 4.2, 1.7, 0.75],
  [-117.75, -4.2, 1.7, 0.75],
]
// Lamps that light the after deck and the way to the doors, by night.
export const workingLamps: [x: number, y: number, z: number][] = [
  [-120, 16.02, 3.5],
  [-120, 16.02, -3.5],
  [-102.24, 14.87, 0.863],
  [96.24, 14.74, -0.863],
]
// Slatted teak, back to back, on bare bronze ends.
function bench(k: Craft, x: number, y: number, z: number) {
  const a = new Craft()
  for (const d of [-1.05, 0, 1.05]) {
    a.box(0x6e4f2c, d, 0.21, 0, 0.05, 0.42, 0.09)
    a.box(0x6e4f2c, d, 0.03, 0, 0.055, 0.06, 1.02)
    a.box(0x6e4f2c, d, 0.41, 0, 0.05, 0.05, 1.02)
    for (const s of sides) {
      a.rod(0x6e4f2c, [d, 0.03, s * 0.47], [d, 0.41, s * 0.34], 0.022, 6)
      a.rod(0x6e4f2c, [d, 0.41, s * 0.05], [d, 0.95, s * 0.15], 0.022, 6)
    }
  }
  for (const s of sides) {
    for (let i = 0; i < 5; i++) a.box('0', 0, 0.448, s * (0.12 + i * 0.098), 2.36, 0.028, 0.08)
    for (let i = 0; i < 4; i++)
      a.box('0', 0, 0.565 + i * 0.115, s * (0.105 + i * 0.021), 2.36, 0.092, 0.024, 0, s * 0.18)
  }
  a.shade(0, 0, 2.6, 1.3)
  k.merge(a, x, y, z)
}
function dockingBridge(k: Craft, deck: (x: number, z: number) => number) {
  // Two girders under the slab, a frame every metre and knees at the posts.
  for (const d of sides) {
    k.box(cream, -120 + d * 1.05, 16.38, 0, 0.09, 0.24, 12)
    k.box(cream, -120 + d * 1.05, 16.27, 0, 0.2, 0.03, 12)
    k.box(cream, -120 + d * 1.53, 16.62, 0, 0.05, 0.3, 12.1)
  }
  for (let z = -5.5; z <= 5.5; z += 1) k.box(cream, -120, 16.42, z, 2.98, 0.14, 0.06)
  for (const z of [-5, -2, 2, 5]) {
    k.box(cream, -120, 16.36, z, 2.6, 0.22, 0.12)
    for (const d of sides) k.rod(cream, [-120, 15.2, z], [-120 + d * 0.98, 16.3, z], 0.05)
    k.box(cream, -120, deck(-120, z) + 0.05, z, 0.42, 0.1, 0.44)
    for (const d of sides)
      for (const s of sides)
        k.tube(dark, -120 + d * 0.15, deck(-120, z) + 0.11, z + s * 0.16, 0.025, 0.04, 1, 6)
  }
  for (const [x, y, z] of workingLamps) if (x === -120) hangingLamp(k, x, y, z)
  for (const s of sides) {
    // Steep iron ladder with teak treads.
    const foot = deck(-117, s * 4.2),
      z = s * 4.2
    for (const d of sides) {
      k.rod(cream, [-117, foot, z + d * 0.33], [-118.45, 16.78, z + d * 0.33], 0.045)
      k.rod('20', [-116.82, foot + 0.95, z + d * 0.36], [-118.3, 17.75, z + d * 0.36], 0.026)
      for (const u of [0.05, 0.5, 0.95])
        k.rod(
          cream,
          [-117 - 1.45 * u, foot + (16.78 - foot) * u, z + d * 0.34],
          [-116.82 - 1.48 * u, foot + 0.95 + (16.8 - foot) * u, z + d * 0.36],
          0.018,
          6,
        )
    }
    for (let i = 1; i < 14; i++) {
      const u = i / 14
      k.box('0', -117 - 1.45 * u, foot + (16.78 - foot) * u, z, 0.2, 0.032, 0.62)
    }
  }
}
export function steeringGear(k: Craft, deck: (x: number, z: number) => number) {
  for (const s of sides) {
    const y = deck(-107.4, 5.9)
    k.tube(cream, -107.4, y + 0.55, s * 5.9, 0.62, 1.1, 0.94, 20)
    k.box(cream, -107.4, y + 1.5, s * 5.9, 1.05, 0.9, 1.05)
    k.box(dark, -107.4, y + 1.98, s * 5.9, 1.16, 0.09, 1.16)
    const tip: [number, number, number] = [-113.2, y + 5.1, s * 5.3]
    for (const d of sides)
      k.rod(cream, [-107.7, y + 1.5, s * 5.9 + d * 0.38], [tip[0], tip[1], tip[2] + d * 0.09], 0.07)
    for (let i = 1; i < 7; i++) {
      const u = i / 7
      k.box(
        cream,
        -107.7 - 5.5 * u,
        y + 1.5 + 3.6 * u,
        s * (5.9 - 0.6 * u),
        0.06,
        0.06,
        0.78 * (1 - u) + 0.14,
      )
    }
    k.rod(coal, [-107.2, y + 2, s * 5.9], tip, 0.018)
    k.rod(coal, tip, [tip[0], y + 3.6, tip[2]], 0.016)
    k.ball(dark, tip[0], y + 3.55, tip[2], 0.11, 0.17, 0.11)
    for (const [x, z] of [
      [-115.2, 7],
      [-126.4, 4],
    ]) {
      const h = deck(x, z)
      k.box(0x37373a, x, h + 0.06, s * z, 1.35, 0.12, 0.52)
      for (const d of sides) {
        k.tube(0x37373a, x + d * 0.4, h + 0.38, s * z, 0.17, 0.62, 1, 16)
        k.tube(0x37373a, x + d * 0.4, h + 0.7, s * z, 0.22, 0.09, 1, 16)
      }
    }
  }
  dockingBridge(k, deck)
  for (const s of sides) {
    bench(k, -113, deck(-113, 3.4), s * 3.4)
    const y = deck(-113, 3.4)
    // Left on the benches, beside them and under them.
    const on: [string, number, number, number, number][] =
      s > 0
        ? [
            ['shawl', -0.7, 0.463, 0.3, 0.4],
            ['news', 0.55, 0.463, -0.3, 1.2],
            ['valise', -1.55, 0.004, 0.32, 1.5],
            ['toyBall', 1.9, 0.004, -0.75, 0.3],
            ['loosePage', 1.5, 0.004, 1.3, 0.8],
          ]
        : [
            ['cap', 0.4, 0.463, 0.3, 0.7],
            ['lunch', -0.35, 0.463, -0.32, 0.2],
            ['luggage', 1.72, 0.004, 0.1, 1.5],
            ['bear', -0.8, 0.463, 0.28, 0],
            ['blocks', -1.7, 0.004, -0.9, 0.5],
          ]
    for (const [name, u, h, v, turn] of on) k.merge(props[name](), -113 + u, y + h, s * 3.4 + v, turn)
    k.merge(props.rope(), -125.4, deck(-125.4, 5.1) + 0.01, s * 5.1, 0.7 * s)
    if (s > 0) k.merge(props.mop(), -122.9, deck(-122.9, 7.4) + 0.01, 7.4, 1)
    windlass(k, -124, deck(-124, 6.6), s * 6.6)
    cowl(k, -104.6, deck(-104.6, 3.3), s * 3.3, 0.4, 1.25, s > 0 ? pi - 0.4 : pi + 0.4)
  }
  // What a warm forenoon on the poop leaves lying about.
  const left: [string, number, number, number, number?][] = [
    ['rug', -110.2, 8.1, 0.2],
    ['bookOpen', -110.4, 7.9, 1.1],
    ['basket', -109.7, 7.6, 0.4],
    ['shawlGrey', -127.9, 3.6, 0.8],
    ['top', -111.4, 1.9, 0],
    ['toyBall', -116.1, -4.9, 0],
    ['crate', -106.2, 7.9, 0.3],
    ['rope', -106.1, 9, 0.5, 1.2],
    ['bucket', -121.9, -8.3, 0.6],
    ['mop', -121.4, -8.5, 2.1],
    ['fireBuckets', -108.9, -6.1, 1.6],
    ['rope', -115.9, 9, 1.4],
    ['valise', -120.6, -7.2, 0.5],
    ['cards', -112.9, -4.6, 0.3],
  ]
  for (const [name, x, z, turn, size = 1] of left)
    k.merge(props[name](), x, deck(x, z) + 0.008, z, turn, size)
  skylight(k, -126.6, deck(-126.6, 0), 0, 2.4, 1.8)
  // Wheel, compass and telegraphs on the raised bridge.
  k.tube(brass, -120, 17.3, 0, 0.17, 1.05, 0.8, 14)
  k.ring('20', -119.62, 17.62, 0, 0.55, 0.045, 0, half)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4
    k.rod(
      '20',
      [-119.62, 17.62 - 0.68 * Math.cos(a), -0.68 * Math.sin(a)],
      [-119.62, 17.62 + 0.68 * Math.cos(a), 0.68 * Math.sin(a)],
      0.022,
    )
  }
  for (const z of [-3.2, 3.2]) {
    k.tube(brass, -120.1, 17.25, z, 0.1, 0.95, 0.7, 12)
    k.tube(brass, -120.1, 17.83, z, 0.24, 0.17, 1, 20, half, half)
  }
  const y = deck(-131.5, 0)
  k.rod('0', [-132.2, y, 0], [-134.6, y + 9.5, 0], 0.07, 10)
  k.ball(brass, -134.6, y + 9.55, 0, 0.12)
}
