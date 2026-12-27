import { Navigator, type Position } from './navigator.ts'
import { tourStops } from './tourStops.ts'
import { wheel } from './watch.ts'

function instrument(name: string) {
  return tourStops.find((stop) => stop.id === 'bridge' && stop.name === name)!
}

// Fictional practice watch. The approach fixes the bearing, never the camera.
export const drillSteps = [
  { kind: 'helm', task: 'Steuerrad drehen', point: wheel },
  { kind: 'plot', task: 'Mittagsposition ablesen', point: instrument('Kartentisch') },
  { kind: 'bell', task: 'Maschinentelegraf bedienen', point: instrument('Maschinentelegraf') },
  { kind: 'bearing', task: 'An Backbord peilen', point: { x: -5.29, z: -0.412, yaw: 0.49 } },
  { kind: 'lamp', task: 'Lichtsignal senden', point: { x: -10.11, z: -0.69, yaw: 0.442 } },
]

export class BridgeDrill extends Navigator {
  readonly index: number
  constructor(index = 0) {
    const { point, task } = drillSteps[index]
    super(wheel.goal, {
      id: 'bridge',
      goal: wheel.goal,
      x: point.x,
      z: point.z,
      tier: 0,
      precise: true,
      label: `${index + 1}/${drillSteps.length} · ${task}`,
    })
    this.index = index
  }
  // Walking through a station must never count as using the instrument.
  override reached() {
    return false
  }

  atStation(id: string, p: Position) {
    const point = drillSteps[this.index].point
    return id === 'bridge' && Math.hypot(point.x - p.x, point.z - p.z) < 0.3
  }
  accepts(id: string, p: Position, kind?: string) {
    const { point, kind: required } = drillSteps[this.index]
    return id === 'bridge' && kind === required && Math.hypot(point.x - p.x, point.z - p.z) < 0.9
  }
  face(p: Position) {
    const { yaw } = drillSteps[this.index].point
    return { x: p.x - Math.sin(yaw), z: p.z - Math.cos(yaw) }
  }
  following() {
    if (this.index + 1 < drillSteps.length) return new BridgeDrill(this.index + 1)
  }
}
