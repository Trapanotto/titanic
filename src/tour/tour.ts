/** The visit: one current goal with its way, missions, journey, journal, telegram, plan, photo, swim. */
import * as T from 'three'
import type { Interact } from '../core/kit.ts'
import type { Spot } from '../core/kit.ts'
import type { Ctx } from '../core/world.ts'
import { arrive, travel } from '../play/travel.ts'
import { ABOARD, isHall } from '../annex/index.ts'
import { decks, levels, place } from '../data/catalog.ts'
import { layouts, nameOf, rooms } from '../data/manifest.ts'
import { restorePlan, searchDirectory, type Destination } from '../data/directory.ts'
import { el } from '../ui/ui.ts'
import { here, homeOf, way } from './guide.ts'
import { Journal } from './journal.ts'
import { missions, type Mission, type Step } from './missions.ts'
import { actOf, logEntries, placeOf, restoreTravels, roles, scene, titles, dates, type Role, type Travels } from './roles.ts'
import { encounter } from './talk-text.ts'
import { courses } from './menu-card.ts'
import { Telegram } from './telegram.ts'
import { Squash } from './squash.ts'
import { Extras } from './extras.ts'
import { load, save } from './store.ts'

export interface Quest { title: string; step: () => Step | null; label: () => string; next: () => void }
/** Destination of the travel system for an entry of the directory. */
export const destination = (d: Destination) => d.point ? d.point.id + '/' + d.point.name : d.goal.target && d.goal.target !== 'cabin' ? d.goal.target : 'room/' + d.goal.key
type Progress = Record<string, { done?: boolean; index?: number }>

export class Tour {
  ctx: Ctx
  quest: Quest | null = null
  /** Id of the running mission or role. */
  active = ''
  progress: Progress = load('missions', {})
  travels: Travels = restoreTravels(load('travels', {}))
  journal = new Journal(load('journal', []))
  draft: Destination[] = restorePlan(load('draft', []))
  telegram: Telegram
  extras: Extras
  on = false
  private task: Interact = { id: 'task', x: 0, y: 0, z: 0, r: 1.9, label: '', on: () => this.play(), off: true, first: true }
  private talkTo: Interact = { id: 'talk', x: 0, y: 0, z: 0, r: 2, label: 'Ansprechen', on: () => this.talk(), off: true }
  private door: Interact = { id: 'deckdoor', x: 0, y: 0, z: 0, r: 1.9, label: 'Zu den Gängen', on: () => void this.inside(), off: true }
  private v = new T.Vector3()
  private clock = 0
  private saved = 0
  private talks = 0
  private near: { kind: string; x: number; z: number } | null = null
  private evening = 0
  private wet = false
  private game: Squash | null = null

  constructor(ctx: Ctx) { this.ctx = ctx; this.telegram = new Telegram(this); this.extras = new Extras(this) }
  get missions() { return missions }
  get finished() { return new Set(missions.filter(m => this.progress[m.id]?.done).map(m => m.id)) }

  /** Without parameters the visitor has been placed already. */
  async start(q: URLSearchParams | null) {
    this.on = true
    this.ctx.world.extra = [this.task, this.talkTo, this.door, this.telegram.task, ...this.extras.items]
    this.extras.build()
    if (q && !(await this.link(q))) await this.resume()
    this.view()
  }
  stop() {
    this.keep(); this.on = false; this.game?.stop(); this.game = null
    this.ctx.world.extra = []; this.ctx.world.prefer = []; this.extras.stop(); this.quest = null; this.active = ''
    this.ctx.ui.goal(null); this.ctx.ui.mark(0, 0, false)
  }
  /** Links of version 1 still lead to the right place. */
  private async link(q: URLSearchParams) {
    const word = q.get('raum') ?? q.get('ziel') ?? q.get('kabine')
    const m = missions.find(m => m.id === q.get('weg')), plan = restorePlan(q.getAll('rundgang'))
    if (m) { await arrive(this.ctx, m.steps[0].at).catch(() => arrive(this.ctx, 'boat')); this.mission(m); return true }
    if (plan.length) { await arrive(this.ctx, 'boat'); this.walkPlan(plan); return true }
    if (!word) return false
    if (rooms.some(r => r.key === word)) { await arrive(this.ctx, 'room/' + word); return true }
    const d = ABOARD[word] || rooms.some(r => r.target === word) ? word : searchDirectory(word.replace(/[-_]/g, ' '))?.[0]
    if (!d) return false
    await arrive(this.ctx, typeof d === 'string' ? d : destination(d)).catch(() => arrive(this.ctx, 'boat'))
    return true
  }
  private async resume() {
    const v = load<{ to: string; at: Spot | null } | null>('view', null), ok = v && typeof v.to === 'string' && (!v.at || [v.at.x, v.at.y, v.at.z, v.at.yaw].every(Number.isFinite))
    await (ok ? arrive(this.ctx, v.to, v.at ?? undefined).catch(() => arrive(this.ctx, 'boat')) : arrive(this.ctx, 'boat'))
    const run = load<{ kind: string; id: string } | null>('run', null)
    if (run?.kind === 'mission') { const m = missions.find(m => m.id === run.id); if (m && this.progress[m.id]?.index !== undefined) this.mission(m) }
    if (run?.kind === 'role') { const r = roles.find(r => r.id === run.id), e = r && this.travels[r.id]; if (r && e && e.choices.length > 0 && e.choices.length < 7) this.journey(r) }
  }
  /** Remember the place for the next visit. */
  keep() {
    if (!this.on || this.extras.away) return
    const { player: p, world: w } = this.ctx, a = w.annex
    let to = a?.id ?? 'boat', at: Spot | null = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, pitch: p.pitch }
    if (a && isHall(a.id) && !(Math.abs(p.pos.z) > 4.9 && Math.abs(p.pos.z) < 7.1)) {
      const c = layouts[+a.id[4]].filter(c => c.kind && c.kind !== 'casing' && w.zones.get(a.id)!.builder.spots[c.key]).sort((c, d) => Math.hypot(c.x - p.pos.x, c.z - p.pos.z) - Math.hypot(d.x - p.pos.x, d.z - p.pos.z))[0]
      if (c) { to = 'room/' + c.key; at = null }
    }
    save('view', { to, at })
  }
  /** Through a door of the superstructure into the passages of that deck. */
  private async inside() {
    const { x, y, z } = this.door, d = y > 17.5 ? 0 : y > 14 ? 1 : 3, end = [66, 72, 80, 100][d]
    this.ctx.sound.play('door', { volume: 0.5 })
    await travel(this.ctx, 'hall' + d, undefined, { x: Math.max(-end, Math.min(end, x)), y: levels[d], z: (z < 0 ? -1 : 1) * 6, yaw: z < 0 ? Math.PI / 2 : -Math.PI / 2 })
  }

  // ---- goals ------------------------------------------------------------------
  go(to: string, name: string) {
    let there = false
    this.active = ''; save('run', null)
    this.quest = { title: name, step: () => there ? null : { at: to, name }, label: () => name, next: () => { there = true } }
    this.view()
  }
  walkPlan(stops: Destination[], i = 0) {
    this.active = 'plan'
    this.quest = { title: 'Rundgang', step: () => stops[i] ? { at: destination(stops[i]), name: stops[i].name } : null, label: () => `${i + 1}/${stops.length} · ${stops[i]?.name}`, next: () => { i++ } }
    this.view()
  }
  mission(m: Mission, again = false) {
    const p = (this.progress[m.id] ??= {})
    if (again || p.index === undefined || p.index >= m.steps.length) p.index = 0
    save('missions', this.progress); save('run', { kind: 'mission', id: m.id })
    this.active = m.id
    this.quest = {
      title: m.title, step: () => m.steps[p.index ?? 99] ?? null,
      label: () => { const s = m.steps[p.index ?? 99]; return s ? `${(p.index ?? 0) + 1}/${m.steps.length} · ${s.hint && s.on ? s.hint : s.name}` : m.title },
      next: () => {
        p.index!++
        if (p.index! >= m.steps.length) {
          p.done = true; delete p.index; save('run', null)
          this.ctx.sound.play('stamp'); void this.ctx.ui.say('', `${m.title} abgeschlossen · Stempel im Bordpass`, 5)
          if (m.id === 'post') this.note('mail', 'mail-round')
        } else this.ctx.sound.play('success', { volume: 0.5 })
        save('missions', this.progress)
      },
    }
    this.view()
  }
  journey(role: Role) {
    const e = this.travels[role.id]!
    this.active = role.id; save('run', { kind: 'role', id: role.id })
    this.quest = {
      title: 'Meine Reise', label: () => `${titles[e.choices.length]} · ${placeOf(role, e.choices).name}`, next: () => {},
      step: () => e.choices.length > 0 && e.choices.length < 7 ? { ...placeOf(role, e.choices), act: actOf(role, e.choices.length), play: root => this.chapter(role, root) } : null,
    }
    this.view()
  }
  /** One chapter: a line and two answers. */
  chapter(role: Role, root: HTMLElement) {
    const e = this.travels[role.id]!, s = scene(role, e.choices)
    root.append(el('p.dim', {}, dates[e.choices.length]), el('p', {}, el('b', {}, s.speaker), ' ', s.line), el('div.rows', {}, ...s.answers.map((a, i) => el('button.b', {
      onclick: () => {
        e.choices.push(i); save('travels', this.travels)
        this.ctx.ui.leave(() => { if (e.choices.length === 7) { this.quest = null; save('run', null); void this.books('epilogue', role) } else this.journey(role) })
      },
    }, a))))
  }
  log(role: Role) { return logEntries(role, this.travels[role.id]?.choices ?? []) }
  cancel() { this.quest = null; this.active = ''; save('run', null); this.view() }
  private play() {
    const s = this.quest?.step()
    if (!s?.play) return
    void this.ctx.ui.panel(s.act ?? s.name, root => s.play!(root, () => this.ctx.ui.leave(() => { this.quest?.next(); this.view() }), this.ctx))
  }
  private view() {
    const s = this.quest?.step()
    if (!s) { this.quest = null; this.active = ''; this.ctx.ui.goal(null) }
    this.task.off = true
  }

  // ---- what happened ------------------------------------------------------------
  /** Called after every interaction. */
  used(i: Interact) {
    const s = this.quest?.step(), at = this.ctx.world.annex?.id ?? this.ctx.world.current
    if (s?.on?.includes(i.id)) { this.quest!.next(); this.view() }
    const kind = KIND[i.id] ?? (i.id.startsWith('furnace') ? 'furnace' : '')
    if (kind) this.note(ROOM[at] ?? at, kind)
  }
  note(room: string, kind: string) {
    const e = this.journal.note(room, kind)
    if (!e) return
    save('journal', this.journal.done)
    void this.ctx.ui.say('Tagebuch', e.title, 4); this.ctx.sound.play('page', { volume: 0.5 })
  }
  private talk() {
    const n = this.near, { world, ui, sky } = this.ctx
    if (!n) return
    const id = world.annex ? (isHall(world.annex.id) ? '' : world.annex.id) : ROOM[world.current] ?? (this.ctx.player.pos.y > 25 ? 'nest' : this.ctx.player.pos.y < 17 ? 'promenade' : 'boat')
    const role = ({ gentleman: 'guest', lady: 'lady', girl: 'guest', stoker: 'worker', sailor: 'officer', captain: 'officer', operator: 'officer' } as Record<string, string>)[n.kind] ?? n.kind
    const e = encounter(id, role, sky.time === 'night', sky.time === 'dusk')
    if (!e) return
    if (++this.talks === 5) this.note('', 'talk')
    void ui.panel(e.name, root => root.append(el('p', {}, `„${e.opening}“`), el('div.rows', {}, e.target && el('button.b.main', { onclick: () => ui.leave(() => this.go(e.target, place(e.target).title)) }, e.answer), el('button.b', { onclick: () => ui.leave() }, 'Vielen Dank'))))
  }
  menuCard() { void this.ctx.ui.panel('Abendessen', root => root.append(el('div.paper', { style: 'text-align:center' }, 'R.M.S. Titanic · 14. April 1912\n\n' + courses.map(c => c[1]).join('\n')))) }
  async books(what: 'missions' | 'pass' | 'journal' | 'roles' | 'epilogue' | 'saves', role?: Role, back?: () => void) { (await import('./books.ts')).open(this, what, role, back) }
  async plan(back?: () => void) { (await import('./plan.ts')).open(this, back) }

  // ---- frame ----------------------------------------------------------------------
  update(dt: number) {
    const { ctx } = this, { player: p, ui, world, camera } = ctx
    if (!this.on) return
    this.extras.update(dt)
    if ((this.ctx.world.annex?.id === 'squash') !== !!this.game) { this.game?.stop(); this.game = this.game ? null : new Squash(ctx) }
    this.game?.update(dt)
    if (this.extras.away) { ui.mark(0, 0, false); return }
    if ((this.saved += dt) > 6) { this.saved = 0; this.keep() }
    if ((this.clock += dt) > 0.15) {
      this.clock = 0
      // Doors from the open decks.
      const doors = world.annex || world.current !== 'deck' ? [] : world.zones.get('deck')!.builder.doors
      let best = 2.2; this.door.off = true
      for (const d of doors) { const l = Math.hypot(d.x - p.pos.x, d.z - p.pos.z); if (l < best && Math.abs(d.y - p.pos.y) < 1) { best = l; this.door.off = false; Object.assign(this.door, { x: d.x, y: d.y + 1, z: d.z }) } }
      // Somebody to talk to.
      const o = ctx.people.nearest(p.pos, 1.9, world.annex?.id ?? '')
      this.near = o && { kind: o.opts.kind, x: o.pos.x, z: o.pos.z }
      this.talkTo.off = !o
      world.prefer = this.quest?.step()?.on ?? []
      if (o) Object.assign(this.talkTo, { x: o.pos.x, y: o.pos.y + 1, z: o.pos.z })
      // Wading counts as bathing.
      const wet = world.annex?.id === 'pool' && p.pos.y < world.annex.origin[1] - 0.6
      if (wet && !this.wet) { this.used({ id: 'pool' } as Interact); ctx.sound.play('water', { volume: 0.5 }) }
      this.wet = wet
      this.telegram.update()
      if (ctx.sky.time === 'dusk' && p.pos.x > 100 && !world.annex) { this.evening += 0.15; if (this.evening > 4) this.note('fore', 'sunset') }
    }
    const s: Step | null = this.quest?.step() ?? this.telegram.step(), w = s && way(ctx, s.at)
    if (!s) { ui.goal(null); ui.mark(0, 0, false); this.task.off = true; return }
    const dist = w ? Math.hypot(w.x - p.pos.x, w.z - p.pos.z) : 0, title = this.quest ? this.quest.label() : this.telegram.label()
    if (w) {
      const at = here(ctx, s.at), close = !w.text && at && dist < (s.play || s.on ? 2.2 : 1.6)
      this.task.off = !(close && s.play && this.quest)
      if (close && s.play && this.quest) { Object.assign(this.task, { x: w.x + Math.cos(w.yaw ?? 0) * 0.5, y: w.y + 1, z: w.z + Math.sin(w.yaw ?? 0) * 0.5, label: s.act }) }
      if (close && !s.play && !s.on && this.quest) { this.quest.next(); ctx.sound.play('success', { volume: 0.4 }); if (!this.quest.step() && !this.active) void ui.say('', s.name + ' erreicht', 2.6); this.view(); return }
      ui.goal(title, close ? '' : `${w.text ? w.text + ' · ' : ''}${Math.max(1, Math.round(dist / (dist > 20 ? 5 : 1)) * (dist > 20 ? 5 : 1))} m`)
      // Marker at the next door, kept inside the picture.
      const v = this.v.set(w.x, w.y + 1.5, w.z); world.toWorld(v); v.project(camera)
      const behind = v.z > 1, k = behind ? -1 : 1, m = Math.max(Math.abs(v.x), Math.abs(v.y)) > 0.86 || behind ? 0.86 / Math.max(Math.abs(v.x), Math.abs(v.y), 1e-3) : 1
      ui.mark(((v.x * k * m + 1) / 2) * innerWidth, ((1 - v.y * k * m) / 2) * innerHeight, dist > 1.4)
    } else { ui.goal(title); ui.mark(0, 0, false); this.task.off = true }
  }
  deckName() { const a = this.ctx.world.annex; return a && isHall(a.id) ? decks[+a.id[4]] : '' }
  homeOf = homeOf
  nameOf = nameOf
}
/** Interactions that the journal knows. */
const KIND: Record<string, string> = { wheel: 'helm', whistle: 'whistle', nestbell: 'strike', bike: 'sit', row: 'sit', horse: 'sit', camel: 'sit', key: 'radio', tube: 'dispatch', piano: 'piano', menu: 'menu', sit: 'sit', bed: 'berth', pool: 'pool', fountain: 'fountain', dog: 'pet', top: 'spin', cat: 'pet', lift: 'lift', keepsake: 'keepsake' }
const ROOM: Record<string, string> = { deck: 'boat', radio: 'wireless', stair: 'stairs', boiler: 'boilers' }
