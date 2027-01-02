/** Everything behind a door that is not part of the connected ship. Each room is its own small download. */
import type { Annex } from '../core/world.ts'
import { places } from '../data/catalog.ts'

const files = import.meta.glob<{ default: Annex | Record<string, Annex> }>('./rooms/*.ts')
/** Stations that share a file. */
const FILE: Record<string, string> = {}
/** Stations of the connected ship and where one arrives there. */
export const ABOARD: Record<string, string> = {
  boat: 'boat', bridge: 'bridge', wireless: 'radio', stairs: 'stair', promenade: 'promenade', lounge: 'lounge', fore: 'bow', stern: 'stern', dining: 'dining', boilers: 'boiler',
}
/** Stations that are a room of a passage, opened on arrival. */
export const ROOMS: Record<string, string> = { suite: 'parlour-51-salon', cabin: '3-37' }
/** Named points inside the connected ship: x, y, z, yaw and pitch in degrees. */
export const POINTS: Record<string, [number, number, number, number, number]> = {
  'wireless/Marconi-Station': [45.6, 18.4, -5.9, 62, -12],
  'wireless/Morsetaste': [45.5, 18.4, -4.75, 75, -35],
  'wireless/Silent Room': [44.9, 18.4, -4.2, 180, -10],
  'wireless/Kojen der Funker': [45.3, 18.4, -4.9, 150, -18],
  'wireless/Waschtisch der Funker': [46.1, 18.4, -5.8, 0, -12],
  'bridge/Steuerrad': [63.1, 18.4, 0, 0, -14],
  'bridge/Ruderhaus': [61.5, 18.4, 1.6, -12, -8],
  'bridge/Maschinentelegraf': [67.9, 18.4, -1.5, 0, -30],
  'bridge/Kartentisch': [62.5, 18.4, -4.4, 180, -32],
  'bridge/Brückennock': [69.2, 18.4, -11.8, -40, -8],
  'bridge/Dampfpfeife': [65.2, 18.4, 3.6, 60, 8],
  'lounge/Marmorkamin': [6.2, 15.2, 0, 180, 4],
  'lounge/Gebogene Bücherwand': [18.7, 15.2, 0, 0, 2],
  'lounge/Großer Leuchter': [15.6, 15.2, 2.4, 205, 32],
  'promenade/Hund an Backbord': [30, 15.2, -11.9, 180, -24],
  'promenade/Kreisel an Steuerbord': [27, 15.2, 11.7, 180, -30],
  'dining/Speisekarte am Buffet': [11, 7.2, 5.2, 0, -14],
  ...Object.fromEntries([['3.1 vorn', 0], ['3.4 vorn', 1], ['3.4 achtern', 2]].map(([n, i]) => ['boilers/Feuerstand ' + n, [[55.9, -9, 3.7, 180, -14], [58.1, -9, -8.8, 0, -14], [58.1, -9, 8.8, 0, -14]][i as number]])) as Record<string, [number, number, number, number, number]>,
}
/** The stokeholds of the directory lead to the one boiler room that can be entered. */
export const point = (to: string) => POINTS[to] ?? (to.startsWith('boilers/') ? POINTS[['boilers/Feuerstand 3.1 vorn', 'boilers/Feuerstand 3.4 vorn', 'boilers/Feuerstand 3.4 achtern'][(to.charCodeAt(to.length - 1) + to.length) % 3]] : undefined)

const made = new Map<string, Annex>()
export const isHall = (id: string) => /^hall\d$/.test(id)
export async function annex(id: string): Promise<Annex> {
  const have = made.get(id)
  if (have) return have
  let a: Annex
  if (isHall(id)) a = (await import('./hall.ts')).hall(+id[4])
  else {
    const load = files[`./rooms/${FILE[id] ?? id}.ts`]
    if (!load) throw new Error(`No room ${id}`)
    const d = (await load()).default
    a = 'build' in d ? (d as Annex) : (d as Record<string, Annex>)[id]
  }
  made.set(id, a)
  return a
}
export const known = (id: string) => id in ABOARD || isHall(id) || places.some(p => p.id === id)
