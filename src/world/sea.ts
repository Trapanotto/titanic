import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import { BOW, STERN, halfBeam } from '../core/plan.ts'
import { shared } from '../core/materials.ts'
import { skyU, type TimeOfDay } from './sky.ts'
import { RIPPLE, SEA_F, SEA_V, WAVES } from './seagl.ts'

type V3 = readonly [number, number, number]
/** Waves: length (m), heading relative to the wind (rad), share of the amplitude. */
const SPEC: readonly V3[] = [[96, 0.15, 0.3], [61, -0.32, 0.24], [37, 0.5, 0.17], [23, -0.6, 0.12], [14.5, 0.25, 0.1], [8.7, -0.15, 0.07]]
const WIND = 2.5
interface State { amp: number; rough: number; variance: number; caps: number; deep: V3; sss: V3; glow: number }
const STATE: Record<TimeOfDay, State> = {
  day: { amp: 0.85, rough: 0.62, variance: 0.021, caps: 0.75, deep: [0.008, 0.045, 0.115], sss: [0.02, 0.13, 0.17], glow: 0.35 },
  dusk: { amp: 0.4, rough: 0.34, variance: 0.0075, caps: 0, deep: [0.02, 0.05, 0.09], sss: [0.08, 0.12, 0.12], glow: 1 },
  // 14 April 1912: "like a mill pond".
  night: { amp: 0.09, rough: 0.1, variance: 0.0011, caps: 0, deep: [0.018, 0.045, 0.08], sss: [0.03, 0.07, 0.09], glow: 1 },
}
const V_SHIP = 9.5

/** The ocean at world y = 0. */
export class Sea {
  mesh!: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  /** Ship speed through the water, 0..1 (wake, bow wave, drift of the surface). */
  speed = 1
  /** Extra factor on the wave height, e.g. for the story. */
  swell = 1
  private ctx!: Ctx
  private amp = 0
  private phase = new Float64Array(WAVES)
  private wave = SPEC.map(() => new T.Vector4())
  private off = [[0, 0], [0, 0], [0, 0], [0, 0]]
  private mirror: T.WebGLRenderTarget | null = null
  private mcam = new T.PerspectiveCamera()
  private hidden: T.Object3D[] = []

  init(ctx: Ctx) {
    this.ctx = ctx
    const { q, renderer } = ctx, segs = [56, 96, 160, 240][q.tier]
    const u = {
      ...skyU, uPower: shared.uPower, uTime: shared.uTime,
      uWave: { value: this.wave }, uPhase: { value: new Float32Array(WAVES) }, uEye: { value: new T.Vector2() }, uCell: { value: (2 * Math.PI) / segs },
      uRip: { value: this.ripples(renderer, q.tier) }, uHull: { value: this.outline() },
      uDeep: { value: new T.Vector3() }, uSss: { value: new T.Vector3() }, uOff0: { value: new T.Vector4() }, uOff1: { value: new T.Vector4() },
      uRough: { value: new T.Vector2() }, uCaps: { value: 0 }, uSpeed: { value: 1 }, uAmp: { value: 0 }, uGlow: { value: 1 }, uInv: { value: new T.Matrix4() },
      uMirror: { value: null as T.Texture | null }, uMirMat: { value: new T.Matrix4() }, uMirOn: { value: 0 },
    }
    const mat = new T.ShaderMaterial({ defines: { T: q.tier, TAPS: q.tier > 2 ? 9 : 6 }, uniforms: u, vertexShader: SEA_V, fragmentShader: SEA_F })
    this.mesh = new T.Mesh(this.disc(segs, [30, 52, 90, 130][q.tier]), mat)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5 // after the ship: hidden water costs nothing
    this.mesh.name = 'sea'
    ctx.scene.add(this.mesh)
    if (q.mirror) {
      this.mirror = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: q.tier > 2 ? 4 : 0, resolveDepthBuffer: false })
      u.uMirror.value = this.mirror.texture
      ctx.pipeline.before.push(() => this.reflect())
    }
  }

  /** Rings around the eye, growing with distance. */
  private disc(segs: number, rings: number) {
    const pos = new Float32Array((rings * segs + 1) * 3), idx: number[] = []
    for (let j = 0; j < rings; j++) {
      const r = 0.7 * Math.pow(5950 / 0.7, Math.pow(j / (rings - 1), 0.9))
      for (let i = 0; i < segs; i++) {
        const a = ((i + (j & 1) * 0.5) / segs) * Math.PI * 2, o = (1 + j * segs + i) * 3
        pos[o] = Math.cos(a) * r; pos[o + 2] = Math.sin(a) * r
        const n = (i + 1) % segs, p = 1 + j * segs
        if (!j) { idx.push(0, p + n, p + i); continue }
        const q = p - segs
        if (j & 1) idx.push(q + i, p + n, p + i, q + i, q + n, p + n)
        else idx.push(q + i, q + n, p + i, q + n, p + n, p + i)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx)
    return g
  }
  private ripples(r: T.WebGLRenderer, tier: number) {
    const size = [256, 512, 512, 1024][tier]
    const rt = new T.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min([2, 4, 8, 16][tier], r.capabilities.getMaxAnisotropy()) })
    const m = new T.ShaderMaterial({ vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: RIPPLE, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), m), keep = r.getRenderTarget()
    quad.frustumCulled = false
    r.setRenderTarget(rt); r.render(quad, new T.Camera()); r.setRenderTarget(keep)
    quad.geometry.dispose(); m.dispose()
    return rt.texture
  }
  /** Half beam at the waterline (r) and at the rail (g) along the ship, in 16 m units. */
  private outline() {
    const n = 256, d = new Uint8Array(n * 4)
    for (let i = 0; i < n; i++) {
      const x = -140 + ((i + 0.5) / n) * 280, on = x > STERN && x < BOW
      d[i * 4] = on ? (halfBeam(x, 0) / 16) * 255 : 0
      d[i * 4 + 1] = on ? (halfBeam(x, 12) / 16) * 255 : 0
      d[i * 4 + 3] = 255
    }
    const t = new T.DataTexture(d, n, 1)
    t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true
    return t
  }

  set visible(v: boolean) { this.mesh.visible = v }
  /** Wave height at a world position. */
  height(x: number, z: number) {
    let h = 0
    for (let i = 0; i < WAVES; i++) { const w = this.wave[i]; h += w.z * Math.sin(w.x * x + w.y * z + this.phase[i]) }
    return h
  }

  update(dt: number, ctx: Ctx) {
    const s = STATE[ctx.sky.time], u = this.mesh.material.uniforms, v = this.speed * V_SHIP
    this.amp = s.amp * this.swell
    for (let i = 0; i < WAVES; i++) {
      const [len, dir, share] = SPEC[i], k = (2 * Math.PI) / len, a = WIND + dir, w = this.wave[i]
      w.set(Math.cos(a) * k, Math.sin(a) * k, share * this.amp, 1 / len)
      // The ship stays at the origin; the water runs past it.
      this.phase[i] = (this.phase[i] + (w.x * v - Math.sqrt(9.81 * k)) * dt) % (2 * Math.PI)
      u.uPhase.value[i] = this.phase[i]
    }
    const rot = [[1, 0, 0, 1, 31], [0.8, -0.6, 0.6, 0.8, 9.7], [0.5, 0.86, -0.86, 0.5, 2.9], [1, 0, 0, 1, 610]], calm = ctx.sky.time === 'night' ? 0.45 : 1
    this.off.forEach((o, i) => {
      // Texture layers drift with the water and slowly against each other.
      const [a, b, c, d, size] = rot[i], drift = [1.3, 0.8, 0.45, 2][i] * calm, x = v * dt - Math.cos(WIND + i * 0.7) * drift * dt, z = -Math.sin(WIND + i * 0.7) * drift * dt
      const sc = i === 0 && ctx.q.tier === 0 ? 23 : size
      o[0] = (o[0] + (a * x + b * z) / sc) % 1; o[1] = (o[1] + (c * x + d * z) / sc) % 1
    })
    u.uOff0.value.set(this.off[0][0], this.off[0][1], this.off[1][0], this.off[1][1])
    u.uOff1.value.set(this.off[2][0], this.off[2][1], this.off[3][0], this.off[3][1])
    u.uDeep.value.set(...s.deep); u.uSss.value.set(...s.sss)
    u.uRough.value.set(s.rough, s.variance); u.uCaps.value = s.caps; u.uGlow.value = s.glow
    u.uSpeed.value = this.speed; u.uAmp.value = this.amp
    u.uEye.value.set(ctx.camera.position.x, ctx.camera.position.z)
    u.uInv.value.copy(ctx.world.ship.matrixWorld).invert()
  }

  // ---- planar mirror of ship and iceberg --------------------------------------
  private plane = new T.Plane()
  private v4 = new T.Vector4()
  private p3 = new T.Vector3()
  private look = new T.Vector3()
  private reflect() {
    const { renderer, scene, camera: cam, world, q, sky } = this.ctx, u = this.mesh.material.uniforms, m = this.mirror!
    u.uMirOn.value = 0
    if (!q.mirror || !this.mesh.visible || cam.position.y < 0.2) return
    // From the deck one never sees the own ship in the water; only the iceberg counts then.
    const local = this.p3.copy(cam.position).applyMatrix4(u.uInv.value as T.Matrix4)
    const off = local.x > BOW || local.x < STERN || Math.abs(local.z) > halfBeam(local.x, 12) + 2.5, tilted = Math.abs(world.pose.trim) + Math.abs(world.pose.heel) > 0.05
    const berg = scene.getObjectByName('berg'), withShip = off || tilted
    if (!withShip && !(berg?.visible && berg.position.distanceTo(cam.position) < 900)) return
    const size = renderer.getDrawingBufferSize(new T.Vector2()), h = Math.min(q.mirror, Math.round(size.y / 2)), w = Math.round((h * size.x) / size.y)
    if (m.width !== w || m.height !== h) m.setSize(w, h)
    const c = this.mcam, e = cam.position
    c.position.set(e.x, -e.y, e.z)
    this.look.set(0, 0, -1).applyQuaternion(cam.quaternion); this.look.y *= -1; this.look.add(c.position)
    c.up.set(0, 1, 0).applyQuaternion(cam.quaternion); c.up.y *= -1
    c.lookAt(this.look); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld()
    c.projectionMatrix.copy(cam.projectionMatrix)
    ;(u.uMirMat.value as T.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
    // Everything below the surface is cut by an oblique near plane (Lengyel).
    this.plane.setComponents(0, 1, 0, 0.05).applyMatrix4(c.matrixWorldInverse)
    const v = this.v4.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), pe = c.projectionMatrix.elements
    const qx = (Math.sign(v.x) + pe[8]) / pe[0], qy = (Math.sign(v.y) + pe[9]) / pe[5], qw = (1 + pe[10]) / pe[14]
    v.multiplyScalar(2 / (v.x * qx + v.y * qy - v.z + v.w * qw))
    pe[2] = v.x; pe[6] = v.y; pe[10] = v.z + 1; pe[14] = v.w
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    // Leave out sky (cheaper from the cube map), people and small things.
    this.hidden.length = 0
    const hide = (o: T.Object3D) => { if (o.visible) { o.visible = false; this.hidden.push(o) } }
    hide(this.mesh); sky.group.children.forEach(o => { if (!(o as T.Light).isLight) hide(o) }); hide(this.ctx.people.root)
    for (const z of world.zones.values()) if (z.zone.id !== 'deck') hide(z.group)
    if (!withShip) hide(world.ship)
    else world.ship.traverse(o => { const g = (o as T.Mesh).geometry; if (g?.boundingSphere && (g.boundingSphere.radius < 0.7 || /glass|wire|brass|plank|falls/.test(o.name))) hide(o) })
    const keep = renderer.getRenderTarget(), need = renderer.shadowMap.needsUpdate, col = renderer.getClearColor(new T.Color()), al = renderer.getClearAlpha()
    renderer.shadowMap.needsUpdate = false
    renderer.setClearColor(0, 0); renderer.setRenderTarget(m); renderer.clear(); renderer.render(scene, c)
    renderer.setRenderTarget(keep); renderer.setClearColor(col, al)
    renderer.shadowMap.needsUpdate = need
    for (const o of this.hidden) o.visible = true
    u.uMirOn.value = 1
  }
}
