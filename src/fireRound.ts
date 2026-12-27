import { Navigator, type Position } from './navigator.ts'
import type { Room } from './manifest.ts'
import type { Action } from './pilot.ts'
import { tourStops } from './tourStops.ts'

// Front of two boilers, then through the gap to the opposite working face.
export const fireStops = [
  [3, 1],
  [4, 1],
  [4, -1],
].map(([number, side]) => {
  const name = 'Feuerstand 3.' + number + (side === 1 ? ' vorn' : ' achtern')
  const point = tourStops.find((s) => s.name === name)!
  return { point, target: number - 1 + '/' + side + '/0' }
})

export class FireRound extends Navigator {
  readonly index: number
  constructor(index = 0) {
    const { point } = fireStops[index]
    super(point.goal, { ...point, label: index + 1 + '/' + fireStops.length + ' · ' + point.name })
    this.index = index
  }
  override reached() {
    return false
  }
  accepts(id: string, room: Room | undefined, action?: Action) {
    return (
      id === 'boilers' &&
      room === this.goal &&
      action?.kind === 'furnace' &&
      action.target === fireStops[this.index].target
    )
  }
  station(
    id: string,
    room: Room | undefined,
    tier: number,
    p: Position & { pitch: number },
    action?: Action,
  ) {
    const { point } = fireStops[this.index]
    if (
      id !== 'boilers' ||
      room !== this.goal ||
      tier !== 0 ||
      Math.hypot(point.x - p.x, point.z - p.z) > 0.34
    )
      return
    const toward = { x: point.x, z: point.z - 1.55 * Math.cos(point.yaw) }
    const label = this.accepts(id, room, action)
      ? action!.label
      : p.pitch > 0.23
        ? 'Blick senken'
        : p.pitch < -0.67
          ? 'Blick heben'
          : 'Zur mittleren Tür drehen'
    return { toward, label, distance: 0 }
  }
  following() {
    if (this.index + 1 < fireStops.length) return new FireRound(this.index + 1)
  }
}
