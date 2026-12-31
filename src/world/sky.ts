import * as T from 'three'
import type { Ctx, ZoneId } from '../core/world.ts'
import { shared } from '../core/materials.ts'
import { SkyBake, type Palette } from './skybake.ts'
import type { Grade } from '../core/pipeline.ts'

export type TimeOfDay = 'day' | 'dusk' | 'night'
type V3 = readonly [number, number, number]

/** Uniforms describing the current light; used by dome, sea and iceberg. */
export const skyU = {
  uSky: { value: null as T.CubeTexture | null },
  uSun: { value: new T.Vector3(0, 1, 0) },
  /** Radiance of the direct light on a white surface facing it. */
  uSunCol: { value: new T.Vector3() },
  /** Average light of the sky on a white upward surface. */
  uAmb: { value: new T.Vector3() },
  uDisk: { value: 1 },
  uFlash: shared.uFlash,
}

interface Light {
  /** Azimuth (deg, 0 = bow, 90 = starboard) and elevation of the main light. */
  az: number; el: number
  sun: number; sunI: number
  sky: number; ground: number; hemi: number; env: number
  /** Light below the horizon for reflections: the water. */
  low: V3
  fog: V3; fogD: number
  exposure: number; power: number; disk: number
  p: Palette; g: Grade
}
const LIGHT: Record<TimeOfDay, Light> = {
  day: {
    az: 52, el: 41, sun: 0xffedd2, sunI: 4.5, sky: 0xbcd6ff, ground: 0x7d7a70, hemi: 1.35, env: 0.8,
    low: [0.05, 0.11, 0.17], fog: [0.62, 0.74, 0.86], fogD: 0.0005, exposure: 0.92, power: 0.35, disk: 1,
    p: {
      h0: [0.56, 0.72, 0.88], h1: [0.86, 0.87, 0.84], m0: [0.2, 0.42, 0.78], m1: [0.33, 0.52, 0.8], z: [0.045, 0.15, 0.46], halo: [1.0, 0.85, 0.62],
      k: [8, 1.9, 2.5], clouds: 1, cloudSun: [1.5, 1.42, 1.3], cloudAmb: [0.42, 0.5, 0.62], night: 0,
    },
    g: { lift: [0.004, 0.008, 0.016], gain: [1.01, 1, 0.985], look: [1.06, 0.12, 0.16, 0.012], bloom: 0.03, rays: 0.03 },
  },
  dusk: {
    az: -116, el: 4.6, sun: 0xff9048, sunI: 3.8, sky: 0xa79fd6, ground: 0x5a4650, hemi: 1.15, env: 1.15,
    low: [0.06, 0.05, 0.1], fog: [0.46, 0.27, 0.32], fogD: 0.0006, exposure: 1.0, power: 1, disk: 1,
    p: {
      h0: [0.42, 0.27, 0.36], h1: [1.75, 0.66, 0.17], m0: [0.13, 0.19, 0.38], m1: [0.6, 0.36, 0.3], z: [0.02, 0.075, 0.22], halo: [2.2, 0.85, 0.22],
      k: [7, 2.4, 2.6], clouds: 2, cloudSun: [2.3, 0.95, 0.42], cloudAmb: [0.13, 0.115, 0.21], night: 0,
    },
    g: { lift: [0.004, 0.005, 0.02], gain: [1.02, 1, 0.97], look: [1.04, 0.16, 0.24, 0.018], bloom: 0.05, rays: 0.12 },
  },
  night: {
    az: -48, el: 52, sun: 0x9fb8ff, sunI: 0.55, sky: 0x6f8bd0, ground: 0x303a56, hemi: 0.62, env: 2,
    low: [0.008, 0.013, 0.026], fog: [0.03, 0.045, 0.085], fogD: 0.0006, exposure: 1.08, power: 1, disk: 0,
    p: {
      h0: [0.036, 0.052, 0.094], h1: [0.044, 0.062, 0.1], m0: [0.018, 0.031, 0.075], m1: [0.018, 0.031, 0.075], z: [0.0065, 0.012, 0.038], halo: [0, 0, 0],
      k: [7, 2, 1], clouds: 0, cloudSun: [0, 0, 0], cloudAmb: [0, 0, 0], night: 1,
    },
    g: { lift: [0.006, 0.012, 0.03], gain: [0.99, 1, 1.02], look: [1.04, 0.08, 0.26, 0.02], bloom: 0.15, rays: 0 },
  },
}

/** Rooms look the same at any time of day. */
const INDOOR: Grade = { lift: [0.003, 0.002, 0.004], gain: [1, 1, 0.99], look: [1.03, 0.12, 0.22, 0.014], bloom: 0.05, rays: 0 }

const DOME_V = /* glsl */ `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`
const DOME_F = /* glsl */ `varying vec3 vD; uniform samplerCube uSky; uniform vec3 uSun,uSunCol,uLow,uFlash; uniform float uDisk,uEnv,uSoft;
void main(){ vec3 d=normalize(vD), u=normalize(vec3(d.x,max(d.y,.004),d.z));
  vec4 s=textureLod(uSky,u,uSoft); vec3 c=s.rgb;
  if(uEnv<.5){
    float g=dot(d,uSun);
    // Disk slightly larger than life, soft limb; low suns are flattened by the air.
    c+=uDisk*s.a*uSunCol*(smoothstep(.99990,.99996,g)*22.+.8*exp((g-1.)*5200.))*step(-.0005,d.y);
    c+=uFlash*.05*(1.-u.y);
  } else c=mix(c,uLow,smoothstep(.02,-.12,d.y));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
}`
const STAR_V = /* glsl */ `attribute vec4 star; varying vec4 vC; uniform float uPx,uTime,uFlip; uniform samplerCube uSky;
void main(){ vec3 d=position; float m=star.w;
  float tw=1.+.35*sin(uTime*(3.+fract(m*91.)*5.)+m*400.)*(1.-smoothstep(.0,.5,d.y));
  float fade=smoothstep(.0,.16,d.y); vec4 p;
  if(uFlip<.5) p=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww*vec4(1.,1.,.99999,1.);
  else { // Mirror image lies on the calm water, so the ship can hide it.
    float h=max(cameraPosition.y,.5); vec3 w=vec3(cameraPosition.x+d.x*h/d.y,.02,cameraPosition.z+d.z*h/d.y);
    w.xz+=normalize(d.xz)*h*.03*sin(uTime*1.3+m*300.); p=projectionMatrix*viewMatrix*vec4(w,1.); p.z-=.00002*p.w;
    fade*=.42*pow(1.-d.y,2.)*smoothstep(3500.,900.,h/d.y);
    vec3 a=(vec3(-133.,-1.,-13.5)-w)/d,b=(vec3(132.,21.,13.5)-w)/d,lo=min(a,b),hi=max(a,b); if(max(max(lo.x,lo.y),max(lo.z,0.))<min(hi.x,min(hi.y,hi.z))) fade=0.; }
  gl_Position=p; float s=max(m*uPx,1.15); gl_PointSize=s*(uFlip>.5?1.5:1.)+.6;
  vC=vec4(star.rgb*tw*fade*min(1.,m*uPx/1.15)*min(1.6,.35+m*.75),1.); }`
const STAR_F = /* glsl */ `varying vec4 vC; uniform float uFlip; void main(){ vec2 q=(gl_PointCoord-.5)*2.; if(uFlip>.5) q.x*=2.; float r=dot(q,q); gl_FragColor=vec4(vC.rgb*exp(-r*3.2)*step(r,1.)*1.7,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
/** Warm room for reflections in brass and varnish: bright ceiling with lamps, dim floor. */
const ROOM_F = /* glsl */ `varying vec3 vD; void main(){ vec3 d=normalize(vD);
  vec3 c=mix(vec3(.16,.09,.045),vec3(.34,.24,.15),smoothstep(-.5,.15,d.y)); c=mix(c,vec3(.62,.50,.35),smoothstep(.35,.75,d.y));
  float a=atan(d.z,d.x); c*=.72+.28*sin(a*6.)*(1.-abs(d.y));
  vec2 g=vec2(fract(a*1.2732)-.5,(d.y-.42)*3.); c+=vec3(9.,5.6,2.7)*exp(-dot(g,g)*70.);
  if(d.y>.1){ vec2 p=d.xz/d.y; p=fract(p*.8)-.5; c+=vec3(10.,6.6,3.4)*exp(-dot(p,p)*90.)*smoothstep(.3,.6,d.y); }
  gl_FragColor=vec4(c,1.); }`

/** Sky dome, sun or starlight, fog, exposure and the reflection environment. */
export class Sky {
  group = new T.Group()
  sun = new T.DirectionalLight(0xffffff, 3)
  hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7f70, 1)
  time: TimeOfDay = 'dusk'
  /** Half extent of the shadow map around the player (m). */
  private near = 45
  private ctx!: Ctx
  private bake!: SkyBake
  private dome!: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private stars!: T.Group
  private envScene = new T.Scene()
  private pmrem: T.PMREMGenerator | null = null
  private outdoor: T.WebGLCubeRenderTarget | null = null
  private indoor: T.WebGLCubeRenderTarget | null = null
  private rooms = new Map<ZoneId, T.WebGLCubeRenderTarget>()
  private inRoom = 0
  private dirty = true
  private exposure = 1
  private fog = new T.FogExp2(0x8fb2cc, 0.0005)
  private boom: { c: T.Color; t: number; d: number } | null = null
  private last = { x: 1e9, y: 0, z: 0, k: '' }

  init(ctx: Ctx) {
    this.ctx = ctx
    const { q, renderer } = ctx, low = { value: new T.Vector3() }
    this.bake = new SkyBake(renderer, q)
    skyU.uSky.value = this.bake.target.texture as T.CubeTexture
    const geo = new T.SphereGeometry(1, 32, 24)
    const mk = (env: number) => new T.ShaderMaterial({
      uniforms: { ...skyU, uLow: low, uEnv: { value: env }, uSoft: { value: q.tier ? 0 : 0.7 } }, vertexShader: DOME_V, fragmentShader: DOME_F,
      side: T.BackSide, depthWrite: false, toneMapped: env < 0.5,
    })
    this.dome = new T.Mesh(geo, mk(0))
    const envDome = new T.Mesh(geo, mk(1))
    envDome.frustumCulled = this.dome.frustumCulled = false
    // Drawn after everything opaque: only visible pixels cost anything.
    this.dome.renderOrder = 10
    this.envScene.add(envDome)
    this.stars = this.makeStars()
    this.group.add(this.dome, this.stars, this.sun, this.sun.target, this.hemi)
    ctx.scene.add(this.group)
    ctx.scene.fog = this.fog
    ctx.scene.background = null
    if (q.pbr) this.pmrem = new T.PMREMGenerator(renderer)
    if (q.shadow) {
      const s = this.sun.shadow
      this.sun.castShadow = true
      s.mapSize.set(q.shadow, q.shadow)
      this.near = q.tier > 1 ? 45 : 32
    }
    this.set('dusk')
  }

  private makeStars() {
    const n = [2400, 3600, 6500, 10000][this.ctx.q.tier], pos = new Float32Array(n * 3), col = new Float32Array(n * 4)
    let s = 19120414
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), v = new T.Vector3(), pole = new T.Vector3(0.42, 0.62, 0.66).normalize()
    for (let i = 0; i < n; i++) {
      const y = r() * 0.99 + 0.01, a = r() * 6.2832, l = Math.sqrt(1 - y * y), band = i % 5 < 2
      v.set(Math.cos(a) * l, y, Math.sin(a) * l)
      if (band) v.addScaledVector(pole, -v.dot(pole) + (r() + r() - 1) * 0.3).normalize()
      if (v.y < 0) v.negate()
      v.toArray(pos, i * 3)
      // Few bright stars, many faint ones.
      const m = band ? 0.2 + 0.4 * r() : 0.42 + 2.4 * Math.pow(r(), 11) + 0.45 * r(), t = r()
      col.set(t < 0.22 ? [1, 0.78, 0.56, m] : t < 0.6 ? [1, 0.96, 0.9, m] : [0.72, 0.84, 1, m], i * 4)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('star', new T.BufferAttribute(col, 4))
    const group = new T.Group(), px = { value: 1 }
    for (const flip of this.ctx.q.tier ? [0, 1] : [0]) {
      const m = new T.ShaderMaterial({ uniforms: { uSky: skyU.uSky, uTime: shared.uTime, uPx: px, uFlip: { value: flip } }, vertexShader: STAR_V, fragmentShader: STAR_F, blending: T.AdditiveBlending, transparent: true, depthWrite: false })
      const p = new T.Points(g, m)
      p.frustumCulled = false; p.renderOrder = 11
      p.onBeforeRender = rr => { px.value = Math.max(0.8, rr.getCurrentViewport(new T.Vector4()).w / 720) }
      group.add(p)
    }
    return group
  }

  set visible(v: boolean) { this.dome.visible = v; this.stars.visible = v && this.time === 'night' }
  set(t: TimeOfDay) {
    this.time = t
    const l = LIGHT[t], a = (l.az * Math.PI) / 180, e = (l.el * Math.PI) / 180
    skyU.uSun.value.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e))
    this.sun.position.copy(skyU.uSun.value).multiplyScalar(130); this.sun.target.position.set(0, 0, 0)
    this.sun.color.set(l.sun); this.sun.intensity = l.sunI
    this.hemi.color.set(l.sky); this.hemi.groundColor.set(l.ground)
    const c = this.sun.color, h = this.hemi.color
    skyU.uSunCol.value.set(c.r, c.g, c.b).multiplyScalar(l.sunI / Math.PI)
    skyU.uAmb.value.set(h.r, h.g, h.b).multiplyScalar(l.hemi / Math.PI)
    skyU.uDisk.value = l.disk
    this.dome.material.uniforms.uLow.value.set(...l.low)
    this.fog.color.setRGB(...l.fog); this.fog.density = l.fogD
    shared.uPower.value = l.power
    this.stars.visible = t === 'night'
    this.ctx.pipeline.sun = l.disk ? skyU.uSun.value : null
    this.last.x = 1e9
    // Photographed reflections belong to the light they were taken in.
    for (const r of this.rooms.values()) r.dispose()
    this.rooms.clear(); this.inRoom = 0
    this.dirty = true
  }
  /** Light of a rocket or explosion: rises at once, dies down over `seconds`. */
  flash(color: T.ColorRepresentation, seconds: number) { this.boom = { c: new T.Color(color), t: 0, d: seconds } }

  private repaint() {
    const l = LIGHT[this.time], { renderer, scene } = this.ctx
    this.dirty = false
    this.bake.paint(renderer, l.p, skyU.uSun.value)
    if (!this.pmrem) return
    const need = renderer.shadowMap.needsUpdate, keep = renderer.getRenderTarget(), size = this.envSize
    renderer.shadowMap.needsUpdate = false
    this.outdoor?.dispose()
    this.outdoor = this.pmrem.fromScene(this.envScene, 0, 0.1, 10, { size }) as unknown as T.WebGLCubeRenderTarget
    if (!this.indoor) {
      const s = new T.Scene(), m = new T.Mesh(this.dome.geometry, new T.ShaderMaterial({ vertexShader: DOME_V, fragmentShader: ROOM_F, side: T.BackSide, depthWrite: false, toneMapped: false }))
      m.frustumCulled = false; s.add(m)
      this.indoor = this.pmrem.fromScene(s, 0, 0.1, 10, { size }) as unknown as T.WebGLCubeRenderTarget
      m.material.dispose()
    }
    renderer.setRenderTarget(keep)
    renderer.shadowMap.needsUpdate = need
    if (!this.inside) scene.environment = this.outdoor.texture
  }
  private get envSize() { return this.ctx.q.tier > 1 ? 256 : 128 }
  private get inside() { const w = this.ctx.world; return !w.only && w.current !== 'deck' && w.current !== 'bridge' }

  /** Reflections of the room itself, photographed once from its middle on fast devices. */
  private room(dt: number) {
    const { scene, world, renderer, q, player } = this.ctx
    if (!this.inside) { this.inRoom = 0; if (this.outdoor) scene.environment = this.outdoor.texture; return }
    const id = world.current, have = this.rooms.get(id)
    scene.environment = (have ?? this.indoor)!.texture
    if (have || q.tier < 2 || !world.zones.get(id)?.ready) return
    const b = world.zones.get(id)!.zone.bounds[0]
    if (!b) return
    this.inRoom += dt
    const edge = Math.min(player.pos.x - b[0], b[1] - player.pos.x, player.pos.z - b[4], b[5] - player.pos.z)
    if (this.inRoom < 0.25 || (edge < 1.6 && this.inRoom < 6)) return
    const p = world.toWorld(new T.Vector3(player.pos.x, player.pos.y + 1.7, player.pos.z))
    const need = renderer.shadowMap.needsUpdate, keep = renderer.getRenderTarget()
    renderer.shadowMap.needsUpdate = false
    this.rooms.set(id, this.pmrem!.fromScene(scene, 0, 0.1, 80, { size: this.envSize, position: p }) as unknown as T.WebGLCubeRenderTarget)
    renderer.setRenderTarget(keep)
    renderer.shadowMap.needsUpdate = need
    scene.environment = this.rooms.get(id)!.texture
  }

  private tmp = new T.Vector3()
  private ax = new T.Vector3()
  private ay = new T.Vector3()
  /** One shadow map around the player, or around the whole ship in cinematic views. */
  private shadows() {
    const { world, player, renderer } = this.ctx
    if (!this.sun.castShadow || (!world.only && world.zones.get(world.current)?.zone.enclosed)) return
    const whole = !!world.only || !!player.camera, p = this.tmp
    let k = whole ? 'w' : 'p'
    for (const z of world.zones.values()) k += z.ready && z.group.visible ? 1 : 0
    const { trim, heel, sink } = world.pose
    k += `${Math.round(trim * 250)},${Math.round(heel * 250)},${Math.round(sink * 2)}`
    if (whole) world.toWorld(p.set(0, 12, 0)); else world.toWorld(p.copy(player.pos))
    const l = this.last, moved = Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z)
    if (k === l.k && moved < (whole ? 4 : this.ctx.q.tier > 1 ? 1.5 : 4)) return
    this.last = { x: p.x, y: p.y, z: p.z, k }
    const s = this.sun.shadow, half = whole ? 152 : this.near, d = whole ? 260 : 130, S = skyU.uSun.value
    const texel = (2 * half) / s.mapSize.x
    // Snap to whole texels so that edges do not crawl while walking.
    this.ax.set(0, 1, 0).cross(S).normalize(); this.ay.crossVectors(S, this.ax)
    const u = p.dot(this.ax), v = p.dot(this.ay)
    p.addScaledVector(this.ax, Math.round(u / texel) * texel - u).addScaledVector(this.ay, Math.round(v / texel) * texel - v)
    this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(S, d)
    this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld()
    const c = s.camera
    c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = d * 2
    c.updateProjectionMatrix()
    s.normalBias = texel * 0.9; s.bias = -0.00012; s.radius = whole ? 1 : 1.6
    renderer.shadowMap.needsUpdate = true
  }

  update(dt: number, ctx: Ctx) {
    const l = LIGHT[this.time]
    if (this.dirty) { this.repaint(); this.exposure = this.inside ? 1 : l.exposure }
    if (this.pmrem) this.room(dt)
    // Eyes adapt between deck and rooms.
    this.exposure += ((this.inside ? (ctx.world.current === 'boiler' ? 1.45 : 1) : l.exposure) - this.exposure) * Math.min(1, dt * 2.5)
    // Rooms keep their lamps lit by day. At night the story owns the ship's power.
    if (this.time !== 'night') {
      const p = !this.inside ? l.power : ctx.world.zones.get(ctx.world.current)?.zone.enclosed ? 1 : Math.max(l.power, 0.6)
      shared.uPower.value += (p - shared.uPower.value) * Math.min(1, dt * 4)
    }
    ctx.renderer.toneMappingExposure = this.exposure
    ctx.pipeline.grade = this.inside ? INDOOR : l.g
    ctx.scene.environmentIntensity = this.inside ? 0.8 : l.env
    let f = 0
    if (this.boom) {
      const b = this.boom
      b.t += dt
      const x = b.t / b.d
      f = x >= 1 ? 0 : Math.min(1, b.t * 14) * (1 - x) * (1 - x) * (0.86 + 0.14 * Math.sin(b.t * 31))
      shared.uFlash.value.copy(b.c).multiplyScalar(f * 0.55)
      if (x >= 1) this.boom = null
    }
    this.hemi.intensity = l.hemi * (ctx.q.pbr ? 0.32 : 1) + f * 0.8
    this.shadows()
  }
}
