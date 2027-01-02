import { cInfo, cView, cWalls } from './cSuitePlan.ts'
import type { Room } from './manifest.ts'
import type { Floor } from './types.ts'

// X increases towards the bow. All transverse dimensions here are distances
// from the centreline. The two sides share bulkheads, not their decoration.
export const aft = 7.76,
  fore = 23,
  inboard = 3.86,
  porch = 9.4,
  shell = 13.97
export const turnAft = 5.56,
  turnFore = 25,
  aisle = 2.66
export const boundaries = [aft, 11.61, 14.97, 18.82, fore] as const
export const walkline = 6.35,
  service = 13.29,
  parlour = 20.91
export type Space =
  'salon' | 'front' | 'rear' | 'bath' | 'passage' | 'wc' | 'dresser' | 'closet' | 'gallery' | 'boarding'
export function apartments(side: number) {
  const rooms: Room[] = []
  const even = side < 0 ? 1 : 0
  function part(area: Space, title: string, l: number, r: number, z: number, end: number, n = 0) {
    rooms.push({
      deck: 2,
      x: (l + r) / 2,
      z: z * side,
      dir: side,
      side,
      w: r - l,
      depth: end - z,
      area,
      key: 'parlour-' + (51 + even) + '-' + area,
      title,
      kind: 'suite',
      target: '',
      number: n ? n + even : 0,
    })
  }
  const [a, b, c, d, e] = boundaries
  part('salon', even ? 'Salon Louis XVI' : 'Salon im Adamstil', d, e, inboard, porch, 51)
  part(
    'front',
    even ? 'Empire-Schlafzimmer' : 'Schlafzimmer der italienischen Renaissance',
    c,
    d,
    inboard,
    porch,
    53,
  )
  part('rear', 'Schlafzimmer im französischen Stil', a, b, inboard, porch, 55)
  part('closet', 'Ankleide achtern', b, 12.71, inboard, 5.72)
  part('wc', 'Privattoilette', 12.71, 13.87, inboard, 5.72)
  part('dresser', 'Ankleide vorn', 13.87, c, inboard, 5.72)
  part('passage', 'Verbindungsgang', b, c, 5.72, 6.98)
  part('bath', 'Privatbad', b, c, 6.98, porch)
  part('gallery', even ? 'Privatpromenade an Backbord' : 'Privatpromenade an Steuerbord', a, e, porch, shell)
  part('boarding', even ? 'Einschiffung Backbord' : 'Einschiffung Steuerbord', fore, turnFore, 7.2, shell)
  return rooms
}
export const onHall = (c: Room) => !c.area || !!c.number || c.area === 'boarding'
export function suiteView(c: Room, look = '') {
  if (c.deck === 3) return cView(c, look)
  const s = c.side
  const yaw = s > 0 ? Math.PI : 0
  if (c.area === 'gallery' || look === 'promenade')
    return { x: 21.82, z: s * 11.84, yaw: Math.PI / 2 + s * 0.048, pitch: -0.117 }
  if (c.area === 'boarding') return { x: 24, z: s * 8.21, yaw, pitch: -0.129 }
  if (c.area === 'salon' && look === 'spiegel')
    return { x: 21.42, z: s * 6.48, yaw: -Math.PI / 2, pitch: -0.075 }
  if (c.area === 'salon') return { x: 21.05, z: 5.03 * s, yaw: yaw + s * 0.35, pitch: -0.185 }
  if (c.number) return { x: c.x, z: 4.42 * s, yaw: yaw - s * 0.116, pitch: -0.183 }
  if (c.area === 'bath') return { x: service, z: 7.34 * s, yaw: yaw + s * 0.68, pitch: -0.37 }
  if (c.area === 'passage') return { x: service, z: walkline * s, yaw: Math.PI / 2, pitch: -0.125 }
  return { x: c.x, z: 5.38 * s, yaw: yaw + Math.PI, pitch: -0.28 }
}
export function suiteInfo(c: Room) {
  if (c.deck === 3) return cInfo(c)
  const port = c.side < 0
  const details: Record<Space, string> = {
    boarding:
      'Hier führt die Doppeltür direkt auf die Privatpromenade. Der Zugang zum Längsgang liegt gegenüber der Bordwand.',
    gallery:
      'Unter den freiliegenden Balken liegen zwei Korbsofas und drei Liegestühle. Zwölf Lampen und zwei elektrische Heizkörper gehören zur Ausstattung. Schau vor einem Schiebefenster auf die Scheibe und drücke R, um es zu öffnen.' +
      (port ? '' : ' Die Doppeltür in der Fensterreihe verbirgt einen eigenen Zugang von der Gangway.'),
    salon:
      (port
        ? 'In B52 stehen Mahagonimöbel vor vertäfelten Wänden im Stil Louis XVI.'
        : 'Der Salon B51 der Familie Cardeza ist im Stil des englischen Architekten Robert Adam eingerichtet.') +
      ' Gegenüber der Gangtür gelangst du an den Fenstern vorbei zur privaten Promenade. Die Tür neben dem Sitzbereich führt ins erste Schlafzimmer.',
    front:
      'Hier treffen drei Wege aufeinander. Eine Tür führt zum Salon, eine zum Längsgang und eine zur Ankleide und zum gemeinsamen Bad.',
    rear: 'Dieses zweite Schlafzimmer hat einen eigenen Eingang vom Längsgang und ist über den kleinen Gang am Bad mit dem vorderen Schlafzimmer verbunden.',
    bath: 'Beide Schlafzimmer teilen sich das Bad. Gegenüber der Badetür liegen die beiden Ankleiden und das separate WC.',
    passage:
      'Dieser kurze Gang verbindet beide Schlafzimmer mit den Ankleiden, der Toilette und dem Bad. Er hat keinen eigenen Ausgang zum öffentlichen Gang.',
    closet: 'Die achtere Ankleide liegt neben dem zweiten Schlafzimmer. Das Bad liegt gegenüber.',
    dresser: 'Die vordere Ankleide liegt neben dem ersten Schlafzimmer. Das Bad liegt gegenüber.',
    wc: 'Die separate Toilette öffnet sich zum privaten Verbindungsgang zwischen den beiden Schlafzimmern.',
  }
  return details[c.area!]
}

type Strip = [x1: number, z1: number, x2: number, z2: number]
export function partitions() {
  const strips: Strip[] = []
  function across(x: number, a: number, b: number) {
    strips.push([x, a, x, b])
  }
  function along(z: number, a: number, b: number) {
    strips.push([a, z, b, z])
  }
  across(aft, inboard, shell)
  across(fore, inboard, 10.93)
  across(fore, 12.44, shell)
  across(turnFore, 7.2, shell)
  for (const x of boundaries.slice(1, -1)) {
    across(x, inboard, walkline - 0.5)
    across(x, walkline + 0.5, porch)
  }
  for (const x of [12.71, 13.87]) across(x, inboard, 5.72)
  for (const x of [12.16, service, 14.42]) {
    along(5.72, x - 0.55, x - 0.425)
    along(5.72, x + 0.425, x + 0.55)
  }
  along(inboard, 11.61, 14.97)
  along(6.98, 11.61, service - 0.485)
  along(6.98, service + 0.485, 14.97)
  along(porch, aft, parlour - 0.69)
  along(porch, parlour + 0.69, fore)
  along(shell, aft, turnFore)
  return strips
}
const walls = partitions()
type MirrorPane = {
  position: { x: number; z: number }
  rotation: { y: number }
  userData: { [key: string]: any }
}
type Eye = { x: number; z: number }
export const obscured = (eye: Eye, pane: MirrorPane) => hiddenBy(eye, pane, walls)
export const cObscured = (eye: Eye, pane: MirrorPane) => hiddenBy(eye, pane, cWalls)
function hiddenBy(eye: Eye, pane: MirrorPane, partitions: Strip[]) {
  const s = Math.sign(pane.position.z)
  const x = eye.x,
    z = s * eye.z
  const w = pane.userData.lookingGlass[0] * 0.5
  const dx = w * Math.cos(pane.rotation.y),
    dz = -s * w * Math.sin(pane.rotation.y)
  function behind(a: number, b: number, c: number, d: number, X: number, Z: number) {
    const t = a === c ? (a - x) / (X - x) : (b - z) / (Z - z)
    if (!(t > 0 && t < 1)) return false
    const u = a === c ? z + t * (Z - z) : x + t * (X - x)
    return a === c ? u > b && u < d : u > a && u < c
  }
  for (const [a, b, c, d] of partitions) {
    if (
      behind(a, b, c, d, pane.position.x + dx, s * pane.position.z + dz) &&
      behind(a, b, c, d, pane.position.x - dx, s * pane.position.z - dz)
    )
      return true
  }
  return false
}
export function suitePlan(f: Floor, s: number) {
  for (const [a, z, b, w] of partitions())
    f.add((a + b) / 2, (s * (z + w)) / 2, b - a || 0.104, w - z || 0.104)
  // Two doglegs in the public corridor leave the promenade its full breadth.
  f.add((turnFore + turnAft) / 2, s * 1.46, turnFore - turnAft, 0.118)
  f.add(turnAft, s * 3.13, 0.118, 3.34)
  f.add(turnFore, s * 3.13, 0.118, 3.34)
  f.add((turnAft + aft) / 2, s * 7.2, aft - turnAft, 0.12)
}
