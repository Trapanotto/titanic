import { bathStops } from './bathStops.ts'
import { Navigator, type Position } from './navigator.ts'
import type { Action } from './pilot.ts'

const steam = bathStops.find((p) => p.name === 'Dampfbad')!
const shower = bathStops.find((p) => p.name === 'Dusche 2')!
export const bathRoundStops = [
  { ...steam, name: 'Trinkbrunnen', x: -4.501, z: -7.453, yaw: Math.PI / 2 },
  steam,
  shower,
  { ...shower, name: 'Schwimmbecken', x: 2.99, z: 4.95, yaw: 1.2 },
]

export class BathRound extends Navigator {
  readonly index: number
  constructor(index = 0) {
    const point = bathRoundStops[index]
    super(point.goal, { ...point, label: `${index + 1}/${bathRoundStops.length} · ${point.name}` })
    this.index = index
  }

  override reached(...args: Parameters<Navigator['reached']>) {
    return (this.index === 1 || this.index === 2) && super.reached(...args)
  }

  completed(id: string, action: Action) {
    if (id !== bathRoundStops[this.index].id) return false
    return this.index === 0
      ? action.kind === 'fountain' && action.target === 'close'
      : this.index === 3 && action.kind === 'rise' && action.target === 'pool'
  }

  station(id: string, p: Position, action?: Action) {
    const point = bathRoundStops[this.index]
    if (id !== point.id || (this.index !== 0 && this.index !== 3)) return
    const fountain = this.index === 0
    const ready = action?.kind === (fountain ? 'fountain' : 'pool') || action?.kind === 'rise'
    if (!ready && Math.hypot(p.x - point.x, p.z - point.z) > 0.3) return
    const toward = fountain ? { x: -5.605, z: -7.43 } : { x: 0, z: 0 }
    const label = ready ? action.label : fountain ? 'Zum Brunnen drehen' : 'Zum Becken drehen'
    return { toward, label, distance: 0 }
  }

  following() {
    if (this.index + 1 < bathRoundStops.length) return new BathRound(this.index + 1)
  }
}
