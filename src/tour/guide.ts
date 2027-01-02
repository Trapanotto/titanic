/** Which way from here? Finds the next door, stair or lift towards a destination and its point to walk to. */
import { ABOARD, ROOMS, annex, isHall, point } from '../annex/index.ts'
import { gateOf } from '../annex/room.ts'
import type { Ctx } from '../core/world.ts'
import { levels, places } from '../data/catalog.ts'
import { layouts, roomByKey } from '../data/manifest.ts'
import { tourStops } from '../data/tourStops.ts'

export interface Point { x: number; y: number; z: number; yaw?: number }
export interface Way extends Point { text: string }
const TRUNKS = [-53, 30], RUN = 2.44, side = (upper: number) => (upper % 2 ? -1 : 1)

/** Place part of a destination: '' for the connected ship. */
export function homeOf(to: string) {
  const id = to.split('/')[0]
  if (to in ROOMS) return homeOf('room/' + ROOMS[to])
  if (id === 'room') return 'hall' + (roomByKey.get(to.slice(5))?.deck ?? 0)
  return id in ABOARD ? '' : id
}
export function deckOf(to: string) {
  const [id, name] = to.split('/')
  if (to in ROOMS) return roomByKey.get(ROOMS[to])?.deck ?? 0
  if (id === 'room') return roomByKey.get(to.slice(5))?.deck ?? 0
  if (isHall(id)) return +id[4]
  return (name && tourStops.find(s => s.id === id && s.name === name)?.goal?.deck) || places.find(p => p.id === id)?.deck || 0
}
/** Position of the destination if it lies in the place the player is in. */
export function here(ctx: Ctx, to: string): Point | null {
  const { world } = ctx, home = homeOf(to), id = to.split('/')[0]
  if ((world.annex?.id ?? '') !== home) return null
  if (home) {
    const s = world.zones.get(home)!.builder.spots
    return s[id === 'room' ? to.slice(5) : to in ROOMS ? ROOMS[to] : to] ?? s[id] ?? null
  }
  const p = point(to)
  return p ? { x: p[0], y: p[1], z: p[2], yaw: (p[3] * Math.PI) / 180 } : world.hasBase(ABOARD[id] ?? id) ? world.spot(ABOARD[id] ?? id) : null
}
const nearest = <T extends Point>(l: readonly T[], p: Point) => l.reduce<T | null>((a, b) => (!a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), null)

export function way(ctx: Ctx, to: string): Way | null {
  const { world, player } = ctx, p = player.pos, at = here(ctx, to), a = world.annex
  if (at && (a || sameLevel(ctx, at))) return { ...at, text: '' }
  const D = deckOf(to), id = to.split('/')[0]
  if (!a) {
    const z = world.current
    if (z === 'dining' || z === 'boiler' || z === 'stair' || z === 'lounge') {
      const l = nearest([...world.zones.values()].filter(o => o.zone.id === (z === 'lounge' ? 'stair' : z)).flatMap(o => o.builder.interacts).filter(i => /^lift/.test(i.id)), p)
      if (l) return { x: l.x, y: l.y - 1, z: l.z, text: 'Zum Aufzug' }
    }
    const doors = world.zones.get('deck')!.builder.doors, d = nearest(doors.filter(o => Math.abs(o.y - p.y) < 1.5), p) ?? nearest(doors, p)
    return d && { x: d.x, y: d.y, z: d.z, text: 'Durch die Tür zu den Gängen' }
  }
  if (!isHall(a.id)) {
    const all = world.zones.get(a.id)!.builder.interacts.filter(i => i.id.startsWith('exit')), e = nearest(all.filter(i => i.id === 'exit' + D), p) ?? nearest(all, p)
    return e && { x: e.x, y: e.y - 1, z: e.z, text: 'Hinaus zum Gang' }
  }
  const d = +a.id[4], spots = world.zones.get(a.id)!.builder.spots
  if (D === d) {
    const cells = layouts[d].filter(c => c.target === id), s = nearest((cells.length ? cells : [gateOf(id, d)]).filter(c => !!c && !!spots[c.key]).map(c => ({ ...spots[c!.key], text: c!.title })), p)
    if (s) return { ...s, text: 'Tür: ' + s.text }
  }
  // Stairs: both flights of a deck start at the landing and run along the ship.
  const down = D > d || (D === d && d === 0), s = side(down ? d : d - 1), m = TRUNKS.reduce((a, b) => (Math.abs(p.x - b) < Math.abs(p.x - a) ? b : a))
  const on = Math.abs(p.x - m) < RUN + 0.3 && Math.sign(p.z) === s && Math.abs(p.z) < 2.62
  return { x: m + (down ? 1 : -1) * (on ? -RUN - 1 : RUN + 0.5), y: levels[d] + (on ? (down ? -2.4 : 2.4) : 0), z: s * 1.3, text: down ? 'Treppe hinunter' : 'Treppe hinauf' }
}
function sameLevel(ctx: Ctx, t: Point) {
  const z = ctx.world.current, low = (y: number) => (y < 0 ? 0 : y < 9 ? 1 : 2)
  return low(t.y) === low(ctx.player.pos.y) || (z !== 'dining' && z !== 'boiler' && t.y > 9)
}
export { annex }
