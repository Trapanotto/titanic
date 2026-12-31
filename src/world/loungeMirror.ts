/**
 * Overmantel mirror. The room is drawn from the reflected eye through the glass with an off-axis
 * frustum: every frame on High and Ultra, once per change of light on the lower tiers.
 */
import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import type { P2 } from './furniture.ts'

export class Mirror {
  mesh: T.Mesh
  private rt: T.WebGLRenderTarget
  private cam = new T.PerspectiveCamera()
  private m = new T.Matrix4()
  private e = new T.Vector3()
  private key = ''
  private x: number; private y0: number; private y1: number; private z0: number; private z1: number
  /** Glass on the plane x (facing the bow) with an outline in (−z, y). */
  constructor(ctx: Ctx, x: number, outline: readonly P2[]) {
    const zs = outline.map(p => -p[0]), ys = outline.map(p => p[1])
    this.x = x; this.y0 = Math.min(...ys); this.y1 = Math.max(...ys); this.z0 = Math.min(...zs); this.z1 = Math.max(...zs)
    const w = [256, 384, 768, 1024][ctx.q.tier]
    this.rt = new T.WebGLRenderTarget(w, Math.round((w * (this.y1 - this.y0)) / (this.z1 - this.z0)), { type: ctx.q.pbr ? T.HalfFloatType : T.UnsignedByteType, samples: ctx.q.msaa })
    const s = new T.Shape(outline.map(p => new T.Vector2(p[0], p[1]))), g = new T.ShapeGeometry(s, 1), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, (-p.getX(i) - this.z0) / (this.z1 - this.z0), (p.getY(i) - this.y0) / (this.y1 - this.y0))
    this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.rt.texture, color: 0xeee8de }))
    this.mesh.rotation.y = Math.PI / 2
    this.mesh.position.x = x
    this.mesh.name = 'mirror'
    this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false
  }
  update(ctx: Ctx, power: number) {
    const live = ctx.q.tier >= 2, p = ctx.player
    if (ctx.world.current !== 'lounge') return
    if (live) {
      this.e.copy(ctx.camera.position).applyMatrix4(this.m.copy(ctx.world.ship.matrixWorld).invert())
      if (p.dir.x > 0.5 && !p.camera) return
    } else {
      const key = `${ctx.sky.time}${Math.round(power * 5)}${ctx.world.zones.get('lounge')?.ready}`
      if (key === this.key) return
      this.key = key
      this.e.set(this.x + 6, this.y0 + 0.35, 1.2)
    }
    const { e, cam } = this, n = e.x - this.x
    if (n < 0.1) return
    cam.projectionMatrix.makePerspective(this.z0 - e.z, this.z1 - e.z, this.y1 - e.y, this.y0 - e.y, n, n + 60)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    // Camera axes in ship space: right = +z, up = +y, backwards = −x.
    cam.matrixWorld.set(0, 0, -1, this.x - n, 0, 1, 0, e.y, 1, 0, 0, e.z, 0, 0, 0, 1).premultiply(ctx.world.ship.matrixWorld)
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
    const r = ctx.renderer, old = r.getRenderTarget()
    this.mesh.visible = false
    r.setRenderTarget(this.rt); r.clear(); r.render(ctx.scene, cam); r.setRenderTarget(old)
    this.mesh.visible = true
  }
}
