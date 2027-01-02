/** People aboard: behaviour, animation and light. Figures are built by people-body.ts, loaded after the first picture. */
import * as T from 'three'
import type { Ctx, ZoneId } from '../core/world.ts'
import { shared } from '../core/materials.ts'
import { DECK, PROM, ROOM } from '../core/plan.ts'
import type { Look } from './people-body.ts'
import { BONES, LIGHT, SIZE, pose as evaluate, solve, stride, type Motion } from './people-pose.ts'

export type Kind = 'captain' | 'officer' | 'sailor' | 'steward' | 'operator' | 'stoker' | 'gentleman' | 'lady' | 'girl' | 'musician'
/** sit: x/z is the middle of the seat, y the floor, facing yaw. work: stokers shovel, the operator, passengers sit at a desk, officers stand at a console, musicians play the piano. A musician created with 'sit' plays the cello. */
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
  /** Default: evening dress inside the first-class rooms, coats and hats elsewhere. */
  dress?: 'day' | 'evening'
  /** Wears a white cork lifebelt. */
  vest?: boolean
  /** Seat height above y for sit, row and desk work (default 0.46, row 0.42). */
  seat?: number
}
export interface Person {
  pos: T.Vector3; yaw: number; pose: Pose; visible: boolean
  /** Walk to a point (along straight legs); resolves on arrival. */
  goTo(points: readonly (readonly [number, number])[], speed?: number): Promise<void>
  /** Follow the player at a short distance until stop(). */
  follow(on: boolean): void
  /** Turn towards the player while they are near. */
  attentive: boolean
  /** Holds a racquet; -1 waits, 0 … 1 is a stroke. */
  swing(v: number): void
  remove(): void
}

/** Bone matrices are written by hand; three only uploads them. */
class Bones extends T.Skeleton {
  constructor() {
    super([])
    this.boneMatrices = new Float32Array(BONES * 16)
    this.boneTexture = new T.DataTexture(this.boneMatrices, 8, BONES / 2, T.RGBAFormat, T.FloatType)
  }
  update() {}
}

const wrap = (a: number) => a - Math.round(a / 6.283185) * 6.283185
const FAR = 60
const LUX = new Float32Array(12)

class Body implements Person {
  pos: T.Vector3; yaw: number; pose: Pose; visible = true; attentive = false
  opts: PersonOpts
  look: Look | null = null
  mesh: T.SkinnedMesh | null = null
  near: T.BufferGeometry | null = null
  far: T.BufferGeometry | null = null
  bones = new Bones()
  zone: ZoneId = 'deck'
  /** The annex this figure belongs to, '' for the connected ship. */
  home = ''
  m: Motion
  /** Pose vectors: shown, target and the one we blend from. */
  cur = new Float32Array(SIZE); from = new Float32Array(SIZE); mixT = 1
  shown: Pose; still: Pose
  legs: (readonly [number, number])[] = []
  done: (() => void) | null = null
  pace = 1.2
  trail: T.Vector3[] | null = null
  base: number
  private stepDir = 1; private at = 0; private wait = 0
  private lightAge = 9; private lit = new T.Vector3(1e9, 0, 0)
  head = 0; nod = 0; blinkAt: number
  dist = 0; skip = 0; gone = false
  private boss: People
  constructor(boss: People, o: PersonOpts) {
    this.boss = boss; this.opts = o
    this.pos = new T.Vector3(o.x, o.y, o.z); this.yaw = this.base = o.yaw ?? 0
    this.pose = this.still = this.shown = o.path ? 'stand' : o.pose ?? 'stand'
    const s = o.seed ?? Math.abs(Math.round(o.x * 31 + o.z * 57)), h = Math.abs(Math.sin(s * 12.9898 + 4.1) * 43758.5453) % 1
    this.m = { t: h * 50, phase: h, seed: h, kind: o.kind, speed: 0, rig: null as never, seat: o.seat ?? 0 }
    this.blinkAt = h * 5
    this.pace = o.speed ?? (o.kind === 'lady' ? 0.95 : 1.05)
  }
  goTo(points: readonly (readonly [number, number])[], speed = 1.3) {
    this.done?.(); this.trail = null; this.opts.path = undefined
    this.legs = points.slice(); this.pace = speed
    return new Promise<void>(r => { this.done = () => { this.done = null; r() } })
  }
  follow(on: boolean) {
    this.legs = []; this.done?.(); this.opts.path = undefined
    this.trail = on ? [] : null
    this.boss.sortFollowers()
  }
  remove() {
    if (this.gone) return
    this.gone = true; this.done?.()
    this.mesh?.removeFromParent(); this.near?.dispose(); if (this.far !== this.near) this.far?.dispose()
    this.bones.dispose()
    this.boss.list.splice(this.boss.list.indexOf(this), 1)
  }
  private turnTo(a: number, dt: number, rate = 7) { this.yaw += wrap(a - this.yaw) * (1 - Math.exp(-dt * rate)) }
  /** Step towards (x, z); true on arrival. */
  private toward(x: number, z: number, v: number, dt: number, ctx: Ctx, y?: number) {
    const dx = x - this.pos.x, dz = z - this.pos.z, l = Math.hypot(dx, dz), s = v * dt
    if (l > 0.03) this.turnTo(Math.atan2(dz, dx), dt)
    if (l <= s) { this.pos.x = x; this.pos.z = z } else { this.pos.x += (dx / l) * s; this.pos.z += (dz / l) * s }
    const g = ctx.physics.ground(this.pos.x, this.pos.z, this.pos.y + 0.1)
    // Without a floor below (boats, gangways) the height of the trail or the old one is kept.
    const h = g && g.y > this.pos.y - 1.2 ? g.y : y ?? this.pos.y
    this.pos.y += (h - this.pos.y) * (1 - Math.exp(-dt * 16))
    this.m.speed += (v - this.m.speed) * Math.min(1, dt * 8)
    this.m.phase = (this.m.phase + Math.min(l, s) / stride(this.m)) % 1
    return l <= s
  }
  swing(v: number) { this.m.swing = v }
  get busy() { return this.legs.length > 0 || !!this.trail }
  /** Move. Runs for hidden figures only while they have somewhere to go. */
  step(dt: number, ctx: Ctx) {
    if (!this.look) return
    const pl = ctx.player.pos, o = this.opts
    let moving = false
    if (this.legs.length) {
      moving = true
      const [x, z] = this.legs[0]
      if (this.toward(x, z, this.pace, dt, ctx)) { this.legs.shift(); if (!this.legs.length) { this.base = this.yaw; if (this.still === 'walk' || this.still === 'sit') this.still = this.pose = 'stand'; this.done?.() } }
    } else if (this.trail) {
      const t = this.trail, end = t[t.length - 1]
      if (end && (Math.hypot(pl.x - end.x, pl.z - end.z) > 3.5 || Math.abs(pl.y - end.y) > 2)) {
        // The player was carried elsewhere: appear just behind them.
        t.length = 0
        this.pos.set(pl.x - Math.cos(ctx.player.yaw) * 1.5, pl.y, pl.z - Math.sin(ctx.player.yaw) * 1.5)
        if (!ctx.physics.ground(this.pos.x, this.pos.z, pl.y + 0.2)) this.pos.copy(pl)
      }
      if (!t.length || Math.hypot(pl.x - t[t.length - 1].x, pl.z - t[t.length - 1].z) > 0.22) t.push(pl.clone())
      if (t.length > 400) t.shift()
      let len = Math.hypot(t[0].x - this.pos.x, t[0].z - this.pos.z)
      for (let i = 1; i < t.length; i++) len += Math.hypot(t[i].x - t[i - 1].x, t[i].z - t[i - 1].z)
      const lag = len - this.pace
      if (lag > (this.m.speed > 0.2 ? 0.05 : 0.5)) {
        moving = true
        const v = Math.min(4.6, 0.7 + lag * 1.9)
        if (this.toward(t[0].x, t[0].z, v, dt, ctx, t[0].y) && t.length > 1) t.shift()
      } else { this.base = this.yaw; this.turnTo(Math.atan2(pl.z - this.pos.z, pl.x - this.pos.x), dt, 2.5) }
    } else if (o.path?.length) {
      if (this.wait > 0) this.wait -= dt
      else {
        const [x, z] = o.path[this.at], ex = pl.x - this.pos.x, ez = pl.z - this.pos.z, l = Math.hypot(ex, ez), a = Math.atan2(z - this.pos.z, x - this.pos.x)
        // Wait politely instead of walking through the player.
        const blocked = l < 1 && Math.abs(pl.y - this.pos.y) < 1.5 && (ex * Math.cos(a) + ez * Math.sin(a)) / (l || 1) > 0.5
        if (!blocked) {
          moving = true
          if (this.toward(x, z, this.pace, dt, ctx)) {
            if (this.at + this.stepDir < 0 || this.at + this.stepDir >= o.path.length) { this.stepDir *= -1; this.wait = o.path.length > 1 ? 2.2 : 1e9 }
            if (o.path.length > 1) this.at += this.stepDir
          }
        } else this.base = this.yaw
      }
    }
    if (!moving) this.m.speed *= Math.exp(-dt * 8)
    const want: Pose = moving ? 'walk' : this.pose === 'walk' ? (this.still === 'walk' ? 'walk' : 'stand') : this.pose
    if (this.pose !== 'walk') this.still = this.pose
    if (want === 'walk' && !moving) { this.m.speed = this.pace; this.m.phase = (this.m.phase + this.pace * dt / stride(this.m)) % 1 }
    if (want !== this.shown) { this.from.set(this.cur); this.mixT = this.fresh ? 1 : 0; this.shown = want }
  }
  /** Sum the lamps of the zone into a constant and a directional part per colour. */
  light(dt: number, ctx: Ctx) {
    this.lightAge += dt
    const moved = this.lit.distanceToSquared(this.pos) > 0.16
    if (!moved && this.lightAge < 3) return
    this.lightAge = 0; this.lit.copy(this.pos)
    this.zone = ctx.world.zoneAt({ x: this.pos.x, y: this.pos.y + 0.5, z: this.pos.z })
    const z = ctx.world.zones.get(this.zone), { x, z: pz } = this.pos, y = this.pos.y + 1.25
    LUX.fill(0)
    for (const l of z?.builder.lamps ?? []) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - pz, d2 = dx * dx + dy * dy + dz * dz, r2 = l.radius * l.radius
      if (d2 > r2) continue
      const f = 1 - d2 / r2, k = f * f / (0.6 + 0.0875 * d2), d = Math.sqrt(d2) || 1, a = 0.4 * k, b = 0.5 * k / d
      for (let c = 0; c < 3; c++) { const e = c ? c === 1 ? l.g : l.b : l.r; LUX[c * 4] += e * b * dx; LUX[c * 4 + 1] += e * b * dy; LUX[c * 4 + 2] += e * b * dz; LUX[c * 4 + 3] += e * a }
    }
    // Close to furnaces and lamps the sum is compressed so that faces keep their modelling.
    const top = Math.max(LUX[3], LUX[7], LUX[11]), soft = top > 0.9 ? (0.9 + 0.6 * (1 - Math.exp((0.9 - top) / 0.6))) / top : 1
    for (let i = 0; i < 12; i++) LUX[i] *= soft
    // Share of sky: open deck, covered promenade, rooms.
    let sky = z?.zone.outdoors === false || this.zone !== 'deck' ? 0 : 1
    if (sky && this.pos.y < DECK.boat - 1 && this.pos.y > DECK.a - 1 && x > PROM.x0 && x < PROM.x1 && Math.abs(pz) < 14.2) sky = 0.22 + 0.4 * Math.max(0, Math.min(1, (Math.abs(pz) - PROM.inner) / 4))
    if (this.zone === 'bridge') sky = x > ROOM.bridge[1] ? 0.6 : 0.45
    this.sky = sky; this.goal.set(LUX)
  }
  private lux = new Float32Array(12)
  private sky = 1
  animate(dt: number, ctx: Ctx) {
    const me = this.m, pl = ctx.player.pos
    me.t += dt
    // Attention
    let look = 0, nod = 0
    const dx = pl.x - this.pos.x, dz = pl.z - this.pos.z, d = Math.hypot(dx, dz)
    if (this.attentive && d < 5 && d > 0.2 && Math.abs(pl.y - this.pos.y) < 2) {
      const a = Math.atan2(dz, dx), off = wrap(a - this.yaw), free = this.shown === 'stand' || this.shown === 'wave'
      if (free && Math.abs(off) > 0.5) this.turnTo(a, dt, 2.6)
      look = -Math.max(-1.1, Math.min(1.1, off)); nod = Math.atan2(1.6 - this.look!.rig.eye[1], d) * 0.7
    } else if (this.shown === 'stand' && !this.trail && Math.abs(wrap(this.base - this.yaw)) > 0.02 && !this.opts.path) this.turnTo(this.base, dt, 2)
    const h = 1 - Math.exp(-dt * 4)
    this.head += (look - this.head) * h; this.nod += (nod - this.nod) * h
    evaluate(this.shown, this.cur, me)
    if (look) { this.cur[9] *= 0.2 }
    if (this.mixT < 1) {
      this.mixT = Math.min(1, this.mixT + dt / 0.45)
      const t = this.mixT * this.mixT * (3 - 2 * this.mixT)
      for (let i = 0; i < SIZE; i++) this.cur[i] = this.from[i] + (this.cur[i] - this.from[i]) * t
    }
    const b = me.t - this.blinkAt, blink = b > 0 ? b < 0.16 ? Math.sin((b / 0.16) * Math.PI) : (this.blinkAt = me.t + 1.6 + ((me.t * 7.3) % 1) * 4.5, 0) : 0
    const out = this.bones.boneMatrices as Float32Array
    solve(this.cur, me.rig, me, blink, this.head, this.nod, this.shown, out)
    // Light in the figure's own frame, eased so that walking past lamps is smooth.
    this.light(dt, ctx)
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), o = LIGHT * 16
    for (let i = 0; i < 12; i++) this.lux[i] += (this.goal[i] - this.lux[i]) * (this.fresh ? 1 : Math.min(1, dt * 5))
    this.fresh = false
    for (let i = 0; i < 3; i++) { const q = i * 4, x = this.lux[q], z = this.lux[q + 2]; out[o + q] = x * c + z * s; out[o + q + 1] = this.lux[q + 1]; out[o + q + 2] = -x * s + z * c; out[o + q + 3] = this.lux[q + 3] }
    out[o + 12] = this.sky
    this.bones.boneTexture!.needsUpdate = true
  }
  private goal = new Float32Array(12)
  private fresh = true
}

/** One material for everybody: colours, gloss and cloth texture come from the vertices, light from the bone texture. */
function cloth(pbr: boolean, fine: boolean) {
  const m = pbr ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: T.DoubleSide }) : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.name = 'people'
  m.onBeforeCompile = s => {
    s.uniforms.uPower = shared.uPower; s.uniforms.uFlash = shared.uFlash
    s.vertexShader = 'attribute vec4 surf; varying vec4 vSurf; varying vec3 vRest; varying vec3 vAmb; varying vec4 vDir;\n' + s.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=vColor.rgb;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSurf=surf; vRest=position;
        mat4 lx=getBoneMatrix(${LIGHT}.); vec3 ln=normalize(objectNormal);
        vAmb=vec3(lx[0].w,lx[1].w,lx[2].w); vDir=vec4(dot(lx[0].xyz,ln),dot(lx[1].xyz,ln),dot(lx[2].xyz,ln),lx[3].x);`)
    s.fragmentShader = `varying vec4 vSurf; varying vec3 vRest; varying vec3 vAmb; varying vec4 vDir; uniform float uPower; uniform vec3 uFlash;
      float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.);
        return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }
      ` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hair=smoothstep(.15,.33,vSurf.w)*(1.-smoothstep(.36,.5,vSurf.w)), fur=smoothstep(.5,.64,vSurf.w)*(1.-smoothstep(.7,.85,vSurf.w)), skin=smoothstep(.85,.97,vSurf.w);
        ${fine ? `float px=length(fwidth(vRest)); float near=1.-smoothstep(.0008,.004,px);
        float grain=n3(vRest*mix(vec3(420.),vec3(620.,60.,620.),max(hair,fur))*mix(1.,.6,fur))-.5;
        float fold=n3(vRest*vec3(13.,7.,13.))-.5;
        diffuseColor.rgb*=1.+vSurf.z*(grain*near*mix(.3,.62+.5*fur,max(hair,fur))+fold*.12);` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vSurf.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;')
      .replace('#include <normal_fragment_maps>', fine && pbr ? `{
          // Creases and pile from the height of the noise field.
          float H=vSurf.z*(fold*.012*(1.-hair)+grain*near*mix(.0005,.0022,max(fur*.8,hair*.4)));
          vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1)*faceDirection;
          vec3 gr=sign(det)*(dFdx(H)*r1+dFdy(H)*r2); normal=normalize(abs(det)*normal-gr); }` : '')
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        vec3 lamp=max(vec3(0.),vAmb+vDir.rgb*faceDirection);
        // Skin lets some light through, cloth has a soft bright rim.
        float rim=1.-abs(dot(normal,normalize(vViewPosition))); rim*=rim;
        reflectedLight.directDiffuse*=vDir.w; reflectedLight.directSpecular*=vDir.w;
        irradiance*=vDir.w; irradiance+=(lamp*uPower+uFlash*vDir.w)*PI;
        irradiance*=1.+rim*(.35+.5*fur)*(1.-vSurf.y); irradiance+=skin*irradiance*vec3(.16,.03,.0);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        // Lamps have no real highlights: brass and dark cloth get a stand-in.
        reflectedLight.indirectSpecular+=lamp*uPower*(vSurf.y*diffuseColor.rgb*(.35+1.1*rim+.5*max(0.,vDir.y*faceDirection/(vAmb.y+.05)))+vec3(.045)*rim*(1.-vSurf.y)*(1.3-vSurf.x));
        ${pbr ? 'iblIrradiance*=vDir.w; radiance*=mix(min(1.,.08+dot(lamp,vec3(.5))*uPower),1.,vDir.w);' : ''}`)
      .replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,0.,64.);\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => 'people' + +pbr + +fine
  return m
}

export class People {
  root = new T.Group()
  list: Body[] = []
  private mat!: T.Material
  private make: ((o: PersonOpts, indoors: boolean) => Look) | null = null
  private blobs!: T.InstancedMesh
  private frame = 0
  private now: Body[] = []
  private mt = new T.Matrix4()
  private up = new T.Quaternion()
  private spin = new T.Quaternion()
  init(ctx: Ctx) {
    this.root.name = 'people'
    ctx.world.ship.add(this.root)
    this.ctxHome = () => ctx.world.annex?.id ?? ''
    this.mat = cloth(ctx.q.pbr, ctx.q.tier > 0)
    // Contact shadows in one draw call.
    const bm = new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 p; void main(){ float d=1.-dot(p,p); if(d<=0.) discard; gl_FragColor=vec4(0.,0.,0.,d*d*.52); }',
    })
    const blob = this.blobs = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), bm, 64)
    blob.frustumCulled = false; blob.count = 0; blob.renderOrder = 1; blob.name = 'people:shadow'
    this.root.add(blob)
    // Never drawn: lets the start compile the shader before the first figure exists.
    const g = new T.BufferGeometry(), stub = new T.SkinnedMesh(g, this.mat)
    for (const [k, n] of [['position', 3], ['normal', 4], ['color', 4]] as const) g.setAttribute(k, new T.BufferAttribute(new Uint8Array(n), n, true))
    stub.visible = false; this.root.add(stub)
    void import('./people-body.ts').then(b => { this.make = b.look })
  }
  add(o: PersonOpts): Person { const p = new Body(this, { ...o }); p.home = this.ctxHome(); this.list.push(p); return p }
  /** Id of the annex in view; set by init. */
  private ctxHome: () => string = () => ''
  /** Followers queue up behind each other. */
  /** The nearest figure that can be spoken to. */
  nearest(p: T.Vector3, r: number, home: string) {
    let best: Body | null = null
    for (const o of this.list) { if (!o.mesh?.visible || o.home !== home || Math.abs(o.pos.y - p.y) > 1.5) continue; const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d < r) { r = d; best = o } }
    return best
  }
  sortFollowers() { let n = 0; for (const p of this.list) if (p.trail) p.pace = 1.6 + n++ * 0.85 }
  private indoors(p: Body) {
    const { x, y, z } = p.pos
    return [ROOM.stair, ROOM.lounge, ROOM.passage, ROOM.dining].some(r => x > r[0] && x < r[1] && y > r[2] - 0.5 && y < r[3] && z > r[4] && z < r[5])
  }
  /** Build at most one figure per call, the nearest first. */
  private build(ctx: Ctx) {
    if (!this.make) return
    let best: Body | null = null, far = false
    for (const p of this.list) if (!p.mesh && (!best || p.dist < best.dist)) best = p
    if (!best) for (const p of this.list) if (!p.far) { best = p; far = true; break }
    if (!best) return
    const p = best, q = ctx.q
    if (far) { p.far = q.tier < 2 ? p.near : p.look!.build(0); return }
    p.look = this.make(p.opts, this.indoors(p)); p.m.rig = p.look.rig
    p.near = p.look.build(q.tier)
    const m = p.mesh = new T.SkinnedMesh(p.near, this.mat)
    m.bindMode = T.DetachedBindMode; m.skeleton = p.bones; m.matrixAutoUpdate = false; m.visible = false
    m.boundingSphere = p.near.boundingSphere!.clone(); m.name = 'people:' + p.opts.kind
    m.receiveShadow = q.shadow > 0
    p.zone = ctx.world.zoneAt({ x: p.pos.x, y: p.pos.y + 0.5, z: p.pos.z })
    this.root.add(m)
  }
  update(dt: number, ctx: Ctx) {
    const { world, player } = ctx, pl = player.camera ? this.eye(ctx) : player.pos
    this.frame++
    this.build(ctx)
    let n = 0
    // From the open decks and the lounge the storey above or below is out of sight, except boats on the falls.
    const level = !player.camera && world.current !== 'stair' && world.current !== 'bridge' && pl.x < 66
    // Upright in the world although the deck tilts; seated people lean with their chairs.
    this.up.copy(world.ship.quaternion).invert()
    // A copy: arriving figures may add or remove others.
    this.now.length = 0
    for (const p of this.list) this.now.push(p)
    const home = world.annex?.id ?? ''
    for (const p of this.now) {
      if (p.home !== home) { if (p.mesh) p.mesh.visible = false; p.dist = 1e3; continue }
      p.dist = Math.hypot(p.pos.x - pl.x, (p.pos.y - pl.y) * 2, p.pos.z - pl.z)
      const m = p.mesh
      if (!m) continue
      const z = world.zones.get(p.zone), other = level && (p.zone === 'deck' || p.zone === 'stair') && Math.abs(p.pos.z) < 14.2 && Math.abs(p.pos.y - pl.y) > 2.4
      const show = p.visible && !other && (z?.group.visible ?? world.current === p.zone) && p.dist < FAR
      if (show || p.busy) p.step(dt, ctx)
      m.visible = show
      if (!show) { if (p.busy || p.dist < 6) p.light(dt, ctx); continue }
      m.geometry = p.far && p.dist > (m.geometry === p.far ? 15 : 17) ? p.far : p.near!
      m.castShadow = ctx.q.tier >= 2 && p.zone === 'deck'
      this.spin.setFromAxisAngle(Y1, -p.yaw)
      if (p.shown !== 'sit' && p.shown !== 'row' || Math.abs(p.pos.z) > 14.3) this.spin.premultiply(ID.identity().slerp(this.up, 0.85))
      m.matrix.compose(p.pos, this.spin, ONE); m.matrixWorldNeedsUpdate = true
      p.skip += dt
      if (p.dist < 14 || (this.frame + p.m.seed * 8 | 0) % (p.dist < 30 ? 2 : 3) === 0) { p.animate(p.skip, ctx); p.skip = 0 }
      if (n < 64) { const s = p.m.rig.k * (p.m.rig.skirt ? 0.5 : 0.44), sit = p.shown === 'sit' ? 0.2 : 0; this.mt.makeRotationY(-p.yaw).setPosition(p.pos.x + Math.cos(p.yaw) * sit, p.pos.y + 0.012, p.pos.z + Math.sin(p.yaw) * sit); this.mt.scale(SC.set(s * (sit ? 1.3 : 1), 1, s)); this.blobs.setMatrixAt(n++, this.mt) }
      // Gentle push so that nobody walks through a person.
      if (!player.frozen && !player.camera && !p.trail) {
        const ex = player.pos.x - p.pos.x, ez = player.pos.z - p.pos.z, d = Math.hypot(ex, ez)
        if (d < 0.46 && d > 0.01 && Math.abs(player.pos.y - p.pos.y) < 1.2) { const k = Math.min(0.46 - d, dt * 3) / d; ctx.physics.move(player.pos, ex * k, ez * k) }
      }
    }
    this.blobs.count = n; this.blobs.visible = n > 0
    if (n) this.blobs.instanceMatrix.needsUpdate = true
  }
  private e = new T.Vector3()
  /** Ship-local camera position (cinematic views). */
  private eye(ctx: Ctx) { return this.e.copy(ctx.camera.position).applyMatrix4(this.mt.copy(ctx.world.ship.matrixWorld).invert()) }
}
const Y1 = new T.Vector3(0, 1, 0), ONE = new T.Vector3(1, 1, 1), SC = new T.Vector3(), ID = new T.Quaternion()
