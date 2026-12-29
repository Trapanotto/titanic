export const columns = 6
export const cells = 30
const charts = [
  { ice: [7, 9, 13, 19, 22, 26], ship: 5, beacons: [0, 21, 17], start: 24, drift: new Map<number, number>() },
  {
    ice: [1, 7, 10, 19, 26],
    ship: 0,
    beacons: [4, 12, 22],
    start: 29,
    drift: new Map([
      [28, -6],
      [17, -6],
      [8, 6],
      [13, -1],
      [20, 1],
    ]),
  },
]
export const strokes = 17

export function seaRoute(history: number[], current = false) {
  const { ice, ship, beacons, start, drift } = charts[Number(current)]
  const limit = current ? 13 : strokes
  let boat = start
  const lights = new Set(beacons)
  const path: number[] = []
  function adjacent(target: number) {
    const dx = Math.abs((target % columns) - (boat % columns))
    const dy = Math.abs(Math.floor(target / columns) - Math.floor(boat / columns))
    return (
      Number.isInteger(target) &&
      target >= 0 &&
      target < cells &&
      dx + dy === 1 &&
      !ice.includes(target) &&
      target + (drift.get(target) ?? 0) !== boat
    )
  }
  for (const target of history) {
    if (boat === ship || path.length === limit || !adjacent(target)) break
    boat = target + (drift.get(target) ?? 0)
    lights.delete(boat)
    path.push(target)
  }
  const left = limit - path.length
  const arrived = boat === ship
  const rescued = beacons.length - lights.size
  function kind(index: number) {
    if (index === boat) return 'boat'
    if (index === ship) return 'ship'
    if (lights.has(index)) return 'light'
    return ice.includes(index) ? 'ice' : 'water'
  }
  return {
    path,
    current,
    drift: (index: number) => drift.get(index),
    boat,
    left,
    arrived,
    rescued,
    kind,
    canRow: (index: number) => !arrived && left > 0 && adjacent(index),
  }
}

// Breadth-first search keeps the shortest route to each position and set of rescues.
// Only expand when the player asks for a hint.
export function seaHint(route: ReturnType<typeof seaRoute>) {
  if (route.arrived) return
  const { beacons } = charts[Number(route.current)]
  const queue = [route]
  const seen = new Set<string>()
  let best: typeof route | undefined
  for (const state of queue) {
    const key = state.boat + ':' + beacons.filter((i) => state.kind(i) === 'light').join(',')
    if (seen.has(key)) continue
    seen.add(key)
    if (state.arrived) {
      if (!best || state.rescued > best.rescued) best = state
      if (state.rescued === beacons.length) break
      continue
    }
    for (const step of [-columns, 1, columns, -1]) {
      const next = state.boat + step
      if (state.canRow(next)) queue.push(seaRoute([...state.path, next], route.current))
    }
  }
  if (best)
    return {
      next: best.path[route.path.length],
      distance: best.path.length - route.path.length,
      rescued: best.rescued,
    }
}

// A bearing describes the direct offset, independent of ice and the safe course.
export function seaBearing(route: ReturnType<typeof seaRoute>) {
  if (route.arrived || !route.left) return
  const { beacons, ship } = charts[Number(route.current)]
  const targets = beacons.filter((i) => route.kind(i) === 'light')
  if (!targets.length) targets.push(ship)
  return targets
    .map((target) => {
      const dx = (target % columns) - (route.boat % columns)
      const dy = Math.floor(target / columns) - Math.floor(route.boat / columns)
      return { dx, dy, distance: Math.abs(dx) + Math.abs(dy), ship: target === ship }
    })
    .sort((a, b) => a.distance - b.distance)[0]
}
