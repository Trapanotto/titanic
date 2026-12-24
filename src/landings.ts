import { decks, levels } from './catalog.ts'
import { lowerLobbyWidth } from './saloonDoors.ts'
import { Floor } from './walk.ts'

export const wellY = (d: number) => (d === 0 ? 3.3 : levels[d] - levels[1])
export const midway = (d: number) => (wellY(d - 1) + wellY(d)) / 2
export const startZ = 1.3,
  endZ = -1.912,
  splitZ = 0.53
export const deckOnStairs = (tier: number) => (tier >= 11 ? tier - 10 : tier + 1)
export const tierLabel = (tier: number) => (tier >= 11 ? 'Zwischenabsatz · ' : '') + decks[deckOnStairs(tier)]
export const isFlight = (tier: number) => tier >= 11
const progress = (z: number, end = endZ) => Math.max(0, Math.min(1, (startZ - z) / (startZ - end)))
const ramp = (d: number, side: boolean, z: number) => {
  const start = wellY(d - (side ? 1 : 0))
  return start + (midway(d) - start) * progress(z)
}
export const lastEnd = -3.56
export function lastRamp(z: number) {
  return wellY(5) + (wellY(6) - wellY(5)) * progress(z, lastEnd)
}
// Each level has a flat foyer, the first few treads and a shared boundary
// with the flights ahead. A second chart covers each half landing, where
// all three flights are at the same elevation despite overlapping floors.
export function makeWell(a: Floor) {
  const all = new Map<number, Floor>()
  for (let d = 0; d <= 6; d++) {
    const f = d === 1 ? a : new Floor(12.35, 13.48)
    f.tier = d - 1
    f.region = [-6.175, 6.175, d === 6 || d === 0 ? -5.04 : -0.14, 6.74]
    f.spawn = { x: 0, z: d === 1 ? 4.6 : 5.83, yaw: 0, pitch: d === 1 ? 0.21 : -0.07 }
    all.set(f.tier, f)
    if (d === 6) {
      f.region[0] = -lowerLobbyWidth
      f.region[1] = lowerLobbyWidth
      for (const sign of [-1, 1])
        f.add(sign * (lowerLobbyWidth + 4.75) * 0.5, -1.867, lowerLobbyWidth - 4.75, 6.574)
      f.add(2.45, -0.97, 0.21, 5.07)
      f.add(-3.4, -1.87, 2.81, 6.58)
      f.add(3.57, 1.39, 2.21, 0.17)
      f.height = (x, z) => (x > 2.45 && z < 1.39 ? lastRamp(z) : wellY(6))
      continue
    }
    for (const s of [-1, 1]) {
      f.add(s * 2.45, 0.685, 0.22, 1.79)
      f.add(s * 4.97, 0.702, 0.57, 2.04)
      if (d === 0) {
        f.add(s * 4.75, -1.875, 0.17, 6.71)
        f.add(s * 4.96, -3.84, 0.644, 0.644)
      } else f.add(s * 5.59, 0.51, 1.5, 1.98)
      if (d === 0 || s === 1) f.add(s * 4.96, 5.47, 0.6, 0.6)
      if (d === 1 && s === 1) f.add(4.94, 3.33, 0.72, 0.72)
      if (d === 0) f.add(s * 2.45, 3.08, 0.19, 3.58)
    }
    if (d === 0) {
      f.add(0, 2.32, 4.9, 5.03)
      f.add(0, -2.59, 9.59, 4.982)
    }
    if (d === 5) f.add(-3.55, 0.46, 2.2, 1.95)
    if (d !== 0 && d <= 4) f.add(0, 1.46, 0.44, 0.44)
    f.height = (x, z) => {
      if (z >= startZ || Math.abs(x) > 4.72) return wellY(d)
      if (Math.abs(x) < 2.45) return d === 0 ? wellY(0) : ramp(d, false, z)
      return d === 5 ? lastRamp(z) : ramp(d + 1, true, z)
    }
    if (d === 0) continue
    const half = new Floor(9.34, 6.15)
    half.tier = d + 10
    all.set(half.tier, half)
    half.region = [-4.67, 4.67, -4.99, 1.16]
    half.spawn = { x: 0, z: -3.41, yaw: Math.PI, pitch: 0 }
    for (const s of [-1, 1]) half.add(s * 2.45, -0.32, 0.21, 3.39)
    half.height = (x, z) => ramp(d, Math.abs(x) > 2.45, z)
  }
  for (const f of all.values()) f.well = all
  return all
}
export function crossWell(f: Floor, p: { x: number; z: number }) {
  if (!f.well) return f
  const d = deckOnStairs(f.tier)
  const side = Math.abs(p.x) > 2.45
  if (isFlight(f.tier)) {
    if (p.z > splitZ) return f.well.get(d - (side ? 2 : 1))!
  } else if (d === 6) {
    if (p.x > 2.45 && p.z > splitZ && p.z < startZ) return f.well.get(4)!
  } else if (p.z <= splitZ && Math.abs(p.x) < 4.72) {
    if (d === 5 && side) return f.well.get(5)!
    return f.well.get(10 + d + (side ? 1 : 0))!
  }
  return f
}

type Target = { x: number; z: number; label: string; extend?: { x: number; z: number } }
// Full and half landings alternate in a single ordered chain. E–F has
// one unbranched flight; its lower end is part of the F-deck chart.
const rank = (tier: number) => deckOnStairs(tier) * 2 - Number(isFlight(tier))
export function stepTargets(tier: number, end: number): Target[] {
  const up = rank(end) < rank(tier)
  const half = isFlight(tier)
  const d = deckOnStairs(tier)
  const toward = half ? (up ? d - 1 : d) : up ? d - 1 : d + 1
  const label = (up ? 'Hinauf zum ' : 'Hinab zum ') + decks[toward]
  if (d === 6) return [{ x: 3.56, z: 0.89, label, extend: { x: 3.56, z: 2 } }]
  const xs = half === up ? (d === 5 && !half ? [3.56] : [-3.56, 3.56]) : [0]
  return xs.map((x) => ({ x, z: half ? 0.775 : 0.247, label, extend: { x, z: half ? 1.9 : -0.78 } }))
}
