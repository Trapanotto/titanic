export const columns = 6
export const cells = 30
const ice = [7, 9, 13, 19, 22, 26]
const ship = 5
export const strokes = 17

export function seaRoute(history: number[]) {
  let boat = 24
  const lights = new Set([0, 21, 17])
  const path: number[] = []
  function adjacent(target: number) {
    const dx = Math.abs((target % columns) - (boat % columns))
    const dy = Math.abs(Math.floor(target / columns) - Math.floor(boat / columns))
    return Number.isInteger(target) && target >= 0 && target < cells && dx + dy === 1 && !ice.includes(target)
  }
  for (const target of history) {
    if (boat === ship || path.length === strokes || !adjacent(target)) break
    boat = target
    lights.delete(boat)
    path.push(boat)
  }
  const left = strokes - path.length
  const arrived = boat === ship
  const rescued = 3 - lights.size
  function kind(index: number) {
    if (index === boat) return 'boat'
    if (index === ship) return 'ship'
    if (lights.has(index)) return 'light'
    return ice.includes(index) ? 'ice' : 'water'
  }
  return {
    path,
    boat,
    left,
    arrived,
    rescued,
    kind,
    canRow: (index: number) => !arrived && left > 0 && adjacent(index),
  }
}
