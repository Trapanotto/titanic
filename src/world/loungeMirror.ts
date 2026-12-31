/**
 * Overmantel mirror. The room is drawn from the reflected eye through the glass with an off-axis
 * frustum: every frame on High and Ultra, once per change of light on the lower tiers.
 */
import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import { hdr, likeCanvas } from '../core/pipeline.ts'
import type { P2 } from './furniture.ts'

export class Mirror {
  mesh: T.Mesh
  private rt: T.WebGLRenderTarget
  private cam = new T.PerspectiveCamera()
  private m = new T.Matrix4()
  private e = new T.Vector3()
  private key = ''; private at = -1e9
  private x: number; private y0: number; private y1: number; private z0: number; private z1: number
  /** Glass on the plane x (facing the bow) with an outline in (−z, y). */
  constructor(ctx: Ctx, x: number, outline: readonly P2[]) {
    const zs = outline.map(p => -p[0]), ys = outline.map(p => p[1])
    this.x = x; this.y0 = Math.min(...ys); this.y1 = Math.max(...ys); this.z0 = Math.min(...zs); this.z1 = Math.max(...zs)
    const w = [256, 384, 768, 1024][ctx.q.tier]
    this.rt = new T.WebGLRenderTarget(w, Math.round((w * (this.y1 - this.y0)) / (this.z1 - this.z0)), { ...(ctx.q.post ? hdr(ctx.renderer) : {}), samples: ctx.q.msaa, resolveDepthBuffer: false })
    // The lower tiers keep a finished picture, so the room is drawn with the shaders it already has.
    if (!ctx.q.post) likeCanvas(this.rt)
    const s = new T.Shape(outline.map(p => new T.Vector2(p[0], p[1]))), g = new T.ShapeGeometry(s, 1), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, (-p.getX(i) - this.z0) / (this.z1 - this.z0), (p.getY(i) - this.y0) / (this.y1 - this.y0))
    this.mesh = new T.Mesh(g, ctx.q.post ? new T.MeshBasicMaterial({ map: this.rt.texture, color: 0xeee8de }) : new T.ShaderMaterial({
      uniforms: { map: { value: this.rt.texture } }, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform sampler2D map; void main(){ gl_FragColor=vec4(texture2D(map,vUv).rgb*vec3(.933,.91,.871),1.); }',
    }))
    this.mesh.visible = false // until there is a picture
    this.mesh.rotation.y = Math.PI / 2
    this.mesh.position.x = x
    this.mesh.name = 'mirror'
    this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false
  }
  update(ctx: Ctx, power: number) {
    const live = ctx.q.tier >= 2 && ctx.q.mirror > 0, p = ctx.player
    if (ctx.world.current !== 'lounge') return
    if (live) {
      this.e.copy(ctx.camera.position).applyMatrix4(this.m.copy(ctx.world.ship.matrixWorld).invert())
      if (p.dir.x > 0.5 && !p.camera) return
    } else {
      const key = `${ctx.sky.time}${Math.round(power * 5)},${Math.round(ctx.renderer.toneMappingExposure * 8)}${ctx.world.zones.get('lounge')?.ready}`
      if (key === this.key || ctx.time - this.at < 1) return
      this.key = key; this.at = ctx.time
      this.e.set(this.x + 6, this.y0 + 0.35, 1.2)
    }
    const { e, cam } = this, n = e.x - this.x
    if (n < 0.1) return
    cam.projectionMatrix.makePerspective(this.z0 - e.z, this.z1 - e.z, this.y1 - e.y, this.y0 - e.y, n, n + 60)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    // Camera axes in ship space: right = +z, up = +y, backwards = −x.
    cam.matrixWorld.set(0, 0, -1, this.x - n, 0, 1, 0, e.y, 1, 0, 0, e.z, 0, 0, 0, 1).premultiply(ctx.world.ship.matrixWorld)
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
    const r = ctx.renderer, old = r.getRenderTarget(), need = r.shadowMap.needsUpdate
    // The other rooms and the deck stand behind walls.
    const hidden = [...ctx.world.zones.values()].filter(z => z.zone.id !== 'lounge' && z.group.visible)
    for (const z of hidden) z.group.visible = false
    this.mesh.visible = r.shadowMap.needsUpdate = false
    r.setRenderTarget(this.rt); r.clear(); r.render(ctx.scene, cam); r.setRenderTarget(old)
    this.mesh.visible = true; r.shadowMap.needsUpdate = need
    for (const z of hidden) z.group.visible = true
  }
}
