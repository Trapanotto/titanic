/** Self-lit parts of the stokehold: coal beds, flames, flicker on the floor, steam. Two draw calls. */
import * as T from 'three'
import { shared } from '../core/materials.ts'

const NOISE = /* glsl */ `
float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
float flick(float a,float t){ return .8+.12*sin(t*7.3+a*3.1)+.08*sin(t*13.7+a*7.7)+.1*sin(t*2.1+a); }`
const VERT = /* glsl */ `attribute vec3 meta; varying vec2 vUv; varying vec3 vM; void main(){ vUv=uv; vM=meta; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'

class Quads {
  p: number[] = []; u: number[] = []; m: number[] = []; i: number[] = []
  grid(rows: (readonly [number, number, number, number, number])[][], meta: readonly number[]) {
    const o = this.p.length / 3, w = rows[0].length
    for (const r of rows) for (const v of r) { this.p.push(v[0], v[1], v[2]); this.u.push(v[3], v[4]); this.m.push(meta[0], meta[1], meta[2]) }
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < w - 1; k++) { const a = o + j * w + k; this.i.push(a, a + 1, a + w + 1, a, a + w + 1, a + w) }
  }
  mesh(name: string, frag: string, add: boolean) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('meta', new T.Float32BufferAttribute(this.m, 3)); g.setIndex(this.i)
    const mat = new T.ShaderMaterial({ uniforms: { uTime: shared.uTime }, vertexShader: VERT, fragmentShader: `varying vec2 vUv; varying vec3 vM; uniform float uTime;${NOISE}\nvoid main(){${frag}${END}`, side: T.DoubleSide, transparent: add, depthWrite: !add, blending: add ? T.AdditiveBlending : T.NormalBlending })
    const o = new T.Mesh(g, mat)
    o.name = name; if (add) o.renderOrder = 6
    return o
  }
}
/** meta: kind, phase, strength */
const BED = /* glsl */ `
  float t=uTime, k=vM.x, f=flick(vM.y,t); vec3 c;
  if(k<.5){ // coal bed: white-hot seams between darker lumps
    vec2 q=vUv*9.+vM.y*7.; float n=ns(q), e=ns(q*2.3+4.), v=ns(q*.6+vec2(0.,t*.25));
    float h=smoothstep(.2,.85,n*.55+e*.25+v*.4); c=mix(vec3(.42,.035,.002),vec3(1.9,.52,.05),h)+vec3(1.7,1.1,.4)*smoothstep(.78,1.,h);
  } else if(k<1.5){ // furnace crown lit from below, licked by flame
    float n=ns(vec2(vUv.x*5.+vM.y,vUv.y*4.-t*1.7)), m=ns(vec2(vUv.x*11.,vUv.y*7.-t*3.1)+vM.y);
    c=mix(vec3(.30,.028,.002),vec3(1.5,.36,.03),smoothstep(.25,.9,n*.65+m*.35));
  } else { c=vec3(1.5,.32,.03)*(.35+.65*ns(vec2(vUv.x*3.+vM.y,t*1.5))); }
  gl_FragColor=vec4(c*f*vM.z,1.);`
const GLOW = /* glsl */ `
  float t=uTime, k=vM.x; vec2 d=vUv*2.-1.; vec3 c;
  if(k<.5){ float r=max(0.,1.-length(d)); c=vec3(1.,.34,.07)*r*r*(1.6*flick(vM.y,t)-.75); }
  else if(k<1.5){ // flame tongues
    float y=vUv.y, n=ns(vec2(vUv.x*4.+vM.y,y*2.2-t*2.6)), m=ns(vec2(vUv.x*9.-vM.y,y*4.-t*4.4));
    float s=smoothstep(.0,.35,(n*.7+m*.3)-y*.85+.12)*(1.-d.x*d.x); c=mix(vec3(.7,.12,.01),vec3(1.5,.7,.13),s)*s; }
  else { float n=ns(vec2(vUv.x*2.5+vM.y,vUv.y*2.-t*.22)), m=ns(vec2(vUv.x*6.-vM.y,vUv.y*5.-t*.5));
    float s=smoothstep(.35,.95,n*.65+m*.45)*(1.-d.x*d.x)*smoothstep(0.,.25,vUv.y)*smoothstep(1.,.35,vUv.y); c=vec3(.42,.33,.26)*s*s; }
  gl_FragColor=vec4(c*vM.z,1.);`

export class Fires {
  private bed = new Quads()
  private glow = new Quads()
  /** Furnace at a boiler front. x: front plane, s: +1 faces the bow, -1 the stern. */
  furnace(x: number, y: number, z: number, s: number, open: boolean, seed: number) {
    const ph = seed * 1.37, r = 0.455
    // Air slots of the ash pit glow even when the door is shut.
    this.bed.grid([[[x + s * 0.121, y - 0.31, z - 0.2, 0, 0], [x + s * 0.121, y - 0.31, z + 0.2, 1, 0]], [[x + s * 0.121, y - 0.296, z - 0.2, 0, 1], [x + s * 0.121, y - 0.296, z + 0.2, 1, 1]]], [2, ph, open ? 1 : 0.5])
    if (!open) return
    const arch = (d: number, v: number) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI; return [x - s * d, y + Math.sin(t) * r, z + Math.cos(t) * r, i / 8, v] as const })
    this.bed.grid([arch(-0.08, 0), arch(0.5, 0.5), arch(1.5, 1.2)], [1, ph, 0.75])
    this.bed.grid([[...arch(1.5, 0)], arch(1.5, 0).map(p => [p[0], y, p[2], p[3], 1] as const)], [1, ph + 2, 1.2])
    this.bed.grid([[[x + s * 0.1, y + 0.005, z - r, 0, 0], [x + s * 0.1, y + 0.005, z + r, 1, 0]], [[x - s * 0.5, y + 0.12, z - r, 0, 0.7], [x - s * 0.5, y + 0.12, z + r, 1, 0.7]], [[x - s * 1.5, y + 0.16, z - r, 0, 1.7], [x - s * 1.5, y + 0.16, z + r, 1, 1.7]]], [0, ph, 1])
    for (const d of [0.15, 0.6]) this.glow.grid([[[x - s * d, y + 0.02, z - r, 0, 0], [x - s * d, y + 0.02, z + r, 1, 0]], [[x - s * d, y + 0.43, z - r, 0, 1], [x - s * d, y + 0.43, z + r, 1, 1]]], [1, ph + d * 9, 0.8])
    // Haze in front of the mouth
    this.glow.grid([[[x + s * 0.3, y - 0.75, z - 0.95, 0, 0], [x + s * 0.3, y - 0.75, z + 0.95, 1, 0]], [[x + s * 0.3, y + 1.15, z - 0.95, 0, 1], [x + s * 0.3, y + 1.15, z + 0.95, 1, 1]]], [0, ph, 0.28])
  }
  pool(x: number, y: number, z: number, r: number, seed: number) {
    this.glow.grid([[[x - r * 0.9, y, z - r, 0, 0], [x + r * 0.9, y, z - r, 1, 0]], [[x - r * 0.9, y, z + r, 0, 1], [x + r * 0.9, y, z + r, 1, 1]]], [0, seed * 1.37, 0.3])
  }
  /** Wisp facing the length of the stokehold. */
  steam(x: number, y: number, z: number, w: number, h: number, seed: number) {
    this.glow.grid([[[x - w / 2, y, z, 0, 0], [x + w / 2, y, z, 1, 0]], [[x - w / 2, y + h, z, 0, 1], [x + w / 2, y + h, z, 1, 1]]], [2, seed, 0.26])
  }
  meshes() { return [this.bed.mesh('boiler:fire', BED, false), this.glow.mesh('boiler:glow', GLOW, true)] }
}
