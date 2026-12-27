import { Navigator, type Position } from './navigator.ts'
import type { Action } from './pilot.ts'
import { tourStops } from './tourStops.ts'

export const exercises = [
  ['Fahrrad', 'chain'],
  ['Mechanisches Kamel', 'cam'],
  ['Rudergerät', 'slide'],
  ['Mechanisches Pferd', 'saddle'],
].map(([name, kind]) => ({
  point: tourStops.find((s) => s.id === 'gym' && s.name === name)!,
  kind,
}))

export class GymRound extends Navigator {
  readonly index: number
  constructor(index = 0) {
    const { point } = exercises[index]
    super(point.goal, { ...point, label: index + 1 + '/' + exercises.length + ' · ' + point.name })
    this.index = index
  }
  override reached() {
    return false
  }
  // Both bicycles, rowing benches and horses count. A normal chair never does.
  completed(id: string, action: Action) {
    return id === 'gym' && action.kind === 'rise' && action.target === exercises[this.index].kind
  }
  station(id: string, p: Position, action?: Action) {
    if (id !== 'gym') return
    const { point, kind } = exercises[this.index]
    const riding = action?.kind === 'rise'
    const ready = action?.kind === 'sit' && action.target === kind
    if (!riding && !ready && Math.hypot(point.x - p.x, point.z - p.z) > 0.3) return
    const toward =
      ready && action.seat
        ? action.seat
        : {
            x: p.x - Math.sin(point.yaw),
            z: p.z - Math.cos(point.yaw),
          }
    const label = riding
      ? this.completed(id, action)
        ? 'Zum Abschließen aufstehen'
        : 'Erst aufstehen'
      : ready
        ? action.label
        : 'Zum Gerät drehen'
    return { toward, label, distance: 0 }
  }
  following() {
    if (this.index + 1 < exercises.length) return new GymRound(this.index + 1)
  }
}
