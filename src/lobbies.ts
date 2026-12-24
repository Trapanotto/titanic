import { palm } from './botany.ts'
import { Craft, brass, cream, half, sides } from './craft.ts'
import { caneChair, chesterfield } from './receptionFurniture.ts'
import { notice } from './thirdWalls.ts'
import { strewLobby } from './strew.ts'
import type { Floor } from './walk.ts'

// The passenger decks share their joinery. Colour, carpet and what stands in
// the staircase lobbies tell a visitor on which of them he is.
type Tint = readonly [number, number, number]
type Character = { carpet: string; wall?: Tint; pile?: Tint; marble?: Tint; wood?: Tint }
export const characters: Character[] = [
  // Boat deck: sea air, grey-blue.
  { carpet: '30/5/1', wall: [0.75, 0.87, 1], marble: [0.88, 0.95, 1] },
  // A: ivory, with the red carpet of the great staircase.
  { carpet: '8/5/1', wall: [1.03, 0.95, 0.76], marble: [1, 0.93, 0.8] },
  // B: white and gold.
  { carpet: '8/5/1' },
  // C: sage green and walnut.
  { carpet: '9/5/1', wall: [0.72, 0.85, 0.66], marble: [0.84, 0.92, 0.84], wood: [0.66, 0.62, 0.56] },
  // D: buff and light oak, as in the reception room next door.
  {
    carpet: '8/5/1',
    pile: [0.62, 1.05, 0.8],
    wall: [1, 0.83, 0.68],
    marble: [1, 0.86, 0.7],
    wood: [1.35, 1.25, 1.05],
  },
]
// Tiles as numbered in craft.ts.
export function tintOf(deck: number, tile: number | string | undefined): Tint | undefined {
  const c = characters[deck]
  if (!c) return
  if (tile === 'boiserie') return c.wall
  if (tile === 8) return c.pile
  if (tile === 11) return c.marble
  if (tile === 0 || tile === 1 || tile === 20) return c.wood
}

const spot = (mid: number, s: number) => ({ x: mid + s * 4.33, z: s * 2.4 })
export function lobbyFloor(f: Floor, mid: number, d: number) {
  if (d > 4) return
  for (const s of sides) {
    const { x, z } = spot(mid, s)
    f.add(x, z, 0.8, 2.3)
    if (d === 4) f.add(x, z + 1.32, 0.6, 0.6)
  }
}
function bench(k: Craft) {
  // A plain settle: slats on turned legs, for those who wait for the lift.
  for (let i = 0; i < 4; i++) k.box('20', 0, 0.44, -0.18 + i * 0.12, 1.9, 0.028, 0.1)
  for (let i = 0; i < 3; i++) k.box('20', 0, 0.6 + i * 0.13, -0.26 - i * 0.02, 1.9, 0.095, 0.024, 0, -0.14)
  for (const s of sides) {
    for (const d of sides) k.tube('1', s * 0.86, 0.215, d * 0.19 - 0.02, 0.03, 0.43, 1.3, 10)
    k.box('1', s * 0.93, 0.66, -0.03, 0.05, 0.045, 0.46)
    k.rod('1', [s * 0.93, 0.43, 0.17], [s * 0.93, 0.65, 0.17], 0.02, 8)
    k.rod('1', [s * 0.93, 0.43, -0.23], [s * 0.93, 0.92, -0.31], 0.026, 8)
  }
  k.shade(0, 0, 2.4, 1)
}
function table(k: Craft) {
  k.tube('1', 0, 0.63, 0, 0.27, 0.03, 1, 24)
  k.ring(brass, 0, 0.63, 0, 0.27, 0.008, half)
  k.tube('1', 0, 0.33, 0, 0.035, 0.6, 0.7, 12)
  k.tube('1', 0, 0.02, 0, 0.17, 0.04, 0.8, 20)
}
function picture(k: Craft) {
  k.box('1', 0, 0, 0.02, 1.12, 0.78, 0.04)
  k.box(brass, 0, 0, 0.042, 1.04, 0.7, 0.012)
  k.box(cream, 0, 0, 0.049, 0.99, 0.65, 0.008)
  k.box('12', 0, 0, 0.054, 0.86, 0.53, 0.006)
}
export function lobby(k: Craft, mid: number, d: number) {
  if (d > 4) return
  for (const s of sides) {
    const { x, z } = spot(mid, s)
    // Local +Z looks away from the wall.
    const yaw = -s * half,
      a = new Craft()
    if (d === 0) bench(a)
    else if (d === 1) {
      palm(a, -0.78, 0, 0.85)
      caneChair(a, 0.22, 0, 0.12, 0)
    } else if (d === 2) chesterfield(a, 0, 0, 0, 1)
    else if (d === 3) {
      caneChair(a, -0.72, 0, 0.3, 1)
      table(a)
      caneChair(a, 0.72, 0, -0.3, 1)
    } else {
      bench(a)
      palm(a, 1.32 * s, 0, 0.8)
    }
    strewLobby(a, d * 71 + Math.round(mid * 13) + s * 7)
    k.merge(a, x, 0, z, yaw)
    const wall = mid + 4.93 * s
    if (d === 0 || d === 4) notice(k, d ? 1 : 2, wall, 1.68, z, yaw)
    else {
      const b = new Craft()
      picture(b)
      k.merge(b, wall, 1.68, z, yaw)
    }
  }
}
