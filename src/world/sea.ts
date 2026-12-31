import * as T from 'three'
import type { Ctx } from '../core/world.ts'
/** The ocean at world y = 0. */
export class Sea {
  mesh = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0x123044 }))
  /** Ship speed through the water, 0..1 (wake, bow wave, drift of the surface). */
  speed = 1
  init(ctx: Ctx) { ctx.scene.add(this.mesh) }
  set visible(v: boolean) { this.mesh.visible = v }
  /** Wave height at a world position. */
  height(_x: number, _z: number) { return 0 }
  update(_dt: number, _ctx: Ctx) {}
}
