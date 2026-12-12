import { place } from './catalog.ts'

// The rear of the first-class stair hall opens directly into reception.
// Each door has a local basis on both sides, so crossing in either
// direction works independently of the last public corridor visited.
export function connection(id: string, target: string, tier = 0) {
  if (id === 'stairs' && tier === 5 && (target === 'pool' || target === 'bath'))
    return { x: target === 'pool' ? 2.97 : -2.97, sign: 1 }
  if ((id === 'pool' || id === 'bath') && target === 'stairs') return { x: 0, sign: -1 }
  if (id === 'stairs' && tier === 3 && target === 'reception') return { x: 3.5, sign: 1 }
  if (id === 'reception' && target === 'stairs') return { x: 3.5, sign: 1 }
  if ((id === 'reception' && target === 'dining') || (id === 'dining' && target === 'reception'))
    return { x: 3.78, sign: -1 }
}
export function passagePoint(id: string, target: string, dist: number, tier = 0, side = 1) {
  const door = connection(id, target, tier)
  if (!door) return
  return {
    x: door.sign < 0 ? side * door.x : door.x,
    z: door.sign * (place(id).length / 2 - dist),
    yaw: door.sign > 0 ? 0 : Math.PI,
    pitch: -0.04,
  }
}
export function adjoining(id: string, goal: string, tier: number) {
  if (id === 'stairs' && tier === 5 && (goal === 'bath' || goal === 'pool')) return goal
  if ((id === 'pool' || id === 'bath') && ['stairs', 'pool', 'bath'].includes(goal) && goal !== id)
    return 'stairs'
  if (id === 'stairs' && tier === 3 && ['reception', 'dining'].includes(goal)) return 'reception'
  if (id === 'reception' && ['stairs', 'dining'].includes(goal)) return goal
  if (id === 'dining' && ['reception', 'stairs'].includes(goal)) return 'reception'
}
