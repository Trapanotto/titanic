/** Shared by wheelhouse, Marconi room and boiler room: woods, cloth, printed faces, small fittings. */
import * as T from 'three'
import { material, type Builder } from '../core/kit.ts'
import { shared } from '../core/materials.ts'
import type { Ctx } from '../core/world.ts'

material('bridge/teak', { meters: 1.1, bump: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=fbm(vec2(p.x*4.,p.y),vec2(4.,1.)), g=fbm(vec2(p.x*48.,p.y*2.),vec2(48.,2.));
  float ring=.5+.5*sin((p.x*5.+w*3.2)*6.2832), pore=smoothstep(.72,.95,vn(p*vec2(230.,18.),vec2(230.,18.)));
  float fig=fbm(p*vec2(2.,5.),vec2(2.,5.));
  c=mix(vec3(.225,.112,.046),vec3(.40,.225,.10),ring*.4+g*.6);
  c*=.74+.5*fig; c*=1.-.17*pore;
  h=-.0016*pore+.0006*g; r=.30+.16*g+.25*pore; m=0.; }` })
material('bridge/board', { meters: 1.2, bump: 1, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float x=p.x*10., f=abs(fract(x)-.5)*2., id=floor(x);
  float g=smoothstep(.9,1.,f), n=fbm(p*vec2(6.,6.),vec2(6.)), b=vn(vec2(p.x*80.,p.y*4.),vec2(80.,4.));
  c=vec3(.84)*(.93+.05*hash(vec2(id,3.))+.07*(n-.5)); c*=1.-.42*g*g; c*=1.-.05*b;
  h=-.004*g+.0004*b; r=.42+.2*n; m=0.; }` })
material('bridge/floor', { meters: 2, bump: 0.8, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float y=p.y*16., id=floor(y), f=abs(fract(y)-.5)*2., k=hash(vec2(id,7.));
  float bx=fract(p.x+k), seam=max(smoothstep(.91,.96,f),line(bx-.5,.0025));
  float g=fbm(vec2(p.x*4.+k*4.,y*5.),vec2(4.,80.)), n=fbm(p*5.,vec2(5.));
  c=mix(vec3(.36,.235,.125),vec3(.55,.40,.24),g)*(.78+.32*k)*(.8+.4*n);
  c=mix(c,vec3(.025,.022,.02),seam); h=-.0025*seam+.0008*g; r=mix(.62-.2*n,.8,seam); m=0.; }` })
material('bridge/cloth', { meters: 0.5, bump: 0.7, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*56.; float a=sin(q.x*6.2832),b=sin(q.y*6.2832),n=fbm(p*6.,vec2(6.));
  c=vec3(.8)*(.8+.35*n)*(.93+.07*a*b); h=.0012*(a*b); r=.93; m=0.; }` })

export const PI = Math.PI
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Scale a tint; cheap painted occlusion. */
export const dim = (hex: number, k: number) =>
  (Math.min(255, ((hex >> 16) & 255) * k) << 16) | (Math.min(255, ((hex >> 8) & 255) * k) << 8) | Math.min(255, (hex & 255) * k)

/** Panelled joinery in the local XY plane facing +z, origin bottom left. */
export function panels(b: Builder, w: number, h: number, cols: number, rows: number, mat: string, tint: number, o: { stile?: number; depth?: number } = {}) {
  const s = o.stile ?? 0.085, d = o.depth ?? 0.024, pw = (w - s) / cols, ph = (h - s) / rows, fine = b.q.tier > 0
  b.use(mat, dim(tint, 0.7)).face([0, 0, 0], [w, 0, 0], [0, h, 0], 0.7)
  b.tint(tint)
  for (let i = 0; i <= cols; i++) b.box(i * pw, i * pw + s, 0, h, 0, d, { skip: 'zyY', cut: 0.7 })
  for (let j = 0; j <= rows; j++) b.box(0, w, j * ph, j * ph + s, 0, d - 0.002, { skip: fine ? 'zxX' : 'zxXy', turn: true, cut: 0.7 })
  if (!fine) return
  b.tint(dim(tint, 0.93))
  const e = 0.035
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
    b.box(i * pw + s + e, (i + 1) * pw - e, j * ph + s + e, (j + 1) * ph - e, 0, d * 0.62, { skip: 'z', cut: 0.7 })
}
/** Slatted grating to stand on. */
export function grating(b: Builder, x0: number, x1: number, y: number, z0: number, z1: number, tint = 0xc9b08c) {
  b.use('bridge/teak', dim(tint, 0.25)).face([x0, y + 0.012, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1])
  b.tint(tint)
  const st = b.q.tier ? 0.075 : 0.13
  b.box(x0, x1, y, y + 0.05, z0, z0 + 0.05).box(x0, x1, y, y + 0.05, z1 - 0.05, z1).box(x0, x0 + 0.05, y, y + 0.05, z0, z1, { turn: true }).box(x1 - 0.05, x1, y, y + 0.05, z0, z1, { turn: true })
  for (let x = x0 + st; x < x1 - 0.06; x += st) b.box(x - 0.016, x + 0.016, y + 0.012, y + 0.044, z0 + 0.05, z1 - 0.05, { skip: 'yzZ' })
  for (let z = z0 + st; z < z1 - 0.06; z += st) b.box(x0 + 0.05, x1 - 0.05, y + 0.012, y + 0.036, z - 0.016, z + 0.016, { skip: 'yxX' })
}
export const ring = (r: number, n: number, z = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * r, Math.sin((i / n) * 2 * PI) * r, z] as const)

/**
 * Everything printed or enamelled: dials, clocks, charts, papers. One canvas, one mesh, one draw call.
 * Brightness is given per decal as [electric, daylight, always].
 */
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void
export type Share = readonly [number, number, number]
export class Faces {
  day = { value: 1 }
  private p: number[] = []; private u: number[] = []; private c: number[] = []; private i: number[] = []
  private cells: Record<string, [number, number, number, number]> = {}
  private tex: T.CanvasTexture
  constructor(b: Builder, height: number, cells: Record<string, [number, number, number, number, Draw]>) {
    const k = [0.75, 1, 1.5, 2][b.q.tier], cv = document.createElement('canvas'), g = cv.getContext('2d')!
    cv.width = 1024 * k; cv.height = height * k
    for (const n in cells) {
      const [x, y, w, h, draw] = cells[n]
      this.cells[n] = [x / 1024, 1 - (y + h) / height, w / 1024, h / height]
      g.save(); g.scale(k, k); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip()
      g.textAlign = 'center'; g.textBaseline = 'middle'
      draw(g, w, h); g.restore()
    }
    this.tex = new T.CanvasTexture(cv)
    this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = b.q.aniso
  }
  /** Rectangle (or disc) centred at x,y,z; faces local +z turned by ry, then rx, rz. */
  put(name: string, x: number, y: number, z: number, w: number, h: number, s: Share, ry = 0, rx = 0, rz = 0, round = 0) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(w, h, 1))
    const v = new T.Vector3(), q = this.cells[name], o = this.p.length / 3
    const add = (a: number, c: number) => { v.set(a, c, 0).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.u.push(q[0] + (a + 0.5) * q[2], q[1] + (c + 0.5) * q[3]); this.c.push(...s) }
    if (round) {
      add(0, 0)
      for (let i = 0; i <= round; i++) { const t = (i / round) * 2 * PI; add(Math.cos(t) * 0.499, Math.sin(t) * 0.499); if (i) this.i.push(o, o + i, o + i + 1) }
    } else { add(-0.5, -0.5); add(0.5, -0.5); add(0.5, 0.5); add(-0.5, 0.5); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  }
  mesh(name: string) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setIndex(this.i)
    const m = new T.MeshBasicMaterial({ map: this.tex, vertexColors: true })
    m.onBeforeCompile = s => {
      s.uniforms.uPower = shared.uPower; s.uniforms.uDay = this.day
      s.fragmentShader = 'uniform float uPower,uDay;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.r*uPower+vColor.g*uDay+vColor.b;')
    }
    m.customProgramCacheKey = () => 'faces'
    const o = new T.Mesh(g, m)
    o.name = name
    return o
  }
  update(ctx: Ctx) { this.day.value = ctx.sky.time === 'day' ? 1 : ctx.sky.time === 'dusk' ? 0.4 : 0.035 }
}
/** Text along a circle; a in radians clockwise from the top. */
export function arcText(g: CanvasRenderingContext2D, s: string, cx: number, cy: number, r: number, a: number, step: number) {
  for (let i = 0; i < s.length; i++) {
    const t = a + (i - (s.length - 1) / 2) * step
    g.save(); g.translate(cx + Math.sin(t) * r, cy - Math.cos(t) * r); g.rotate(t); g.fillText(s[i], 0, 0); g.restore()
  }
}
export const clockFace = (hour: number, min: number): Draw => (g, w) => {
  const c = w / 2
  g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, w, w)
  g.fillStyle = g.strokeStyle = '#17130f'; g.font = `600 ${w * 0.12}px Georgia,serif`
  const N = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * 2 * PI, a = i % 5 ? 0.44 : 0.425
    g.lineWidth = w * (i % 5 ? 0.005 : 0.013); g.beginPath()
    g.moveTo(c + Math.sin(t) * w * a, c - Math.cos(t) * w * a); g.lineTo(c + Math.sin(t) * w * 0.46, c - Math.cos(t) * w * 0.46); g.stroke()
    if (i % 5 === 0) { g.save(); g.translate(c + Math.sin(t) * w * 0.345, c - Math.cos(t) * w * 0.345); g.rotate(t); g.fillText(N[i / 5], 0, 0); g.restore() }
  }
  const hand = (t: number, l: number, k: number) => { g.lineWidth = w * k; g.beginPath(); g.moveTo(c - Math.sin(t) * w * 0.06, c + Math.cos(t) * w * 0.06); g.lineTo(c + Math.sin(t) * w * l, c - Math.cos(t) * w * l); g.stroke() }
  g.lineCap = 'round'
  hand(((hour + min / 60) / 12) * 2 * PI, 0.22, 0.03); hand((min / 60) * 2 * PI, 0.36, 0.018)
}
export const gaugeFace = (label: string, max: number, at: number): Draw => (g, w) => {
  const c = w / 2
  g.fillStyle = '#efe9da'; g.fillRect(0, 0, w, w); g.fillStyle = g.strokeStyle = '#191512'
  g.font = `${w * 0.085}px Georgia,serif`
  for (let i = 0; i <= 20; i++) {
    const t = (-0.75 + (i / 20) * 1.5) * PI, big = i % 4 === 0
    g.lineWidth = w * (big ? 0.014 : 0.006); g.beginPath()
    g.moveTo(c + Math.sin(t) * w * (big ? 0.37 : 0.4), c - Math.cos(t) * w * (big ? 0.37 : 0.4)); g.lineTo(c + Math.sin(t) * w * 0.44, c - Math.cos(t) * w * 0.44); g.stroke()
    if (big) g.fillText(String(Math.round((max * i) / 20)), c + Math.sin(t) * w * 0.29, c - Math.cos(t) * w * 0.29)
  }
  g.fillText(label, c, w * 0.72)
  g.strokeStyle = '#8c1d12'; g.lineWidth = w * 0.02; const t = (-0.75 + at * 1.5) * PI
  g.beginPath(); g.moveTo(c - Math.sin(t) * w * 0.09, c + Math.cos(t) * w * 0.09); g.lineTo(c + Math.sin(t) * w * 0.35, c - Math.cos(t) * w * 0.35); g.stroke()
  g.beginPath(); g.arc(c, c, w * 0.035, 0, 7); g.fill()
}
/** Sheet of handwriting. */
export const script = (title: string, lines: number, seed: number, paper = '#efe6cd'): Draw => (g, w, h) => {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  g.fillStyle = paper; g.fillRect(0, 0, w, h)
  g.fillStyle = '#2b2a33'; g.font = `600 ${w * 0.066}px Georgia,serif`; g.fillText(title, w / 2, h * 0.075, w * 0.9)
  g.strokeStyle = '#8d8570'; g.lineWidth = 1; g.strokeRect(w * 0.05, h * 0.13, w * 0.9, h * 0.8)
  g.strokeStyle = '#24314f'; g.lineWidth = Math.max(1, w * 0.007)
  for (let i = 0; i < lines; i++) {
    const y = h * (0.2 + (0.7 * i) / lines), end = w * (i === lines - 1 ? 0.5 : 0.8 + rnd() * 0.12)
    g.beginPath()
    for (let x = w * 0.09; x < end;) { const l = w * (0.05 + rnd() * 0.1); g.moveTo(x, y); for (let k = 0; k < l && x + k < end; k += w * 0.012) g.lineTo(x + k, y + (rnd() - 0.6) * h * 0.028); x += l + w * 0.03 }
    g.stroke()
  }
}
