/** Boiler room No. 6: an athwartship stokehold between two rows of Scotch boilers. */
import type { Zone } from '../core/world.ts'
import { material, type Builder } from '../core/kit.ts'
import type { PersonOpts } from './people.ts'
import { ROOM } from '../core/plan.ts'
import { travel } from '../play/travel.ts'
import { Faces, PI, gaugeFace, mix, ring } from './bridgeKit.ts'
import { Fires } from './boilerFire.ts'

material('boiler/shell', { meters: 2.4, bump: 1, glsl: /* glsl */ `
float seam(float a){ return abs(fract(a+.5)-.5); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float y=p.y*2., row=floor(y), x=p.x*2.+.5*row;
  float dx=seam(x)/2., dy=seam(y)/2.;
  vec2 q=vec2(fract(p.x*36.)-.5, 0.), w=vec2(fract(p.y*36.)-.5, 0.);
  float a=length(vec2(q.x,(abs(dy-.016)-.0)*36.)), b=length(vec2((dx-.014)*36.,w.x));
  float riv=max(smoothstep(.34,.2,a),smoothstep(.34,.2,b));
  float lap=max(smoothstep(.034,.030,dy),smoothstep(.030,.026,dx));
  float n=fbm(p*5.,vec2(5.)), f=fbm(p*32.,vec2(32.)), st=fbm(vec2(p.x*26.,p.y*2.),vec2(26.,2.));
  float rust=smoothstep(.46,.82,f*.35+n*.3+st*.4+.1*lap);
  c=mix(vec3(.20,.195,.19),vec3(.095,.093,.094),n); c=mix(c,vec3(.18,.105,.065),rust*.75); c*=.7+.6*f;
  c+=riv*.06; c*=1.-.5*smoothstep(.004,.0,min(dx,dy));
  h=.004*lap+.007*riv+.0012*f; r=.5+.3*rust+.15*f; m=.35*(1.-rust); }` })
material('boiler/plate', { meters: 1.4, bump: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*18.; vec2 i=floor(q), f=fract(q)-.5; float k=mod(i.x+i.y,2.)<.5?1.:-1.;
  vec2 d=vec2(f.x+k*f.y,f.x-k*f.y)*.7071; float t=smoothstep(1.,.75,length(d/vec2(.42,.11)));
  float s=min(abs(fract(p.x*1.+.5)-.5),abs(fract(p.y*2.+.5)-.5)*.5), j=smoothstep(.0045,.0025,s);
  float n=fbm(p*4.,vec2(4.)), g=fbm(p*40.,vec2(40.)), dust=smoothstep(.38,.72,n);
  c=mix(vec3(.30,.29,.28),vec3(.055,.053,.052),dust*.85)*(.7+.6*g); c+=t*.16*(1.-dust); c*=1.-.85*j;
  h=.0045*t*(1.-.5*dust)-.006*j+.0008*g; r=mix(.34,.85,dust)+.15*g-.1*t; m=.55*(1.-dust); }` })
material('boiler/iron', { meters: 0.7, bump: 0.8, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*4.,vec2(4.)), f=fbm(p*34.,vec2(34.)), w=smoothstep(.55,.8,fbm(p*9.+3.,vec2(9.)));
  c=mix(vec3(.15,.145,.14),vec3(.075,.072,.07),n)*(.6+.8*f); c=mix(c,vec3(.17,.10,.06),w*.5);
  h=.003*f; r=.42+.35*n; m=.3; }` })
material('boiler/coal', { meters: 0.9, bump: 1.3, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*15., i=floor(q), f=fract(q); float d1=9.,d2=9.; vec2 id=vec2(0.),dv=vec2(0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), o=mod(i+g,15.); vec2 v=g+vec2(hash(o),hash(o+5.))-f; float d=dot(v,v); if(d<d1){ d2=d1; d1=d; id=o; dv=v; } else if(d<d2) d2=d; }
  float e=sqrt(d2)-sqrt(d1), k=hash(id+2.), n=fbm(p*30.,vec2(30.)); vec2 w=vec2(hash(id+3.),hash(id+4.))-.5;
  c=vec3(.036,.035,.038)*(.7+.6*k)*(.6+.8*n)*mix(.6,1.,smoothstep(.0,.3,e));
  h=.022*smoothstep(0.,.35,e)+.11*dot(dv,w)+.02*k; r=.22+.5*hash(id+9.); m=0.; }` })
material('boiler/lag', { meters: 1.2, bump: 0.8, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*5.,vec2(5.)), g=fbm(p*vec2(40.,40.),vec2(40.)), b=abs(fract(p.y*2.)-.5), k=smoothstep(.035,.025,b);
  c=mix(vec3(.46,.43,.37),vec3(.17,.14,.11),smoothstep(.35,.8,n)); c*=.8+.4*g; c*=1.-.45*k;
  h=.004*k+.002*g; r=.88; m=0.; }` })

const [X0, X1, Y, Y1, Z0, Z1] = ROOM.boiler
/** Boiler fronts, radius, height of the axis, positions across the ship. */
const FA = 54.2, FF = 59.8, R = 2.4, CY = 2.86, BZ = [-8.8, -3.7, 3.7, 8.8]
/** Furnaces of one front: local x, height. */
const FUR = [[-1.32, 1.72], [0, 1.08], [1.32, 1.72]] as const
/** Doors standing open: [row 0 aft / 1 forward, boiler, furnace]. */
const OPEN: [number, number, number][] = [[0, 0, 1], [0, 1, 2], [0, 1, 1], [0, 2, 0], [0, 3, 1], [1, 0, 0], [1, 1, 1], [1, 2, 2], [1, 2, 1], [1, 3, 0]]

export const PEOPLE: PersonOpts[] = [
  { kind: 'stoker', x: 55.75, y: Y, z: -3.7, yaw: PI, pose: 'work', seed: 51 },
  { kind: 'stoker', x: 58.3, y: Y, z: -3.6, yaw: 0, pose: 'work', seed: 52 },
  { kind: 'stoker', x: 55.8, y: Y, z: 5.0, yaw: PI, pose: 'work', seed: 53 },
  { kind: 'stoker', x: 58.2, y: Y, z: 3.7, yaw: 0.1, pose: 'work', seed: 54 },
  { kind: 'stoker', x: 57.1, y: Y, z: 7, yaw: -PI / 2, pose: 'walk', seed: 55, path: [[57.1, 8.6], [56.9, -6.4]], speed: 0.9 },
  { kind: 'officer', x: 57.6, y: Y, z: 0.6, yaw: -2.2, pose: 'stand', seed: 56 },
]
let faces: Faces, fires: Fires, ajar: { g: unknown; blaze: Fires }[] = []
/** Fronts [row, boiler] whose middle door opens. */
const STANDS = [[0, 2], [1, 0], [1, 3]], MID = 1

/** Four-sided duct between two rectangles [cx, y, cz, halfX, halfZ]. */
function duct(b: Builder, p: readonly (readonly [number, number, number, number, number])[]) {
  const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
  for (let s = 0; s < 4; s++) {
    const a = c[s], e = c[(s + 1) % 4], n = 3
    b.sheet(p.map(q => Array.from({ length: n + 1 }, (_, i) => [q[0] + mix(a[0], e[0], i / n) * q[3], q[1], q[2] + mix(a[1], e[1], i / n) * q[4]] as const)))
  }
}
const half = (r: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * PI; return [Math.cos(t) * r, Math.sin(t) * r] as const })

/** Hand wheel facing +z. */
function hand(b: Builder, r: number, z: number) {
  const low = !b.q.tier
  b.tube(ring(r, low ? 8 : 14, z), 0.012, low ? 3 : 5, true)
  b.rod([-r, 0, z], [r, 0, z], 0.009, 3).rod([0, -r, z], [0, r, z], 0.009, 3)
}
/** Everything the eight fronts share; local frame: front plane z = 0 facing +z, floor y = 0. */
function boilerProto(b: Builder, seg: number) {
  return b.proto(() => {
    const N = seg * 4
    b.sky(0).use('boiler/shell', 0xb9b4b0).at(0, CY, 0, () => {
      b.lathe(b.q.tier ? [[R, -6], [R, -4], [R, -2.6], [R, -1.5], [R, -0.7], [R, -0.06], [R - 0.05, 0]] : [[R, -6], [R, -2.4], [R, -0.9], [R - 0.05, 0]], N)
      b.tint(0x8f8a86).lathe([[R + 0.05, -0.2], [R + 0.05, -0.05], [R - 0.06, 0.03], [R - 0.14, 0.03], [R - 0.14, 0]], N)
    }, 0, PI / 2)
    // Front plate: a grid with the furnace mouths left out (the cast rings hide the steps)
    b.use('boiler/shell', 0xe6e0da)
    const plate = (y0: number, y1: number, rows: number, cols: number) => {
      b.begin()
      const o: number[] = []
      for (let j = 0; j <= rows; j++) { const y = mix(y0, y1, j / rows), c = Math.sqrt(Math.max(0, (R - 0.04) ** 2 - (y - CY) ** 2)); for (let i = 0; i <= cols; i++) { const x = (i / cols * 2 - 1) * c; o.push(b.v(x, y, 0.002, 0, 0, 1, x, y)) } }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const y = mix(y0, y1, (j + 0.5) / rows), x = ((i + 0.5) / cols * 2 - 1) * Math.sqrt((R - 0.04) ** 2 - (y - CY) ** 2), p = j * (cols + 1) + i
        if (FUR.some(f => Math.hypot(f[0] - x, f[1] - y) < (b.q.tier ? 0.56 : 0.6))) continue
        b.tri(o[p], o[p + 1], o[p + cols + 2]); b.tri(o[p], o[p + cols + 2], o[p + cols + 1])
      }
    }
    if (b.q.tier) plate(CY - R + 0.04, 2.38, 14, 34); else plate(CY - R + 0.04, 2.38, 13, 26)
    plate(2.38, CY + R - 0.04, 4, 8)
    // Saddles
    b.use('boiler/iron').box(-1.6, 1.6, 0, 0.62, -0.9, -0.6, { skip: 'yY' }).box(-1.6, 1.6, 0, 0.62, -5.4, -5.1, { skip: 'yY' })
    b.use('boiler/shell', 0x5b5654).face([-R, 0, -0.35], [2 * R, 0, 0], [0, 0.6, 0], 1)
    // Furnace fronts: cast ring, ash pit with damper
    for (const [x, y] of FUR) b.at(x, y, 0, () => {
      b.use('boiler/iron', 0xd8cfc8).at(0, 0, 0, () => b.lathe([[0.69, 0], [0.69, 0.09], [0.6, 0.13], [0.5, 0.13], [0.46, 0.1], [0.46, -0.1]], seg * 2), 0, PI / 2)
      if (b.q.tier > 1) for (let i = 0; i < 14; i++) { const t = (i / 14) * 2 * PI; b.ball(Math.cos(t) * 0.55, Math.sin(t) * 0.55, 0.13, 0.021, 5) }
      b.prism(half(0.47, Math.max(6, seg)).map(p => [-p[0], -p[1] - 0.03] as const), 0.07, 0.02)
      b.tint(0xa89f98).box(-0.3, 0.3, -0.32, -0.1, 0.09, 0.115, { skip: 'z' })
      for (let i = 0; i < 4; i++) b.tint(0x3a3634).box(-0.25, 0.25, -0.295 + i * 0.048, -0.275 + i * 0.048, 0.112, 0.12, { skip: 'z' })
      b.tint(0xffffff).box(-0.46, 0.46, -0.05, 0.0, 0.06, 0.2, { skip: 'z' })
    })
    // Smoke box with its doors
    b.use('boiler/shell', 0x9d9792).prism([[-1.78, 2.62], [1.78, 2.62], [2.0, 3.05], [2.0, 3.7], [1.6, 4.7], [-1.6, 4.7], [-2.0, 3.7], [-2.0, 3.05]], 0.55, 0)
    duct(b, [[0, 4.7, 0.05, 1.6, 0.5], [0, 5.5, -0.15, 1.3, 0.55], [0, 7.4, -1.1, 1.05, 0.7], [0, 10, -2.2, 0.9, 0.8]])
    for (const x of [-1.16, 0, 1.16]) {
      const hh = x ? 1.42 : 1.72
      b.use('boiler/iron', 0xc9c2bc).box(x - 0.53, x + 0.53, 2.78, 2.78 + hh, 0.55, 0.585, { skip: 'z', cut: 0.6 })
      b.tint(0xffffff)
      for (const y of [0.3, hh - 0.3]) b.box(x - 0.56, x + 0.36, 2.78 + y - 0.035, 2.78 + y + 0.035, 0.585, 0.605, { skip: 'z' }).rod([x - 0.55, 2.78 + y - 0.08, 0.6], [x - 0.55, 2.78 + y + 0.08, 0.6], 0.03, b.q.tier ? 7 : 3)
      b.at(x + 0.4, 2.78 + hh / 2, 0.585, () => { hand(b, 0.09, 0.07); b.rod([0, 0, 0], [0, 0, 0.09], 0.018, 5) })
      if (b.q.tier) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.ball(x + s * 0.49, 2.9 + i * (hh - 0.24) / 5, 0.587, 0.018, 5)
    }
    // Water gauges, test cocks, feed pipe
    for (const s of [-1, 1]) {
      const x = s * 0.68
      b.use('brass', 0xb8a68a).rod([x, 1.72, 0.12], [x, 2.36, 0.12], 0.02, 7)
      for (const y of [1.72, 2.36]) b.rod([x, y, 0], [x, y, 0.15], 0.018, 6).ball(x, y, 0.13, 0.036, b.q.tier ? 7 : 4).rod([x - 0.06, y, 0.16], [x + 0.06, y, 0.16], 0.008, 4)
      b.use('boiler/iron').tube([[s * 2.02, 2.4, 0], [s * 2.02, 2.4, 0.16], [s * 2.05, 2.75, 0.22], [s * 2.12, 3.4, 0.22], [s * 2.12, 6.6, 0.1]], 0.055, b.q.tier ? seg : 4)
      b.use('brass', 0xb8a68a).at(s * 2.12, 3.5, 0.22, () => { b.lathe([[0.056, -0.12], [0.085, -0.1], [0.085, 0.1], [0.056, 0.12]], seg); b.rod([0, 0, 0.05], [0, 0, 0.2], 0.014, 6); b.use('boiler/iron', 0xc0382a).tube(ring(0.1, 12, 0.2), 0.012, 5, true).rod([-0.1, 0, 0.2], [0.1, 0, 0.2], 0.008, 4).rod([0, -0.1, 0.2], [0, 0.1, 0.2], 0.008, 4) })
    }
    b.use('brass', 0xb8a68a).at(0, 4.58, 0.55, () => b.lathe([[0.17, 0], [0.17, 0.05], [0.15, 0.065]], seg * 2), 0, PI / 2)
    b.tube([[0, 4.75, 0.58], [0, 4.95, 0.5], [0.12, 5.3, 0.2]], 0.014)
    // Steam stop valve and rise to the main
    b.use('boiler/lag').tube([[0.9, 4.9, -1.0], [0.9, 5.6, -0.9], [0.9, 6.15, -0.4], [0.9, 6.45, 0.35]], 0.13, seg)
    b.use('boiler/iron').at(0.9, 5.45, -0.92, () => b.lathe([[0.13, -0.16], [0.21, -0.14], [0.21, -0.08], [0.17, 0], [0.21, 0.08], [0.21, 0.14], [0.13, 0.16]], seg))
  })
}
/** Closed or open fire door in the furnace frame. hinge: side of the hinge in local x. */
function fireDoor(b: Builder, open: boolean, hinge: number, seg: number) {
  const leaf = () => {
    // Hinged at x = 0, leaf extends towards -hinge.
    b.use('boiler/iron', open ? 0xf0e0d4 : 0xcfc6be).prism(half(0.5, Math.max(8, seg)).map(p => [p[0] - hinge * 0.45, p[1]] as const), 0.045, 0)
    b.tint(0xffffff).box(-0.45 - 0.44, -0.45 + 0.44, 0.1, 0.16, 0.045, 0.065, { skip: 'z' })
    b.box(-hinge * 0.8 - 0.05, -hinge * 0.8 + 0.05, 0.1, 0.14, 0.06, 0.12)
    for (let i = 0; i < 3; i++) b.tint(0x4a4440).box(-hinge * 0.45 - 0.15 + i * 0.12, -hinge * 0.45 - 0.09 + i * 0.12, 0.22, 0.3, 0.045, 0.052, { skip: 'z' })
  }
  b.at(hinge * 0.46, 0, 0.13, () => { leaf() }, open ? hinge * 1.95 : 0)
  b.use('boiler/iron').rod([hinge * 0.47, -0.02, 0.16], [hinge * 0.47, 0.34, 0.16], 0.026, 7)
}
function room(b: Builder, seg: number) {
  const z0 = Z0 + 0.1, z1 = Z1 - 0.1
  b.sky(0).use('boiler/plate').face([X0, Y, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1], b.q.tier ? 0.45 : 0.75)
  // Ship's side bunkers and transverse bulkheads
  const wall = (w: number, h = 10) => {
    b.use('boiler/shell', 0xa7a09a).face([0, 0, 0], [w, 0, 0], [0, h, 0], 0.8)
    b.use('boiler/iron', 0x9a938d)
    for (let x = 0.6; x < w; x += 1.5) b.box(x - 0.05, x + 0.05, 0, h, 0, 0.14, { skip: 'zyY', cut: 0.9 })
  }
  b.at(X1, Y, z1, () => wall(X1 - X0), PI); b.at(X0, Y, z0, () => wall(X1 - X0))
  b.at(X0 + 0.05, Y, Z1, () => wall(Z1 - Z0), PI / 2); b.at(X1 - 0.05, Y, Z0, () => wall(Z1 - Z0), -PI / 2)
  // Deckhead far above, almost lost in the dark
  b.use('boiler/shell', 0x55504c).face([X0, Y1 - 0.05, Z0], [X1 - X0, 0, 0], [0, 0, Z1 - Z0], 2)
  b.use('boiler/iron', 0x8a837e); for (let z = -10; z <= 10; z += 2) b.box(X0, X1, Y1 - 0.4, Y1 - 0.05, z - 0.06, z + 0.06, { skip: 'YxX', cut: 1.5 })
  b.floor(X0, X1, Z0, Z1, Y, Y, 'x', 'steel')
  b.wall(X0, z0 + 0.14, X1, z0 + 0.14, Y, Y + 5); b.wall(X0, z1 - 0.14, X1, z1 - 0.14, Y, Y + 5); b.wall(X0 + 0.2, Z0, X0 + 0.2, Z1, Y, Y + 5); b.wall(X1 - 0.2, Z0, X1 - 0.2, Z1, Y, Y + 5)

  // --- watertight doors at the ends of the middle passage
  for (const s of [-1, 1]) b.at(s < 0 ? X0 + 0.05 : X1 - 0.05, Y, 0, () => {
    b.use('boiler/iron', 0xe8dfd6).box(-0.85, -0.65, 0, 3.6, 0.05, 0.24, { skip: 'zy', cut: 0.6 }).box(0.65, 0.85, 0, 3.6, 0.05, 0.24, { skip: 'zy', cut: 0.6 }).box(-0.85, 0.85, 3.6, 3.75, 0.05, 0.24, { skip: 'z' })
    const y = s < 0 ? 0 : 1.35
    b.use('boiler/shell', 0xe0d8d0).box(-0.66, 0.66, y, y + 1.95, 0.08, 0.17, { skip: 'z', cut: 0.5 })
    b.use('boiler/iron', 0xf0e8e0); for (let i = 0; i < 4; i++) b.box(-0.64, 0.64, y + 0.2 + i * 0.5, y + 0.28 + i * 0.5, 0.17, 0.21, { skip: 'z' })
    if (y) b.use('matte', 0x060505).face([-0.66, 0, 0.16], [1.32, 0, 0], [0, 1.4, 0])
    b.use('brass', 0xb8a68a).rod([0.4, y + 1.9, 0.2], [0.4, 3.9, 0.2], 0.03, 8); b.at(0.4, 3.3, 0.2, () => b.lathe([[0.09, -0.12], [0.1, 0], [0.09, 0.12]], 10))
    b.use('boiler/iron').tube([[-1.05, 0, 0.12], [-1.05, 2.6, 0.12], [-1.05, 3.4, 0.12]], 0.03)
    b.lamp(0, 3.0, 1.4, 1.7, 0xffe6c4, 5.4)
    b.use('boiler/iron').at(0, 4.05, 0.3, () => b.lathe([[0.16, -0.05], [0.12, 0.04], [0.03, 0.08]], seg)); b.use('lamp', 0xffd8b0).ball(0, 3.98, 0.3, 0.065, 8)
  }, s < 0 ? PI / 2 : -PI / 2)
}
function overhead(b: Builder, seg: number) {
  b.sky(0)
  for (const [x, s] of [[FA, 1], [FF, -1]]) {
    // Gallery in front of the smoke boxes
    const a = x + s * 0.62, e = x + s * 1.5, lo = Math.min(a, e), hi = Math.max(a, e)
    b.use('boiler/iron', 0xd0c6be)
    b.box(lo, hi, Y + 5.2, Y + 5.32, Z0 + 0.2, Z0 + 0.26).box(lo - 0.03, lo + 0.03, Y + 5.2, Y + 5.34, Z0 + 0.1, Z1 - 0.1, { cut: 1 }).box(hi - 0.03, hi + 0.03, Y + 5.2, Y + 5.34, Z0 + 0.1, Z1 - 0.1, { cut: 1 })
    const st = b.q.tier ? 0.11 : 0.55
    for (let z = Z0 + 0.3; z < Z1 - 0.2; z += st) b.box(lo + 0.03, hi - 0.03, Y + 5.29, Y + 5.32, z - 0.013, z + 0.013, { skip: 'xX' })
    for (let z = Z0 + 0.4; z < Z1; z += 1.85) b.rod([e, Y + 5.3, z], [e, Y + 6.35, z], 0.02, 5).ball(e, Y + 6.35, z, 0.034, 6).box(lo - (s > 0 ? 0.6 : 0), hi + (s < 0 ? 0.6 : 0), Y + 5.1, Y + 5.2, z - 0.03, z + 0.03)
    for (const y of [5.82, 6.33]) b.rod([e, Y + y, Z0 + 0.1], [e, Y + y, Z1 - 0.1], 0.017, 5)
    // Lagged steam main with flanges, thinner lines below it
    b.use('boiler/lag').tube(Array.from({ length: 12 }, (_, i) => [x + s * 0.35, Y + 6.62, Z0 + 0.1 + (i / 11) * (Z1 - Z0 - 0.2)] as const), 0.24, seg * 2)
    b.use('boiler/iron'); for (let z = -10; z <= 10; z += 2.5) b.at(x + s * 0.35, Y + 6.62, z, () => b.lathe([[0.24, -0.06], [0.33, -0.05], [0.33, 0.05], [0.24, 0.06]], seg * 2), 0, PI / 2)
    b.use('paint', 0x6c2a1c).tube([[x + s * 0.55, Y + 5.0, Z0 + 0.1], [x + s * 0.55, Y + 5.0, 0], [x + s * 0.55, Y + 5.0, Z1 - 0.1]], 0.045, 7)
  }
  // Ventilating trunks reaching down into the stokehold
  for (const z of [-5.9, 1.2, 8.3]) {
    b.use('boiler/shell', 0xb4ada6).at(57, Y, z, () => b.lathe([[0.62, 4.15], [0.42, 4.6], [0.38, 5], [0.38, 7], [0.38, 10]], seg * 2))
    b.use('matte', 0x0a0807).at(57, Y, z, () => b.disc(0, 4.3, 0, 0.5, 14, false))
    b.use('boiler/iron').at(57, Y + 4.95, z, () => b.lathe([[0.39, -0.05], [0.44, -0.04], [0.44, 0.04], [0.39, 0.05]], seg * 2))
  }
  // Faint light bounced around the hall, so that shapes stay readable
  for (const z of [-7, 0, 7]) b.lamp(57, Y + 5.6, z, 0.5, 0xc9a48c, 9)
  // Caged lamps
  for (const [x, z] of [[56.1, -8.6], [57.9, -2.2], [56.1, 4.6], [57.4, 10.2]]) {
    b.use('boiler/iron').rod([x, Y + 4.05, z], [x, Y + 7, z], 0.012, 4).at(x, Y + 3.95, z, () => { b.lathe([[0.2, -0.07], [0.15, 0.02], [0.05, 0.08], [0.03, 0.14]], seg); if (b.q.tier) for (let i = 0; i < 4; i++) { const t = (i / 4) * PI; b.tube([[Math.cos(t) * 0.09, -0.02, Math.sin(t) * 0.09], [Math.cos(t) * 0.08, -0.15, Math.sin(t) * 0.08], [0, -0.21, 0], [-Math.cos(t) * 0.08, -0.15, -Math.sin(t) * 0.08], [-Math.cos(t) * 0.09, -0.02, -Math.sin(t) * 0.09]], 0.005, 4) } })
    b.use('lamp', 0xffe2bc).ball(x, Y + 3.86, z, 0.06, 8, 1.3)
    b.lamp(x, Y + 3.5, z, 1.7, 0xfff0dc, 6.6)
  }
}
/** Escape ladder on a side wall, up into the casing. */
function ladder(b: Builder, x: number, s: number) {
  const z = s > 0 ? Z1 - 0.5 : Z0 + 0.5
  b.use('boiler/iron', 0xf5ece2)
  for (const e of [-0.24, 0.24]) b.box(x + e - 0.018, x + e + 0.018, Y, Y + 9.9, z - 0.035, z + 0.035, { cut: 1 })
  for (let y = 0.3; y < 9.8; y += 0.3) b.rod([x - 0.24, Y + y, z], [x + 0.24, Y + y, z], 0.014, 5)
  b.solid(x - 0.27, x + 0.27, Y, Y + 3, Math.min(z, z + s * 0.4), Math.max(z, z + s * 0.4))
}
function heap(b: Builder, x: number, z: number, rx: number, rz: number, h: number, seed: number, seg: number) {
  const n = seg * 2, m = Math.max(5, seg)
  const rnd = (i: number) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5; return v - Math.floor(v) }
  b.use('boiler/coal')
  b.sheet(Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * 2 * PI, k = j / m, w = (1 + 0.16 * Math.sin(t * 3 + seed) + 0.1 * Math.sin(t * 7 + seed * 2)) * (1 - k)
    const y = h * (1 - (1 - k) ** 1.6 * 1) * (j ? 1 : 0) + (j && j < m ? (rnd((i % n) * 17 + j * 3) - 0.5) * 0.09 : 0)
    return [x + Math.cos(t) * rx * w, Y + Math.max(0, y), z - Math.sin(t) * rz * w] as const
  })))
  for (let i = 0; i < (b.q.tier ? 26 : 10); i++) {
    const t = rnd(i) * 2 * PI, k = 0.75 + rnd(i + 50) * 0.55, s = 0.035 + rnd(i + 90) * 0.055
    b.at(x + Math.cos(t) * rx * k, Y + s * 0.6 + Math.max(0, 1 - k) * h, z - Math.sin(t) * rz * k, () => b.box(-s, s, -s * 0.7, s * 0.7, -s * 0.8, s * 0.8), rnd(i + 7) * 3, rnd(i + 8), rnd(i + 9))
  }
}
function gear(b: Builder, seg: number) {
  b.sky(0)
  heap(b, 57.3, 10.75, 1.25, 1.15, 1.0, 1, seg); heap(b, 57.5, -10.85, 1.6, 0.95, 0.95, 2, seg)
  heap(b, 54.7, -6.25, 0.55, 0.8, 0.5, 3, seg); heap(b, 59.3, 6.25, 0.55, 0.85, 0.55, 4, seg); heap(b, 54.65, 6.3, 0.45, 0.7, 0.4, 5, seg); heap(b, 59.4, -6.2, 0.45, 0.6, 0.35, 6, seg)
  b.solid(56.3, 58.4, Y, Y + 0.9, 10.1, 11.4); b.solid(56.2, 58.8, Y, Y + 0.9, -11.4, -10.2)
  for (const [x, z] of [[54.6, -6.25], [59.4, 6.25], [54.6, 6.3], [59.45, -6.2]]) b.solid(x - 0.4, x + 0.4, Y, Y + 0.6, z - 0.5, z + 0.5)
  // Bunker doors over the heaps
  for (const s of [-1, 1]) b.at(57.4, Y, s > 0 ? Z1 - 0.1 : Z0 + 0.1, () => {
    b.use('matte', 0x050404).face([-0.7, 0, 0.02], [1.4, 0, 0], [0, 1.7, 0]); b.use('boiler/iron', 0xe8dfd6).box(-0.8, -0.68, 0, 3.4, 0, 0.2, { skip: 'zy', cut: 0.6 }).box(0.68, 0.8, 0, 3.4, 0, 0.2, { skip: 'zy', cut: 0.6 })
    b.use('boiler/shell', 0xd8d0c8).box(-0.7, 0.7, 1.6, 3.2, 0.05, 0.12, { skip: 'z', cut: 0.5 }); b.use('boiler/iron').rod([0, 3.2, 0.1], [0, 5, 0.1], 0.025)
  }, s > 0 ? PI : 0)
  const barrow = b.proto(() => {
    b.use('boiler/shell', 0xd2c8c0)
    duct(b, [[0, 0.3, 0, 0.36, 0.22], [0, 0.72, 0, 0.52, 0.34]]); b.face([-0.36, 0.3, -0.22], [0.72, 0, 0], [0, 0, 0.44])
    b.use('boiler/iron').tube([[-0.52, 0.72, 0.34], [0.52, 0.72, 0.34], [0.52, 0.72, -0.34], [-0.52, 0.72, -0.34]], 0.014, 5, true)
    for (const s of [-1, 1]) b.tube([[0.55, 0.22, s * 0.05], [0.3, 0.27, s * 0.22], [-0.5, 0.38, s * 0.28], [-1.05, 0.56, s * 0.3]], 0.02, 6).rod([-0.34, 0.32, s * 0.25], [-0.42, 0, s * 0.27], 0.017)
    b.at(0.56, 0.2, 0, () => { b.lathe([[0.2, -0.03], [0.2, 0.03], [0.16, 0.03], [0.16, -0.03]], seg * 2); b.box(-0.17, 0.17, -0.02, 0.02, -0.015, 0.015).box(-0.015, 0.015, -0.02, 0.02, -0.17, 0.17) }, 0, PI / 2)
    b.use('boiler/coal').sheet(Array.from({ length: 5 }, (_, j) => Array.from({ length: 7 }, (_, i) => [-0.49 + i * 0.163, 0.66 + 0.2 * Math.sin((i / 6) * PI) * Math.sin((j / 4) * PI) + ((i * 7 + j * 5) % 3) * 0.02, 0.32 - j * 0.16] as const)))
  })
  b.stamp(barrow, 56.15, Y, -7.0, -1.25); b.stamp(barrow, 57.9, Y, 6.4, 2.0)
  b.solid(55.7, 56.6, Y, Y + 0.75, -7.6, -6.4); b.solid(57.4, 58.4, Y, Y + 0.75, 5.8, 7.0)
  const shovel = b.proto(() => {
    b.use('bridge/teak', 0x8c8278).rod([0, 0.3, 0], [0, 1.02, 0], 0.017, 6).rod([-0.06, 1.04, 0], [0.06, 1.04, 0], 0.015, 6)
    b.use('steel', 0xa09890).box(-0.13, 0.13, 0, 0.32, -0.006, 0.006).box(-0.13, -0.12, 0, 0.3, 0, 0.045).box(0.12, 0.13, 0, 0.3, 0, 0.045)
  })
  for (const [x, z, ry, tilt] of [[54.62, -5.55, 1.4, -0.2], [59.3, 5.3, -1.5, -0.22], [59.42, -5.4, -1.7, -0.2], [54.7, 5.4, 1.7, -0.24], [58.2, 10.9, 3.0, -0.25]]) b.stamp(shovel, x, Y + 0.02, z, ry, 1, tilt)
  // Slices and rakes leaning beside the fronts, buckets
  for (const [x, s, z] of [[FA, 1, 1.05], [FF, -1, -1.0]]) for (let i = 0; i < 4; i++) {
    const q = z + i * 0.11
    b.use('boiler/iron', 0xf0e6dc).rod([x + s * 0.75, Y + 0.02, q], [x + s * 0.08, Y + 2.9, q + 0.1], 0.013, 5)
    if (i % 2) b.box(x + s * 0.75 - 0.03, x + s * 0.75 + 0.03, Y, Y + 0.1, q - 0.1, q + 0.1)
  }
  for (const [x, z] of [[55.0, 0.75], [58.9, -1.5], [55.1, 9.9]]) b.use('steel', 0x8c857e).at(x, Y, z, () => { b.lathe([[0.12, 0], [0.16, 0.3], [0.165, 0.3], [0.15, 0.28], [0.11, 0.03]], seg * 2); b.use('boiler/iron').tube([[-0.16, 0.29, 0], [-0.1, 0.42, 0], [0.1, 0.42, 0], [0.16, 0.29, 0]], 0.007) })

  // --- end wall: stoking indicator, telegraph, gauges
  b.at(58.75, Y, Z1 - 0.1, () => {
    b.use('boiler/iron', 0xe8ded4).box(-0.45, 0.45, 1.25, 2.75, 0.14, 0.2, { skip: 'z', cut: 0.5 })
    b.use('brass', 0xb8a68a).at(0, 2.28, 0.2, () => b.lathe([[0.34, 0], [0.34, 0.09], [0.3, 0.115], [0.28, 0.1]], seg * 2), 0, PI / 2)
    b.at(0, 1.58, 0.2, () => b.lathe([[0.22, 0], [0.22, 0.09], [0.19, 0.11], [0.18, 0.1]], seg * 2), 0, PI / 2)
    b.at(0.02, 2.93, 0.2, () => b.lathe([[0.15, 0], [0.13, 0.05], [0.05, 0.08], [0.001, 0.085]], seg), 0, PI / 2)
    b.use('boiler/iron').tube([[-0.3, 2.75, 0.17], [-0.3, 7, 0.17]], 0.025).tube([[0.3, 2.75, 0.17], [0.3, 7, 0.17]], 0.025)
  }, PI)
  b.lamp(58.2, Y + 2.6, 10.2, 1.0, 0xffdcae, 3.4)
  faces.put('kilroy', 58.75, Y + 2.28, Z1 - 0.405, 0.56, 0.56, [0.6, 0, 0.12], PI, 0, 0, seg * 2)
  faces.put('orders', 58.75, Y + 1.58, Z1 - 0.402, 0.36, 0.36, [0.55, 0, 0.1], PI, 0, 0, seg * 2)
  faces.put('wtd', X0 + 0.2, Y + 2.9, -1.35, 0.7, 0.26, [0.45, 0, 0.04], PI / 2); faces.put('wtd', X1 - 0.2, Y + 2.9, 1.35, 0.7, 0.26, [0.45, 0, 0.04], -PI / 2)
}

export const boiler: Zone = {
  id: 'boiler', label: 'Kesselraum 6', bounds: [ROOM.boiler], margin: 0, enclosed: true, noShadow: true,
  *build(b, ctx) {
    const seg = b.seg(9, 6)
    faces = new Faces(b, 256, {
      steam: [0, 0, 192, 192, gaugeFace('STEAM LBS', 300, 0.71)],
      kilroy: [192, 0, 256, 256, (g, w) => {
        const c = w / 2
        g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, w); g.fillStyle = '#1b1613'
        g.font = `700 ${w * 0.075}px Georgia,serif`; g.fillText("KILROY'S", c, w * 0.33); g.fillText('STOKING', c, w * 0.62); g.fillText('INDICATOR', c, w * 0.7)
        g.font = `700 ${w * 0.13}px Georgia,serif`
        for (let i = 1; i <= 9; i++) { const t = (i / 9) * 2 * PI; g.fillText(String(i), c + Math.sin(t) * w * 0.4, c - Math.cos(t) * w * 0.4) }
        g.fillStyle = '#a3281a'; g.fillRect(c - w * 0.09, w * 0.39, w * 0.18, w * 0.17); g.fillStyle = '#fff'; g.fillText('4', c, w * 0.48)
      }],
      orders: [448, 0, 256, 256, (g, w) => {
        const c = w / 2, t = ['STOP', 'SLOW', 'HALF', 'FULL', 'FULL', 'HALF', 'SLOW']
        g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#1b1613'; g.lineWidth = 3
        t.forEach((s, i) => { const a = (i / 7) * 2 * PI, e = a + PI / 7; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(e) * w / 2, c - Math.cos(e) * w / 2); g.stroke(); g.save(); g.translate(c + Math.sin(a) * w * 0.35, c - Math.cos(a) * w * 0.35); g.rotate(a); g.font = `700 ${w * 0.085}px Georgia,serif`; g.fillText(s, 0, 0); g.restore() })
        g.strokeStyle = '#a3281a'; g.lineWidth = 9; const a = (3 / 7) * 2 * PI; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * w * 0.3, c - Math.cos(a) * w * 0.3); g.stroke()
      }],
      wtd: [704, 0, 256, 96, (g, w, h) => { g.fillStyle = '#7d1a12'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2e6cf'; g.font = `700 ${h * 0.26}px Georgia,serif`; g.fillText('WATERTIGHT', w / 2, h * 0.32); g.fillText('DOOR', w / 2, h * 0.68) }],
    })
    fires = new Fires(); ajar = []
    const unit = boilerProto(b, seg)
    yield
    for (const row of [0, 1]) for (let i = 0; i < 4; i++) {
      const x = row ? FF : FA, ry = row ? -PI / 2 : PI / 2, s = row ? -1 : 1
      b.stamp(unit, x, Y, BZ[i], ry)
      b.solid(Math.min(x, x - s * 6), Math.max(x, x - s * 6), Y, Y + 5, BZ[i] - R, BZ[i] + R)
      b.solid(Math.min(x, x + s * 0.2), Math.max(x, x + s * 0.2), Y, Y + 2.4, BZ[i] - 1.9, BZ[i] + 1.9)
      faces.put('steam', x + s * 0.612, Y + 4.58, BZ[i], 0.28, 0.28, [0.14, 0, 0.05], ry, 0, 0, seg * 2)
      b.at(x, Y, BZ[i], () => FUR.forEach(([fx, fy], f) => {
        const open = OPEN.some(o => o[0] === row && o[1] === i && o[2] === f), z = BZ[i] - s * fx
        // The middle doors of three fronts can be opened by the visitor.
        const stand = f === MID && !open ? STANDS.findIndex(o => o[0] === row && o[1] === i) : -1
        if (stand >= 0) {
          const shut = b.loose(() => b.at(fx, fy, 0, () => fireDoor(b, false, row ? 1 : -1, seg))), blaze = new Fires()
          blaze.furnace(x, Y + fy, z, s, true, i * 3 + f + row * 17); blaze.pool(x + s * 1.35, Y + 0.012, z, 1.5, i * 3 + f + row * 17)
          const leaf = b.part('stand' + stand, 0, 0, 0, () => {})
          ajar.push({ g: leaf, blaze })
          b.part('leaf' + stand, 0, 0, 0, () => b.at(fx, fy, 0, () => fireDoor(b, true, row ? 1 : -1, seg))).visible = false
          leaf.add(...blaze.meshes()); leaf.visible = false
          let on = false
          b.interact({ id: 'furnace' + (stand + 1), x, y: Y + 1, z, r: 2, label: () => on ? 'Feuertür schließen' : 'Feuertür öffnen', on: () => {
            on = !on; shut(!on); b.parts['leaf' + stand].visible = leaf.visible = on
            ctx.sound.play('valve', { x, y: Y + 1, z })
          } })
          b.spot('stand' + (stand + 1), x + s * 1.5, Y, z, s > 0 ? PI : 0)
        } else b.at(fx, fy, 0, () => fireDoor(b, open, row ? 1 : -1, seg))
        fires.furnace(x, Y + fy, z, s, open, i * 3 + f + row * 17)
        if (!open) return
        b.lamp(fx, fy + 0.1, 0.55, 1.5, 0xff9040, 1.9)
        b.lamp(fx, 1.0, 1.5, 1.15, 0xff7830, 4.2)
        fires.pool(x + s * 1.35, Y + 0.012, z, 1.5, i * 3 + f + row * 17)
      }), ry)
      yield
    }
    room(b, seg)
    yield
    overhead(b, seg)
    ladder(b, 55.35, 1); ladder(b, 55.35, -1)
    yield
    gear(b, seg)
    for (const [x, y, z, w, h] of [[54.9, 4.9, -6.3, 1.2, 3], [59.2, 5.2, 1.6, 1.4, 3.4], [55, 5, 6.2, 1.2, 3], [59.1, 2.9, -0.6, 0.9, 2.2], [55.2, 0.9, 2.4, 1.3, 1.6]]) fires.steam(x, Y + y, z, w, h, z * 3 + x)
    const g = b.part('fires', 0, 0, 0, () => {})
    g.add(...fires.meshes(), faces.mesh('boiler:faces'))
    for (const s of [1, -1]) b.interact({ id: s > 0 ? 'liftBoiler' : 'liftBoiler2', x: 55.35, y: Y + 1.2, z: s > 0 ? Z1 - 0.5 : Z0 + 0.5, r: 1.8, label: 'Leiter nach oben', on: () => void travel(ctx, 'lift') })
    b.spot('boiler', 56.75, Y, -9.3, PI / 2)
  },
  update(_dt, ctx) { faces.update(ctx) },
}
