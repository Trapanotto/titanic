/** Stage management for the last night: script flow, ship's clock, attitude, guidance and tidy-up. */
import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import type { Interact, Spot } from '../core/kit.ts'
import type { Person, PersonOpts } from '../world/people.ts'
import { DECK } from '../core/plan.ts'
import type { Box, Wall } from '../core/physics.ts'
import { shared } from '../core/materials.ts'
import { BOATS, launch, resetBoats } from '../world/deck.ts'
import { Route } from './night-route.ts'
import { ATTITUDE } from './night/flood.ts'

/** Thrown into waiting scripts when the scene is cut. */
export const CUT = Symbol('cut')
const RAD = Math.PI / 180
const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t) }
/** Interpolated row of a table whose first column is the key. */
export function curve(rows: readonly (readonly number[])[], x: number, ease = true): number[] {
  let k = 0
  while (k < rows.length - 2 && x > rows[k + 1][0]) k++
  const a = rows[k], b = rows[k + 1], u = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))), t = ease ? smooth(u) : u
  return a.slice(1).map((v, i) => mix(v, b[i + 1], t))
}
/** Minutes after 23:00 as ship's time. */
export const clock = (m: number) => { const t = Math.floor(m + 1e-4) + 23 * 60; return `${Math.floor(t / 60) % 24}:${String(t % 60).padStart(2, '0')} Uhr` }

/** Places the story needs, used when a room does not name them. */
const PLACES: Record<string, readonly [number, number, number, number]> = {
  boat: [37, 18.4, 11, 0], boatdeckPort: [22, 18.4, -10.6, 0], boatD: [57, 18.4, -11.6, -90], welldeck: [97, 9.8, 0, 180], stair: [36, 15.2, -5.6, 0],
  lounge: [18, 15.2, -5.8, 180], loungeGirl: [8, 15.2, 5, 0], bridge: [64.6, 18.4, -1.6, 0], wheel: [63, 18.4, 0, 0], captain: [65, 18.4, 3.4, 180], radio: [45.8, 18.4, -5.9, 90], operator: [45.2, 18.4, -4.4, 90],
}
type Test = () => boolean
interface Waiter { test: Test; ok: () => void; no: (e: unknown) => void }

export class Stage {
  readonly ctx: Ctx
  /** Seconds of story time; stands still while paused. */
  t = 0
  /** Ship's time in minutes after 23:00: now, wanted, and the limit for its own slow progress. */
  now = 38
  want = 38
  /** Seconds the clock takes to catch up. */
  haste = 7
  /** Minutes the clock may creep past the wanted time. */
  slack = 4
  /** Extra attitude on top of the timetable, in radians and metres. */
  shake = 0
  /** Lamp level and restlessness of the lamps. */
  power = 1
  flicker = 0
  /** Meshes fixed to the ship and to the sea. */
  aboard = new T.Group()
  outside = new T.Group()
  /** Slow deck: no attitude from the timetable while a scene sets it itself. */
  freePose = false
  folk: Person[] = []
  target: { x: number; y: number; z: number } | null = null
  /** Next point to walk to, for the marker and for tests. */
  next: { x: number; y: number; z: number } | null = null
  route: Route
  /** Ship's minutes per second while nothing hurries. */
  pace = 0.025
  /** In the longer nights the clock never runs ahead of its pace; a scene that needs the haste asks for it. */
  steady = false
  rush = false
  /** Walk by itself along the way; any step of the player takes over again. */
  auto = false
  /** The camera stands behind the player; guidance goes on. */
  view = false
  /** Own wish where to walk, apart from the objective. */
  private path: { x: number; z: number }[] = []
  /** Small addition to the clock under the objective. */
  note: () => string = () => ''
  private finding: Generator<void> | null = null
  private routeAge = 0
  private best = Infinity
  private since = 0
  private goalAt = 0
  private urged = 0
  private urges: (readonly [string, string])[] = []
  text: string | null = null
  private shown = ''
  private waiters = new Set<Waiter>()
  private frames = new Set<(dt: number) => void>()
  private kept = new Set<() => void>()
  private undo: (() => void)[] = []
  private acts = new Set<Interact>()
  private offers = new Set<Interact>()
  private muted: [Interact, boolean | undefined][] = []
  private hiddenParts: T.Object3D[] = []
  private v = new T.Vector3()

  constructor(ctx: Ctx) {
    this.ctx = ctx
    this.route = new Route(ctx.physics)
    ctx.world.ship.add(this.aboard); ctx.scene.add(this.outside)
    // The free tour's own actions rest while the story runs.
    for (const z of ctx.world.zones.values()) for (const i of z.builder.interacts) { this.muted.push([i, i.off]); i.off = true }
  }

  // ---- script ---------------------------------------------------------------
  until(test: Test) {
    return new Promise<void>((ok, no) => { if (test()) ok(); else this.waiters.add({ test, ok, no }) })
  }
  wait(s: number) { const end = this.t + s; return this.until(() => this.t >= end) }
  /** Await something foreign without losing the ability to cut. */
  async follow<V>(p: Promise<V>, limit = Infinity): Promise<V | undefined> {
    let done = false, v: V | undefined
    p.then(x => { v = x; done = true }, () => { done = true })
    const end = this.t + limit
    await this.until(() => done || this.t >= end)
    return v
  }
  /** Run every frame until the scene ends (or the returned function is called). */
  frame(fn: (dt: number) => void) { this.frames.add(fn); return () => { this.frames.delete(fn) } }
  /** Run every frame through all scenes until release(). */
  keep(fn: () => void) { this.kept.add(fn); return () => { this.kept.delete(fn) } }
  release() { this.kept.clear() }
  /** Undone when the scene ends, in reverse order. */
  later(fn: () => void) { this.undo.push(fn) }
  /** End the scene: everything waiting is dropped, temporary things are undone. */
  cut() {
    const w = [...this.waiters]
    this.waiters.clear(); this.frames.clear()
    for (const a of w) a.no(CUT)
    while (this.undo.length) this.undo.pop()!()
    for (const a of this.acts) this.drop(a)
    this.ctx.ui.closeSheet(); this.ctx.ui.hush()
    this.goal(null); this.haste = 7; this.slack = 4; this.rush = false
  }
  async say(who: string, text: string, seconds = Math.max(2.3, 0.9 + text.length * 0.054)) {
    void this.ctx.ui.say(who, text, seconds)
    await this.wait(seconds + 0.2)
  }

  // ---- objective and guidance -------------------------------------------------
  goal(text: string | null, target: { x: number; y: number; z: number } | null = null, urges: (readonly [string, string])[] = []) {
    this.text = text; this.target = target; this.urges = urges; this.shown = ''
    this.goalAt = this.since = this.urged = this.t; this.best = Infinity; this.next = null; this.finding = null
    this.route.points = []
    if (target) this.search()
    this.showGoal()
    if (!target) this.ctx.ui.mark(0, 0, false)
  }
  private search() { const p = this.ctx.player.pos; this.routeAge = this.t; this.route.physics = this.ctx.physics; this.finding = this.route.find({ x: p.x, y: p.y, z: p.z }, this.target!) }
  private showGoal() {
    const s = clock(this.now) + this.note()
    if (this.text === null) { if (this.shown !== '-') this.ctx.ui.goal(null); this.shown = '-'; return }
    if (s !== this.shown) this.ctx.ui.goal(this.text, s)
    this.shown = s
  }
  private distance(o: { x: number; y: number; z: number }) { const p = this.ctx.player.pos; return Math.hypot(o.x - p.x, o.z - p.z) + (Math.abs(o.y - p.y) > 1.6 ? 50 : 0) }
  async reach(o: { x: number; y: number; z: number }, r = 2.2) { await this.until(() => this.distance(o) < r) }

  private guide() {
    const { ui, player, camera, world } = this.ctx
    if (!this.target || (player.camera && !this.view)) { ui.mark(0, 0, false); return }
    if (this.finding) { const t = performance.now(); while (performance.now() - t < 1.5) if (this.finding.next().done) { this.finding = null; this.best = Infinity; break } }
    let left = this.distance(this.target), off = false
    this.next = this.target
    if (this.route.points.length > 1 && !this.finding) {
      const { k, d } = this.route.at(player.pos)
      left = this.route.left[k]
      off = d > 3
      if (off && this.t - this.routeAge > 1.2) this.search()
      if (left > 1) this.next = this.route.ahead(player.pos, k)
    }
    if (left < this.best - 1.2) { this.best = left; this.since = this.t }
    const idle = this.t - this.since
    // Seen briefly with a new objective, later only when it helps.
    const show = off || idle > 12 || this.t - this.goalAt < 4.5
    if (idle > 22 && this.t - this.urged > 24 && this.urges.length) {
      this.urged = this.t
      const [w, l] = this.urges[0]
      this.urges = [...this.urges.slice(1), this.urges[0]]
      void ui.say(w, l)
    }
    if (!show) { ui.mark(0, 0, false); return }
    const last = this.next === this.target, v = this.v.set(this.next.x, this.next.y + (last ? 1.1 : 1.25), this.next.z)
    world.toWorld(v).project(camera)
    let x = v.x, y = v.y
    if (v.z > 1) { x = -x; y = -y; const m = Math.max(Math.abs(x), 0.01); x = (x / m) * 2 }
    const w = innerWidth, h = innerHeight, m = 34
    ui.mark(Math.min(w - m, Math.max(m, (x * 0.5 + 0.5) * w)), Math.min(h - 150, Math.max(96, (0.5 - y * 0.5) * h)), true)
  }

  /** Turn the head gently towards something important; any own movement of the view wins. */
  look(o: { x: number; y: number; z: number }, seconds = 1.8, up = false) {
    const p = this.ctx.player, end = this.t + seconds
    let yaw = p.yaw, pitch = p.pitch
    const stop = this.frame(dt => {
      if (this.t > end || Math.abs(p.yaw - yaw) + Math.abs(p.pitch - pitch) > 0.004 || (p.camera && !this.view)) { stop(); return }
      const dx = o.x - p.pos.x, dz = o.z - p.pos.z, a = Math.atan2(dz, dx) - p.yaw, k = 1 - Math.exp(-dt * 3.2)
      if (Math.hypot(dx, dz) > 0.6) p.yaw += (a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI) * k
      p.pitch += ((up ? Math.atan2(o.y - p.pos.y - 1.6, Math.hypot(dx, dz)) : 0) - p.pitch) * k
      yaw = p.yaw; pitch = p.pitch
    })
  }

  // ---- actions ------------------------------------------------------------------
  /** Offer an action. Resolves with true when used, false when `limit` seconds passed. */
  async act(label: string | (() => string), o: { x: number; y: number; z: number }, r = 2, limit = Infinity) {
    let used = false
    const i: Interact = { id: 'night', x: o.x, y: o.y, z: o.z, r, label, on: () => { used = true } }
    this.acts.add(i); this.ctx.world.extra.push(i)
    const end = this.t + limit
    await this.until(() => used || this.t >= end)
    this.drop(i)
    return used
  }
  /** Something to do beside the story: stays through all scenes. `where` = annex it lies in, null aboard the connected ship. */
  offer(label: string | (() => string), o: { x: number; y: number; z: number }, r: number, on: () => void, when: () => boolean = () => true, where: string | null = null) {
    const world = this.ctx.world
    const i: Interact = { id: 'night', x: o.x, y: o.y, z: o.z, r, label, on, get off() { return (world.annex?.id ?? null) !== where || !when() } }
    this.offers.add(i); world.extra.push(i)
    return () => { this.offers.delete(i); world.extra = world.extra.filter(e => e !== i) }
  }
  /** The actions of the free tour, among them the doors to the passages, work while there is time to look around. */
  tour(on: boolean) { for (const [i, off] of this.muted) i.off = on ? off : true }
  /** Action that is available wherever the player stands or looks. */
  anywhere(label: string | (() => string), on: () => void) {
    const p = this.ctx.player.pos
    const i: Interact = { id: 'night', get x() { return p.x }, get y() { return p.y + 1 }, get z() { return p.z }, r: 9, label, on }
    this.acts.add(i); this.ctx.world.extra.push(i)
    return () => this.drop(i)
  }
  private drop(i: Interact) { this.acts.delete(i); this.ctx.world.extra = this.ctx.world.extra.filter(e => e !== i) }

  // ---- places and people ----------------------------------------------------------
  spot(name: string): Spot {
    try { return this.ctx.world.spot(name) } catch { const p = PLACES[name]; return { x: p[0], y: p[1], z: p[2], yaw: p[3] * RAD } }
  }
  /** Position of an action of the free tour, or a fallback. */
  place(id: string, or: { x: number; y: number; z: number }) {
    const m = this.muted.find(([i]) => i.id === id)
    return m ? m[0] : or
  }
  floor(x: number, z: number, y: number) { return this.ctx.physics.ground(x, z, y + 0.4)?.y ?? y }
  cast(o: PersonOpts) {
    const p = this.ctx.people.add({ ...o, y: this.floor(o.x, o.z, o.y) })
    this.folk.push(p)
    return p
  }
  dismiss(...p: (Person | null | undefined)[]) { for (const a of p) if (a) { a.remove(); this.folk = this.folk.filter(b => b !== a) } }
  hidePart(name: string) { const p = this.ctx.world.part(name); if (p?.visible) { p.visible = false; this.hiddenParts.push(p) } }

  /**
   * State of the forward boats: 0 on their chocks, 1 swung out, 2 all gone but boat 2's davits, which wait for boat D.
   * Between 0 and 1 the davits move slowly while the story goes on.
   */
  boats(level: 0 | 1 | 2) {
    const { world } = this.ctx
    if (level === 2) for (const o of BOATS) {
      if (!o.name) continue
      launch(world, o.n, 1, o.n === 2 ? 0 : 11 + (o.n % 3)); this.hidePart(o.name)
      // Nothing stands on the chocks any more.
      this.free(o.x, o.z)
    }
    else this.swing = level
  }
  private free(x: number, z: number) {
    for (const b of this.ctx.physics.boxes) if (!b.off && b.y0 > DECK.boat - 0.1 && b.y1 > DECK.boat + 0.5 && b.y1 < DECK.boat + 2.6 && Math.abs((b.x0 + b.x1) / 2 - x) < 0.3 && Math.abs((b.z0 + b.z1) / 2 - z) < 2) { b.off = true; this.open.push(b) }
  }
  /** The collapsible that lay on the deck now hangs in the davits. */
  takeBoatD() { const p = this.ctx.world.part('boatD'); if (p) { this.hidePart('boatD'); this.free(p.position.x, p.position.z) } }
  /** One of the boats 3..8 leaves its chocks for a boat that the story moves. */
  takeBoat(n: number) { const o = BOATS.find(b => b.n === n)!; this.taken.add(n); this.hidePart('boat' + n); this.free(o.x, o.z) }
  private taken = new Set<number>()
  private open: Box[] = []
  /** Nobody climbs down to the forward well deck any more: the sea is coming up there. */
  shutLadders() {
    if (this.shut.length) return
    for (const k of [-1, 1]) this.shut.push(this.ctx.physics.wall({ ax: 71, az: k * 11, bx: 71, bz: k * 13, y0: DECK.a, y1: DECK.a + 2 }))
  }
  private shut: Wall[] = []
  private swing = 0
  private swung = 0

  // ---- time and tide ----------------------------------------------------------------
  /** Jump to a ship's time with the matching attitude. */
  setTime(m: number) { this.now = this.want = m; const a = this.wantPose(); Object.assign(this.ctx.world.pose, a) }
  private wantPose() { const [trim, heel, sink] = curve(ATTITUDE, this.now, false); return { trim: trim * RAD, heel: heel * RAD, sink } }

  update(dt: number) {
    this.t += dt
    const { world, player } = this.ctx, before = this.now
    // The clock hurries to the time of the scene, then creeps on by itself for a few minutes.
    if (this.now < this.want) this.now = Math.min(this.want, this.now + dt * (this.steady && !this.rush ? Math.max(0.05, this.pace) : Math.max(0.05, (this.want - this.now) / this.haste)))
    else if (this.now < this.want + this.slack) this.now = Math.min(this.want + this.slack, this.now + dt * this.pace)
    if (Math.floor(this.now) !== Math.floor(before) || !this.shown || (this.text !== null && this.shown !== clock(this.now) + this.note())) this.showGoal()
    if (!this.freePose) {
      const a = this.wantPose(), k = 1 - Math.exp(-dt * 0.8), q = this.shake, n = this.t
      world.pose.trim = mix(world.pose.trim, a.trim, k); world.pose.heel = mix(world.pose.heel, a.heel, k); world.pose.sink = mix(world.pose.sink, a.sink, k)
      if (q > 1e-4) {
        if (!player.calm) world.pose.heel += q * 0.0011 * Math.sin(n * 41) * dt * 60, world.pose.trim += q * 0.0004 * Math.sin(n * 53 + 1) * dt * 60, world.pose.sink += q * 0.012 * Math.sin(n * 67) * dt * 60
        this.shake = Math.max(0, q - dt * 0.36)
      }
      // Walking on the slope pulls gently downhill; standing still is safe.
      const slope = player.walking > 0.6 ? 4.2 : 0
      player.drift.x = Math.max(0, world.pose.trim - 0.02) * slope; player.drift.z = Math.min(0, world.pose.heel + 0.015) * slope
    } else player.drift.x = player.drift.z = 0
    if (this.auto || this.path.length) this.walk(dt)
    const f = this.flicker
    let p = this.power
    if (f > 0) {
      const n = Math.sin(this.t * 23) * Math.sin(this.t * 9.1 + 2) + 0.45 * Math.sin(this.t * 57)
      // Without blinking for those who do not want movement: a short dimming.
      p *= 1 - f * (player.calm ? 0.35 : smooth((n - 0.15) * 1.6))
      this.flicker = Math.max(0, f - dt * 0.22)
    }
    shared.uPower.value = p
    if (this.swung < this.swing) {
      this.swung = Math.min(1, this.swung + dt / 26)
      for (let n = 3; n <= 8; n++) if (!this.taken.has(n)) launch(world, n, smooth(Math.min(1, Math.max(0, this.swung * 1.7 - n * 0.09))))
    }
    for (const fn of [...this.frames]) fn(dt)
    for (const fn of this.kept) fn()
    for (const w of [...this.waiters]) if (this.waiters.has(w) && w.test()) { this.waiters.delete(w); w.ok() }
    this.guide()
  }

  /** Walk to a point that was tapped. */
  stroll(o: { x: number; y: number; z: number }) {
    const r = new Route(this.ctx.physics), p = this.ctx.player.pos
    for (const _ of r.find({ x: p.x, y: p.y, z: p.z }, o)) void _
    this.path = r.points.slice(1); this.auto = false
  }
  private walk(dt: number) {
    const { player } = this.ctx, a = player.axes()
    if (a.f || a.s || player.frozen || (player.camera && !this.view)) { this.path = []; if (a.f || a.s) this.auto = false; return }
    while (this.path.length > 1 && Math.hypot(this.path[0].x - player.pos.x, this.path[0].z - player.pos.z) < 0.9) this.path.shift()
    let o: { x: number; z: number } | null = this.next
    if (this.path.length) { o = this.path[0]; if (this.path.length === 1 && Math.hypot(o.x - player.pos.x, o.z - player.pos.z) < 0.4) { this.path = []; return } }
    else if (!o || !this.target || (this.finding && this.route.points.length < 2) || this.distance(this.target) < ([...this.acts].some(i => this.distance(i) < Math.min(i.r, 1.3)) ? 1.3 : 0.5)) return
    // Doors are narrow: from way point to way point, not along the shortened line of sight.
    else if (this.route.points.length > 1) { const k = this.route.at(player.pos).k; o = this.route.points[Math.min(k + 2, this.route.points.length - 1)] }
    const dx = o.x - player.pos.x, dz = o.z - player.pos.z, l = Math.hypot(dx, dz)
    if (l < 0.15) return
    const d = Math.atan2(dz, dx) - player.yaw, turn = d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI
    player.yaw += turn * (1 - Math.exp(-dt * 5)); player.pitch *= Math.exp(-dt * 2)
    const v = 2.6 * Math.max(0.25, Math.cos(Math.min(1.4, Math.abs(turn))))
    player.drift.x = (dx / l) * v; player.drift.z = (dz / l) * v
  }

  /** Put the ship back exactly as it was. */
  dispose() {
    this.cut(); this.release(); this.auto = false
    this.ctx.world.extra = this.ctx.world.extra.filter(e => !this.offers.has(e)); this.offers.clear()
    const { world, player, ui, sound, sea, sky } = this.ctx
    for (const p of [...this.folk]) p.remove()
    this.folk = []
    for (const [i, off] of this.muted) i.off = off
    for (const p of this.hiddenParts) p.visible = true
    for (const b of this.open) b.off = false
    for (const w of this.shut) w.off = true
    resetBoats(world)
    for (const g of [this.aboard, this.outside]) { free(g); g.removeFromParent() }
    world.pose.trim = world.pose.heel = world.pose.sink = 0
    world.only = null
    player.camera = null; player.drift.x = player.drift.z = 0
    ;(sky as unknown as { flash?: (c: number, seconds: number) => void }).flash?.(0, 0.01)
    shared.uFlash.value.setRGB(0, 0, 0); shared.uPower.value = 1
    sound.music(null); sea.speed = 1
    sky.set('night')
    ui.mark(0, 0, false); ui.goal(null); ui.use(null)
  }
}

/** Dispose geometry made for the story. Shared ship materials stay. */
export function free(g: T.Object3D) {
  g.traverse(o => {
    const m = o as T.Mesh
    if (m.geometry) {
      // Geometry that borrows attributes of the ship must not take them along.
      if (m.userData.borrowed) for (const k of Object.keys(m.geometry.attributes)) m.geometry.deleteAttribute(k)
      m.geometry.dispose()
    }
    if (m.userData.own) (m.material as T.Material).dispose()
  })
  g.clear()
}
