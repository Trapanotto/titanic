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
export const POINTS: Record<string, [number, number, number, number, number]> = {}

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
