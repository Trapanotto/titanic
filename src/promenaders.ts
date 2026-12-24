import { half, pi } from './craft.ts'
import type { Role } from './itinerary.ts'

// A stroll on the promenade is mostly standing about: at the rail with the sea
// to look at, or in the way of the others.
export const promenaders: readonly (readonly [
  x: number,
  z: number,
  role: Role,
  yaw: number,
  stance: string,
  child?: 0 | 1,
])[] = [
  [-30.4, -13.05, 'guest', pi - 0.35, 'behind'],
  [-29.4, -13.05, 'lady', pi + 0.5, 'bag'],
  [-3.1, -13.05, 'lady', 0.9, 'folded'],
  [-2.1, -13.05, 'guest', -2.1, 'cane'],
  [6.1, -13.08, 'guest', pi - 0.5, 'paper'],
  [48.4, -13.05, 'lady', pi - 0.5, 'folded'],
  [49.4, -13.05, 'lady', -1.9, 'bag'],
  [-30, 13.05, 'guest', 0.2, 'crossed'],
  [1.5, 13.05, 'lady', 0.9, 'bag'],
  [2.5, 13.05, 'guest', -0.7, 'behind'],
  // Two boys who have the run of the ship: one has brought his top on deck,
  // the other cannot take his eyes off the dog.
  [3.72, 13.02, 'guest', half - 0.1, 'behind', 0],
  [7.85, -13.05, 'guest', -1.82, 'behind', 1],
]
