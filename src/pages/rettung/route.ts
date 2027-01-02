/** Ways on the plan: the next leg, a rehearsal with the clock running, and where the water stands. Carried over. */
import { altitude, launches, pose, walkingSpeed, type Night, type Point } from './night.ts'

/** Way to the next action at the present water level. Never touches the real game. */
export function trace(game: Night) {
  if (game.ended || game.aboard >= 0 || game.boat < 0) return
  const copy = game.copy(), points = [{ ...copy.player }]
  let distance = 0
  for (let i = 0; i < 600 && !copy.target.action; i++) {
    const { dx, dz } = copy.guidance(), k = 0.18 / Math.max(1, Math.hypot(dx, dz)), { x, z } = copy.player
    copy.move(dx * k, dz * k)
    const d = Math.hypot(copy.player.x - x, copy.player.z - z)
    if (d < 0.0001) break
    distance += d
    points.push({ ...copy.player })
  }
  return { points, distance, goal: copy.target }
}
/** Walk to the next action and carry it out after `reaction` seconds. */
export function rehearse(game: Night, reaction: number) {
  const copy = game.copy()
  let reason = ''
  const advance = (seconds: number) => {
    const left = ((launches[1] - copy.minutes) * copy.duration * 60) / 160
    if (seconds >= left) copy.advanceTo(launches[1]); else copy.advance(seconds)
  }
  if (copy.aboard < 0 && !copy.ended && copy.boat >= 0) {
    const tick = 0.1
    for (let i = 0; i < 1200 && !copy.target.action && !copy.ended && copy.boat >= 0; i++) {
      advance(tick)
      if (copy.ended || copy.boat < 0) break
      const { dx, dz } = copy.guidance(), k = (walkingSpeed * tick) / ((1 + 2.8 * copy.water) * Math.max(1, Math.hypot(dx, dz))), { x, z } = copy.player
      copy.move(dx * k, dz * k)
      if (Math.hypot(copy.player.x - x, copy.player.z - z) < 0.0001) break
    }
    const action = copy.target.action
    if (action && !copy.ended) advance(reaction)
    if (copy.ended || copy.boat < 0 || !action || action !== copy.target.action)
      reason = copy.ended || (copy.boat < 0 ? 'Das letzte Boot hat abgelegt' : action ? 'Ziel hat sich geändert' : 'Weg blockiert')
    else copy.act()
  }
  return { reason, end: copy }
}
/** Every deck meets the surface in a line: the part of each section below it. */
export function flooded(minutes: number, threshold = 0) {
  const state = pose(minutes)
  return [[9.18, -22.5, -10], [1.625, -10, -3], [1.625, -3, 7], [3.5, 7, 13.75], [-1.625, 1.1, 6.85, -7.35]].map(([width, start, end, left = -width]) => {
    const corners = [{ x: left, z: start }, { x: width, z: start }, { x: width, z: end }, { x: left, z: end }], out: Point[] = []
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4], from = altitude(a, state) + threshold, to = altitude(b, state) + threshold
      if (from < 0) out.push(a)
      if (from < 0 !== to < 0) { const t = from / (from - to); out.push({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }) }
    })
    return out
  }).filter(p => p.length >= 3)
}
