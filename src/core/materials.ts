/**
 * Materials whose textures are painted by the GPU at start. Nothing is downloaded.
 * A recipe is a GLSL function that describes one repeating tile:
 *
 *   void surf(vec2 p, out vec3 c, out float h, out float r, out float m)
 *   p: 0..1 within the tile · c: linear albedo · h: height in tile units · r: roughness · m: metalness
 *
 * Helpers for recipes (all of them tile when `per` is an integer):
 *   float hash(vec2) · float vn(vec2 p, vec2 per) value noise with p in cells · float fbm(vec2 p, vec2 per) 4 octaves
 *   float line(float d, float w) soft line mask · float box2(vec2 p, vec2 c, vec2 half) signed distance
 */
import * as T from 'three'
import type { Quality } from './quality.ts'

export interface Recipe {
  /** Edge length of one tile in metres. */
  meters?: number
  glsl?: string
  /** Strength of the normal map. */
  bump?: number
  color?: number
  rough?: number
  metal?: number
  /** 'solid' (default), 'glow' (self-lit lamp, follows ship power), 'glass' (transparent), 'lit' (self-lit, ignores ship power). */
  kind?: 'solid' | 'glow' | 'glass' | 'lit'
  /** Brightness of glow and lit; values above 1 bloom on High and Ultra. */
  gain?: number
  opacity?: number
  double?: boolean
  /** Alpha-tested cut-out: recipe writes alpha < 0.5 into `m` to cut (metalness is then 0). */
  cutout?: boolean
  /** Factor on the baked texture size (e.g. 0.5 for simple surfaces). */
  size?: number
}

const recipes = new Map<string, Recipe>()
/** Register a material. Call at module level. Names are global: prefix with the area, e.g. 'stair/oak'. */
export function material(name: string, r: Recipe) { recipes.set(name, r) }

const HEAD = /* glsl */ `precision highp float;
varying vec2 vUv; uniform float px; uniform float bump; uniform int mode;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  vec2 a=mod(i,per), b=mod(i+1.,per);
  return mix(mix(hash(a),hash(vec2(b.x,a.y)),f.x),mix(hash(vec2(a.x,b.y)),hash(b),f.x),f.y); }
float fbm(vec2 p, vec2 per){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s/.9375; }
float line(float d, float w){ return 1.-smoothstep(w*.5,w*1.5,abs(d)); }
float box2(vec2 p, vec2 c, vec2 h){ vec2 d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }
`
const TAIL = /* glsl */ `
void main(){ vec3 c; float h,r,m; surf(vUv,c,h,r,m);
  if(mode==0){ gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),ALPHA); return; }
  vec3 c2; float hx,hy,r2,m2; surf(fract(vUv+vec2(px,0.)),c2,hx,r2,m2); surf(fract(vUv+vec2(0.,px)),c2,hy,r2,m2);
  vec3 n=normalize(vec3((h-hx)/px*bump,(h-hy)/px*bump,1.));
  gl_FragColor=vec4(n.xy*.5+.5,clamp(r,0.,1.),CUT); }`

/** Uniforms shared by all materials. */
export const shared = {
  /** Electric light aboard: 1 on, 0 off. Flickers during the last night. */
  uPower: { value: 1 },
  /** Extra light from below used by the boiler fires and rockets: rgb. */
  uFlash: { value: new T.Color(0, 0, 0) },
  uTime: { value: 0 },
}

const DECODE = `#ifdef USE_MAP
  vec4 texel=texture2D(map,vMapUv); diffuseColor.rgb*=texel.rgb*texel.rgb; diffuseColor.a*=texel.a;
#endif`

export class Materials {
  private made = new Map<string, T.Material>()
  private baked = new Map<string, [T.Texture, T.Texture]>()
  private renderer: T.WebGLRenderer
  private q: Quality
  private painters = new Map<string, T.ShaderMaterial>()
  private white: [T.Texture, T.Texture] | null = null
  constructor(renderer: T.WebGLRenderer, q: Quality) { this.renderer = renderer; this.q = q }

  has(name: string) { return recipes.has(name) }
  recipe(name: string) {
    const r = recipes.get(name)
    if (!r) throw new Error(`Unknown material ${name}`)
    return r
  }
  /** Metres covered by one tile; the kit divides its metric UVs by this. */
  meters(name: string) { return this.recipe(name).meters ?? 1 }

  private size(r: Recipe) { return r.glsl ? Math.max(64, Math.round(this.q.tex * (r.size ?? 1))) : 4 }
  private painter(r: Recipe) {
    const body = r.glsl ?? 'void surf(vec2 p,out vec3 c,out float h,out float r,out float m){c=vec3(1.);h=0.;r=1.;m=1.;}'
    return new T.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: HEAD.replace('precision highp float;', '') + body + TAIL.replace('ALPHA', r.cutout ? 'm' : '1.').replace('CUT', r.cutout ? '0.' : 'm'),
      uniforms: { px: { value: 1 / this.size(r) }, bump: { value: r.bump ?? 1 }, mode: { value: 0 } },
      depthTest: false, depthWrite: false, toneMapped: false,
    })
  }
  /** Let the driver compile the painters of all registered recipes side by side. */
  async prepare() {
    const s = new T.Scene(), g = new T.PlaneGeometry(2, 2), rt = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }), keep = this.renderer.getRenderTarget()
    for (const [name, r] of recipes) if (r.glsl && !this.baked.has(name)) { const m = this.painter(r); this.painters.set(name, m); s.add(new T.Mesh(g, m)) }
    // A texture must be bound as target: programs for the canvas differ.
    this.renderer.setRenderTarget(rt)
    const done = this.renderer.compileAsync(s, new T.Camera())
    this.renderer.setRenderTarget(keep)
    await done
    rt.dispose(); g.dispose()
  }

  private bake(name: string, r: Recipe): [T.Texture, T.Texture] {
    const old = this.baked.get(name)
    if (old) return old
    const size = this.size(r)
    const make = () => new T.WebGLRenderTarget(size, size, {
      depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter,
      wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min(this.q.aniso, this.renderer.capabilities.getMaxAnisotropy()),
    })
    const mat = this.painters.get(name) ?? this.painter(r)
    this.painters.delete(name)
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
    quad.frustumCulled = false
    const cam = new T.Camera(), prev = this.renderer.getRenderTarget(), shadows = this.renderer.shadowMap.autoUpdate
    this.renderer.shadowMap.autoUpdate = false
    const out = [0, 1].map(mode => {
      const rt = make()
      if (mode === 1 && !this.q.pbr) { rt.dispose(); return null }
      mat.uniforms.mode.value = mode
      this.renderer.setRenderTarget(rt)
      this.renderer.render(quad, cam)
      return rt.texture
    })
    this.renderer.setRenderTarget(prev)
    this.renderer.shadowMap.autoUpdate = shadows
    quad.geometry.dispose(); mat.dispose()
    const pair: [T.Texture, T.Texture] = [out[0]!, out[1] ?? out[0]!]
    this.baked.set(name, pair)
    return pair
  }

  get(name: string): T.Material {
    const have = this.made.get(name)
    if (have) return have
    const r = this.recipe(name), kind = r.kind ?? 'solid'
    let m: T.Material
    if (kind === 'glow' || kind === 'lit') {
      const b = new T.MeshBasicMaterial({ color: r.color ?? 0xffffff, vertexColors: true, side: r.double ? T.DoubleSide : T.FrontSide })
      if (r.glsl) b.map = this.bake(name, r)[0]
      b.color.multiplyScalar(r.gain ?? 1)
      b.onBeforeCompile = s => {
        s.uniforms.uPower = shared.uPower
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', DECODE)
        s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,0.,64.);\n#include <opaque_fragment>')
        if (kind === 'glow') s.fragmentShader = 'uniform float uPower;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=.02+.98*uPower;\n#include <opaque_fragment>')
      }
      b.customProgramCacheKey = () => kind
      m = b
    } else {
      const maps = r.glsl ? this.bake(name, r) : (this.white ??= this.bake('', { glsl: undefined }))
      const base = {
        color: r.color ?? 0xffffff, map: maps[0], vertexColors: true, side: r.double || r.cutout ? T.DoubleSide : T.FrontSide,
        transparent: kind === 'glass', opacity: r.opacity ?? (kind === 'glass' ? 0.25 : 1), alphaTest: r.cutout ? 0.5 : 0, depthWrite: kind !== 'glass',
      }
      const s = this.q.pbr
        ? new T.MeshStandardMaterial({ ...base, normalMap: maps[1], roughness: r.rough ?? (r.glsl ? 1 : 0.6), metalness: r.metal ?? (r.glsl ? 1 : 0) })
        : new T.MeshLambertMaterial(base)
      const pbr = this.q.pbr
      s.onBeforeCompile = sh => {
        sh.uniforms.uPower = shared.uPower
        sh.uniforms.uFlash = shared.uFlash
        sh.vertexShader = 'attribute vec4 glow; varying vec4 vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=vec4(glow.rgb*glow.rgb*4.,glow.a);')
        sh.fragmentShader = 'varying vec4 vGlow; uniform float uPower; uniform vec3 uFlash;\n' + sh.fragmentShader
          .replace('#include <map_fragment>', DECODE)
          .replace('#include <roughnessmap_fragment>', 'vec4 nrm=texture2D(normalMap,vNormalMapUv); float roughnessFactor=roughness*nrm.b;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*nrm.a;')
          .replace('#include <normal_fragment_maps>', pbr ? 'vec3 mapN; mapN.xy=nrm.xy*2.-1.; mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy))); normal=normalize(tbn*mapN);' : '')
          .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
            reflectedLight.directDiffuse*=vGlow.a; reflectedLight.directSpecular*=vGlow.a;
            irradiance*=vGlow.a; irradiance+=(vGlow.rgb*uPower+uFlash*vGlow.a)*PI;`)
          .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
            ${pbr ? 'iblIrradiance*=vGlow.a; radiance*=mix(min(1.,.08+dot(vGlow.rgb,vec3(.5))*uPower),1.,vGlow.a);' : ''}`)
        // At multisampled edges the inputs are extrapolated beyond the triangle and can turn negative: black specks.
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=clamp(outgoingLight,0.,64.);\n#include <opaque_fragment>')
        // The combined texture replaces normalMap.xyz; keep its varying alive in every variant.
      }
      s.customProgramCacheKey = () => 'ship' + (pbr ? 1 : 0)
      m = s
    }
    m.name = name
    this.made.set(name, m)
    return m
  }
}

// Untextured basics available everywhere. Colour comes from the builder's tint.
material('paint', { rough: 0.55 })
material('matte', { rough: 0.92 })
material('gloss', { rough: 0.22 })
material('brass', { color: 0xd9a441, rough: 0.28, metal: 1 })
material('iron', { color: 0x2a2c2e, rough: 0.6, metal: 0.7 })
material('steel', { color: 0xb8bcc0, rough: 0.35, metal: 1 })
material('lamp', { kind: 'glow', color: 0xffd9a0, gain: 3.2 })
material('window', { kind: 'glow', color: 0xffc57a, gain: 1.3 })
material('lit', { kind: 'lit' })
material('glass', { kind: 'glass', color: 0xbfd4dc, rough: 0.05, opacity: 0.22 })
