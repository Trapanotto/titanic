import { place } from './catalog.ts'

export const stairOpening = 4.09
export const diningAxis = 3.78
export const gangway = 5.371
export const diningSpan = 1.145
export const bathAxis = 5.6
export const bathSpan = 0.93
export const lowerLobbyWidth = 6.96

export function gangX(id: string, level: number) {
  return id === 'dining'
    ? [-diningAxis, diningAxis]
    : id === 'reception' || (id === 'stairs' && level === 4)
      ? [gangway]
      : [0]
}
export const connected = (id: string) =>
  id === 'reception' || id === 'stairs' || id === 'dining' || id === 'bath' || id === 'pool'
// The rear of the first-class stair hall opens directly into reception.
// Each door has a local basis on both sides, so crossing in either
// direction works independently of the last public corridor visited.
export function connection(id: string, target: string, tier = 0) {
  if (id === 'stairs' && tier === 5 && (target === 'pool' || target === 'bath'))
    return { x: target === 'pool' ? bathAxis : -bathAxis, sign: 1 }
  if ((id === 'pool' || id === 'bath') && target === 'stairs') return { x: 0, sign: -1 }
  if (id === 'stairs' && tier === 3 && target === 'reception') return { x: 0, sign: 1 }
  if (id === 'reception' && target === 'stairs') return { x: 0, sign: 1 }
  if ((id === 'reception' && target === 'dining') || (id === 'dining' && target === 'reception'))
    return { x: diningAxis, sign: -1 }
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
  if (!connected(goal) || id === goal) return
  if (id === 'stairs' && tier === 5 && (goal === 'bath' || goal === 'pool')) return goal
  if (id === 'pool' || id === 'bath') return 'stairs'
  if (id === 'stairs' && tier === 3 && ['reception', 'dining'].includes(goal)) return 'reception'
  if (id === 'reception') return goal === 'dining' ? goal : 'stairs'
  if (id === 'dining') return 'reception'
}
