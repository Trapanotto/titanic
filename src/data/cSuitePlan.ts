import type { Room } from './manifest.ts'
import type { Floor } from './types.ts'
import type { Space } from './parlours.ts'

// Metres from midships (+x forward) and from the centreline (unsigned z).
// See C-DECK.md for the original drawing and the cabin-number concordance.
export const bays = [7.76, 11.61, 14.97, 18.82, 23] as const
export const [aftC, aftCore, foreCore, frontCore, foreC] = bays
export const entryC = 7.2,
  outerC = 13.97,
  crossC = 10.08,
  linenC = 8.38,
  wcC = 13.89
export const bathDoor = 13.008,
  closetLine = 9.42,
  bathLine = 10.74
export function cRooms(side: number) {
  const rooms: Room[] = []
  const port = side < 0,
    first = port ? 62 : 55
  function part(area: Space, title: string, l: number, r: number, a: number, b: number, number = 0) {
    rooms.push({
      deck: 3,
      x: (l + r) / 2,
      z: side * a,
      w: r - l,
      depth: b - a,
      dir: side,
      side,
      area,
      key: 'parlour-' + first + '-' + area,
      kind: 'suite',
      title,
      number,
      target: '',
    })
  }
  part('salon', port ? 'Salon Louis XIV' : 'Salon im Régence-Stil', frontCore, foreC, entryC, outerC, first)
  part(
    'front',
    port ? 'Schlafzimmer im Adamstil' : 'Empire-Schlafzimmer',
    foreCore,
    frontCore,
    entryC,
    outerC,
    first + 2,
  )
  part('rear', 'Schlafzimmer mit geschnitzter Eiche', aftC, aftCore, entryC, outerC, first + 4)
  part('closet', 'Ankleide achtern', aftCore, 13.29, entryC, closetLine)
  part('dresser', 'Ankleide vorn', 13.29, foreCore, entryC, closetLine)
  part('passage', 'Verbindungsgang', aftCore, foreCore, closetLine, bathLine)
  part('bath', 'Privatbad', aftCore, wcC, bathLine, outerC)
  part('wc', 'Privattoilette', wcC, foreCore, bathLine, outerC)
  return rooms
}
export function cView(c: Room, look = '') {
  const s = c.side,
    yaw = s === 1 ? Math.PI : 0
  if (c.area === 'salon' && look === 'spiegel') return { x: c.x - 0.208, z: 12.578 * s, yaw, pitch: -0.043 }
  if (c.area === 'salon') return { x: c.x - 0.216, z: 7.923 * s, yaw: yaw + 0.12 * s, pitch: -0.17 }
  if (c.area === 'bath') return { x: bathDoor, z: 11.115 * s, yaw: yaw - 0.383 * s, pitch: -0.412 }
  if (c.area === 'wc') return { x: c.x, z: 11.718 * s, yaw, pitch: -0.392 }
  if (c.area === 'passage') return { x: c.x, z: crossC * s, yaw: Math.PI / 2, pitch: -0.121 }
  if (c.area === 'dresser' || c.area === 'closet')
    return { x: c.x, z: 8.523 * s, yaw: yaw + Math.PI, pitch: -0.231 }
  if (look === 'spiegel') return { x: c.x, z: 11.873 * s, yaw: Math.PI / 2, pitch: -0.18 }
  return { x: c.x - 0.173, z: 7.871 * s, yaw: yaw + 0.088 * s, pitch: -0.16 }
}
export function cInfo(c: Room) {
  switch (c.area) {
    case 'salon':
      return (
        (c.side > 0
          ? 'Der Salon C55 im Régence-Stil verbindet poliertes Mahagoni mit vergoldeten Zierleisten.'
          : 'Geschnitzte Eiche und vergoldete Beschläge schmücken den Salon C62 im Stil Louis XIV.') +
        ' Der Kamin steht zwischen zwei Bullaugen. Durch die Tür neben dem Schreibtisch gelangst du ins vordere Schlafzimmer.'
      )
    case 'front':
      return (
        (c.side > 0
          ? 'C57 ist im Empirestil mit Mahagonibetten und vergoldeten Leisten auf weißer Täfelung eingerichtet.'
          : 'In C64 gliedern weiße Leisten und feine Reliefs im Adamstil die Wände.') +
        ' Die beiden seitlichen Durchgänge führen zum Salon und zum privaten Gang am Bad.'
      )
    case 'rear':
      return 'Der französische Entwurf der Werft für dieses Schlafzimmer ist als „Bedroom A“ bekannt. Über den privaten Quergang erreichst du das andere Schlafzimmer und das gemeinsame Bad.'
    case 'bath':
      return 'Das Bad liegt an der Außenhaut zwischen den beiden Schlafzimmern. Im angrenzenden Raum befindet sich eine eigene Toilette.'
    case 'wc':
      return 'Die Privattoilette ist über das gemeinsame Bad zugänglich.'
    case 'passage':
      return 'Die Schlafräume sind durch diesen privaten Gang miteinander verbunden. Er führt auch zum Badezimmer.'
    default:
      return 'Beide Schlafzimmer besitzen eine eigene Ankleide mit Platz für Kleidung und Reisegepäck.'
  }
}
export type Strip = [x1: number, z1: number, x2: number, z2: number]
export const cWalls: Strip[] = [
  [aftC, entryC, aftC, outerC],
  [foreC, entryC, foreC, outerC],
  [aftC, outerC, foreC, outerC],
  [aftCore, entryC, foreCore, entryC],
  [13.29, entryC, 13.29, closetLine],
  [aftCore, closetLine, foreCore, closetLine],
  [aftCore, bathLine, bathDoor - 0.484, bathLine],
  [bathDoor + 0.484, bathLine, foreCore, bathLine],
  [wcC, bathLine, wcC, 11.227],
  [wcC, 12.119, wcC, outerC],
  [frontCore, entryC, frontCore, crossC - 0.518],
  [frontCore, crossC + 0.518, frontCore, outerC],
]
for (const x of [aftCore, foreCore]) {
  cWalls.push(
    [x, entryC, x, linenC - 0.446],
    [x, linenC + 0.446, x, crossC - 0.518],
    [x, crossC + 0.518, x, outerC],
  )
}
export function cPlan(f: Floor, s: number) {
  for (const [x, z, u, v] of cWalls) f.add((x + u) / 2, (s * (z + v)) / 2, u - x || 0.11, v - z || 0.11)
}
