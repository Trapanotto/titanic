/** Props of the last night: rocket, ice, collapsible boat, soft clouds of steam and spray. */
import * as T from 'three'
import { Builder } from '../core/kit.ts'
import type { Ctx } from '../core/world.ts'
import { shared } from '../core/materials.ts'

/** Deterministic random numbers. */
export const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
/** Finish a builder at once into a group. */
export function made(ctx: Ctx, fn: (b: Builder) => void, outdoors = true) {
  const b = new Builder('night', ctx.q, ctx.mats, ctx.physics, outdoors), g = new T.Group()
  fn(b)
  for (const _ of b.flush(g)) void _
  return { g, parts: b.parts }
}

const POINTS = /* glsl */ `
uniform float t; uniform float px; uniform vec3 size; attribute vec4 d; varying vec3 vC; varying float vA;
`
function points(n: number, fill: (i: number, out: Float32Array) => void, vert: string, blend: T.Blending, uniforms: Record<string, T.IUniform>) {
  const d = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) fill(i, d)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('d', new T.BufferAttribute(d, 4))
  const m = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, px: { value: 600 }, size: { value: new T.Vector3(1, 1, 1) }, ...uniforms },
    vertexShader: POINTS + vert,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); gl_FragColor=vec4(vC,a*a*(3.-2.*a)*vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    transparent: true, depthWrite: false, blending: blend,
  })
  const p = new T.Points(g, m)
  p.frustumCulled = false; p.userData.own = true; p.renderOrder = 8
  p.onBeforeRender = (r, _s, cam) => { m.uniforms.px.value = (r.domElement.height * 0.5) / Math.tan((((cam as T.PerspectiveCamera).fov ?? 60) * Math.PI) / 360) }
  return p
}

/** Where the rocket bursts, relative to its socket (world axes). */
export const BURST = { x: 58, y: 122, z: -112 }
/** Distress rocket: climbs out to port, bursts into slowly falling white stars and lights the ship for a moment. */
export class Rocket {
  p: T.Points
  t = -1
  private burst = false
  private ctx: Ctx
  constructor(ctx: Ctx, into: T.Object3D) {
    this.ctx = ctx
    const R = rng(77), trail = [70, 110, 160, 220][ctx.q.tier], stars = [60, 90, 130, 170][ctx.q.tier]
    this.p = points(trail + stars + 1, (i, o) => {
      const k = i * 4
      if (i < trail) { o[k] = R() - 0.5; o[k + 1] = -R() * 0.5; o[k + 2] = R() - 0.5; o[k + 3] = i / trail; return }
      const a = R() * 6.283, y = R() * 2 - 1, s = Math.sqrt(1 - y * y), l = i === trail + stars ? 0 : 0.35 + 0.65 * Math.cbrt(R())
      o[k] = Math.cos(a) * s * l; o[k + 1] = y * l; o[k + 2] = Math.sin(a) * s * l; o[k + 3] = i === trail + stars ? 3 : 1 + R() * 0.9
    }, /* glsl */ `
      const float H=122., B=1.9; const vec3 L=vec3(58.,0.,-112.);
      void main(){ vec3 p; float s; vA=0.; vC=vec3(1.);
        if(d.w<1.){ float b=d.w*B, a=t-b, u=d.w; float h=H*(1.-pow(1.-u,1.7));
          p=L*u*(.55+.45*u)+vec3(0.,h,0.)+d.xyz*(.5+a*2.2); s=.5+a*.8; float on=step(0.,a);
          vA=on*exp(-a*1.5)*.9; vC=mix(vec3(1.6,.85,.35),vec3(.5,.46,.42),min(1.,a*1.6))*(1.+3.*exp(-a*14.)); }
        else { float a=t-B; p=L+vec3(0.,H,0.); float on=step(0.,a);
          if(d.w>2.5){ s=90.; vA=on*exp(-a*3.2)*.8; vC=vec3(1.1,1.2,1.5); }
          else { float life=3.4+2.6*fract(d.w*7.3); p+=d.xyz*46.*(1.-exp(-a*2.1)); p.y-=2.2*a*a*smoothstep(0.,2.,a); s=1.7;
            float tw=.7+.3*sin(t*(21.+30.*fract(d.w*13.7))+d.w*90.);
            vA=on*tw*smoothstep(life,life*.55,a); vC=vec3(2.4,2.5,2.8); } }
        vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(400.,max(1.8,s*px/-v.z)); vA*=smoothstep(3.,22.,-v.z); if(vA<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
      T.AdditiveBlending, {})
    this.p.visible = false
    into.add(this.p)
  }
  fire(at: T.Vector3) { this.p.position.copy(at); this.t = 0; this.burst = false; this.p.visible = true }
  update(dt: number) {
    if (this.t < 0) return
    this.t += dt;
    (this.p.material as T.ShaderMaterial).uniforms.t.value = this.t
    const sky = this.ctx.sky as unknown as { flash?: (c: number, seconds: number) => void }
    if (this.t >= 1.9 && !this.burst) { this.burst = true; if (!this.ctx.player.calm) sky.flash?.(0xe4ecff, 5.2) }
    const a = this.t - 1.9, launch = Math.exp(-this.t * 5) * 0.5
    const f = a > 0 ? 1.15 * Math.exp(-a * 4) + 0.34 * Math.max(0, 1 - a / 4.6) * (0.9 + 0.1 * Math.sin(this.t * 31)) : launch
    // The sky owns the flash after the burst where it can.
    if (!this.ctx.player.calm && (a < 0 || !sky.flash)) shared.uFlash.value.setRGB(f * (a > 0 ? 0.92 : 1.2), f * (a > 0 ? 0.97 : 0.7), f * (a > 0 ? 1.12 : 0.35))
    if (this.t > 9) { this.t = -1; this.p.visible = false; shared.uFlash.value.setRGB(0, 0, 0) }
  }
}

/** One soft burst of steam or spray at a place. */
export class Cloud {
  p: T.Points
  private t = -1
  private life: number
  constructor(ctx: Ctx, into: T.Object3D, o: { n?: number; spread: [number, number, number]; rise: number; size: number; life: number; fall?: number; alpha?: number; seed?: number }) {
    const R = rng(o.seed ?? 5), n = Math.round((o.n ?? 90) * [0.5, 0.7, 1, 1.4][ctx.q.tier])
    this.life = o.life
    this.p = points(n, (i, a) => { a[i * 4] = R() * 2 - 1; a[i * 4 + 1] = R(); a[i * 4 + 2] = R() * 2 - 1; a[i * 4 + 3] = R() }, /* glsl */ `
      uniform vec3 spread; uniform vec4 k;
      void main(){ float b=d.w*k.y*.35, a=max(0.,t-b), u=a/(k.y*.65);
        vec3 p=vec3(d.x*spread.x,0.,d.z*spread.z)*(.35+.65*(1.-exp(-a*1.2))); p.y=d.y*spread.y*(1.-exp(-a*.9))+k.x*a-k.z*a*a;
        vA=step(b,t)*smoothstep(0.,.12,u)*smoothstep(1.,.3,u)*k.w; vC=vec3(.045,.070,.130)*(.7+.6*d.w);
        vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(360.,size.x*(.6+u)*px/-v.z); if(vA<.003||p.y<-.5) gl_Position=vec4(2.,2.,2.,1.); }`,
      T.NormalBlending, { spread: { value: new T.Vector3(...o.spread) }, k: { value: new T.Vector4(o.rise, o.life, o.fall ?? 0, o.alpha ?? 0.16) } })
    ;(this.p.material as T.ShaderMaterial).uniforms.size.value.x = o.size
    this.p.visible = false
    into.add(this.p)
  }
  start(x: number, y: number, z: number) { this.p.position.set(x, y, z); this.t = 0; this.p.visible = true }
  update(dt: number) {
    if (this.t < 0) return
    this.t += dt;
    (this.p.material as T.ShaderMaterial).uniforms.t.value = this.t
    if (this.t > this.life) { this.t = -1; this.p.visible = false }
  }
}

/** Broken ice on the starboard side of the forward well deck; origin at the ship's origin. */
export function ice(ctx: Ctx, at: { x: number; y: number; z: number }, floor: (x: number, z: number) => number) {
  const R = rng(1912), n = [26, 44, 80, 120][ctx.q.tier]
  return made(ctx, b => {
    // A little of the deck lights reaches the ice.
    b.lamp(at.x - 1, at.y + 4, 8, 1.1, 0xffe2b8, 14)
    for (let i = 0; i < n; i++) {
      const big = i < n * 0.12, s = big ? 0.26 + R() * 0.28 : 0.06 + R() * R() * 0.3
      const x = at.x + (R() - 0.5) * 15, z = 3 + 9.5 * Math.sqrt(R())
      b.use('paint', [0xffffff, 0xeaf6fb, 0xf8fdff, 0xd8ecf5][i & 3])
      const poly: [number, number][] = [], c = 5 + Math.floor(R() * 3)
      for (let k = 0; k < c; k++) { const a = (k / c) * 6.283, r = s * (0.65 + R() * 0.5); poly.push([Math.cos(a) * r, Math.sin(a) * r * 0.8]) }
      b.at(x, floor(x, z) + s * 0.35, z, () => b.prism(poly, s * (0.6 + R() * 0.7), -s * 0.4), R() * 6.283, R() * 0.9, R() * 0.9)
    }
  }).g
}

/** Half width of a boat hull along u = -1 (stern) .. 1 (stem). */
const beam = (u: number) => 1.32 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.72)
export const BOAT_LEN = 8.4
/**
 * Engelhardt collapsible: shallow timber hull with raised canvas sides. Bow towards +x, origin at the waterline amidships.
 * `souls` adds seated silhouettes for distant views.
 */
export function lifeboat(ctx: Ctx, souls = 0, seed = 3, oars = true) {
  const L = BOAT_LEN / 2, R = rng(seed * 97 + 11), nx = ctx.q.tier > 1 ? 22 : 12, nj = ctx.q.tier > 1 ? 7 : 4
  const rim = (u: number) => 0.62 + 0.34 * u * u, keel = (u: number) => -0.42 + 0.62 * Math.pow(Math.abs(u), 5)
  return made(ctx, b => {
    const hull = (k: number, y0: number, lift: number, flip: boolean, s: number, from = 0, to = 1) => {
      const rows = Array.from({ length: nj }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => {
        const u = -1 + (2 * i) / nx, t = (from + (to - from) * (j / (nj - 1))) * Math.PI * 0.5
        return [u * L * k, keel(u) + y0 + (rim(u) + lift - keel(u) - y0) * (1 - Math.cos(t)), s * beam(u) * k * Math.pow(Math.sin(t), 0.8)] as const
      }))
      b.sheet(rows, flip)
    }
    for (const s of [1, -1]) {
      b.use('matte', 0xd9d3c2); hull(1, 0, 0, s < 0, s)
      b.use('matte', 0x7d6850); hull(0.965, 0.05, 0, s > 0, s)
      // Canvas bulwark and rubbing strake.
      const line = (k: number, h: number) => Array.from({ length: nx + 1 }, (_, i) => { const u = -1 + (2 * i) / nx; return [u * L * k, rim(u) + h, s * beam(u) * k] as const })
      b.use('matte', 0xb9ae93).sheet([line(1, 0), line(1.0, 0.34)], s < 0)
      b.use('matte', 0x9d9379).sheet([line(0.985, 0), line(0.985, 0.34)], s > 0)
      b.use('matte', 0x5a4531).tube(line(1.01, 0.0), 0.035, 5); b.tube(line(1.0, 0.35), 0.028, 5)
    }
    // Bottom boards, thwarts.
    b.use('matte', 0x6b5740)
    for (let i = -3; i <= 3; i++) b.box(-L * 0.72, L * 0.72, -0.2, -0.17, i * 0.2 - 0.085, i * 0.2 + 0.085, { cut: 1.4 })
    for (const u of [-0.62, -0.3, 0.02, 0.34, 0.64]) { const w = beam(u) * 0.95; b.use('matte', 0x8a6f50).box(u * L - 0.13, u * L + 0.13, 0.34, 0.39, -w, w, { cut: 0.7 }) }
    // Lantern in the bow.
    b.use('matte', 0x5a4531).rod([L * 0.8, 0.3, 0], [L * 0.8, 1.42, 0], 0.022)
    b.use('brass').cyl(L * 0.8, 1.42, 0, 0.07, 0.06, 0.05, 8).cyl(L * 0.8, 1.64, 0, 0.065, 0.015, 0.07, 8)
    b.use('lit', 0xffb765).cyl(L * 0.8, 1.47, 0, 0.05, 0.05, 0.17, 8, false)
    b.lamp(L * 0.8 - 0.15, 1.6, 0, 1.1, 0xffb066, 5)
    if (oars) for (const [k, u] of [-0.46, 0.18].entries()) for (const s of [1, -1]) b.part(`oar${k}${s}`, (u + (s > 0 ? 0 : 0.07)) * L, rim(u) + 0.36, s * beam(u), () => {
      b.use('matte', 0xa98a5e).rod([0, 0, -s * 0.95], [0, 0, s * 2.6], 0.028, 5)
      b.at(0, 0, s * 2.95, () => b.box(-0.07, 0.07, -0.015, 0.015, -0.42, 0.42))
    })
    for (let i = 0; i < souls; i++) {
      const u = -0.74 + (1.48 * Math.floor(i / 3)) / Math.max(1, Math.ceil(souls / 3) - 1), z = ((i % 3) - 1) * beam(u) * 0.56 + (R() - 0.5) * 0.12, h = 0.86 + R() * 0.16
      const wrap = [0x2a2d33, 0x3a3230, 0x26303a, 0x4b4238, 0xb9b3a4, 0x33272c][Math.floor(R() * 6)]
      b.at(u * L + (R() - 0.5) * 0.14, 0.42 + R() * 0.14, z, () => {
        b.use('matte', wrap).lathe([[0.25, 0], [0.24, h * 0.32], [0.215, h * 0.5], [0.09, h * 0.66], [0.06, h * 0.7]], 7, 0.8, 1.05)
        b.use('matte', 0xb98f74).ball(0.01, h * 0.8, 0, 0.095, 7, 1.15)
        b.use('matte', [0x1d1a19, 0x3b2a20, 0x20242b][i % 3]).ball(-0.015, h * 0.86, 0, 0.108, 7, 0.75)
      }, R() * 6.28, 0, (R() - 0.5) * 0.18)
    }
  })
}

/** The socket on the rail and the box of rockets. */
export function rocketStand(ctx: Ctx, x: number, y: number, z: number) {
  return made(ctx, b => b.at(x, y, z, () => {
    b.use('brass').cyl(0, 0, 0, 0.09, 0.06, 0.05, 10).cyl(0, 0.05, 0, 0.035, 0.035, 0.95, 8)
    b.use('matte', 0xb63a2c).cyl(0, 0.92, 0, 0.045, 0.045, 0.3, 8).cyl(0, 1.22, 0, 0.05, 0.004, 0.1, 8)
    b.use('matte', 0x9a7a50).rod([0.05, 0.35, 0], [0.05, 1.1, 0], 0.012)
    b.use('matte', 0x6d5334).box(-0.75, -0.25, 0, 0.3, -0.2, 0.2).box(-0.79, -0.75, 0, 0.62, -0.2, 0.2)
    for (let i = 0; i < 4; i++) b.use('matte', 0xb63a2c).cyl(-0.66 + i * 0.1, 0.22, 0.02, 0.035, 0.035, 0.16, 6)
  })).g
}

/** Lines that hold the last collapsible on the roof of the officers' house (the boat belongs to the deck). */
export function moorings(ctx: Ctx, roof: number, spots: readonly { x: number; y: number }[], wall: number) {
  return spots.map(p => made(ctx, b => {
    b.use('matte', 0x8a7350).tube([[p.x + 0.12, roof + 1.3, wall + 0.5], [p.x + 0.05, roof + 0.12, wall - 0.06], [p.x, p.y + 1.15, wall - 0.1]], 0.022, 5)
    for (let i = 0; i < 4; i++) b.tube(Array.from({ length: 9 }, (_, k) => [p.x + Math.cos(k * 0.785) * (0.12 + i * 0.012), p.y + 1.0 + Math.sin(k * 0.785) * 0.2, wall - 0.09 - i * 0.03] as const), 0.02, 4)
    b.lamp(p.x, p.y + 1.6, wall - 0.8, 0.8)
  }).g)
}
