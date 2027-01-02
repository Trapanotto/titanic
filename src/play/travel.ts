import type { Annex, Ctx } from '../core/world.ts'
import type { Person } from '../world/people.ts'
import type { Spot } from '../core/kit.ts'
import { ABOARD, ROOMS, annex, point } from '../annex/index.ts'

const RAD = Math.PI / 180
/**
 * Where one can go:
 *   'boat', 'lounge' …        spot of the connected ship
 *   'gym', 'mail' …           station, at its door
 *   'gym/Fahrrad'             named point in a station
 *   'hall3', 'room/3-17'      passage of a deck, door of a room (see data/manifest.ts)
 */
export type Destination = string
const split = (to: Destination) => { const i = to.indexOf('/'); return i < 0 ? [to, ''] : [to.slice(0, i), to.slice(i + 1)] }

/** Bring the player there without a fade. */
export async function arrive(ctx: Ctx, to: Destination, at?: Spot) {
  const { player, world, ui } = ctx
  if (to in ROOMS && !at) {
    // A room of a passage: its door is opened for the visitor.
    const key = ROOMS[to]
    await arrive(ctx, 'room/' + key)
    ;(await import('../annex/hall.ts')).openRoom(ctx, key)
    return
  }
  const [id, rest] = split(to)
  const named = at ? undefined : point(to)
  if (named) {
    const [x, y, z, yaw, pitch] = named
    world.switch(null, ctx); people(ctx, null); player.place({ x, y, z, yaw: yaw * RAD }); player.pitch = pitch * RAD
  } else if (id in ABOARD || world.hasBase(to)) {
    world.switch(null, ctx); people(ctx, null); { player.place(at ?? world.spot(world.hasBase(to) ? to : ABOARD[id])); player.pitch = at?.pitch ?? 0 }
  } else {
    // Keys start with the deck, except in the parlour suites.
    const room = id === 'room', a = await annex(room ? 'hall' + (/^\d/.test(rest) ? rest[0] : /-(51|52|53|54|55|56)-/.test(rest) ? 2 : 3) : id)
    const b = await world.open(a, ctx, v => ui.progress(v))
    ui.progress(null)
    if (world.annex !== a) { world.switch(a, ctx); people(ctx, a) }
    const s = at ?? b.builder.spots[room ? rest : to] ?? b.builder.spots[id] ?? Object.values(b.builder.spots)[0]
    player.place(s); player.pitch = s.pitch ?? 0
    a.enter?.(ctx, b.builder)
  }
  world.cull(player.pos, ctx)
}
/** Who is in the annex right now. */
let cast: Person[] = []
export function people(ctx: Ctx, a: Annex | null) {
  for (const p of cast) p.remove()
  cast = []
  const [ox, oy, oz] = a?.origin ?? [0, 0, 0]
  for (const o of (a?.people ?? []).slice(0, [4, 6, 9, 12][ctx.q.tier])) {
    const p = ctx.people.add({ ...o, x: o.x + ox, y: o.y + oy, z: o.z + oz, path: o.path?.map(([x, z]) => [x + ox, z + oz] as [number, number]) })
    p.attentive = !o.path && (o.pose ?? 'stand') === 'stand'
    cast.push(p)
  }
}
let busy = false
/** Fade, go, fade back. */
export async function travel(ctx: Ctx, to: Destination, between?: () => Promise<void> | void, at?: Spot) {
  if (busy) return
  busy = true
  const { player, ui } = ctx
  player.freeze(true)
  await ui.fade(true, 0.28)
  try {
    await between?.()
    await arrive(ctx, to, at)
  } catch (e) { console.warn(e); void ui.say('', 'Dieser Raum konnte nicht geladen werden.') }
  await new Promise(r => setTimeout(r, 60))
  await ui.fade(false, 0.35)
  player.freeze(false); busy = false
}
