/** Flood plan: the ship now and later, when water reaches a place, which boat can still be reached. */
import { el, row } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { Route } from '../night-route.ts'
import { PLACES, height, reached, wet } from './flood.ts'
import { LAUNCH, time, pace } from './log.ts'
import { events } from './texts.ts'
import { profile, slider } from './logbook.ts'

/** Length of the walk in metres, null without a way. */
export function walk(n: Night, to: { x: number; y: number; z: number }) {
  const { ctx } = n
  if (ctx.world.annex) return null
  const r = new Route(ctx.physics), p = ctx.player.pos
  for (const _ of r.find({ x: p.x, y: p.y, z: p.z }, to)) void _
  const e = r.points.at(-1)
  return e && Math.hypot(e.x - to.x, e.z - to.z) < 3 && Math.abs(e.y - to.y) < 1.6 ? r.left[0] : null
}
/** Ship's minutes needed for a walk, with the pauses for what has to be done on the way. */
export const needs = (metres: number, actions: number, perAction: number, duration: number) => (metres / 2.7 + actions * perAction) * pace(duration)

export function showPlan(n: Night, back?: () => void) {
  const { ctx, log } = n, now = Math.max(40, Math.min(199, n.minutes)), pos = ctx.player.pos
  return n.open('Flutplan', root => {
    const p = profile(), line = el('p', { role: 'status' }), me = ctx.world.annex || !ctx.player.camera ? { x: pos.x, y: pos.y, z: pos.z } : null
    const show = (m: number) => {
      p.show(m, me)
      const under = PLACES.filter(o => wet(o, m)).map(o => o.name)
      line.textContent = `${time(m)} Uhr · ${under.length ? 'Unter Wasser: ' + under.join(', ') : 'Die oberen Decks sind trocken.'}${me ? ` Du stehst ${Math.max(0, height(me, m)).toFixed(0)} Meter über dem Meer.` : ''}`
    }
    const s = slider(40, 199, now, 'Bordzeit voraus', show)
    const go = (m: number) => { s.value = String(Math.round(m)); show(m) }
    root.append(p.box, line, s, el('button.b', { onclick: () => go(now) }, 'Zur aktuellen Zeit'))
    const marks = el('div.seg'); for (const e of events.slice(1)) marks.append(el('button', { onclick: () => go(e.at), title: e.title }, time(e.at))); root.append(marks)
    if (!log.boat && !ctx.player.camera) {
      root.append(el('p.dim', {}, 'Boote'))
      for (const [name, at, id] of [['Boot 7 · Steuerbord', LAUNCH.seven, 'seven'], ['Boot D · Backbord', LAUNCH.d, 'boatD']] as const) {
        const d = at > n.minutes ? walk(n, PLACES.find(o => o.id === id)!) : null, t = d === null ? 0 : needs(d, 1, 3, log.duration)
        root.append(row(name, at <= n.minutes ? 'Hat abgelegt.' : d === null ? 'Von hier kein direkter Weg.' : `${Math.round(d)} Meter Weg. Danach blieben rund ${Math.max(0, Math.floor(at - n.minutes - t))} Minuten.`, () => go(at), time(at)))
      }
      root.append(el('p.dim', {}, 'Orte'))
      for (const o of PLACES) {
        const m = reached(o)
        root.append(row(o.name, m === null ? 'Bleibt bis zuletzt trocken.' : `Wasser ab ${time(m)} Uhr.`, () => { if (n.roaming) n.after(() => n.visit(o)); else go(m ?? 199) }, n.roaming ? 'Hingehen' : ''))
      }
      if (n.stage?.target) root.append(el('button.b.main', { onclick: () => n.after(() => { n.stage!.auto = true }) }, 'Weg folgen'))
    }
    root.append(el('p.dim', {}, 'Die Lage zwischen den überlieferten Zeiten ist geschätzt.'))
    show(now)
  }, back)
}
