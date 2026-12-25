import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, sides, type XYZ } from './craft.ts'
import { Floor } from './walk.ts'
import type { Walker } from './passages.ts'
import type { Action } from './pilot.ts'

// The lookout's place on the foremast. In the real ship the ladder ran inside
// the steel mast; here it stands on its fore side, so that the climb is seen.
export const mastX = (y: number, foot = 89) => foot - (4.2 * (y - 13.1)) / 35.9
export const nest = { x: 87.98, y: 25.9, radius: 1.16, rim: 1.13 }
const rungs = (y: number) => mastX(y) + 0.5

const wall = (() => {
  // Steel plate with a rolled edge, open at the top and seen from both sides.
  const r = nest.radius,
    h = nest.rim
  const profile = [
    [r - 0.1, -0.12],
    [r, -0.06],
    [r, h],
    [r + 0.035, h + 0.03],
    [r, h + 0.06],
    [r - 0.05, h + 0.03],
    [r - 0.03, h - 0.02],
    [r - 0.03, 0],
  ].map(([x, y]) => new T.Vector2(x, y))
  const g = new T.LatheGeometry(profile, 48)
  g.userData.fitting = true
  return g
})()
const bell = (() => {
  const profile = [
    [0.001, 0.2],
    [0.05, 0.2],
    [0.075, 0.17],
    [0.085, 0.09],
    [0.105, 0.03],
    [0.135, 0],
    [0.12, 0],
    [0.09, 0.04],
    [0.07, 0.16],
    [0.001, 0.18],
  ].map(([x, y]) => new T.Vector2(x, y))
  const g = new T.LatheGeometry(profile, 32)
  g.userData.fitting = true
  return g
})()

export function crowsNest(k: Craft, deck: number) {
  const { x, y, radius, rim } = nest
  k.put(wall, cream, [x, y, 0], [1, 1, 1])
  // Seams, rivets and the angle bars that carry it.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * pi
    k.ball(cream, x + Math.sin(a) * (radius + 0.005), y + rim - 0.09, Math.cos(a) * (radius + 0.005), 0.014)
    k.ball(cream, x + Math.sin(a) * (radius + 0.005), y + 0.04, Math.cos(a) * (radius + 0.005), 0.014)
  }
  k.tube('21/2/2', x, y - 0.03, 0, radius - 0.03, 0.06, 1, 40)
  k.tube(cream, x, y - 0.1, 0, radius - 0.06, 0.08, 1, 40)
  for (const s of sides)
    k.rod(cream, [mastX(y - 1.5), y - 1.5, s * 0.1], [x + 0.75, y - 0.12, s * 0.62], 0.05)
  // Teak rail for the elbows of a two hours' watch.
  k.ring('20', x, y + rim + 0.075, 0, radius - 0.005, 0.042, half)
  // A canvas dodger, laced to stanchions on the weather side.
  for (let i = 0; i <= 6; i++) {
    const a = half + (i / 6 - 0.5) * 2.1
    k.rod(
      brass,
      [x + Math.sin(a) * (radius - 0.02), y + rim, Math.cos(a) * (radius - 0.02)],
      [x + Math.sin(a) * (radius + 0.03), y + rim + 0.13, Math.cos(a) * (radius + 0.03)],
      0.012,
      8,
    )
  }
  // Ladder up the mast: strings, rungs and stays.
  const top = y + 1.05
  for (const s of sides) {
    k.rod(cream, [rungs(deck), deck, s * 0.21], [rungs(top), top, s * 0.21], 0.024, 10)
    for (let h = deck + 0.6; h < y - 0.4; h += 2.4)
      k.rod(cream, [mastX(h) + 0.2, h, s * 0.18], [rungs(h), h, s * 0.21], 0.018, 8)
  }
  for (let h = deck + 0.28; h < top; h += 0.29)
    k.rod(dark, [rungs(h), h, -0.21], [rungs(h), h, 0.21], 0.014, 8)
  // The bell on its bracket, with a plaited lanyard.
  const bx = mastX(y + 2.15) + 0.62
  k.rod(dark, [bx - 0.45, y + 2.34, -0.42], [bx + 0.03, y + 2.34, -0.42], 0.022, 10)
  k.rod(dark, [bx - 0.55, y + 2.34, -0.2], [bx - 0.42, y + 2.34, -0.44], 0.022, 10)
  k.put(bell, brass, [bx, y + 2.12, -0.42], [1.35, 1.35, 1.35])
  k.ball(dark, bx, y + 2.13, -0.42, 0.03)
  for (let i = 0; i < 9; i++)
    k.ball(0xd9cfb6, bx, y + 2.08 - i * 0.045, -0.42 + 0.006 * (i % 2), 0.013, 0.026, 0.013)
  k.ball(0xd9cfb6, bx, y + 1.65, -0.42, 0.024)
  // The loud-speaking telephone to the bridge, in its iron box by the mast.
  const phone: XYZ = [x + 0.34, y + 1.32, 0.98]
  k.box(dark, phone[0], phone[1], phone[2], 0.26, 0.36, 0.2, pi)
  k.box(brass, phone[0], phone[1] + 0.02, phone[2] - 0.1, 0.2, 0.28, 0.02, pi)
  k.tube(brass, phone[0], phone[1] + 0.06, phone[2] - 0.15, 0.055, 0.12, 0.6, 20, pi, half)
  k.tube(dark, phone[0], phone[1] - 0.08, phone[2] - 0.14, 0.03, 0.07, 1, 14, pi, half)
  k.rod(dark, [phone[0], phone[1] - 0.18, phone[2] + 0.06], [phone[0], y, phone[2] + 0.03], 0.012, 6)
  // A locker for the glasses. It is empty.
  k.box('0', x + 0.1, y + 0.62, -0.99, 0.34, 0.2, 0.16)
  k.box(brass, x + 0.1, y + 0.62, -0.905, 0.04, 0.05, 0.01)
}

export function nestFloor(below: Floor, deck: number) {
  const f = new Floor(1, 1)
  f.tier = 1
  // There is just room to step past the mast and look back over the ship.
  f.region = [nest.x - 0.88, nest.x + 1.2, -0.86, 0.94]
  f.add(mastX(nest.y) - 0.02, 0, 0.62, 0.54)
  f.add(mastX(nest.y) - 0.4, 0, 0.5, 0.54)
  f.height = () => nest.y
  // One of the two lookouts stands here already.
  f.add(nest.x + 0.14, -0.72, 0.4, 0.4)
  f.add(nest.x - 0.58, -0.7, 1, 0.6)
  const low = rungs(deck) + 0.803,
    high = nest.x + 0.74
  below.ladders.push({ x: low, z: 0, side: 1, destination: f, other: high, label: 'In den Ausguck steigen' })
  f.ladders.push({
    x: high,
    z: 0,
    side: 1,
    destination: below,
    other: low,
    label: 'Zum Vorschiff hinabsteigen',
  })
  f.spawn = { x: high, z: 0, yaw: -half, pitch: -0.06 }
  return f
}
export const aloft = (f: Floor) => f.tier === 1 && f.region[0] === nest.x - 0.88

// What the watch has seen. At night, after a while, something hides the stars.
export class Lookout {
  stage: 'clear' | 'ahead' | 'rung' = 'clear'
  private since = 0
  reset() {
    this.stage = 'clear'
    this.since = 0
  }
  update(dt: number, here: boolean, night: boolean) {
    if (!here || !night) return this.reset()
    this.since += dt
    if (this.stage === 'clear' && this.since > 9) this.stage = 'ahead'
  }
  // Where the ice is: ahead of the bow, a little to starboard.
  get ice() {
    return this.since ? 87 + 235 + 400 * Math.exp(-this.since / 26) : undefined
  }
  action(p: Walker): Action | undefined {
    const ahead = -Math.sin(p.yaw)
    if (ahead > 0.5)
      return { kind: 'strike', label: this.stage === 'ahead' ? 'Dreimal läuten' : 'Glocke anschlagen' }
    if (ahead > -0.62 && Math.cos(p.yaw) < 0) return { kind: 'telephone', label: 'Mit der Brücke sprechen' }
  }
  strike() {
    if (this.stage === 'ahead') this.stage = 'rung'
  }
}
