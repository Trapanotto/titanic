export type Dials = [number, number, number]
export const presets: Dials[] = [
  [3, 2, 3],
  [2, 0, 1],
  [3, 2, 1],
]
export const wheels = [
  [0, 1],
  [1, 2],
  [0, 1, 2],
]
export function wind(dials: Dials, key: number): Dials {
  const next: Dials = [...dials]
  for (const i of wheels[key]) next[i] = (next[i] + 1) % 4
  return next
}
// The difference between the middle and either outer hand isolates one key.
// Four turns of any key cancel, so these counts are also the shortest solution.
export function remaining([a, b, c]: Dials): Dials {
  return [(c - b + 4) % 4, (a - b + 4) % 4, (b - a - c + 8) % 4]
}
