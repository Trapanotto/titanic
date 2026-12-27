import { rooms } from './manifest.ts'
import { Navigator, type Mark } from './navigator.ts'
import { tourStops } from './tourStops.ts'

function station(label: string, depth = 1.5): Mark {
  const goal = rooms.find((c) => c.deck === 0 && c.side === 1 && c.title === label)!
  return { label, goal, id: 'hall0', tier: 0, room: goal.key, x: goal.x, z: goal.z + goal.dir * depth }
}

// Approach from the forward deck door, walk aft past the boats, then take
// the split staircase down to the clock. No changes to the visitor's pose.
const deck = rooms.filter((c) => c.deck === 0 && c.side === 1 && c.target === 'boat')
const gates = deck.sort((a, b) => b.x - a.x)
export const returnGate = gates[1]
const stair = rooms.find((c) => c.deck === 0 && c.target === 'stairs')!
export const wheel = tourStops.find((q) => q.name === 'Steuerrad')!
export const watchStops: Mark[] = [
  wheel,
  station('Navigationszimmer'),
  station('Kapitänskajüte'),
  station('Schlafzimmer des Kapitäns'),
  station('Privatbad des Kapitäns'),
  station('Vierter Offizier', 1.02),
  station('Offiziersmesse', 1.02),
  { label: 'Bootsdeck', goal: gates[0], id: 'boat', tier: 0, x: returnGate.x + 2.8, z: 9.22 },
  { label: 'Freitreppe · A-Deck', goal: stair, id: 'stairs', tier: 0, x: 0, z: 3.92 },
]

export class WatchRoute extends Navigator {
  readonly index: number
  constructor(index = 0) {
    const point = watchStops[index]
    super(point.goal, { ...point, label: index + 1 + '/' + watchStops.length + ' · ' + point.label })
    this.index = index
  }
  following() {
    if (this.index + 1 < watchStops.length) return new WatchRoute(this.index + 1)
  }
}
