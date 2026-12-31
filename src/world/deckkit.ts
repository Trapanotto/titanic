/** Materials and small building blocks shared by the deck files. */
import type { Builder, Proto } from '../core/kit.ts'
import { material } from '../core/kit.ts'
import type { Materials } from '../core/materials.ts'
import { shared } from '../core/materials.ts'

// Planks run along u. One tile is 8 m x 2 m: deckGrid() divides u by 4.
material('deck/plank', {
  meters: 2, bump: 1.3, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float y=p.y*16., k=floor(y), fy=fract(y);
  float x=p.x*2.+hash(vec2(k,3.))*2., s=mod(floor(x),2.), fx=fract(x);
  float id=hash(vec2(k*7.+s,11.)), id2=hash(vec2(k,s+31.));
  float g=fbm(vec2(p.x*14.,p.y*96.)+vec2(0.,0.),vec2(14.,96.));
  float g2=vn(vec2(p.x*40.,p.y*320.),vec2(40.,320.));
  float w=max(.0042,px*1.5), e=min(fy,1.-fy)*.125, j=min(fx,1.-fx)*4.;
  float cut=smoothstep(w*.55,w*1.35,e)*smoothstep(.004,max(.008,px*9.),j);
  c=mix(vec3(.40,.262,.145),vec3(.60,.445,.275),clamp(id*.62+g*.55-.05,0.,1.));
  c=mix(c,vec3(dot(c,vec3(.4,.4,.2)))*vec3(1.03,1.,.93),.12+.3*id2);
  c*=.84+.26*g2*g+.1*fbm(p*vec2(6.,3.),vec2(6.,3.));
  float plug=length(vec2(j-.075,(abs(fy-.5)-.2)*.125));
  c*=1.-.35*(1.-smoothstep(.007,.012,plug))*step(px,.0011);
  c*=1.-.3*(1.-smoothstep(0.,.02,e))*(1.-g*.6);
  c=mix(vec3(.022,.02,.018)+px*vec3(17.,13.,9.),c,cut);
  h=cut*(.0016+.00035*g+.0004*id)+.0002*g2;
  r=mix(.42,.6+.24*g,cut); m=0.; }`,
})
// White base, tinted black, white, red or buff. Strakes 1.5 m high with lapped edges and rivets.
material('deck/plate', {
  meters: 6, bump: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float y=p.y*4., k=floor(y), fy=fract(y), up=mod(k,2.);
  float fx=fract(p.x+.5*up), e=min(fy,1.-fy)*1.5, j=min(fx,1.-fx)*6.;
  float t=px*6., rr=max(.017,t*.8), amp=min(1.,.02/t);
  float d=min(length(vec2((fract(p.x*50.)-.5)*.12,e-.055)),length(vec2(j-.055,(fract(p.y*50.)-.5)*.12)));
  float riv=(1.-smoothstep(rr*.45,rr,d))*amp;
  float n=fbm(p*vec2(5.,4.),vec2(5.,4.)), st=fbm(vec2(p.x*36.,p.y*3.),vec2(36.,3.));
  float seam=1.-smoothstep(0.,max(.02,t),min(e,j));
  float v=.93+.09*(n-.5)-.13*smoothstep(.52,.9,st)*n-.2*seam*amp+.06*riv;
  c=v*mix(vec3(1.),vec3(1.,.955,.9),smoothstep(.45,.85,st)*.8);
  h=up*.0012*smoothstep(0.,max(.012,t),e)+riv*.0011+(n-.5)*.0016+(1.-smoothstep(0.,.008+t*.3,j))*-.0004;
  r=.36+.26*n+.1*st; m=0.; }`,
})
// Grain along u; pale base so that white paint and varnish both come from the tint.
material('deck/wood', {
  meters: 1.2, bump: .7, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=vn(p*vec2(3.,6.),vec2(3.,6.)), g=fbm(vec2(p.x*4.,p.y*40.+w*2.),vec2(4.,40.)), f=vn(vec2(p.x*16.,p.y*150.),vec2(16.,150.));
  float v=.7+.3*g+.12*(f-.5);
  c=vec3(v,v*(.97+.03*g),v*(.93+.07*g));
  h=.0022*g+.0008*f; r=.3+.25*g; m=0.; }`,
})
material('deck/canvas', {
  meters: 1, bump: .8, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float q=6.28318*64., a=sin(p.x*q)*.5+.5, b2=sin(p.y*q)*.5+.5, n=fbm(p*4.,vec2(4.)), n2=fbm(p*vec2(9.,5.),vec2(9.,5.));
  float seam=line(fract(p.x*1.)-.5,.006);
  c=vec3(.8+.2*n)*(.93+.07*a*b2)*(1.-.25*seam); c*=mix(vec3(1.),vec3(.95,.9,.8),n2*.6);
  h=.0012*(a*b2)+.012*n2+.002*seam; r=.95; m=0.; }`,
})
// Window glass: dark and glossy by day; the vertex tint is the light behind it.
material('deck/pane', { rough: 0.07 })

// Half metallic: keeps its colour under lamps at night, when there is no sky to mirror.
material('deck/brass', { color: 0xd2a04a, rough: 0.3, metal: 0.6 })
// Rigging and rails: never thinner than a pixel, fading instead of breaking up in the distance.
material('deck/wire', { kind: 'glass', opacity: 1, rough: 0.5 })

let patched: unknown = null
/** Adds the light behind windows to the glossy pane material. */
export function patchPane(mats: Materials) {
  const m = mats.get('deck/pane')
  if (patched === m) return
  patched = m
  const old = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r)
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>',
      `float drape=0., lum=1.;
      // Windows carry v = 2..3 and u = -1..1: curtains at the sides, brighter below the lamp.
      if(vMapUv.y>1.99){ float u=abs(vMapUv.x), v=vMapUv.y-2.; drape=smoothstep(.5,.62,u+.12*(1.-v)); drape=max(drape,smoothstep(.84,.9,v)*.8); lum=mix((.55+.75*v)*(1.1-.5*u*u),.3+.14*sin(vMapUv.x*46.),drape); }
      totalEmissiveRadiance+=vColor.rgb*(uPower*uPower*uPower*.9*lum); diffuseColor.rgb=vec3(.012,.017,.022)+vec3(.13,.115,.09)*drape*(.75+.25*sin(vMapUv.x*46.));`)
  }
  m.customProgramCacheKey = () => key + 'pane'
  const w = mats.get('deck/wire'), oldW = w.onBeforeCompile, keyW = w.customProgramCacheKey()
  w.onBeforeCompile = (s, r) => {
    oldW.call(w, s, r)
    s.vertexShader = 'varying float vThin;\n' + s.vertexShader.replace('#include <project_vertex>', `
      float far=-(modelViewMatrix*vec4(transformed,1.)).z, want=far/(projectionMatrix[1][1]*820.), grow=max(0.,want-.017);
      transformed+=normal*grow; vThin=pow(.017/(.017+grow),.8);
      #include <project_vertex>`)
    s.fragmentShader = 'varying float vThin;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a*=vThin;\n#include <opaque_fragment>')
  }
  w.customProgramCacheKey = () => keyW + 'wire'
}
export const power = shared.uPower

// ---- colours ---------------------------------------------------------------
export const C = {
  black: 0x1b1c20, white: 0xe9e4d6, red: 0x7c2a22, gold: 0xd8a63c, buff: 0xc98f4e, teak: 0x7c5a38, dark: 0x4a3524,
  grey: 0x8d8b84, iron: 0x3a3b3d, canvas: 0xd8d2c0, rope: 0xb89a68, cream: 0xe9e0c8,
}
/** Polished brass; plain paint on weak devices saves a draw call. */
export const brass = (b: Builder, tint = 0xffffff) => b.q.tier > 1 ? b.use('deck/brass', tint) : b.use('paint', tint === 0xffffff ? 0xb98a3e : shade(tint, 0.86))
/** Light behind windows: bright, warm, dim, unlit. */
export const LIT = [0xffc981, 0xf0a955, 0x865526, 0x0c0906]

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export { clamp }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Darken a colour (sRGB factor). */
export const shade = (hex: number, f: number) =>
  (Math.min(255, ((hex >> 16) & 255) * f) << 16) | (Math.min(255, ((hex >> 8) & 255) * f) << 8) | Math.min(255, (hex & 255) * f)
export const rand = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
/** Evenly spaced values from a to b, both included. */
export const span = (a: number, b: number, step: number) => {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / step - 1e-6)), o: number[] = []
  for (let i = 0; i <= n; i++) o.push(a + ((b - a) * i) / n)
  return o
}
/** Starboard and mirrored port copy. */
export const both = (b: Builder, fn: (side: 1 | -1) => void) => { for (const s of [1, -1] as const) b.at(0, 0, 0, () => fn(s), 0, 0, 0, [1, 1, s]) }

const bump = (x: number, z: number) => Math.sin(x * 0.41 + Math.sin(z * 0.7) * 1.7) * Math.sin(z * 0.53 + 1.3 + Math.sin(x * 0.23) * 2)
/** Planked surface. zs(x) must always return the same number of values; tone darkens (1 = plain). */
export function deckGrid(b: Builder, xs: number[], zs: (x: number) => number[], y: (x: number) => number, tone?: (x: number, z: number) => number, tint = 0xffffff) {
  const nu = xs.length
  b.use('deck/plank', tint).begin(xs[nu >> 1], 0, 0)
  const rows = xs.map(zs), nv = rows[0].length
  let first = -1
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const x = xs[i], z = rows[i][j]
    b.tint(shade(tint, 0.94 + 0.055 * bump(x, z) - (tone ? tone(x, z) : 0)))
    const n = b.v(x, y(x), z, 0, 1, 0, x / 4, z)
    if (first < 0) first = n
  }
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
    const p = first + j * nu + i
    b.tri(p, p + nu + 1, p + 1); b.tri(p, p + nu, p + nu + 1)
  }
}
/** Wall in the plane z, facing +z, with openings [x0, x1, top] and darkened foot and head. */
export function wallX(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, tint: number, gaps: readonly (readonly [number, number, number])[] = [], foot = 0.72, head = 0.86) {
  const seg = (a: number, c: number, lo: number, hi: number) => {
    if (c - a < 0.01 || hi - lo < 0.01) return
    const xs = span(a, c, b.cutDefault * 1.15), h = hi - lo
    const ys = lo > y0 + 0.01 ? [lo, hi] : h > 1.3 ? [lo, lo + 0.32, lo + h * 0.5, hi - 0.3, hi] : [lo, hi]
    b.begin((a + c) / 2, lo, z)
    let first = -1
    for (const y of ys) {
      b.tint(shade(tint, y === y0 ? foot : y === y1 ? head : y < y0 + 0.4 ? 0.96 : 1))
      for (const x of xs) { const n = b.v(x, y, z, 0, 0, 1, x, y); if (first < 0) first = n }
    }
    const nu = xs.length
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const p = first + j * nu + i; b.tri(p, p + 1, p + nu + 1); b.tri(p, p + nu + 1, p + nu) }
  }
  let x = x0
  for (const g of [...gaps].sort((a, c) => a[0] - c[0])) { seg(x, g[0], y0, y1); seg(g[0], g[1], g[2], y1); x = g[1] }
  seg(x, x1, y0, y1)
  b.tint(tint)
}
/** The same for a wall in the plane x, from z0 to z1, facing dir. */
export function wallZ(b: Builder, x: number, z0: number, z1: number, y0: number, y1: number, dir: 1 | -1, tint: number, gaps: readonly (readonly [number, number, number])[] = []) {
  b.at(x, 0, 0, () => wallX(b, dir > 0 ? -z1 : z0, dir > 0 ? -z0 : z1, y0, y1, 0, tint, dir > 0 ? gaps.map(g => [-g[1], -g[0], g[2]] as const) : gaps), dir > 0 ? Math.PI / 2 : -Math.PI / 2)
}

/** Rail along [x, z] points with posts and bars. */
export function rail(b: Builder, pts: readonly (readonly [number, number])[], y: number | ((x: number) => number), o: { h?: number; bars?: number; cap?: boolean; tint?: number } = {}) {
  const t = b.q.tier, h = o.h ?? 1.08, bars = o.bars ?? (t ? 4 : 3), Y = typeof y === 'number' ? () => y : y, segs = [3, 4, 6, 7][t]
  const gap = t ? 1.55 : 2.4, out: [number, number, number][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [cx, cz] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(cx - ax, cz - az) / gap))
    for (let k = i ? 1 : 0; k <= n; k++) { const x = mix(ax, cx, k / n); out.push([x, Y(x), mix(az, cz, k / n)]) }
  }
  b.use('deck/wire', o.tint ?? C.white)
  for (const p of out) {
    b.rod(p, [p[0], p[1] + h, p[2]], 0.021, segs)
    if (t > 2) { b.cyl(p[0], p[1], p[2], 0.05, 0.035, 0.03, 6); if (!o.cap) b.ball(p[0], p[1] + h, p[2], 0.034, 6) }
  }
  for (let k = 1; k <= bars; k++) {
    const f = k / bars
    if (k === bars && o.cap) continue
    b.tube(out.map(p => [p[0], p[1] + h * f, p[2]] as const), k === bars ? 0.026 : 0.014, k === bars ? segs : Math.max(3, segs - 2))
  }
  if (o.cap) {
    b.use('deck/wood', C.teak)
    for (let i = 0; i < out.length - 1; i++) bar(b, [out[i][0], out[i][1] + h, out[i][2]], [out[i + 1][0], out[i + 1][1] + h, out[i + 1][2]], 0.12, 0.05)
  }
}
/** Quad from four corners (counter-clockwise from outside) with one normal per edge pair. */
export function quad(b: Builder, p: readonly (readonly [number, number, number])[], n0: readonly [number, number, number], n1 = n0) {
  b.begin(...p[0])
  const v = p.map((q, i) => { const n = i < 2 ? n0 : n1; return b.v(q[0], q[1], q[2], n[0], n[1], n[2], q[0], q[1] + q[2]) })
  b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3])
}
/** Flat bar with rectangular section between two points (top face up). */
export function bar(b: Builder, a: readonly [number, number, number], c: readonly [number, number, number], w: number, h: number) {
  const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], l = Math.hypot(dx, dz) || 1e-6
  const nx = (-dz / l) * w * 0.5, nz = (dx / l) * w * 0.5, d = [dx, dy, dz] as const
  b.face([a[0] + nx, a[1], a[2] + nz], d, [-nx * 2, 0, -nz * 2])
  b.face([a[0] + nx, a[1] - h, a[2] + nz], d, [0, h, 0])
  b.face([c[0] - nx, c[1] - h, c[2] - nz], [-dx, -dy, -dz], [0, h, 0])
  if (b.q.tier) b.face([a[0] - nx, a[1] - h, a[2] - nz], d, [nx * 2, 0, nz * 2])
}

/** Window pane facing +z with normalised coordinates (see patchPane). */
export function pane(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number) {
  b.begin((x0 + x1) / 2, y0, z)
  const v = [b.v(x0, y0, z, 0, 0, 1, -1, 2), b.v(x1, y0, z, 0, 0, 1, 1, 2), b.v(x1, y1, z, 0, 0, 1, 1, 3), b.v(x0, y1, z, 0, 0, 1, -1, 3)]
  b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3])
}
export type Win = Proto[]
/** Rectangular window facing +z, centre-bottom at the origin; one prototype per light level. */
export function windowProto(b: Builder, w: number, h: number, frame: string, tint: number, nx = 1, ny = 1): Win {
  return LIT.map(l => b.proto(() => {
    const t = 0.075, d = 0.07
    b.use('deck/pane', l); pane(b, -w / 2, w / 2, 0, h, 0.018)
    b.use(frame, tint)
    if (!b.q.tier) {
      // Four flat strips are enough at this distance.
      b.face([-w / 2 - t, -t, 0.03], [w + 2 * t, 0, 0], [0, t, 0], 9); b.face([-w / 2 - t, h, 0.03], [w + 2 * t, 0, 0], [0, t, 0], 9)
      b.face([-w / 2 - t, 0, 0.03], [t, 0, 0], [0, h, 0], 9); b.face([w / 2, 0, 0.03], [t, 0, 0], [0, h, 0], 9)
      if (nx > 1) b.face([-0.025, 0, 0.03], [0.05, 0, 0], [0, h, 0], 9)
      return
    }
    const o = { skip: 'z', cut: 9 }
    b.box(-w / 2 - t, w / 2 + t, h, h + t, 0, d, o).box(-w / 2 - t - 0.03, w / 2 + t + 0.03, -t, 0, 0, d + 0.04, o)
    b.box(-w / 2 - t, -w / 2, 0, h, 0, d, { ...o, skip: 'zyY', turn: true }).box(w / 2, w / 2 + t, 0, h, 0, d, { ...o, skip: 'zyY', turn: true })
    for (let i = 1; i < nx; i++) b.box(-w / 2 + (w * i) / nx - 0.02, -w / 2 + (w * i) / nx + 0.02, 0, h, 0, 0.045, { ...o, skip: 'zyY', turn: true })
    for (let i = 1; i < ny; i++) b.box(-w / 2, w / 2, (h * i) / ny - 0.02, (h * i) / ny + 0.02, 0, 0.045, { ...o, skip: 'zxX' })
  }))
}
/** Tall window with a round head. */
export function archProto(b: Builder, w: number, h: number, frame: string, tint: number): Win {
  const r = w / 2, n = b.seg(10, 6), arc: [number, number][] = [[r, 0]]
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; arc.push([Math.cos(a) * r, h - r + Math.sin(a) * r]) }
  arc.push([-r, 0])
  return LIT.map(l => b.proto(() => {
    b.use('deck/pane', l).begin()
    const c = b.v(0, h * 0.45, 0.018, 0, 0, 1, 0, 2.45), f = arc.map(p => b.v(p[0], p[1], 0.018, 0, 0, 1, p[0] / r, 2 + p[1] / h))
    for (let i = 0; i < f.length; i++) b.tri(c, f[i], f[(i + 1) % f.length])
    b.use(frame, tint).tube(arc.map(p => [p[0], p[1], 0.03] as const), 0.05, b.q.tier ? 5 : 3)
    const o = { skip: 'z', cut: 9 }
    b.box(-r - 0.08, r + 0.08, -0.08, 0, 0, 0.1, o).box(-0.022, 0.022, 0, h, 0, 0.045, { ...o, turn: true }).box(-r, r, h - r - 0.02, h - r + 0.03, 0, 0.045, o)
    if (b.q.tier) b.box(-r, r, (h - r) * 0.5 - 0.018, (h - r) * 0.5 + 0.018, 0, 0.04, o)
  }))
}
/** Pick a light level: most windows are lit, some dim, a few dark. */
export const lit = (i: number) => { const r = rand(i); return r < 0.42 ? 0 : r < 0.7 ? 1 : r < 0.86 ? 2 : 3 }
/** Stations from a to b (towards the bow), closer together where the plan rounds in. */
export const stationsBow = (a: number, b: number, step = 2) => {
  const n = Math.max(2, Math.round((b - a) / step)), o: number[] = []
  for (let i = 0; i <= n; i++) o.push(a + (b - a) * (1 - (1 - i / n) ** 1.25))
  return o
}
