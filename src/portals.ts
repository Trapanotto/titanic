import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, sides, type Finish } from './craft.ts'
import { layouts, trunks } from './manifest.ts'
import { onHall } from './parlours.ts'
import { enamel } from './yard.ts'

// Frames across the long passages, where the bulkheads and fire doors stand.
// The opening stays as wide as the floor on which one can walk.
// Mahogany without its grain, which nobody sees at this size.
const wood = 0x562418
const clear = 0.9,
  reach = 1.17
function frame(spring: number, crown: number, open = clear) {
  const s = new T.Shape()
  s.moveTo(-reach, 0)
  s.lineTo(-reach, 2.56)
  s.lineTo(reach, 2.56)
  s.lineTo(reach, 0)
  s.lineTo(open, 0)
  s.lineTo(open, spring)
  s.absellipse(0, spring, open, crown - spring, 0, pi, false, 0)
  s.lineTo(-open, 0)
  s.closePath()
  return (depth: number) => {
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 })
    // The passage runs along X.
    return g.translate(0, 0, -depth / 2).rotateY(half)
  }
}
const arch = frame(1.86, 2.27)(0.26),
  casing = frame(1.85, 2.25, 0.875)(0.34)
const plate = frame(2.02, 2.24)(0.2)
const lintel = (() => {
  const s = new T.Shape()
  s.moveTo(-reach, 2.56)
  s.lineTo(-reach, 2.17)
  s.quadraticCurveTo(-reach + 0.03, 2.38, -reach + 0.3, 2.4)
  s.lineTo(reach - 0.3, 2.4)
  s.quadraticCurveTo(reach - 0.03, 2.38, reach, 2.17)
  s.lineTo(reach, 2.56)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 8 })
  return g.translate(0, 0, -0.08).rotateY(half)
})()
const bead = new T.TorusGeometry(1, 0.022, 6, 28, pi).rotateY(half)

export const lampShift = (d: number, i: number, s: number) =>
  [0, 0.5, -0.35, 0.2, -0.55][(i * 3 + d + (s > 0 ? 2 : 0) + 100) % 5]

// Where both walls run through without a door, about every fifteen metres.
// `taken`: with the frames known, where a beam overhead fits between them.
// `first`: frames that are settled already.
const placed = new Map<string, number[]>()
export function portalsOf(...a: Parameters<typeof findPortals>) {
  const key = JSON.stringify(a)
  if (!placed.has(key)) placed.set(key, findPortals(...a))
  return [...placed.get(key)!]
}
function findPortals(
  d: number,
  s: number,
  end: number,
  lamps: number[],
  taken?: number[],
  first: number[] = [],
) {
  // Iron plates are thinner than mahogany and fit closer to a door. The wooden
  // piers also have to stay clear of the bell push beside it.
  const [door, lamp, apart] = taken ? [0.76, 0.34, 4.5] : [d > 4 ? 0.8 : 0.97, 0.5, 7]
  const cells = layouts[d].filter((c) => onHall(c) && Math.sign(c.z) === s)
  const covers = (x: number, inner: boolean) =>
    cells.some(
      (c) =>
        Math.abs(c.x - x) <= c.w / 2 + 0.01 &&
        (inner ? Math.abs(Math.abs(c.z) - 4.8) < 0.16 : Math.abs(Math.abs(c.z) - 7.2) < 0.16),
    )
  const free = (x: number) =>
    Math.min(
      ...cells.map((c) => (c.kind ? Math.abs(c.x - x) - door : 9)),
      ...trunks.map((mid) => Math.abs(x - mid) - (taken ? 4.6 : 5.17)),
      ...lamps.map((l) => Math.abs(x - l) - lamp),
      taken || (covers(x, true) && covers(x, false)) ? 9 : -1,
    )
  const found = [...first]
  // First of all where the passage leaves a landing.
  const goals = trunks.flatMap((mid) =>
    [mid - 5.5, mid + 5.5].map((x): [number, number] => [x, taken ? 1 : 2.2]),
  )
  for (let x = -end + 9; x < end - 6; x += taken ? 9 : 15) goals.push([x, 5])
  for (const [goal, span] of goals) {
    let best = -1,
      at = NaN
    for (let x = goal - span; x <= goal + span; x += 0.05) {
      if (Math.abs(x) >= end - 1) continue
      const width = free(x),
        room = Math.min(width, 0.6) - Math.abs(x - goal) * 0.02
      if (width > 0 && room > best) [best, at] = [room, x]
    }
    if (!Number.isNaN(at) && [...found, ...(taken ?? [])].every((x) => Math.abs(x - at) > apart))
      found.push(at)
  }
  return found
}
// The frames next to the landings close off the long view. They come before
// the lamps, which move out of their way.
export function landingFrames(d: number, s: number, end: number) {
  return portalsOf(d, s, end, []).filter((x) => trunks.some((mid) => Math.abs(x - mid) < 7.8))
}
export function lampBeside(x: number, frames: number[]) {
  const near = frames.find((f) => Math.abs(x - f) < 0.75)
  return near === undefined ? x : near + (x < near ? -0.75 : 0.75)
}
// A deep beam on brackets, above the heads and clear of every door.
export function beam(k: Craft, x: number, z: number, rich: boolean) {
  k.put(lintel, rich ? wood : dark, [x, 0, z])
  for (const s of sides)
    if (rich) k.box(brass, x + s * 0.082, 2.5, z, 0.006, 0.02, 2 * reach)
    else for (let j = -4; j <= 4; j++) k.ball(dark, x + s * 0.082, 2.48, z + j * 0.25, 0.015)
}
// `d`: the deck. Below the saloons each one paints its bulkheads differently, so
// that the frames stand out against the white walls from far away.
export function portal(k: Craft, x: number, z: number, rich: boolean, d = 0) {
  if (rich) {
    k.put(arch, cream, [x, 0, z])
    k.put(casing, wood, [x, 0, z], [0.42, 1, 1])
    for (const s of sides) {
      k.put(bead, brass, [x + s * 0.133, 1.86, z], [1, 0.41, clear + 0.012])
      for (const e of sides) {
        k.box(wood, x, 0.13, z + e * 1.03, 0.31, 0.26, 0.27)
        k.box(wood, x, 1.83, z + e * 1.03, 0.32, 0.055, 0.28)
        k.box(brass, x + s * 0.133, 1.09, z + e * 1.03, 0.006, 1.32, 0.012)
      }
    }
  } else {
    const paint: Finish = d === 5 ? 0x35544a : d === 6 ? 0x7c3425 : 0x5d6468
    k.put(plate, paint, [x, 0, z])
    for (const s of sides) {
      for (let j = 0; j < 9; j++)
        for (const e of sides) k.ball(paint, x + s * 0.1, 0.2 + j * 0.24, z + e * 1.04, 0.014)
      k.box(enamel('WATERTIGHT DOOR', true), x + s * 0.108, 2.385, z, 0.012, 0.13, 0.62)
    }
    // The door hangs above, in its guides, and drops when the bridge says so.
    k.box(dark, x, 2.515, z, 0.27, 0.09, 1.9)
  }
}

// Closes the well of the staircase at its deep end. Local +Z faces the landing.
export function wellHead(a: Craft, c: string, trim: Finish) {
  a.box(c, 0, 1.28, 0, 2.59, 2.56, 0.077)
  for (const s of sides) {
    // Corner posts from deck to deckhead, not the raw edge of a plate.
    a.box(trim, s * 1.27, 1.28, 0, 0.13, 2.56, 0.15)
    a.box(brass, s * 1.27, 0.2, 0, 0.142, 0.018, 0.162)
    a.box(brass, s * 1.27, 2.3, 0, 0.142, 0.018, 0.162)
    a.rod('20', [-1.2, 0.86, s * 0.1], [1.2, 0.86, s * 0.1], 0.03, 12)
    for (const x of [-0.8, 0, 0.8]) a.rod(brass, [x, 0.82, s * 0.03], [x, 0.85, s * 0.1], 0.013, 8)
  }
  a.box(trim, 0, 0.095, 0, 2.45, 0.19, 0.125)
  a.box(trim, 0, 2.48, 0, 2.45, 0.16, 0.15)
  a.shade(0, 0, 2.9, 0.75, 0.004)
}
// One thing by which to remember each landing.
export function landmark(k: Craft, d: number) {
  const z = 0.041,
    y = 1.62
  const hand = (turn: number, r: number, w: number) =>
    k.box(
      0x1d1c1a,
      (Math.sin(turn) * r) / 2,
      y + (Math.cos(turn) * r) / 2,
      z + 0.066,
      w,
      r,
      0.006,
      0,
      0,
      -turn,
    )
  if (d === 0 || d === 7) {
    // Lifebuoy.
    k.ring(d ? 0x9c1f18 : cream, 0, y, z + 0.07, 0.36, 0.068)
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * half
      k.box(
        d ? cream : 0x9c1f18,
        0.36 * Math.cos(a),
        y + 0.36 * Math.sin(a),
        z + 0.07,
        0.15,
        0.09,
        0.145,
        0,
        0,
        a,
      )
    }
    k.box(enamel('S.S. TITANIC'), 0, y - 0.55, z + 0.01, 0.62, 0.13, 0.02)
  } else if (d === 1 || d === 5) {
    // Clock.
    k.tube(d === 1 ? wood : dark, 0, y, z + 0.03, 0.37, 0.06, 1, 40, 0, half)
    k.tube(cream, 0, y, z + 0.035, 0.31, 0.06, 1, 40, 0, half)
    k.ring(brass, 0, y, z + 0.062, 0.325, 0.016)
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      k.box(
        0x1d1c1a,
        0.265 * Math.sin(a),
        y + 0.265 * Math.cos(a),
        z + 0.066,
        i % 3 ? 0.009 : 0.018,
        0.045,
        0.004,
        0,
        0,
        -a,
      )
    }
    hand(-0.9, 0.15, 0.016)
    hand(0.7, 0.23, 0.01)
  } else if (d === 2) {
    // Gilt sunburst round a barometer. A looking glass would cost a second picture.
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16,
        r = i % 2 ? 0.5 : 0.62
      const [x, h] = [Math.sin(a), Math.cos(a)]
      k.rod(
        brass,
        [0.22 * x, y + 0.22 * h, z + 0.03],
        [r * x, y + r * h, z + 0.018],
        i % 2 ? 0.009 : 0.014,
        5,
      )
    }
    k.tube(brass, 0, y, z + 0.035, 0.27, 0.07, 1, 40, 0, half)
    k.tube(cream, 0, y, z + 0.041, 0.21, 0.07, 1, 40, 0, half)
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.42
      k.box(0x1d1c1a, 0.17 * Math.sin(a), y + 0.17 * Math.cos(a), z + 0.077, 0.007, 0.035, 0.004, 0, 0, -a)
    }
    hand(0.5, 0.16, 0.009)
  } else if (d === 3) {
    // The ship herself.
    k.box(wood, 0, y, z + 0.02, 1.76, 1.12, 0.04)
    k.box(brass, 0, y, z + 0.042, 1.66, 1.02, 0.014)
    k.box('12', 0, y, z + 0.051, 1.54, 0.92, 0.01)
  } else if (d === 4) {
    k.box(wood, 0, y, z + 0.02, 1.5, 1, 0.04)
    k.box(0x294837, 0, y, z + 0.042, 1.4, 0.9, 0.012)
    k.box(enamel('RECEPTION ROOM'), 0, y + 0.3, z + 0.055, 1.02, 0.17, 0.012)
    k.box(enamel('DINING SALOON'), 0, y, z + 0.055, 1.02, 0.17, 0.012)
    k.box(enamel('TURKISH BATHS'), 0, y - 0.3, z + 0.055, 1.02, 0.17, 0.012)
  } else {
    // Fire station: hose, buckets on a rail.
    k.box(0x9c1f18, -0.55, y, z + 0.06, 0.7, 0.76, 0.12)
    k.box(cream, -0.55, y, z + 0.121, 0.6, 0.66, 0.006)
    for (const r of [0.26, 0.21, 0.16, 0.11, 0.06]) k.ring(0xa98e62, -0.55, y, z + 0.13, r, 0.023)
    k.rod(brass, [0.05, y + 0.16, z + 0.1], [0.98, y + 0.16, z + 0.1], 0.013, 8)
    for (const x of [0.25, 0.52, 0.79]) k.tube(0x9c1f18, x, y - 0.03, z + 0.13, 0.11, 0.24, 0.72, 18)
    k.box(enamel('FIRE'), 0.52, y + 0.33, z + 0.01, 0.62, 0.15, 0.02)
  }
}
