import * as T from 'three'
import { Builder, type Interact, type Spot } from './kit.ts'
import type { Materials } from './materials.ts'
import type { Quality } from './quality.ts'
import { Physics } from './physics.ts'
import type { Rect6 } from './plan.ts'
import type { Player } from './player.ts'
import type { Sky } from '../world/sky.ts'
import type { Sea } from '../world/sea.ts'
import type { People, PersonOpts } from '../world/people.ts'
import type { Sound } from '../play/sound.ts'
import type { Ui } from '../ui/ui.ts'
import type { Pipeline } from './pipeline.ts'

/** Places of the connected ship: 'deck' | 'stair' | 'lounge' | 'bridge' | 'radio' | 'dining' | 'boiler'. All others are annexes. */
export type ZoneId = string
/** Everything a module may need. Passed to build, update and the story. */
export interface Ctx {
  renderer: T.WebGLRenderer; scene: T.Scene; camera: T.PerspectiveCamera
  q: Quality; mats: Materials; physics: Physics; world: World; pipeline: Pipeline
  player: Player; sky: Sky; sea: Sea; people: People; sound: Sound; ui: Ui
  /** Seconds since start. */
  time: number
}
export interface Zone {
  id: ZoneId
  /** Name shown when entering and in the place list. */
  label: string
  /** Volumes that count as being inside. Empty for the open deck. */
  bounds: Rect6[]
  /** Built when the player is within this distance of the bounds (m). */
  margin: number
  /** No view of sea and sky from inside: they are not drawn. */
  enclosed?: boolean
  outdoors?: boolean
  /** Within the margin: can the player at p, standing in another zone, see into this one? Without it: always. */
  seen?(p: { x: number; y: number; z: number }, from: ZoneId): boolean
  /** Lies under a roof of the deck that already casts the shadow. */
  noShadow?: boolean
  build(b: Builder, ctx: Ctx): Generator<void>
  update?(dt: number, ctx: Ctx, b: Builder): void
}
/** A place behind a door: built on demand, alone in view, with its own floors and walls. */
export interface Annex extends Zone {
  /** Ship-local position of its origin; x towards the bow, z to starboard, y = 0 is the floor. */
  origin: [number, number, number]
  /** Sound of the place, see play/sound-engine.ts. */
  mood?: string
  /** People, in annex coordinates; weaker devices take the head of the list. */
  people?: PersonOpts[]
  /** Called when the player has arrived / leaves. */
  enter?(ctx: Ctx, b: Builder): void
  leave?(ctx: Ctx, b: Builder): void
}
export interface Built { zone: Zone; group: T.Group; builder: Builder; ready: boolean }

const dist = (b: Rect6, p: { x: number; y: number; z: number }) =>
  Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[1]), Math.max(b[2] - p.y, 0, p.y - b[3]), Math.max(b[4] - p.z, 0, p.z - b[5]))

export class World {
  /** Root of everything aboard. Its matrix is the floating attitude of the ship. */
  ship = new T.Group()
  zones = new Map<ZoneId, Built>()
  /** Attitude: trim = bow down (rad), heel = to starboard (rad), sink = metres deeper. */
  pose = { trim: 0, heel: 0, sink: 0 }
  current: ZoneId = 'deck'
  /** Extra interactions added and removed by the story. */
  extra: Interact[] = []
  /** Force all zones except these to be hidden (cinematic views). */
  only: ZoneId[] | null = null

  /** The annex the player is in; null aboard the connected ship. */
  annex: Annex | null = null
  /** Collision of the connected ship. */
  base: Physics | null = null

  constructor() { this.ship.name = 'ship' }

  /** Build an annex unless it is still there. Old ones are given back to the GPU. */
  async open(a: Annex, ctx: Ctx, progress?: (v: number) => void) {
    this.base ??= ctx.physics
    const have = this.zones.get(a.id)
    if (have?.ready) { this.zones.delete(a.id); this.zones.set(a.id, have) } else {
      const b = new Builder(a.id, ctx.q, ctx.mats, new Physics(), !!a.outdoors, a.origin), group = new T.Group()
      group.name = a.id; group.visible = false
      const built: Built = { zone: a, group, builder: b, ready: false }
      let t = performance.now(), n = 0
      const steps = (function* () { yield* a.build(b, ctx); yield* b.flush(group) })()
      while (!steps.next().done) { n++; if (performance.now() - t > 40) { progress?.(1 - 1 / (1 + n / 25)); await new Promise(r => setTimeout(r)); t = performance.now() } }
      this.ship.add(group); group.updateMatrixWorld(true)
      built.ready = true
      this.zones.set(a.id, built)
      const old = [...this.zones.values()].filter(z => 'origin' in z.zone && z.zone.id !== a.id && z.zone !== this.annex)
      for (const z of old.slice(0, Math.max(0, old.length - [1, 1, 2, 3][ctx.q.tier]))) this.discard(z)
    }
    return this.zones.get(a.id)!
  }
  private discard(z: Built) {
    this.zones.delete(z.zone.id); this.ship.remove(z.group)
    z.group.traverse(o => {
      const m = o as T.Mesh
      m.geometry?.dispose()
      if (m.userData.own) { const k = m.material as T.MeshBasicMaterial; k.map?.dispose(); k.dispose() }
    })
  }
  /** Step into an annex or back onto the connected ship. */
  switch(a: Annex | null, ctx: Ctx) {
    if (a === this.annex) return
    this.base ??= ctx.physics
    const was = this.annex && this.zones.get(this.annex.id)
    if (was) { (was.zone as Annex).leave?.(ctx, was.builder); was.group.visible = false }
    this.annex = a
    ctx.physics = ctx.player.physics = a ? this.zones.get(a.id)!.builder.physics : this.base
  }

  *build(zone: Zone, ctx: Ctx): Generator<void> {
    const b = new Builder(zone.id, ctx.q, ctx.mats, ctx.physics, !!zone.outdoors), group = new T.Group()
    group.name = zone.id
    const built: Built = { zone, group, builder: b, ready: false }
    this.zones.set(zone.id, built)
    yield* zone.build(b, ctx)
    yield* b.flush(group)
    if (zone.noShadow) group.traverse(o => { o.castShadow = false })
    this.ship.add(group)
    group.updateMatrixWorld(true)
    built.ready = true
  }
  get allReady() { return this.zones.size > 0 && [...this.zones.values()].every(z => z.ready) }
  spot(name: string): Spot {
    for (const z of this.zones.values()) if (z.builder.spots[name]) return z.builder.spots[name]
    throw new Error(`No spot ${name}`)
  }
  has(name: string) { return [...this.zones.values()].some(z => name in z.builder.spots) }
  hasBase(name: string) { return [...this.zones.values()].some(z => !('origin' in z.zone) && name in z.builder.spots) }
  part(name: string): T.Group | undefined {
    for (const z of this.zones.values()) if (z.builder.parts[name]) return z.builder.parts[name]
  }
  zoneAt(p: { x: number; y: number; z: number }): ZoneId {
    if (this.annex) return this.annex.id
    let best: ZoneId = 'deck'
    // Passages and stations stay in memory after a visit, but only count while they are open.
    for (const z of this.zones.values()) if (!('origin' in z.zone)) for (const b of z.zone.bounds) if (dist(b, p) === 0) best = z.zone.id
    return best
  }
  applyPose() {
    const { trim, heel, sink } = this.pose
    this.ship.rotation.set(heel, 0, -trim, 'ZXY')
    this.ship.position.y = -sink
    this.ship.updateMatrixWorld()
  }
  toWorld(p: T.Vector3) { return p.applyMatrix4(this.ship.matrixWorld) }
  /** Show what can be seen from ship-local p. */
  cull(p: { x: number; y: number; z: number }, ctx: Ctx) {
    this.current = this.zoneAt(p)
    if (this.annex && !this.only) {
      for (const z of this.zones.values()) z.group.visible = z.zone === this.annex
      ctx.sea.visible = ctx.sky.visible = !this.annex.enclosed
      return
    }
    const inside = this.zones.get(this.current)?.zone, walls = !ctx.player.camera
    // On a threshold the view is that of the place beyond as well.
    let next: ZoneId = inside?.bounds.some(b => dist(b, p) === 0 && Math.min(p.x - b[0], b[1] - p.x, p.z - b[4], b[5] - p.z) < 0.25) ? 'deck' : this.current
    for (const z of this.zones.values()) if (z.zone.id !== this.current && !('origin' in z.zone) && z.zone.bounds.some(b => dist(b, p) < 0.25)) next = z.zone.id
    for (const z of this.zones.values()) {
      if (this.only) { z.group.visible = this.only.includes(z.zone.id); continue }
      if ('origin' in z.zone) { z.group.visible = false; continue }
      if (z.zone.id === 'deck') z.group.visible = !inside?.enclosed
      else z.group.visible = z.zone.id === this.current || (!inside?.enclosed && z.zone.bounds.some(b => dist(b, p) < z.zone.margin) && (!walls || !z.zone.seen || z.zone.seen(p, this.current) || z.zone.seen(p, next)))
    }
    const open = !!this.only || !inside?.enclosed
    ctx.sea.visible = open
    ctx.sky.visible = open
  }
  /** Nearest interaction in front of the player. */
  /** Things of the running task; they win over others in reach. */
  prefer: readonly string[] = []
  pick(p: { x: number; y: number; z: number }, dx: number, dz: number): Interact | null {
    let best: Interact | null = null, score = Infinity
    const test = (i: Interact) => {
      if (i.off) return
      const ex = i.x - p.x, ey = i.y - (p.y + 1), ez = i.z - p.z, d = Math.hypot(ex, ez)
      if (d > i.r || Math.abs(ey) > 2.2) return
      const facing = d < 0.5 ? 1 : (ex * dx + ez * dz) / d
      if (facing < 0.35) return
      const s = d - facing - (i.first || this.prefer.includes(i.id) ? 3 : 0)
      if (s < score) { score = s; best = i }
    }
    for (const z of this.zones.values()) if (z.group.visible) z.builder.interacts.forEach(test)
    this.extra.forEach(test)
    return best
  }
}
