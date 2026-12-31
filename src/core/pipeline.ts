import * as T from 'three'
import type { Quality } from './quality.ts'
import { AO, BLUR, COPY, DOWN, FINAL, FS_V, UP } from './pipelinefx.ts'

export interface Grade { lift: [number, number, number]; gain: [number, number, number]; look: [number, number, number, number]; bloom: number; rays: number }
const NEUTRAL: Grade = { lift: [0, 0, 0], gain: [1, 1, 1], look: [1, 0.1, 0.2, 0.012], bloom: 0.05, rays: 0 }
const LEVELS = 6
/** Linear light without alpha in 32 bits, where the GPU can draw into it. */
export const hdr = (r: T.WebGLRenderer) => r.extensions.has('EXT_color_buffer_float') ? { type: T.UnsignedInt101111Type, format: T.RGBFormat } : { type: T.HalfFloatType }

/** Materials treat this target like the canvas (tone mapping and sRGB inside the shader); no second encoding by the GPU. */
export function likeCanvas(t: T.WebGLRenderTarget) {
  t.texture.colorSpace = T.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'
  ;(t as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true
}

/**
 * Draws the frame.
 *  Compact: straight to the canvas.
 *  Balanced: tone mapped into an 8-bit multisampled target, then one copy with the grade.
 *  High, Ultra: linear half-float target, occlusion (Ultra), bloom, ACES, grade.
 * Only the inner targets follow the adaptive scale, so the canvas never flickers on a change.
 */
export class Pipeline {
  q: Quality
  /** Run before the main view, e.g. for the water mirror. */
  before: (() => void)[] = []
  /** Set by the sky for each time of day. */
  grade: Grade = NEUTRAL
  /** Sun for light shafts; null = none. */
  sun: T.Vector3 | null = null
  private r: T.WebGLRenderer
  private scale = 1
  private dirty = true
  private view: T.WebGLRenderTarget | null = null
  private down: T.WebGLRenderTarget[] = []
  private up: T.WebGLRenderTarget[] = []
  private ao: T.WebGLRenderTarget[] = []
  private quad = new T.Mesh(new T.BufferGeometry(), undefined as unknown as T.ShaderMaterial)
  private cam = new T.Camera()
  private m: Record<string, T.ShaderMaterial> = {}
  private bloomOn: boolean
  private casts: T.Light | null = null
  private blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  private frame = 0

  constructor(r: T.WebGLRenderer, q: Quality) {
    this.r = r; this.q = q; this.bloomOn = q.post
    r.info.autoReset = false
    this.blank.needsUpdate = true
    this.quad.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    this.quad.frustumCulled = false
    const shader = (fragmentShader: string, uniforms: Record<string, unknown>, defines = {}) => new T.ShaderMaterial({
      vertexShader: FS_V, fragmentShader, defines, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
      depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending,
    })
    const look = () => ({ lift: new T.Vector3(), gain: new T.Vector3(1, 1, 1), look: new T.Vector4(), seed: 0 }), px = () => new T.Vector2()
    if (q.post) {
      this.view = new T.WebGLRenderTarget(4, 4, { ...hdr(r), samples: q.msaa, resolveDepthBuffer: q.ao, ...(q.ao ? { depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) } : {}) })
      const inner = (o: T.RenderTargetOptions) => new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false })
      for (let i = 0; i < LEVELS; i++) { this.down.push(inner(hdr(r))); if (i < LEVELS - 1) this.up.push(inner(hdr(r))) }
      this.m.down = shader(DOWN, { tex: null, px: px(), first: 0 })
      this.m.up = shader(UP, { tex: null, px: px(), gain: 1 })
      this.m.up.blending = T.AdditiveBlending
      this.m.final = shader(FINAL, { tex: null, bloom: null, ao: this.blank, amount: 0, useAo: 0, ray: new T.Vector4(), px: px(), toneMappingExposure: 1, ...look() }, { RAYS: 1 })
      if (q.ao) {
        this.ao = [inner({ type: T.HalfFloatType }), inner({ type: T.HalfFloatType })]
        this.m.ao = shader(AO, { depth: null, px: px(), pr: new T.Vector4(), zz: new T.Vector2(), rad: 0.75 })
        this.m.blur = shader(BLUR, { tex: null, px: px() })
      }
    } else if (q.tier === 1) {
      this.view = new T.WebGLRenderTarget(4, 4, { samples: 4, resolveDepthBuffer: false })
      likeCanvas(this.view)
      this.m.copy = shader(COPY, { tex: null, ...look() })
    }
    // Compact has no final pass: its bit of contrast is part of the tone curve.
    if (!this.view) T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(/color = ACESOutputMat \* color;/, 'color = pow( saturate( ACESOutputMat * color ), vec3( 1.13 ) ) * 1.05;')
    this.resize(1); this.apply()
  }

  /** The new size takes effect with the next frame: resizing clears the canvas. */
  resize(scale: number) { this.scale = scale; this.dirty = true }
  private apply() {
    this.dirty = false
    const direct = !this.view, ratio = Math.min(devicePixelRatio || 1, this.q.dpr) * (direct ? this.scale : 1), old = this.r.getDrawingBufferSize(new T.Vector2())
    const w = Math.max(1, Math.floor(innerWidth * ratio)), h = Math.max(1, Math.floor(innerHeight * ratio))
    if (old.x !== w || old.y !== h || this.r.getPixelRatio() !== ratio) { this.r.setPixelRatio(ratio); this.r.setSize(innerWidth, innerHeight, false) }
    if (!this.view) return
    const s = (t: T.WebGLRenderTarget, k: number) => t.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)))
    s(this.view, this.scale)
    // Bloom keeps the size of the canvas so that its width does not change with the scale.
    this.down.forEach((t, i) => s(t, 0.5 ** (i + 1))); this.up.forEach((t, i) => s(t, 0.5 ** (i + 1)))
    this.ao.forEach(t => s(t, this.scale * 0.5))
    // Leave the view target bound: compileAsync then builds the variants used for drawing.
    this.r.setRenderTarget(this.view)
  }

  /** Drop the most expensive remaining effect. Returns false when nothing is left. */
  shed() {
    const q = this.q
    if (q.ao) { q.ao = this.view!.resolveDepthBuffer = false; return true }
    if (q.mirror) { q.mirror = 0; return true }
    if (this.bloomOn) { this.bloomOn = false; return true }
    if (this.casts?.castShadow) { this.casts.castShadow = false; q.shadow = 0; return true }
    return false
  }

  private pass(m: T.ShaderMaterial, to: T.WebGLRenderTarget | null) {
    this.quad.material = m
    this.r.setRenderTarget(to)
    this.r.render(this.quad, this.cam)
  }
  /** Upload everything below o by drawing it once; the next frame covers it. */
  warm(scene: T.Scene, cam: T.Camera, o: T.Object3D) {
    const r = this.r, need = r.shadowMap.needsUpdate, culled: T.Object3D[] = []
    if (this.dirty) this.apply()
    o.traverse(m => { if (m.frustumCulled) { m.frustumCulled = false; culled.push(m) } })
    r.shadowMap.needsUpdate = false
    r.setRenderTarget(this.view); r.render(scene, cam)
    r.shadowMap.needsUpdate = need
    for (const m of culled) m.frustumCulled = true
  }

  private p3 = new T.Vector3()
  render(scene: T.Scene, cam: T.PerspectiveCamera) {
    const r = this.r, need = r.shadowMap
    if (this.dirty) this.apply()
    r.info.reset(); this.frame++
    this.casts ??= (scene.getObjectByProperty('isDirectionalLight', true) as T.Light) ?? null
    const auto = r.autoClear
    for (const f of this.before) f()
    r.setRenderTarget(this.view)
    r.render(scene, cam)
    if (!this.view) return
    const pending = need.needsUpdate
    need.needsUpdate = false; r.autoClear = false
    const out = this.q.post ? this.m.final : this.m.copy, u = out.uniforms, g = this.grade, v = this.view
    u.tex.value = v.texture; u.lift.value.set(...g.lift); u.gain.value.set(...g.gain); u.look.value.set(...g.look); u.seed.value = (this.frame % 8) * 5.588
    if (this.q.post) {
      u.toneMappingExposure.value = r.toneMappingExposure
      u.useAo.value = 0
      if (this.q.ao && this.ao.length) {
        const a = this.m.ao.uniforms, b = this.m.blur.uniforms, [s, t] = this.ao, e = cam.projectionMatrix.elements
        a.depth.value = v.depthTexture; a.px.value.set(1 / s.width, 1 / s.height); a.pr.value.set(1 / e[0], 1 / e[5], 0, 0); a.zz.value.set(cam.near, cam.far)
        this.pass(this.m.ao, s)
        b.tex.value = s.texture; b.px.value.set(1 / s.width, 0); this.pass(this.m.blur, t)
        b.tex.value = t.texture; b.px.value.set(0, 1 / s.height); this.pass(this.m.blur, s)
        u.ao.value = s.texture; u.useAo.value = 1
      }
      u.amount.value = 0; u.ray.value.set(0, 0, 0, 0); u.bloom.value = this.blank
      if (this.bloomOn) {
        const d = this.m.down.uniforms, p = this.m.up.uniforms
        let src = v
        this.down.forEach((t, i) => { d.tex.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.pass(this.m.down, t); src = t })
        // Back up: every level adds a softer, wider halo.
        for (let i = LEVELS - 2; i >= 0; i--) {
          p.tex.value = this.down[i].texture; p.px.value.set(0, 0); p.gain.value = 0.42; this.m.up.blending = T.NoBlending; this.pass(this.m.up, this.up[i])
          p.tex.value = src.texture; p.px.value.set(1 / src.width, 1 / src.height); p.gain.value = 0.58; this.m.up.blending = T.AdditiveBlending; this.pass(this.m.up, this.up[i])
          src = this.up[i]
        }
        u.bloom.value = src.texture; u.amount.value = g.bloom
        if (this.sun && g.rays) {
          const s = this.p3.copy(this.sun).multiplyScalar(1000).add(cam.position).project(cam), front = this.sun.dot(cam.getWorldDirection(new T.Vector3())) > 0
          const edge = Math.max(Math.abs(s.x), Math.abs(s.y)), k = front ? Math.max(0, 1 - Math.max(0, edge - 0.9) * 1.6) : 0
          u.ray.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5, g.rays * k, 1.1)
        }
      }
    }
    this.pass(out, null)
    r.autoClear = auto; need.needsUpdate = pending
    r.setRenderTarget(this.view)
  }
}
