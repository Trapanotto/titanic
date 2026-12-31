import type { Zone } from '../core/world.ts'
import type { Builder } from '../core/kit.ts'
import { material } from '../core/kit.ts'
import { DECK, ROOM } from '../core/plan.ts'
import { travel } from '../play/travel.ts'
import type { PersonOpts } from './people.ts'
import { arch, archWall, bouquet, cloth, contact, cover, crest, diningChair, finish, frameProf, hash, mould, palm, panel, tableLamp, type P2, type P3, type Prof } from './furniture.ts'
import { bowl } from './lounge.ts'

/** White plaster with interlaced Jacobean ribs; one tile is half a bay. */
material('dining/plaster', { meters: 2.125, bump: 1, glsl: /* glsl */ `
float rib(vec2 p){ vec2 q=p-.5, k=fract(p+.5)-.5, a=abs(q);
  float d=abs(length(q)-.27); d=min(d,abs(length(k)-.27)); d=min(d,abs(a.x+a.y-.5)); d=min(d,abs(max(abs(k.x),abs(k.y))-.12));
  d=min(d,max(min(a.x,a.y),.27-length(q))); return d; }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float d=rib(p), s=1.-smoothstep(.006,.015,d); vec2 q=p-.5,k=fract(p+.5)-.5;
  float l=min(length(q),length(k)), a=atan(l==length(q)?q.y:k.y,l==length(q)?q.x:k.x), f=1.-smoothstep(-.006,.006,l-.055-.016*cos(a*6.));
  h=max(s*.012,f*.014*(1.-l*6.)); float occ=smoothstep(.0,.05,d-.010);
  c=vec3(.88,.84,.79)*mix(.74,1.,max(occ,max(s,f)))*(.96+.06*fbm(p*5.,vec2(5.))); c*=1.+.06*s; r=.62; m=0.;
}` })
/** Linoleum tiles in red, blue and cream. */
material('dining/lino', { meters: 0.85, bump: 0.12, glsl: /* glsl */ `
float star(vec2 q,float r){ vec2 a=abs(q); return min(max(a.x,a.y)-r,(a.x+a.y)*.7071-r); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p-.5, k=fract(p+.5)-.5, a=abs(q); float s=.004, n=fbm(p*9.,vec2(9.));
  vec3 red=vec3(.27,.082,.056), blue=vec3(.058,.088,.150), cream=vec3(.56,.49,.35), gold=vec3(.38,.26,.11);
  c=red; float d=star(q,.335);
  #define F(D,C) c=mix(c,C,1.-smoothstep(-s,s,D))
  F(d,cream); F(d+.014,blue); F(abs(d+.045)-.004,gold);
  F(length(q)-.225,cream); F(length(q)-.212,red); F(star(q,.115),cream); F(star(q,.103),blue); F(star(q,.045),gold);
  float e=star(k,.135); F(e,cream); F(e+.012,blue); F(length(k)-.075,cream); F(length(k)-.066,red); F(star(k,.03),gold);
  float g=max(abs(a.x-a.y)-.012,.19-abs(length(vec2(min(a.x,a.y),max(a.x,a.y)-.5))-.0)); F(g,gold*.7);
  c*=.80+.40*n; c*=.95+.1*vn(p*150.,vec2(150.)); vec2 j=min(fract(p*2.),1.-fract(p*2.)); float t=min(j.x,j.y);
  c*=mix(.62,1.,smoothstep(.001,.005,t)); h=smoothstep(.0,.006,t)*.002; r=.24+.26*n; m=0.;
}` })
/** Leaded cathedral glass, softly lit from behind; follows the ship's power. */
material('dining/pane', { kind: 'glow', meters: 0.7, size: 0.5, gain: 1.25, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=vec2(p.x*4.+p.y*4.,p.x*4.-p.y*4.), i=floor(g), f=fract(g); float n=hash(mod(i,8.)+5.);
  float w=fbm(p*8.,vec2(8.)); c=mix(vec3(.80,.72,.52),vec3(.95,.92,.76),n)*(.72+.45*w);
  if(n>.88) c*=vec3(.95,.62,.42); else if(n<.10) c*=vec3(.62,.82,.62);
  vec2 e=min(f,1.-f); float d=min(e.x,e.y); c*=mix(.07,1.,smoothstep(.025,.06,d)); h=0.; r=.3; m=0.;
}` })

const [X0, X1, Y, , Z0, Z1] = ROOM.dining
const XA = X0 + 0.15, XF = X1 - 0.15, W = 12.85, H = 3.34, PITCH = (X1 - X0) / 8, LINES = [3.7, 9.2], HP = Math.PI / 2
const WHITE = 0xf7f0e7, SHADE = 0xe8dccd, PINK = 0xff8ed8, OAK = 0xc4b498, LEATHER = 0x5e7a5a
const bayX = (i: number) => X0 + (i + 0.5) * PITCH
const RAIL: Prof = [[0, 0, 0.62], [0.012, 0.035, 1.05], [0.045, 0.04, 1], [0.06, 0, 0.62]]
const SKIRT: Prof = [[0, 0.03, 0.6], [0.14, 0.03, 0.96], [0.17, 0, 0.7]]
const CORNICE: Prof = [[0, 0, 0.7], [0.02, 0.05, 1], [0.05, 0.055, 0.84], [0.1, 0.13, 0.98], [0.13, 0.135, 0.85], [0.15, 0, 0.7]]
const line = (b: Builder, x0: number, x1: number, y: number, p: Prof, tint: number, z = 0) => b.at(0, y, z, () => mould(b, [[x0, 0], [x1, 0]], p, tint, false))

/** Tables: [x, z, kind]. rect seats six, round six, bay four. */
const TABLES: [number, number, 'rect' | 'round' | 'bay'][] = []
for (const s of [1, -1]) {
  for (let i = 1; i < 7; i++) TABLES.push([bayX(i), s * 2.35, 'rect'])
  for (let i = 0; i < 7; i++) TABLES.push([bayX(i), s * 6.45, 'round'])
  for (let i = 0; i < 8; i++) TABLES.push([bayX(i), s * 11.05, 'bay'])
}
type Seat = [number, number, number]
const SEATS: Record<string, Seat[]> = {
  rect: [-0.8, 0, 0.8].flatMap((x): Seat[] => [[x, 0.76, -HP], [x, -0.76, HP]]),
  round: Array.from({ length: 6 }, (_, i): Seat => { const a = (i * Math.PI) / 3 + HP / 3; return [Math.cos(a) * 0.95, Math.sin(a) * 0.95, a + Math.PI] }),
  bay: [0, 1, 2, 3].map((i): Seat => [Math.cos(i * HP) * 0.84, Math.sin(i * HP) * 0.84, i * HP + Math.PI]),
}

export const dining: Zone = {
  id: 'dining', label: 'Speisesaal', bounds: [ROOM.dining], margin: 0, enclosed: true, noShadow: true,
  *build(b, ctx) {
    const t = b.q.tier, an = [6, 8, 12, 16][t]
    b.cutDefault = [1.9, 1.4, 1.0, 0.75][t]
    // ---- floor and ceiling ----------------------------------------------------------------
    b.at(0, Y, 0, () => {
      b.use('dining/lino').face([X0, 0, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1])
      b.use('dining/plaster').face([X0, H, Z0], [X1 - X0, 0, 0], [0, 0, Z1 - Z0], undefined, false, 0, -Z0 % 2.125 ? 2.125 - (13 % 2.125) : 0)
      // Pendants at the crossings of the ribs, larger ones over the tables
      const small = b.proto(() => b.use('paint', WHITE).lathe(t > 2 ? [[0.001, -0.1], [0.018, -0.085], [0.01, -0.07], [0.03, -0.045], [0.022, -0.025], [0.055, 0]] : [[0.001, -0.09], [0.028, -0.045], [0.05, 0]], [4, 5, 6, 8][t]))
      for (let i = 0; i < 16; i++) for (let j = -5; j <= 5; j++) if (t || (i + j) % 2 === 0) b.stamp(small, X0 + (i + 0.5) * 2.125, H, j * 2.125, 0, (i + j) % 2 ? 0.8 : 1.15)
      b.use('paint', WHITE)
      const beam = (x0: number, x1: number, z0: number, z1: number) => b.box(x0, x1, H - 0.15, H, z0, z1, { skip: 'Y' })
      for (let i = 1; i < 8; i++) beam(X0 + i * PITCH - 0.09, X0 + i * PITCH + 0.09, -W, W)
    })
    yield
    // ---- columns and arcades ----------------------------------------------------------------
    const span = PITCH - 0.24, ah = 3.2
    const column = b.proto(() => {
      const n = [6, 10, 14, 18][t]
      b.use('paint', WHITE).block(0, 0, 0, 0.26, 0.16, 0.26, { skip: 'y' })
      b.lathe(t ? [[0.125, 0.16], [0.13, 0.19], [0.1, 0.23], [0.105, 0.3], [0.092, 0.34], [0.096, 0.98], [0.118, 1.0], [0.118, 1.05], [0.088, 1.09], [0.074, 2.32], [0.095, 2.36], [0.08, 2.4], [0.1, 2.5], [0.13, 2.58]] : [[0.13, 0.16], [0.1, 0.24], [0.1, 1.0], [0.118, 1.03], [0.085, 1.08], [0.074, 2.34], [0.13, 2.56]], n)
      if (t > 2) for (let k = 0; k < 6; k++) b.at(0, 0, 0, () => { for (const y of [0.45, 0.66, 0.87]) b.at(0, y, 0.094, () => b.ball(0, 0, 0, 0.026, 5, 2.6), 0, 0, 0, [1, 1, 0.4]) }, (k * Math.PI) / 3)
      b.tint(WHITE).block(0, 2.56, 0, 0.27, 0.07, 0.27)
      contact(b, 0, 0, 0.16, 0.16, 0.8)
    })
    const arcade = b.proto(() => {
      const a = arch(span, 0, 2.63, 0.42, an).slice(2)
      b.use('paint', WHITE)
      for (const s of [1, -1]) b.at(0, 0, 0, () => {
        b.at(0, 0, 0.075, () => {
          // Spandrels only: the strip above the arch, down to the capitals.
          let p = -1
          b.begin()
          for (let i = 0; i <= an; i++) { const [x, y] = a[an - i], q = b.v(x, y, 0, 0, 0, 1, x, y); b.v(x, H, 0, 0, 0, 1, x, H); if (p >= 0) { b.tri(p, q, q + 1); b.tri(p, q + 1, p + 1) } p = q }
          b.box(-PITCH / 2, -span / 2, 2.63, H, -0.075, 0, { skip: 'xXyYz' }).box(span / 2, PITCH / 2, 2.63, H, -0.075, 0, { skip: 'xXyYz' })
          mould(b, a, [[-0.055, 0, 0.7], [-0.045, 0.02, 1.05], [-0.012, 0.02, 1], [0, 0, 0.75]], WHITE, false)
          if (t) line(b, -PITCH / 2, PITCH / 2, ah - 0.04, RAIL, WHITE)
        })
      }, s > 0 ? 0 : Math.PI)
      mould(b, a, [[0, 0.075, 0.95], [0, -0.075, 0.95]], WHITE, false)
      if (t) b.at(0, 3.05, 0, () => b.lathe([[0.001, -0.17], [0.025, -0.14], [0.015, -0.11], [0.045, -0.06], [0.06, 0]], b.seg(10, 6)))
    })
    b.at(0, Y, 0, () => {
      for (const l of LINES) for (const s of [1, -1]) {
        for (let i = 0; i < 8; i++) b.stamp(arcade, bayX(i), 0, s * l)
        for (let i = 1; i < 8; i++) { const x = X0 + i * PITCH; b.stamp(column, x, 0, s * l); b.solid(x - 0.13, x + 0.13, 0, 3, s * l - 0.13, s * l + 0.13) }
      }
    })
    yield

    // ---- window bays ------------------------------------------------------------------------------
    const ow = 2.9, sill = 0.92, spring = 2.3, rise = 0.24, wa = arch(ow, sill, spring, rise, an)
    const bay = b.proto(() => {
      b.use('paint', WHITE); archWall(b, PITCH, H, ow, sill, spring, rise, an)
      mould(b, wa, [[0, 0, 1], [0, -0.14, 0.75]], SHADE)
      mould(b, arch(ow + 0.18, sill - 0.09, spring, rise + 0.09, an), frameProf(b, 0.09, 0.035), WHITE)
      for (const k of [-1, 0, 1]) panel(b, k * 0.98 - 0.45, k * 0.98 + 0.45, 0.24, 0.76, WHITE)
      for (const s of [1, -1]) { panel(b, s * 1.83 - 0.18, s * 1.83 + 0.18, 0.24, 0.76, WHITE, 0.04); panel(b, s * 1.83 - 0.18, s * 1.83 + 0.18, 0.98, 2.5, WHITE, 0.045) }
      line(b, -PITCH / 2, PITCH / 2, 0, SKIRT, SHADE); line(b, -PITCH / 2, PITCH / 2, H - 0.15, CORNICE, WHITE)
      if (t) b.use('paint', WHITE).box(-ow / 2 - 0.14, ow / 2 + 0.14, sill - 0.05, sill, 0, 0.11, { skip: 'z' })
      const yt = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - (x / (ow / 2)) ** 2))
      for (const x of [-0.725, 0, 0.725]) b.box(x - 0.035, x + 0.035, sill, yt(x), -0.13, -0.05, { skip: 'zyY' })
      b.box(-ow / 2, ow / 2, 1.86, 1.92, -0.13, -0.055, { skip: 'zxX' })
      if (t) for (let i = 0; i < 4; i++) b.at(-1.0875 + i * 0.725, 0, -0.06, () => mould(b, arch(0.63, sill + 0.02, 1.62, 0.2, 7), RAIL, WHITE))
      b.use('dining/pane')
      const m = an, f0 = [0, 0.35, 0.7, 1], cs = [0xb8ac98, 0xffffff, 0xf4ead8, 0x9a8c78]
      b.begin(); let f = -1
      f0.forEach((v, j) => { b.tint(cs[j]); for (let i = 0; i <= m; i++) { const x = (-ow / 2 + 0.01) + (i / m) * (ow - 0.02), y = sill + (yt(x) - sill) * v, q = b.v(x, y, -0.12, 0, 0, 1, x, y); if (f < 0) f = q } })
      for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const p = f + j * (m + 1) + i; b.tri(p, p + 1, p + m + 2); b.tri(p, p + m + 2, p + m + 1) }
    })
    const screen = b.proto(() => {
      // Partition between two bays: runs 2.2 m inwards from the outer wall.
      b.use('paint', WHITE)
      for (const s of [1, -1]) b.at(0, 0, s * 0.08, () => {
        b.face([-1.1, 0, 0], [2.2, 0, 0], [0, H, 0])
        panel(b, -0.95, 0.95, 0.24, 0.76, WHITE)
        for (const k of [1, -1]) { mould(b, arch(0.86, 0.98, 2.35, 0.3, an).map(([x, y]): P2 => [x + k * 0.49, y]), frameProf(b, 0.07, 0.026), WHITE); if (t > 2) b.at(k * 0.49, 2.36, 0.006, () => crest(b, false), 0, 0, 0, 0.9) }
        line(b, -1.1, 1.1, 0, SKIRT, SHADE); line(b, -1.1, 1.1, H - 0.15, CORNICE, WHITE)
      }, s > 0 ? 0 : Math.PI)
      for (const s of [1, -1]) b.box(s > 0 ? 1.06 : -1.2, s > 0 ? 1.2 : -1.06, 0, H, -0.11, 0.11, { skip: 'yY' })
    })
    b.at(0, Y, 0, () => {
      for (const s of [1, -1]) {
        for (let i = 0; i < 8; i++) {
          b.stamp(bay, bayX(i), 0, s * W, s > 0 ? Math.PI : 0)
          b.lamp(bayX(i), 1.7, s * 12.3, 0.42, 0xffe2b0, 3.6)
          bowl(b, bayX(i), H, s * 11.05, 0.13, 'furn/gilt'); b.lamp(bayX(i), H - 0.45, s * 11.05, 0.5, 0xffe4c4, 4.6)
        }
        for (let i = 1; i < 8; i++) { const x = X0 + i * PITCH; b.stamp(screen, x, 0, s * 11.75, HP); b.solid(x - 0.11, x + 0.11, 0, 3, s > 0 ? 10.55 : -13, s > 0 ? 13 : -10.55) }
      }
      for (let i = 0; i < 8; i++) for (const z of [0, 6.45, -6.45]) { bowl(b, bayX(i), H, z, z ? 0.17 : 0.21, 'furn/gilt'); b.lamp(bayX(i), H - 0.6, z, 1.05, 0xffe4c4, 5.6) }
    })
    yield

    // ---- end walls ---------------------------------------------------------------------------------
    const board = b.proto(() => sideboard(b)), lift = b.proto(() => liftDoor(b))
    b.at(0, Y, 0, () => {
      for (const s of [1, -1]) b.at(s > 0 ? XF : XA, 0, 0, () => {
        b.use('paint', WHITE)
        if (s > 0) {
          for (const [x0, x1, y] of [[-W, -1.62, 0], [-0.32, 0.32, 0], [1.62, W, 0], [-1.62, -0.32, 2.2], [0.32, 1.62, 2.2]]) b.face([x0, y, 0], [x1 - x0, 0, 0], [0, H - y, 0], undefined, false, x0, y)
        } else b.face([-W, 0, 0], [2 * W, 0, 0], [0, H, 0], undefined, false, -W, 0)
        line(b, -W, W, H - 0.15, CORNICE, WHITE)
        for (const [x0, x1] of s > 0 ? [[-W, -1.75], [1.75, W]] : [[-W, W]]) { line(b, x0, x1, 0, SKIRT, SHADE); line(b, x0, x1, 0.84, RAIL, WHITE) }
        for (const k of [1, -1]) for (const [c, w] of [[2.75, 0.75], [5.2, 1.3], [7.55, 0.75], [10.2, 0.7], [11.8, 0.7]]) {
          b.use('paint'); panel(b, k * c - w, k * c + w, 0.24, 0.76, WHITE)
          mould(b, arch(w * 2, 0.98, 2.45, 0.42, t ? an * 2 : an).map(([x, y]): P2 => [x + k * c, y]), frameProf(b, 0.08, 0.03), WHITE)
          if (t) mould(b, arch(w * 2 - 0.3, 1.13, 2.42, 0.32, an * 2).map(([x, y]): P2 => [x + k * c, y]), RAIL, SHADE)
          b.at(k * c, 2.5, 0.012, () => crest(b, t > 2), 0, 0, 0, 1.35)
        }
        for (const k of [1, -1]) for (const c of LINES) b.box(k * c - 0.12, k * c + 0.12, 0, H, 0, 0.07, { skip: 'yYz' })
        for (const k of [1, -1]) { b.stamp(board, k * 5.2, 0, 0); b.solid(k * 5.2 - 1.3, k * 5.2 + 1.3, 0, 1.1, 0, 0.62) }
        if (s > 0) for (const k of [1, -1]) b.stamp(lift, k * 0.97, 0, 0)
        else {
          piano(b)
          b.use('paint'); mould(b, arch(3.2, 1.46, 2.5, 0.5, an * 2), frameProf(b, 0.09, 0.035), WHITE); mould(b, arch(2.9, 1.6, 2.46, 0.4, an * 2), RAIL, SHADE)
          // Clock in a carved cartouche
          b.at(0, 2.3, 0, () => {
            const n = b.seg(28, 14), ring = (r: number): P2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r])
            b.use('furn/gilt'); mould(b, ring(0.23), [[0, 0, 0.6], [0.01, 0.05, 1.1], [0.04, 0.045, 1], [0.05, 0.02, 0.7]], 0xffe2a8)
            b.use('gloss', 0xf6f0e0).at(0, 0, 0.022, () => b.disc(0, 0, 0, 0.19, n), 0, HP)
            b.use('matte', 0x1c1816)
            for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; b.rod([Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.024], [Math.cos(a) * 0.168, Math.sin(a) * 0.168, 0.024], i % 3 ? 0.004 : 0.007, 3) }
            b.rod([0, 0, 0.028], [-0.075, 0.055, 0.028], 0.006, 3); b.rod([0, 0, 0.03], [0.05, 0.13, 0.03], 0.004, 3)
            for (const [y, r] of [[0.31, 0], [-0.31, Math.PI]]) b.at(0, y, 0.01, () => { b.use('furn/gilt', 0xffe2a8); crest(b, t > 1) }, 0, 0, r, 1.2)
          })
        }
      }, s > 0 ? -HP : HP)
      for (const [x, z] of [[12.2, 2.3], [12.2, -2.3], [-20.2, 2.5], [-20.2, -2.5]] as const) { b.at(x, 0, z, () => palm(b, 1.5, z)); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
      b.lamp(XF - 0.5, 2.5, 0, 0.6, 0xffe4c4, 3.6)
      for (const k of [1, -1]) for (const x of [XF - 0.45, XA + 0.45]) b.lamp(x, 1.75, k * 5.2, 0.4, 0xffc890, 2.6)
      b.lamp(XA + 0.7, 1.75, 0, 0.6, 0xffc080, 2.8)
    })
    yield

    // ---- tables --------------------------------------------------------------------------------------
    const chair = b.proto(() => diningChair(b, LEATHER))
    yield
    const set = b.proto(() => cover(b, 0.752)), lamp = b.proto(() => tableLamp(b, 0.752, PINK, 0.92, 'furn/silver'))
    const cloths = { rect: b.proto(() => cloth(b, 1.25, 0.56, 9)), round: b.proto(() => cloth(b, 0.76, 0.76, 2)), bay: b.proto(() => cloth(b, 0.62, 0.62, 5)) }
    const posy = [[0xf2e6d8, 0xe8a0a4, 0xc8485a], [0xf6f0e4, 0xf0c89a, 0xe07a5a], [0xe6b8c8, 0xf6f0ea, 0xa04a68]].map((h, i) => b.proto(() => { b.use('furn/silver').lathe(t > 1 ? [[0.045, 0], [0.02, 0.03], [0.05, 0.07], [0.055, 0.1]] : [[0.03, 0], [0.055, 0.1]], [5, 7, 9, 16][t]); bouquet(b, 0.05, h, 0.72, i * 3 + 1) }))
    yield
    // Two or three chunks along the room, so that tables behind the visitor are skipped.
    b.chunk = 17
    let n = 0
    for (const [x, z, k] of TABLES) {
      b.at(x, Y, z, () => {
        n++
        b.stamp(cloths[k], 0, 0, 0)
        b.stamp(lamp, k === 'bay' ? 0.05 : 0, 0, 0)
        b.lamp(0, 1.12, 0, 0.62, 0xff9c84, 2.5)
        if (k === 'rect') for (const s of t ? [1, -1] : [1]) b.stamp(posy[(n + (s > 0 ? 1 : 0)) % 3], s * 0.62, 0.752, 0, n + s)
        else b.stamp(posy[n % 3], k === 'bay' ? -0.2 : 0.17, 0.752, k === 'bay' ? 0.16 : 0.2, n)
        const edge = k === 'rect' ? 0.55 : k === 'round' ? 0.755 : 0.615
        SEATS[k].forEach(([sx, sz, yaw], i) => {
          const h = hash(n * 7 + i), out = 1 + (h - 0.3) * 0.1, l = Math.hypot(k === 'rect' ? 0 : sx, sz) || 1
          b.stamp(chair, k === 'rect' ? sx : sx * out, 0, sz * out, -yaw + (hash(n * 3 + i) - 0.5) * 0.22)
          b.stamp(set, k === 'rect' ? sx : (sx / l) * edge, 0, (sz / l) * edge, -yaw)
        })
        const r = k === 'rect' ? [1.15, 0.98] : k === 'round' ? [0.92, 0.92] : [0.9, 0.9]
        b.solid(-r[0], r[0], 0, 1.05, -r[1], r[1])
      })
      if (n % 8 === 0) yield
    }

    b.chunk = Infinity
    // ---- collision, places, lift -------------------------------------------------------------------------
    b.floor(XA, XF, -W, W, Y, Y, 'x', 'tile')
    for (const s of [1, -1]) b.wall(X0, s * W, X1, s * W, Y, Y + 3)
    b.wall(XA, -W, XA, W, Y, Y + 3); b.wall(XF, -W, XF, W, Y, Y + 3)
    b.spot('dining', 12.1, Y, 0, Math.PI)
    b.interact({ id: 'liftDining', x: XF, y: Y + 1.1, z: 0, r: 2.1, label: 'Aufzug', on: () => void travel(ctx, 'lift') })

    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      const h = y - Y, a = Math.abs(z), side = Math.abs(ny) < 0.8, d = Math.min(W - a, x - XA, XF - x)
      let k = 1
      if (side) k -= 0.34 * Math.exp(-h * 2.6) + 0.22 * Math.exp(-Math.max(0, H - h) * 5)
      else if (h < 0.05) k -= 0.4 * Math.exp(-Math.max(0, d) * 4)
      else if (h > 3.2) k -= 0.3 * Math.exp(-Math.max(0, Math.min(d, Math.abs(a - 9.2), Math.abs(a - 3.7), Math.abs(((x - X0 + PITCH / 2) % PITCH) - PITCH / 2))) * 4)
      o.ao = Math.max(0.3, k); o.sky = 0
    })
  },
}

/** Pierced bronze gate in an arched white surround, 1.3 m wide; the car waits behind it. */
function liftDoor(b: Builder) {
  const t = b.q.tier, w = 0.65
  b.use('furn/oak', 0x86786a).box(-w, w, 0, 2.2, -0.14, -0.13, { skip: 'xXyYz' })
  b.at(0, 0, -0.13, () => { for (const k of [1, -1]) { panel(b, k * 0.33 - 0.27, k * 0.33 + 0.27, 0.15, 0.85, 0x92836e, 0.05); panel(b, k * 0.33 - 0.27, k * 0.33 + 0.27, 0.98, 2.05, 0x92836e, 0.05) } })
  const G = 0xffe2a8
  b.use('furn/gilt', G)
  const n = [8, 12, 16, 20][t], y1 = 2.12
  for (let i = 0; i <= n; i++) { const x = -w + 0.03 + (i / n) * (2 * w - 0.06); b.rod([x, 0.02, -0.04], [x, y1, -0.04], i === n / 2 ? 0.014 : 0.007, t ? 5 : 3) }
  for (const y of [0.05, 0.62, 1.0, 1.55, y1]) b.box(-w, w, y - 0.014, y + 0.014, -0.052, -0.026, { skip: 'xXz' })
  if (t) {
    for (let i = 0; i < n; i++) for (const y of [0.62, 1.55]) { const x = -w + 0.03 + ((i + 0.5) / n) * (2 * w - 0.06), r = (2 * w) / n / 2; b.at(x, y + (y < 1 ? 0.19 : 0.28), -0.036, () => b.tube(Array.from({ length: 8 }, (_, j): P3 => [Math.cos(j * 0.785) * r * 0.9, Math.sin(j * 0.785) * r * 2, 0]), 0.0045, 3, true)) }
    for (const s of [1, -1]) b.at(s * 0.33, 0.82, -0.03, () => crest(b, false), 0, 0, 0, [0.8, 0.8, 1])
    b.tube([[-0.05, 1.05, -0.02], [-0.05, 1.07, 0.02], [-0.05, 1.2, 0.02], [-0.05, 1.22, -0.02]], 0.009, 5)
  }
  b.use('paint'); mould(b, [[w, 0], [w, 2.2], [-w, 2.2], [-w, 0]], [[-0.13, 0, 0.6], [-0.115, 0.05, 1], [-0.03, 0.05, 0.98], [0, 0.03, 0.8], [0, -0.13, 0.6]], WHITE, false)
  // Floor dial above
  b.at(0, 2.34, 0.01, () => {
    const c = b.seg(18, 8), fan: P2[] = Array.from({ length: c + 1 }, (_, i) => [Math.cos((i / c) * Math.PI) * 0.3, Math.sin((i / c) * Math.PI) * 0.3])
    b.use('gloss', 0xf2ead6).prism(fan, 0.012)
    b.use('furn/gilt', G); mould(b, fan, [[0, 0, 0.6], [0.006, 0.03, 1.1], [0.026, 0.026, 1.1], [0.03, 0.012, 0.7]], G)
    b.use('matte', 0x241c18)
    for (let i = 1; i < 7; i++) { const a = (i / 7) * Math.PI; b.rod([Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.014], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.014], 0.006, 3) }
    b.rod([0, 0.03, 0.018], [0.13, 0.15, 0.018], 0.007, 4)
  })
}

/** Carved oak buffet with silver, fruit and wine. */
function sideboard(b: Builder) {
  const t = b.q.tier
  b.use('furn/oak', OAK).box(-1.25, 1.25, 0.1, 0.94, 0, 0.52, { skip: 'z' }).box(-1.2, 1.2, 0, 0.1, 0, 0.47, { skip: 'zyY' })
  b.at(0, 0, 0.52, () => { for (const x of [-0.82, 0, 0.82]) { panel(b, x - 0.36, x + 0.36, 0.2, 0.66, OAK, 0.06, 0.025); panel(b, x - 0.36, x + 0.36, 0.72, 0.88, OAK, 0.03, 0.015); b.use('furn/oak', 0xd8c8aa).at(x, 0.42, 0.008, () => crest(b, t > 2), 0, 0, 0, 0.95); b.use('furn/gilt').ball(x, 0.8, 0.02, 0.016, 6).use('furn/oak') } })
  b.use('furn/marble', 0xe8d8cc).box(-1.29, 1.29, 0.94, 0.975, 0, 0.56, { skip: 'z' })
  b.use('furn/oak', OAK).box(-1.2, 1.2, 0.975, 1.12, 0, 0.06, { skip: 'z' })
  contact(b, 0, 0.3, 1.2, 0.3, 0.8, 0.007, 6)
  const n = b.seg(18, 8)
  b.at(0, 0.975, 0.28, () => {
    b.use('furn/silver')
    const tureen = () => { b.lathe([[0.06, 0], [0.07, 0.015], [0.03, 0.04], [0.12, 0.09], [0.14, 0.14], [0.13, 0.15], [0.09, 0.2], [0.02, 0.225], [0.018, 0.25], [0.001, 0.265]], n); for (const s of [1, -1]) b.tube([[s * 0.135, 0.12, 0], [s * 0.18, 0.15, 0], [s * 0.17, 0.09, 0], [s * 0.12, 0.09, 0]], 0.008, 4) }
    b.at(-0.62, 0, 0, tureen, 0.2)
    b.lathe([[0.07, 0], [0.02, 0.02], [0.02, 0.12], [0.17, 0.17], [0.19, 0.2], [0.17, 0.19]], n)
    b.use('gloss')
    const F = [0xd0701c, 0xb8301e, 0x8aa040, 0xd89a28, 0x5a2048]
    for (let i = 0; i < 14; i += t ? 1 : 2) { const l = i < 8 ? 0 : i < 13 ? 1 : 2, a = i * (l ? 1.257 : 0.785), r = [0.115, 0.06, 0][l]; b.tint(F[i % 5]).ball(Math.cos(a) * r, 0.22 + l * 0.055, Math.sin(a) * r, 0.042, b.seg(9, 5)) }
    for (const [x, s] of [[-0.98, 1], [1.02, 1]]) b.at(x, 0, -0.04, () => candelabrum(b), 0.3 * s)
    for (let i = 0; i < 4; i++) { b.use('gloss', [0x14301c, 0x2a1210, 0x14301c, 0x3a3a18][i]).at(0.48 + i * 0.12, 0, (i % 2) * 0.1 - 0.06, () => b.lathe([[0.036, 0], [0.038, 0.01], [0.038, 0.17], [0.014, 0.23], [0.013, 0.29], [0.001, 0.292]], b.seg(10, 6))); b.use('matte', 0xe8dcc0).at(0.48 + i * 0.12, 0.06, (i % 2) * 0.1 - 0.06, () => b.lathe([[0.039, 0], [0.039, 0.07]], b.seg(10, 6))) }
    b.use('gloss', 0xf2eee4)
    for (let i = 0; i < 6; i++) b.at(-0.3, i * 0.012, 0.05, () => b.lathe([[0.06, 0], [0.11, 0.012], [0.05, 0.008], [0.001, 0.008]], n))
  })
}
function candelabrum(b: Builder) {
  const t = b.q.tier, n = b.seg(9, 5)
  b.use('furn/silver').lathe([[0.07, 0], [0.072, 0.012], [0.02, 0.04], [0.026, 0.1], [0.012, 0.16], [0.018, 0.24], [0.01, 0.3]], n)
  for (const s of [-1, 0, 1]) {
    if (s) b.use('furn/silver').tube([[0, 0.2, 0], [s * 0.05, 0.17, 0], [s * 0.11, 0.2, 0], [s * 0.11, 0.25, 0]], 0.007, t ? 5 : 3)
    const y = s ? 0.25 : 0.3
    b.use('matte', 0xf8f0dc).at(s * 0.11, y, 0, () => b.lathe([[0.01, 0], [0.009, 0.1], [0.001, 0.102]], 5))
    b.use('lamp', 0xffd8a0).at(s * 0.11, y + 0.105, 0, () => b.lathe([[0.002, 0], [0.008, 0.012], [0.001, 0.036]], 4))
  }
}
/** Carved oak upright piano against the after wall, with stool and candelabra. */
function piano(b: Builder) {
  const t = b.q.tier, O = 0x9c8e76
  b.use('furn/oak', O)
  b.box(-0.78, 0.78, 0.08, 1.3, 0.05, 0.4, { skip: 'z' }).box(-0.82, 0.82, 1.3, 1.34, 0.03, 0.44, { skip: 'z' }).box(-0.74, 0.74, 0, 0.08, 0.05, 0.38, { skip: 'zyY' })
  b.box(-0.78, 0.78, 0.6, 0.7, 0.4, 0.7, { skip: 'z' }).box(-0.78, -0.7, 0.7, 0.8, 0.4, 0.7, { skip: 'yz' }).box(0.7, 0.78, 0.7, 0.8, 0.4, 0.7, { skip: 'yz' })
  for (const s of [1, -1]) b.at(s * 0.72, 0, 0.63, () => { b.lathe([[0.04, 0], [0.045, 0.04], [0.025, 0.1], [0.045, 0.26], [0.03, 0.42], [0.045, 0.52], [0.04, 0.6]], b.seg(12, 6)) })
  b.at(0, 0, 0.4, () => {
    for (const x of [-0.5, 0, 0.5]) { panel(b, x - 0.23, x + 0.23, 0.84, 1.24, O, 0.04, 0.02); b.at(x, 1.03, 0.008, () => crest(b, t > 1), 0, 0, 0, 0.7) }
    panel(b, -0.68, 0.68, 0.14, 0.54, O, 0.05, 0.02)
    // Sheet music
    b.use('matte', 0xf4ecd8).at(0, 0.83, 0.13, () => b.face([-0.2, 0, 0], [0.4, 0, 0], [0, 0.29, 0]), 0, -0.3)
    b.tint(0x4a4238).at(0, 0.83, 0.132, () => { for (let i = 0; i < 7; i++) for (const s of [0, 1]) b.face([-0.18 + s * 0.2, 0.03 + i * 0.035, 0.001], [0.16, 0, 0], [0, 0.009, 0]) }, 0, -0.3)
  })
  b.use('gloss', 0xf8f4e8).box(-0.69, 0.69, 0.7, 0.722, 0.5, 0.66, { skip: 'zyxX' })
  b.tint(0x121010)
  if (t) for (let i = 0; i < 51; i++) if (![2, 6].includes(i % 7)) b.box(-0.67 + i * 0.0262, -0.658 + i * 0.0262, 0.722, 0.732, 0.5, 0.6, { skip: 'yz', cut: 1 })
  if (!t) b.box(-0.67, 0.67, 0.722, 0.73, 0.5, 0.59, { skip: 'yz' })
  for (const s of [1, -1]) b.at(s * 0.58, 1.34, 0.22, () => candelabrum(b))
  b.at(0, 1.34, 0.22, () => bouquet(b, 0.02, [0xf4e8d8, 0xd86a74, 0xf0c0b0], 1, 8))
  // Stool
  b.at(0, 0, 1.12, () => { b.use('dining/leather', 0x7a3430).lathe([[0.17, 0.48], [0.18, 0.52], [0.12, 0.55], [0.001, 0.555]], b.seg(20, 9)); b.use('furn/oak', O).lathe([[0.03, 0.1], [0.05, 0.2], [0.03, 0.34], [0.06, 0.47], [0.17, 0.48]], b.seg(12, 6)); for (let i = 0; i < 3; i++) b.at(0, 0, 0, () => b.tube([[0, 0.2, 0], [0.12, 0.13, 0], [0.2, 0.015, 0]], 0.02, 4), i * 2.094); contact(b, 0, 0, 0.2, 0.2, 0.8, 0.006, 2) })
  b.solid(-0.85, 0.85, 0, 1.3, 0, 0.72); b.solid(-0.2, 0.2, 0, 0.6, 0.92, 1.32)
  contact(b, 0, 0.35, 0.85, 0.4, 0.9, 0.007, 6)
}

/** Suggested diners (seated: x,z is the middle of the chair), stewards and a pianist. */
export const PEOPLE: PersonOpts[] = [
  ...([[4, 0, 'gentleman'], [4, 1, 'lady'], [4, 3, 'gentleman'], [17, 2, 'lady'], [17, 3, 'gentleman'], [9, 0, 'lady'], [9, 3, 'gentleman'], [25, 1, 'gentleman'], [25, 4, 'lady'], [18, 0, 'lady'], [18, 2, 'gentleman'], [37, 1, 'gentleman'], [37, 3, 'lady']] as const).map(([i, s, kind], n): PersonOpts => {
    const [x, z, k] = TABLES[i], [sx, sz, yaw] = SEATS[k][s]
    return { kind, x: x + sx, y: DECK.d, z: z + sz, yaw, pose: 'sit', seed: 40 + n }
  }),
  { kind: 'musician', x: XA + 1.12, y: DECK.d, z: 0, yaw: Math.PI, pose: 'sit', seed: 60 },
  { kind: 'steward', x: 11.6, y: DECK.d, z: 3.1, yaw: Math.PI, pose: 'stand', seed: 61 },
  { kind: 'steward', x: 0, y: DECK.d, z: 4.35, yaw: Math.PI, pose: 'walk', path: [[9, 4.35], [-15, 4.35]], speed: 0.9, seed: 62 },
  { kind: 'steward', x: -19.6, y: DECK.d, z: -4.1, yaw: 0, pose: 'stand', seed: 63 },
]
