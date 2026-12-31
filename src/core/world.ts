import * as T from 'three'
import { Builder, type Interact, type Spot } from './kit.ts'
import type { Materials } from './materials.ts'
import type { Quality } from './quality.ts'
import { Physics } from './physics.ts'
import type { Rect6 } from './plan.ts'
import type { Player } from './player.ts'
import type { Sky } from '../world/sky.ts'
import type { Sea } from '../world/sea.ts'
import type { People } from '../world/people.ts'
import type { Sound } from '../play/sound.ts'
import type { Ui } from '../ui/ui.ts'
import type { Pipeline } from './pipeline.ts'

export type ZoneId = 'deck' | 'stair' | 'lounge' | 'bridge' | 'radio' | 'dining' | 'boiler'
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

  constructor() { this.ship.name = 'ship' }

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
  part(name: string): T.Group | undefined {
    for (const z of this.zones.values()) if (z.builder.parts[name]) return z.builder.parts[name]
  }
  zoneAt(p: { x: number; y: number; z: number }): ZoneId {
    let best: ZoneId = 'deck'
    for (const z of this.zones.values()) for (const b of z.zone.bounds) if (dist(b, p) === 0) best = z.zone.id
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
    const inside = this.zones.get(this.current)?.zone, walls = !ctx.player.camera
    // On a threshold the view is that of the place beyond as well.
    let next: ZoneId = inside?.bounds.some(b => dist(b, p) === 0 && Math.min(p.x - b[0], b[1] - p.x, p.z - b[4], b[5] - p.z) < 0.25) ? 'deck' : this.current
    for (const z of this.zones.values()) if (z.zone.id !== this.current && z.zone.bounds.some(b => dist(b, p) < 0.25)) next = z.zone.id
    for (const z of this.zones.values()) {
      if (this.only) { z.group.visible = this.only.includes(z.zone.id); continue }
      if (z.zone.id === 'deck') z.group.visible = !inside?.enclosed
      else z.group.visible = z.zone.id === this.current || (!inside?.enclosed && z.zone.bounds.some(b => dist(b, p) < z.zone.margin) && (!walls || !z.zone.seen || z.zone.seen(p, this.current) || z.zone.seen(p, next)))
    }
    const open = !!this.only || !inside?.enclosed
    ctx.sea.visible = open
    ctx.sky.visible = open
  }
  /** Nearest interaction in front of the player. */
  pick(p: { x: number; y: number; z: number }, dx: number, dz: number): Interact | null {
    let best: Interact | null = null, score = Infinity
    const test = (i: Interact) => {
      if (i.off) return
      const ex = i.x - p.x, ey = i.y - (p.y + 1), ez = i.z - p.z, d = Math.hypot(ex, ez)
      if (d > i.r || Math.abs(ey) > 2.2) return
      const facing = d < 0.5 ? 1 : (ex * dx + ez * dz) / d
      if (facing < 0.35) return
      const s = d - facing
      if (s < score) { score = s; best = i }
    }
    for (const z of this.zones.values()) if (z.group.visible) z.builder.interacts.forEach(test)
    this.extra.forEach(test)
    return best
  }
}
