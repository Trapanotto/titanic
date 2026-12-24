import { Craft, brass, cream, dark, half, sides, type Finish } from './craft.ts'
import { notice } from './thirdWalls.ts'
import { soil } from './steelWalls.ts'
import { enamel } from './yard.ts'

// What hangs on the walls of long corridors, so that no two stretches are the
// same. Everything is flat: people pass each other here. It all faces +Z.
const red = 0x8f2119,
  chain = 0x8f8a80
export function print(a: Craft, x: number, y: number, z: number, tall: boolean) {
  const [w, h] = tall ? [0.36, 0.46] : [0.52, 0.38]
  a.box('1', x, y, z + 0.013, w, h, 0.026)
  a.box(brass, x, y, z + 0.027, w - 0.05, h - 0.05, 0.004)
  a.box(0xe9e1cc, x, y, z + 0.0295, w - 0.062, h - 0.062, 0.003)
  a.box('12', x, y + 0.012, z + 0.0315, w - 0.16, h - 0.17, 0.003)
  // On two cords from a hook, as everything here is that a sea may shift.
  for (const s of sides)
    a.rod(chain, [x + s * w * 0.32, y + h / 2, z + 0.012], [x, y + h / 2 + 0.15, z + 0.012], 0.0022, 5)
  a.ball(brass, x, y + h / 2 + 0.152, z + 0.014, 0.01)
}
export function bellPush(a: Craft, x: number, y: number, z: number) {
  a.box('1', x, y, z + 0.008, 0.095, 0.15, 0.016)
  a.tube(brass, x, y + 0.03, z + 0.019, 0.026, 0.012, 1, 18, 0, half)
  a.tube(cream, x, y + 0.03, z + 0.027, 0.011, 0.012, 1, 14, 0, half)
  a.box(brass, x, y - 0.038, z + 0.018, 0.066, 0.028, 0.004)
}
export function extinguisher(a: Craft, x: number, y: number, z: number) {
  a.box(dark, x, y + 0.03, z + 0.01, 0.09, 0.42, 0.02)
  a.tube(red, x, y, z + 0.085, 0.064, 0.42, 0.72, 20)
  a.tube(brass, x, y - 0.216, z + 0.085, 0.067, 0.018, 1, 20)
  a.ball(red, x, y + 0.21, z + 0.085, 0.046, 0.032, 0.046)
  a.tube(brass, x, y + 0.247, z + 0.085, 0.017, 0.04, 1, 12)
  a.ring(brass, x, y + 0.27, z + 0.085, 0.026, 0.005)
  a.box(0xe3d6b2, x, y + 0.02, z + 0.143, 0.062, 0.1, 0.006)
  for (const h of [-0.1, 0.13]) a.ring(brass, x, y + h, z + 0.085, 0.062 - h * 0.03, 0.005, half)
}
function valve(a: Craft, x: number, z: number, top: number, paint: Finish) {
  a.rod(paint, [x, 0.13, z + 0.045], [x, top, z + 0.045], 0.026, 12)
  for (const y of [0.42, 1.12, 1.9]) {
    a.tube(paint, x, y, z + 0.045, 0.037, 0.03, 1, 12)
    a.box(dark, x, y + 0.05, z + 0.02, 0.09, 0.024, 0.045)
  }
  a.ball(brass, x, 1.36, z + 0.045, 0.038, 0.05, 0.038)
  a.rod(brass, [x, 1.36, z + 0.05], [x, 1.36, z + 0.115], 0.009, 8)
  a.ring(red, x, 1.36, z + 0.115, 0.055, 0.007)
  for (const t of [0, half]) a.box(red, x, 1.36, z + 0.115, t ? 0.008 : 0.106, t ? 0.106 : 0.008, 0.008)
}
// Keys on numbered hooks behind the steward's little shelf.
function keys(a: Craft, x: number, y: number, z: number) {
  a.box('1', x, y, z + 0.011, 0.44, 0.32, 0.022)
  for (let i = 0; i < 12; i++) {
    const u = x - 0.165 + (i % 6) * 0.066,
      v = y + (i < 6 ? 0.1 : -0.035)
    a.box(0xe5dcc3, u, v + 0.032, z + 0.024, 0.026, 0.014, 0.003)
    a.rod(brass, [u, v, z + 0.02], [u, v + 0.004, z + 0.044], 0.0025, 5)
    // Some are out.
    if (i % 5 === 2) continue
    a.ring(brass, u, v - 0.012, z + 0.038, 0.01, 0.002)
    a.rod(brass, [u, v - 0.022, z + 0.038], [u, v - 0.066, z + 0.036], 0.0026, 5)
    a.box(brass, u + 0.006, v - 0.06, z + 0.036, 0.011, 0.01, 0.003)
  }
}
// Along the first and second class corridors, beside a cabin door.
export function wellKept(a: Craft, seed: number, x: number, z: number, room: number) {
  if (room < 0.62) return
  const n = seed % 6
  if (n === 0 || n === 3) print(a, x, 1.56, z, n === 3)
  else if (n === 1) bellPush(a, x, 1.42, z)
  else if (n === 4 && room > 0.8) notice(a, 2, x, 1.5, z, 0)
}
// Along the working corridor on E deck: boots and trolleys have left their marks.
export function wornWall(a: Craft, seed: number, x: number, z: number, room: number) {
  if (room < 0.5) return
  soil(a, x, 0.36, z + 0.012, room * 0.9, 0.42)
  if (room < 0.62) return
  const n = seed % 5
  if (n === 0) notice(a, seed >> 2, x, 1.5, z, 0, 0x4a2118)
  else if (n === 2) extinguisher(a, x, 1.36, z)
  else if (n === 3 && room > 0.8) keys(a, x, 1.5, z)
}
// Between the doors of the crew and the steerage.
export function workaday(a: Craft, seed: number, x: number, z: number, width: number, name: string) {
  soil(a, x, 0.13, z + 0.012, width, 0.6)
  const n = seed % 5
  a.box(enamel(name, true), x + width * 0.36, 1.98, z + 0.014, 0.2, 0.048, 0.006)
  if (n === 0) extinguisher(a, x, 1.32, z)
  else if (n === 1) notice(a, seed >> 2, x, 1.56, z, 0, 0x4a2118)
  else if (n === 2) valve(a, x, z, 2.38, cream)
  else if (n === 3) keys(a, x, 1.5, z)
  else {
    extinguisher(a, x - 0.2, 1.32, z)
    a.rod(dark, [x + 0.16, 1.44, z + 0.012], [x + 0.16, 2.4, z + 0.012], 0.01, 6)
    a.tube(brass, x + 0.16, 1.42, z + 0.02, 0.04, 0.04, 1, 16, 0, half)
  }
}
// Shuffleboard: cues on two brackets, the wooden discs on pegs, the rules beside.
export function shuffleboard(a: Craft, x: number, y: number, z: number) {
  for (const v of [-0.3, 0.34]) a.box('1', x, y + v, z + 0.03, 0.82, 0.07, 0.06)
  for (let i = 0; i < 5; i++) {
    // One cue is out on deck.
    if (i === 3) continue
    const u = x - 0.32 + i * 0.16
    a.rod(0xb58a56, [u, y - 0.74, z + 0.075], [u + 0.008, y + 0.76, z + 0.075], 0.014, 10)
    a.box('1', u, y - 0.78, z + 0.075, 0.13, 0.05, 0.03)
    for (const s of sides) a.box('1', u + s * 0.055, y - 0.83, z + 0.075, 0.022, 0.07, 0.03)
    for (const v of [-0.3, 0.34]) a.box(brass, u + 0.003, y + v, z + 0.066, 0.05, 0.024, 0.046)
  }
  a.box('1', x + 0.68, y + 0.1, z + 0.014, 0.3, 0.62, 0.028)
  for (let i = 0; i < 3; i++) {
    const v = y + 0.29 - i * 0.2
    a.rod(brass, [x + 0.68, v, z + 0.02], [x + 0.68, v + 0.014, z + 0.14], 0.007, 8)
    // Red against black, with a hole to hang them by.
    const n = i === 1 ? 1 : 2
    for (let j = 0; j < n; j++)
      a.ring(j ? dark : red, x + 0.68, v - 0.026, z + 0.045 + j * 0.036, 0.05, 0.028)
  }
}
// Folded steamer chairs the deck steward has not set out yet, strapped to the wall.
export function stackedChairs(a: Craft, x: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    const b = new Craft()
    for (const s of sides) {
      b.rod('20', [s * 0.27, 0.02, 0], [s * 0.27, 1.5, 0], 0.019, 8)
      b.rod('20', [s * 0.235, 0.1, 0.03], [s * 0.235, 1.2, 0.03], 0.017, 8)
    }
    for (let j = 0; j < 9; j++) b.box('20', 0, 0.62 + j * 0.1, 0.004, 0.5, 0.058, 0.012)
    for (const v of [0.06, 0.4, 1.48]) b.box('20', 0, v, 0.004, 0.56, 0.05, 0.03)
    a.merge(b, x + 0.03 * Math.sin(i * 4.3), 0, z + 0.1 + i * 0.066, 0.02 * Math.sin(i * 7))
  }
  const out = z + 0.14 + count * 0.066
  for (const s of sides) a.rod(dark, [x + s * 0.32, 1.02, z], [x + s * 0.32, 1.0, out], 0.012, 6)
  a.rod(dark, [x - 0.32, 1.0, out], [x + 0.32, 1.0, out], 0.012, 6)
  a.shade(x, z + 0.06 + count * 0.033, 0.7, 0.2 + count * 0.07)
}
