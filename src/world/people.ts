import * as T from 'three'
import type { Ctx } from '../core/world.ts'

export type Kind = 'captain' | 'officer' | 'sailor' | 'steward' | 'operator' | 'stoker' | 'gentleman' | 'lady' | 'girl' | 'musician'
export type Pose = 'stand' | 'walk' | 'sit' | 'row' | 'wave' | 'work' | 'violin'
export interface PersonOpts {
  kind: Kind
  /** Ship-local feet position. */
  x: number; y: number; z: number
  yaw?: number
  pose?: Pose
  /** Stable look (hair, coat colour, build). */
  seed?: number
  /** Walks back and forth along these ship-local [x, z] points. */
  path?: readonly (readonly [number, number])[]
  speed?: number
}
export interface Person {
  pos: T.Vector3; yaw: number; pose: Pose; visible: boolean
  /** Walk to a point (along straight legs); resolves on arrival. */
  goTo(points: readonly (readonly [number, number])[], speed?: number): Promise<void>
  /** Follow the player at a short distance until stop(). */
  follow(on: boolean): void
  /** Turn towards the player while they are near. */
  attentive: boolean
  remove(): void
}
export class People {
  root = new T.Group()
  init(ctx: Ctx) { ctx.world.ship.add(this.root) }
  add(o: PersonOpts): Person {
    const p: Person = { pos: new T.Vector3(o.x, o.y, o.z), yaw: o.yaw ?? 0, pose: o.pose ?? 'stand', visible: true, attentive: false, goTo: async () => {}, follow: () => {}, remove: () => {} }
    return p
  }
  update(_dt: number, _ctx: Ctx) {}
}
