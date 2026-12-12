import { bathStops } from './bathStops.ts'
import { sections } from './stokeholds.ts'
import { rooms } from './manifest.ts'
import type { Mark } from './navigator.ts'

export type TourStop = Mark & { index: number; name: string; yaw: number; pitch?: number }
const pi = Math.PI

// Points inside a larger location have a specific, walkable approach.
// A direct visit also sets the gaze. Walking there leaves the visitor in control.
const points: [string, string, number, number, number, number][] = [
  ['bridge', 'Steuerrad', 0, 1.392, 0, -0.235],
  ['bridge', 'Maschinentelegraf', -3.473, -0.474, 0.932, -0.569],
  ['bridge', 'Kartentisch', -2.496, 0.41, pi, -0.569],
  ['bridge', 'Brückennock', -9.58, 0.752, 1.008, -0.145],
  ['gym', 'Fahrrad', 0.538, 4.162, -pi / 2, -0.412],
  ['gym', 'Rudergerät', -1.253, 2.096, 0, -0.412],
  ['gym', 'Mechanisches Pferd', 0.682, -5.679, -pi / 2, -0.412],
  ['gym', 'Mechanisches Kamel', -1.737, 5.573, 0, -0.412],
  ['gym', 'Schautafeln', 0.256, 0.104, -1.482, 0.067],
  ['lounge', 'Marmorkamin', 0.142, -7.668, 0.179, 0.04],
  ['lounge', 'Gebogene Bücherwand', -0.14, -5.009, 3.162, 0.036],
  ['lounge', 'Großer Leuchter', -0.222, -1.109, 0.41, 0.677],
  ['writing', 'Sekretär', 3.9, -2.75, 0, -0.47],
  ['writing', 'Kaminuhr', -2.85, 0.043, pi / 2, 0.082],
  ['smoking', 'Kohlenfeuer', 0.45, -6.716, 0.367, -0.519],
  ['smoking', 'Spieltisch', -4.491, -2.886, -1.981, -0.435],
  ['veranda', 'Café an Backbord', -6.673, -3.471, 3.101, -0.093],
  ['veranda', 'Café an Steuerbord', 6.622, -2.535, -2.284, -0.093],
  ['veranda', 'Achtere Cafépromenade', 6.722, -5.86, 1.58, -0.093],
  ['library', 'Lesepult', -6.782, 1.524, pi / 2, -0.337],
  ['library', 'Bücherschrank', 0.034, -3.426, 0.009, -0.094],
  ['library', 'Konsolspiegel', 2.294, 4.822, 3.135, -0.056],
  ['engine', 'Manöverstand', 0.241, 6.254, -1.207, -0.023],
  ['engine', 'Kurbeltrieb', 0.122, 1.875, -1.545, 0.305],
  ['engine', 'Kreuzkopf', -9.781, 6.29, -1.141, 0.216],
]
export const tourStops: TourStop[] = [
  ...bathStops,
  ...points.map(([id, name, x, z, yaw, pitch], i) => ({
    id,
    name,
    x,
    z,
    yaw,
    pitch,
    goal: rooms.find((c) => c.target === id)!,
    index: bathStops.length + i,
    precise: true,
    tier: 0,
    label: name,
  })),
]
// Each working face has its own bearing and an approachable centre door.
for (const { n, single, centres, gate, barrel } of sections.slice(1))
  for (const [i, x] of centres.entries())
    for (const side of single ? [1] : [1, -1]) {
      const name = 'Feuerstand ' + n + '.' + (i + 1) + (single ? '' : side === 1 ? ' vorn' : ' achtern')
      tourStops.push({
        id: 'boilers',
        name,
        label: name,
        goal: gate,
        index: tourStops.length,
        x,
        z: side * (barrel + (single ? 1.211 : 1.717)),
        yaw: side === 1 ? 0 : pi,
        pitch: single ? -0.32 : -0.224,
        tier: 0,
        precise: true,
      })
    }
