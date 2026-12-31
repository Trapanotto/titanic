import type { Zone } from '../core/world.ts'
import type { Builder } from '../core/kit.ts'
import { material } from '../core/kit.ts'
import { shared } from '../core/materials.ts'
import { DECK, ROOM } from '../core/plan.ts'
import type { PersonOpts } from './people.ts'
import { arch, archWall, bergere, bouquet, contact, crest, finish, frameProf, hash, mould, mul, palm, panel, rect, roundTable, sconce, sideChair, tableLamp, type P2, type P3, type Prof } from './furniture.ts'
import { Mirror } from './loungeMirror.ts'

material('lounge/carpet', { meters: 1.35, bump: 0.35, glsl: /* glsl */ `
float petals(vec2 q,float n,float r,float d,float o){ float a=atan(q.y,q.x)+o; return length(q)-r*(1.-d+d*cos(a*n)); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p-.5, k=fract(p+.5)-.5, a=abs(q); float sm=.008, wear=fbm(p*4.,vec2(4.));
  vec3 gold=vec3(.40,.315,.16), rose=vec3(.36,.13,.105), pale=vec3(.52,.37,.25);
  c=mix(vec3(.085,.125,.07),vec3(.105,.15,.088),step(.5,vn(p*46.,vec2(46.))));
  // Scrolling leaves woven tone in tone fill the ground.
  float g=sin(q.x*37.7+2.2*sin(q.y*25.13))*sin(q.y*37.7+2.2*sin(q.x*25.13));
  c=mix(c,vec3(.128,.175,.098),smoothstep(.25,.4,abs(g)));
  // Garlands on the diagonals, small sprigs along them.
  float w=.018*sin((a.x-a.y)*50.27), d=abs(a.x+a.y-.5+w);
  c=mix(c,gold*.8,1.-smoothstep(.004,.004+sm,d));
  c=mix(c,gold,1.-smoothstep(0.,sm,abs(d-.03-.012*cos((a.x-a.y)*100.5))-.006));
  float f=petals(vec2(a.x-.25,a.y-.25),5.,.042,.22,.4); c=mix(c,rose,1.-smoothstep(0.,sm,f)); c=mix(c,pale,1.-smoothstep(0.,sm,f+.02));
  // Two alternating medallions.
  for(int i=0;i<2;i++){ vec2 s=i==0?q:k; float o=float(i)*.39;
    f=petals(s,8.,.165,.10,o); c=mix(c,gold,1.-smoothstep(0.,sm,abs(f)-.005)); c=mix(c,gold*.7,1.-smoothstep(0.,sm,abs(f+.022)-.003));
    f=petals(s,8.,.105,.28,o+.39); c=mix(c,i==0?gold*.62:vec3(.19,.055,.05),1.-smoothstep(0.,sm,f));
    f=petals(s,6.,.066,.2,o); c=mix(c,rose,1.-smoothstep(0.,sm,f)); c=mix(c,pale,1.-smoothstep(0.,sm,f+.022)); c=mix(c,gold*.7,1.-smoothstep(0.,sm,length(s)-.013)); }
  float t=vn(p*190.,vec2(190.)); c*=.72+.46*t; c*=.84+.32*wear; h=t*.0026; r=.97; m=0.;
}` })
/** Leaded daylight glass. Its brightness follows the time of day. */
material('lounge/pane', { kind: 'lit', meters: 0.42, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=p*vec2(3.,2.), i=floor(g), f=fract(g); float n=hash(i+3.);
  float w=fbm(p*6.+n*4.,vec2(6.));
  c=mix(vec3(.72,.76,.74),vec3(.98,.97,.92),n)*(.80+.36*w);
  vec2 e=min(f,1.-f)/vec2(3.,2.); float d=min(e.x,e.y);
  c*=mix(.10,1.,smoothstep(.007,.016,d)); c*=mix(.82,1.,smoothstep(.016,.05,d)); h=0.; r=.2; m=0.;
}` })
/** Glass beads on wires. */
material('lounge/crystal', { meters: 0.12, size: 0.25, cutout: true, bump: 0.6, rough: 0.12, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=vec2(p.x*4.,p.y*5.), i=floor(g), f=fract(g)-.5; float s=hash(i), l=length(f*vec2(1.,1.));
  m=max(step(l,.46),step(abs(f.x),.06));
  float a=atan(f.y,f.x), k=.5+.5*sin(a*3.+s*6.); c=mix(vec3(.55,.58,.60),vec3(1.,.98,.93),k*(1.-l)+step(.7,s)*.5); h=(1.-l)*.1; r=.1;
}` })

const [RX0, RX1, Y] = ROOM.lounge
const X0 = RX0 + 0.15, X1 = RX1 - 0.15, CX = (RX0 + RX1) / 2, W = 9.05, L = 6.78, LB = 7.14
/** Heights above the deck: soffit of the window bays, foot of the cove, ceiling, central recess. */
const H = 2.8, HF = 3.7, HC = 4.3, HR = 4.62
const N = 5, PITCH = (RX1 - RX0) / N
const OAK = 0xffffff, OAKD = 0xdcc6b0, WHITE = 0xf3ecdd, GREEN = 0x7f9a72, ROSE = 0xc4807c, CREAM = 0xd9c79c, SILK = 0xffd8c8
const HP = Math.PI / 2
const bayX = (i: number) => RX0 + (i + 0.5) * PITCH

const CORNICE: Prof = [[0, 0, 0.6], [0.015, 0.05, 1.06], [0.05, 0.055, 0.8], [0.09, 0.12, 0.96], [0.12, 0.17, 1.14], [0.15, 0.175, 0.95], [0.165, 0, 0.7]]
const RAIL: Prof = [[0, 0, 0.6], [0.012, 0.035, 1.1], [0.045, 0.04, 1.05], [0.06, 0, 0.6]]
const SKIRT: Prof = [[0, 0.03, 0.6], [0.13, 0.03, 0.98], [0.16, 0, 0.7]]
const BEAD: Prof = [[0, 0, 0.6], [0.012, 0.016, 1.15], [0.026, 0, 0.6]]
const line = (b: Builder, x0: number, x1: number, y: number, p: Prof, tint: number, z = 0) => b.at(0, y, z, () => mould(b, [[x0, 0], [x1, 0]], p, tint, false))

export const lounge: Zone = {
  id: 'lounge', label: 'Salon', bounds: [ROOM.lounge, ROOM.passage], margin: 12, noShadow: true, seen: (_, from) => from === 'stair',
  *build(b, ctx) {
    const t = b.q.tier, an = [8, 10, 14, 24][t]
    b.cutDefault = [1.8, 1.3, 0.9, 0.65][t]
    const gildCrest = b.proto(() => { b.use('furn/gilt', 0xf6e2b8); crest(b) }), oakCrest = b.proto(() => { b.use('furn/oak', 0xfff2dc); crest(b, t > 2) })

    /** Dado and tall field of oak panelling between x0 and x1. */
    const field = (x0: number, x1: number, top = 2.5, ornament = true) => {
      b.use('furn/oak')
      panel(b, x0 + 0.08, x1 - 0.08, 0.24, 0.7, OAK)
      panel(b, x0 + 0.08, x1 - 0.08, 0.92, top, OAK, 0.07, 0.026)
      if (x1 - x0 > 0.6) panel(b, x0 + 0.2, x1 - 0.2, 1.04, top - 0.12, OAKD, 0.025, 0.01)
      if (ornament && x1 - x0 > 0.55) b.stamp(oakCrest, (x0 + x1) / 2, top - 0.17, 0.012, 0, Math.min(1.15, (x1 - x0) * 1.05))
      if (ornament && t && x1 - x0 > 0.55) b.stamp(oakCrest, (x0 + x1) / 2, 1.1, 0.012, 0, Math.min(0.9, (x1 - x0) * 0.85), 0, Math.PI)
    }

    b.at(0, Y, 0, () => {
      // Floor: oak surround, fitted carpets with a border.
      b.use('furn/oak', 0xa09080).face([RX0, 0, 9.2], [RX1 - RX0 + 0.16, 0, 0], [0, 0, -18.4], undefined, true)
      const rug = (x0: number, x1: number, z0: number, z1: number, uo: number, vo: number) => {
        const y = 0.012, k = 0.34
        b.use('lounge/carpet').face([x0 + k, y, z1 - k], [x1 - x0 - 2 * k, 0, 0], [0, 0, z0 - z1 + 2 * k], Math.min(1.1, b.cutDefault), false, uo, vo)
        b.at((x0 + x1) / 2, y, (z0 + z1) / 2, () => {
          const w = (x1 - x0) / 2, d = (z1 - z0) / 2, r = rect(-w, w, -d, d)
          b.use('furn/damask'); mould(b, r, [[0, 0, 1], [0.06, 0, 1]], 0x3a2a1c); mould(b, r, [[0.06, 0, 1], [0.09, 0, 1]], 0xc0a060); mould(b, r, [[0.09, 0, 1], [0.27, 0, 1]], 0x8a4a40); mould(b, r, [[0.27, 0, 1], [0.3, 0, 1]], 0xc0a060); mould(b, r, [[0.3, 0, 1], [k, 0, 1]], 0x2c3a2a)
        }, 0, -HP)
      }
      rug(4.35, 20.5, -6.45, 6.45, 0, 0)
      for (const s of [1, -1]) rug(3.9, 20.9, s > 0 ? 7.2 : -8.95, s > 0 ? 8.95 : -7.2, 0, 0)
    })
    yield

    // ---- window bays --------------------------------------------------------------
    const ow = 1.72, sill = 0.5, spring = 1.72, rise = 0.74, wa = arch(ow, sill, spring, rise, an)
    const bay = b.proto(() => {
      b.use('furn/oak', OAK)
      archWall(b, PITCH, H, ow, sill, spring, rise, an)
      b.use('furn/oak', 0xe8d4bc); mould(b, wa, [[0, 0, 1], [0, -0.13, 0.7]], 0xe8d4bc)
      b.use('furn/oak'); mould(b, arch(ow + 0.2, sill - 0.1, spring, rise + 0.1, an), frameProf(b, 0.1, 0.035), OAK)
      b.block(0, sill - 0.05, 0.03, ow + 0.34, 0.05, 0.14, { skip: 'z' })
      panel(b, -ow / 2, ow / 2, 0.16, 0.4, OAK)
      for (const s of [1, -1]) { const c = s * (ow / 2 + 0.12 + (PITCH - ow - 0.24 - 0.36) / 4); field(c - 0.33, c + 0.33, 2.52) }
      b.stamp(gildCrest, 0, spring + rise + 0.11, 0.03, 0, 0.72)
      // Bronze casements
      b.use('furn/gilt', 0xa8987c); mould(b, wa, [[0, -0.1, 0.7], [0.012, -0.075, 1.1], [0.05, -0.075, 1], [0.055, -0.12, 0.6]], 0xa8987c)
      const bar = (x0: number, x1: number, y0: number, y1: number) => b.box(x0, x1, y0, y1, -0.12, -0.085, { skip: 'z', cut: 3 })
      const yt = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - (x / (ow / 2)) ** 2))
      for (const x of [-0.29, 0.29]) bar(x - 0.018, x + 0.018, sill, yt(x))
      bar(-ow / 2, ow / 2, spring - 0.05, spring - 0.01)
      if (t) { b.at(0, spring + 0.3, -0.09, () => mould(b, Array.from({ length: 20 }, (_, i): P2 => [Math.cos(i * 0.314) * 0.2, Math.sin(i * 0.314) * 0.25]), BEAD, 0xc0ac84)); b.box(-0.008, 0.008, sill, spring, -0.12, -0.1, { skip: 'z' }) }
      // Glass with a painted gradient: rail and sea haze below, sky above.
      b.use('lounge/pane')
      const rows = [0, 0.25, 0.6, 0.66, 9], cs = [0x8e8f84, 0xa8b0a8, 0xb4c6cc, 0xfff6e4, 0xb9d2e6], m = an
      b.begin(0, 1, 0)
      let f = -1
      rows.forEach((r, j) => { b.tint(cs[j]); for (let i = 0; i <= m; i++) { const x = -Math.cos((i / m) * Math.PI) * (ow / 2 - 0.03), y = r > 1 ? yt(x) : sill + (spring - sill) * r, v = b.v(x, y, -0.12, 0, 0, 1, x, y); if (f < 0) f = v } })
      for (let j = 0; j < 4; j++) for (let i = 0; i < m; i++) { const p = f + j * (m + 1) + i; b.tri(p, p + 1, p + m + 2); b.tri(p, p + m + 2, p + m + 1) }
      b.use('furn/oak'); line(b, -PITCH / 2, PITCH / 2, 0, SKIRT, OAKD); for (const s of [1, -1]) line(b, s > 0 ? ow / 2 + 0.12 : -PITCH / 2, s > 0 ? PITCH / 2 : -ow / 2 - 0.12, 0.76, RAIL, OAK)
      line(b, -PITCH / 2, PITCH / 2, H - 0.16, CORNICE, OAK)
      // Curtains in heavy green silk
      const fold = [10, 20, 40, 64][t]
      b.use('furn/damask', 0x6d8660)
      for (const s of [1, -1]) {
        const g: P3[][] = [[0.42, 0.30], [0.95, 0.24], [1.25, 0.2], [1.7, 0.3], [2.58, 0.4]].map(([y, w]) => Array.from({ length: fold + 1 }, (_, i): P3 => { const u = i / fold; return [s * (ow / 2 + 0.2 - u * w), y, 0.075 + 0.028 * Math.sin(u * 40) + 0.02 * Math.sin(u * 17 + y)] }))
        b.sheet(g, s > 0)
        b.use('furn/gilt').block(s * (ow / 2 + 0.09), 1.22, 0.08, 0.24, 0.035, 0.1, { skip: 'z' }).use('furn/damask', 0x6d8660)
      }
      b.use('furn/gilt', 0xe8cfa0).tube([[-ow / 2 - 0.26, 2.6, 0.09], [ow / 2 + 0.26, 2.6, 0.09]], 0.017, 6)
      const vn = fold * 2
      b.use('furn/damask', 0x7b9468).sheet([0, 1].map(j => Array.from({ length: vn + 1 }, (_, i): P3 => { const u = i / vn, x = (u - 0.5) * (ow + 0.42); return [x, j ? 2.6 : 2.6 - 0.16 - 0.1 * Math.abs(Math.cos(u * Math.PI * 3)), 0.1 + 0.018 * Math.sin(u * 90)] })))
    })
    // ---- arcade between nave and bays ----------------------------------------------
    const pw = PITCH - 0.42, aa = arch(pw, 0, 2.0, 0.56, an).slice(1)
    const arcade = b.proto(() => {
      b.use('furn/oak', OAK); archWall(b, PITCH, H, pw, 0, 2.0, 0.56, an)
      mould(b, [...aa, [-pw / 2, 0]], [[0, 0, 1], [0, L - LB, 0.8]], 0xd8c8b4, false)
      mould(b, [...aa.map(([x, y]): P2 => [x * 1.035, y + (y > 2 ? 0.05 : 0)]), [(-pw / 2) * 1.035, 0]], RAIL, OAK, false)
      b.stamp(gildCrest, 0, 2.66, 0.02, 0, 0.95)
      if (t) for (const s of [1, -1]) b.stamp(oakCrest, s * 1.22, 2.6, 0.008, 0, [0.75, 0.75, 1], 0, -s * 0.55)
      line(b, -PITCH / 2, PITCH / 2, H - 0.12, CORNICE, OAK)
      // White frieze above
      b.use('paint', WHITE).face([-PITCH / 2, H, 0], [PITCH, 0, 0], [0, HF - H, 0])
      panel(b, -PITCH / 2 + 0.3, PITCH / 2 - 0.3, H + 0.2, HF - 0.14, WHITE, 0.06, 0.024)
      b.use('furn/gilt'); mould(b, rect(-PITCH / 2 + 0.39, PITCH / 2 - 0.39, H + 0.29, HF - 0.23), BEAD, 0xf0dcae)
      b.stamp(gildCrest, 0, (H + HF) / 2 + 0.02, 0.012, 0, 1.25)
    })
    const back = b.proto(() => { b.use('furn/oak', OAK); archWall(b, PITCH, H, pw, 0, 2.0, 0.56, an); line(b, -PITCH / 2, PITCH / 2, H - 0.16, CORNICE, OAK) })
    const pillar = b.proto(() => {
      b.use('furn/oak')
      b.block(0, 0, 0.02, 0.48, 0.2, 0.08, { skip: 'yz' })
      panel(b, -0.14, 0.14, 0.32, 0.95, OAK, 0.035); panel(b, -0.14, 0.14, 1.06, 2.2, OAK, 0.035)
      b.block(0, 2.32, 0.02, 0.46, 0.06, 0.08, { skip: 'z' })
      b.stamp(gildCrest, 0, 2.47, 0.03, 0, 0.72)
      b.at(0, 1.72, 0.02, () => sconce(b, SILK))
    })
    b.at(0, Y, 0, () => {
      for (let i = 0; i < N; i++) for (const s of [1, -1]) {
        const ry = s > 0 ? Math.PI : 0
        b.stamp(bay, bayX(i), 0, s * W, ry); b.stamp(arcade, bayX(i), 0, s * L, ry); b.stamp(back, bayX(i), 0, s * LB, ry + Math.PI)
      }
      for (let i = 1; i < N; i++) for (const s of [1, -1]) {
        const x = RX0 + i * PITCH
        b.stamp(pillar, x, 0, s * L, s > 0 ? Math.PI : 0)
        b.lamp(x, 1.9, s * (L - 0.3), 0.36, 0xffd0a0, 2.8)
        b.solid(x - 0.23, x + 0.23, 0, 2.8, s > 0 ? L - 0.02 : -LB, s > 0 ? LB : -L + 0.02)
      }
      // Bay ceilings with a bowl light each
      for (const s of [1, -1]) {
        b.use('paint', WHITE).face([RX0, H, s > 0 ? LB : -W], [RX1 - RX0, 0, 0], [0, 0, W - LB])
        for (let i = 0; i < N; i++) {
          const x = bayX(i), z = s * (LB + W) / 2
          b.at(x, H, z, () => { b.use('paint'); panel(b, -1.5, 1.5, -0.72, 0.72, WHITE, 0.06, 0.025); b.use('furn/gilt'); mould(b, rect(-1.38, 1.38, -0.6, 0.6), BEAD, 0xf0dcae) }, 0, HP)
          bowl(b, x, H, z, 0.16)
          b.lamp(x, H - 0.4, z, 0.5, 0xffdfb8, 4.6)
        }
      }
    })
    yield

    // ---- end walls ----------------------------------------------------------------
    b.at(0, Y, 0, () => {
      for (const s of [1, -1]) b.at(s > 0 ? X1 : X0, 0, 0, () => {
        // Forward wall: local x = +z. Aft wall: local x = −z.
        b.use('furn/oak')
        const wall = (x0: number, x1: number, y0 = 0, y1 = H) => b.face([x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], undefined, false, x0, y0)
        const cut = s > 0
        if (cut) { wall(-W, -6.7); wall(-6.7, -5.4, 2.2); wall(-5.4, W) } else wall(-W, W)
        b.use('paint', WHITE).face([-LB, H, 0], [2 * LB, 0, 0], [0, HF - H, 0])
        for (const k of [1, -1]) {
          field(k > 0 ? 7.2 : -9, k > 0 ? 9 : -7.2, 2.5)
          b.use('furn/oak')
          if (!(cut && k < 0)) { b.at(k * 6.95, 0, 0, () => { b.block(0, 0, 0.03, 0.36, H, 0.06, { skip: 'yYz' }); b.at(0, 0, 0.06, () => { b.stamp(pillar, 0, 0, 0, 0, [0.8, 1, 1]) }) }); field(k > 0 ? 5.42 : -6.7, k > 0 ? 6.7 : -5.42) }
          for (const [x0, x1] of [[2.35, 3.7], [3.75, 5.36]]) field(k > 0 ? x0 : -x1, k > 0 ? x1 : -x0)
        }
        const seg: [number, number][] = cut ? [[-W, -6.72], [-5.38, W]] : [[-W, W]]
        for (const [x0, x1] of seg) { b.use('furn/oak'); line(b, x0, x1, 0, SKIRT, OAKD); line(b, x0, x1, 0.76, RAIL, OAK) }
        b.use('furn/oak'); line(b, -W, W, H - 0.12, CORNICE, OAK)
        for (const x of [-4.55, 0, 4.55]) {
          const w = x ? 1.9 : 2
          b.use('paint'); panel(b, x - w, x + w, H + 0.2, HF - 0.14, WHITE, 0.06, 0.024)
          b.use('furn/gilt'); mould(b, rect(x - w + 0.09, x + w - 0.09, H + 0.29, HF - 0.23), BEAD, 0xf0dcae)
          b.stamp(gildCrest, x, (H + HF) / 2 + 0.02, 0.012, 0, 1.35)
        }
        // Door towards the passage and its blind twin
        for (const x of cut ? [-6.05, 6.05] : []) {
          b.use('furn/oak'); mould(b, [[x + 0.65, 0], [x + 0.65, 2.2], [x - 0.65, 2.2], [x - 0.65, 0]], [[-0.13, 0, 0.6], [-0.11, 0.05, 1.1], [-0.05, 0.04, 0.95], [-0.02, 0.055, 1.1], [0, 0.055, 1], [0, x < 0 ? -0.3 : 0, 0.7]], OAK, false)
          b.stamp(gildCrest, x, 2.38, 0.05, 0, 1.1)
          if (x > 0) for (const k of [-1, 1]) {
            b.use('furn/oak'); b.box(k < 0 ? x - 0.645 : x + 0.005, k < 0 ? x - 0.005 : x + 0.645, 0, 2.195, 0, 0.035, { skip: 'z' })
            b.at(0, 0, 0.035, () => { const a = k < 0 ? x - 0.6 : x + 0.05; panel(b, a, a + 0.55, 0.12, 0.8, 0xf4dcc4); panel(b, a, a + 0.55, 0.92, 2.08, 0xf4dcc4); b.use('furn/gilt').ball(x + k * 0.06, 1.02, 0.05, 0.028, 8) })
          }
        }
      }, s > 0 ? -HP : HP)
    })
    yield

    // ---- ceiling --------------------------------------------------------------------
    b.at(CX, Y + HC, 0, () => {
      const w = X1 - CX, cw = 0.6, nC = [3, 5, 7, 10][t]
      const cove: [number, number, number][] = Array.from({ length: nC + 1 }, (_, i) => { const a = (i / nC) * HP; return [cw * (1 - Math.cos(a)), cw * (1 - Math.sin(a)), 0.92 + 0.08 * (i / nC)] })
      const full = rect(-w, w, -L, L)
      b.use('paint', WHITE); mould(b, full, cove, WHITE); mould(b, rect(-w + 0.6, w - 0.6, -L + 0.6, L - 0.6), [[0, 0, 0.7], [0.03, 0.06, 1], [0.12, 0.05, 0.95], [0.16, 0, 0.75]], WHITE)
      b.use('furn/gilt'); mould(b, full, [[0, 0.64, 0.6], [0.03, 0.63, 1.15], [0.03, 0.58, 0.7]], 0xf0dcae); mould(b, rect(-w + 0.8, w - 0.8, -L + 0.8, L - 0.8), BEAD, 0xf0dcae)
      const ix = 3.7, iz = 3.1, ex = w - cw, ez = L - cw
      b.use('paint', WHITE)
      const f = (x0: number, x1: number, y0: number, y1: number, z = 0) => b.face([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0])
      f(-ex, -ix, -ez, ez); f(ix, ex, -ez, ez); f(-ix, ix, -ez, -iz); f(-ix, ix, iz, ez); f(-ix, ix, -iz, iz, HC - HR)
      mould(b, rect(-ix - 0.16, ix + 0.16, -iz - 0.16, iz + 0.16), [[0, 0, 0.7], [0.03, 0.07, 1.05], [0.12, 0.07, 1], [0.16, 0.02, 0.8], [0.16, -0.1, 0.85], [0.26, -0.14, 1], [0.3, -0.26, 0.85], [0.42, HC - HR, 0.8]], WHITE)
      b.use('furn/gilt'); mould(b, rect(-ix + 0.34, ix - 0.34, -iz + 0.34, iz - 0.34).map(([x, y]): P2 => [x, y]), BEAD.map(([o, z, s]) => [o, z + HC - HR, s] as const), 0xf0dcae)
      // Oval wreath around the electrolier
      const oval = (rx: number, rz: number) => Array.from({ length: [16, 28, 44, 64][t] }, (_, i, a = (i / [16, 28, 44, 64][t]) * Math.PI * 2): P2 => [Math.cos(a) * rx, Math.sin(a) * rz])
      b.at(0, 0, HC - HR, () => {
        b.use('paint'); mould(b, oval(2.5, 1.95), [[0, 0, 0.7], [0.05, 0.05, 1.05], [0.15, 0.05, 1], [0.2, 0, 0.7]], WHITE)
        b.use('furn/gilt'); mould(b, oval(2.22, 1.67), BEAD, 0xf0dcae)
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.stamp(gildCrest, Math.cos(a) * 1.75, Math.sin(a) * 1.25, 0, 0, 1, 0, a - HP) }
        for (const x of [1, -1]) for (const y of [1, -1]) b.stamp(gildCrest, x * 2.75, y * 2.2, 0, 0, 1.7, 0, Math.atan2(y, x) - HP)
      })
      // Fields around the recess
      const fields: [number, number, number, number][] = [[-ix, ix, iz + 0.42, ez - 0.45], [-ix, ix, -ez + 0.45, -iz - 0.42]]
      for (const s of [1, -1]) for (const [a, c] of [[-ez + 0.45, -1.75], [-1.45, 1.45], [1.75, ez - 0.45]]) fields.push(s > 0 ? [ix + 0.42, ex - 0.45, a, c] : [-ex + 0.45, -ix - 0.42, a, c])
      for (const [x0, x1, y0, y1] of fields) {
        b.use('paint'); panel(b, x0, x1, y0, y1, WHITE, 0.08, 0.035)
        b.use('furn/gilt'); mould(b, rect(x0 + 0.13, x1 - 0.13, y0 + 0.13, y1 - 0.13), BEAD, 0xf0dcae)
        if (y1 - y0 > 2) for (const s of [1, -1]) b.stamp(gildCrest, (x0 + x1) / 2, s > 0 ? y1 - 0.4 : y0 + 0.4, 0, 0, 1.1, 0, s > 0 ? 0 : Math.PI)
      }
    }, 0, HP)
    b.at(0, Y, 0, () => {
      for (const x of [6.2, 18.6]) for (const z of [-3.6, 3.6]) { bowl(b, x, HC, z, 0.24); b.lamp(x, HC - 0.6, z, 0.75, 0xffdfb8, 9) }
      electrolier(b, CX, HR, 0)
      b.lamp(CX, 3.2, 0, 2.05, 0xffdfb8, 13); b.lamp(CX, 3.9, 0, 0.5, 0xffdfb8, 5)
    })
    yield

    // ---- fireplace and overmantel ------------------------------------------------------
    const mx = X0 + 0.375, glass = arch(1.5, 1.42, 2.18, 0.36, an * 2)
    b.at(X0, Y, 0, () => {
      const d = 0.34
      b.use('furn/oak').box(-1.55, 1.55, 0, HF, 0, d, { skip: 'zyY' })
      b.solid(-1.6, 1.6, 0, 3, 0, d + 0.12)
      b.at(0, 0, d, () => {
        b.use('furn/oak'); line(b, -1.55, 1.55, H - 0.12, CORNICE, OAK)
        for (const s of [1, -1]) { b.use('furn/oak'); panel(b, s > 0 ? 1.0 : -1.48, s > 0 ? 1.48 : -1.0, 1.42, 2.55, OAK); b.at(s * 1.24, 1.8, 0.02, () => sconce(b, SILK)) }
        b.use('furn/oak'); panel(b, -1.4, 1.4, 2.98, 3.6, OAK, 0.07); b.stamp(gildCrest, 0, 3.27, 0.02, 0, 1.8)
        // Gilt mirror frame
        b.use('furn/gilt'); mould(b, arch(1.72, 1.31, 2.18, 0.47, an * 2), [[0, 0, 0.6], [0.02, 0.05, 1.1], [0.05, 0.06, 1.15], [0.075, 0.03, 0.75], [0.095, 0.045, 1.1], [0.115, 0.03, 0.6]], 0xffe6b4)
        for (const s of [1, -1]) b.stamp(gildCrest, s * 0.79, 2.3, 0.05, 0, 0.7, 0, -s * 1.2)
        // Marble surround: hearth, jambs, lintel, shelf
        b.use('furn/marble', 0xf4e6de)
        b.box(-1.15, 1.15, 0, 0.03, 0, 0.62, { skip: 'zy' })
        for (const s of [1, -1]) {
          b.box(s > 0 ? 0.62 : -0.98, s > 0 ? 0.98 : -0.62, 0, 1.12, 0, 0.16, { skip: 'zy' })
          b.box(s > 0 ? 0.7 : -0.9, s > 0 ? 0.9 : -0.7, 0.12, 0.92, 0.16, 0.2, { skip: 'z' })
          b.at(s * 0.8, 1.0, 0.2, () => b.tube([[0, 0.09, 0], [0, 0.07, 0.09], [0, 0, 0.09], [0, -0.05, 0.03], [0, -0.14, 0.02], [0, -0.17, 0.05]], u => 0.055 - 0.02 * u, b.seg(8, 5)))
          b.at(s * 0.8, 0.55, 0.2, () => panel(b, -0.07, 0.07, -0.34, 0.3, 0xe8d6cc, 0.03, 0.012))
        }
        b.box(-0.62, 0.62, 0.86, 1.12, 0, 0.13, { skip: 'z' })
        b.at(0, 0, 0.13, () => panel(b, -0.52, 0.52, 0.93, 1.06, 0xe8d6cc, 0.03, 0.012))
        b.stamp(gildCrest, 0, 1.0, 0.15, 0, 0.9)
        b.box(-1.12, 1.12, 1.12, 1.16, 0, 0.27, { skip: 'z' }).box(-1.18, 1.18, 1.16, 1.205, 0, 0.32, { skip: 'z' })
        // Grate with an electric glow
        b.use('matte', 0x1b1512).box(-0.62, 0.62, 0.03, 0.86, -0.02, 0.02, { skip: 'z' })
        b.use('furn/gilt'); mould(b, [[0.6, 0.03], [0.6, 0.84], [-0.6, 0.84], [-0.6, 0.03]], [[0, 0.02, 0.6], [0.02, 0.05, 1.1], [0.06, 0.03, 0.8]], 0xe8cf9c, false)
        b.use('iron').box(-0.4, 0.4, 0.1, 0.14, 0.03, 0.24).box(-0.4, 0.4, 0.3, 0.325, 0.22, 0.24)
        for (let i = 0; i <= 8; i++) b.rod([-0.4 + i * 0.1, 0.12, 0.23], [-0.4 + i * 0.1, 0.33, 0.23], 0.007, 4)
        for (let i = 0; i < 16; i++) { const h = hash(i); b.use('lamp', h > 0.6 ? 0x8a2408 : h > 0.3 ? 0xc04a10 : 0x2a0a04).ball(-0.35 + (i % 8) * 0.1, 0.18 + (i > 7 ? 0.09 : 0) + h * 0.03, 0.11 + hash(i + 9) * 0.07, 0.055, 6) }
        for (const s of [1, -1]) b.use('furn/gilt').at(s * 0.46, 0.03, 0.34, () => { b.lathe([[0.05, 0], [0.03, 0.05], [0.02, 0.2], [0.045, 0.26], [0.02, 0.33], [0.001, 0.36]], b.seg(10, 6)) })
        // Mantel garniture
        b.at(0, 1.205, 0.17, () => diana(b))
        for (const s of [1, -1]) b.at(s * 0.88, 1.205, 0.16, () => { b.use('furn/marble', 0x9aa88e).lathe([[0.05, 0], [0.055, 0.02], [0.022, 0.05], [0.07, 0.14], [0.075, 0.2], [0.04, 0.25], [0.055, 0.28]], b.seg(14, 7)); bouquet(b, 0.23, [0xe8b0a8, 0xf2e4d0, 0xc9596a], 0.8, 3 + s) })
      })
    }, HP)
    b.lamp(X0 + 0.8, Y + 0.35, 0, 0.5, 0xff8a48, 2.4); for (const s of [1, -1]) b.lamp(X0 + 0.75, Y + 1.95, s * 1.2, 0.42, 0xffd8b0, 2.4)
    const mg = b.part('loungeMirror', 0, 0, 0, () => {}), mirror = new Mirror(ctx, mx, glass.map(([x, y]): P2 => [x, y + Y]))
    mg.add(mirror.mesh)
    mirrors.set(b, mirror)
    yield

    // ---- bookcase on the forward wall -----------------------------------------------------
    b.at(X1, Y, 0, () => {
      const w = 2.1, d = 0.42, y0 = 0.78, y1 = 2.42, cols = 4, cw = (2 * w - 0.16) / cols
      b.solid(-w - 0.06, w + 0.06, 0, 2.6, 0, d + 0.06)
      b.use('furn/oak', 0xf0dcc6).box(-w, w, 0, y0, 0, d, { skip: 'zy' }).box(-w - 0.05, w + 0.05, y0, y0 + 0.035, 0, d + 0.05, { skip: 'z' })
      b.box(-w, w, y1, y1 + 0.16, 0, d - 0.04, { skip: 'z' })
      b.at(0, y1 + 0.03, d - 0.04, () => line(b, -w, w, 0, CORNICE, OAK))
      b.use('furn/oak', 0x8a6a50).face([-w, y0, 0.03], [2 * w, 0, 0], [0, y1 - y0, 0])
      for (let c = 0; c <= cols; c++) b.use('furn/oak', 0xf0dcc6).block(-w + 0.04 + c * ((2 * w - 0.08) / cols), y0, (d - 0.04) / 2, 0.08, y1 - y0, d - 0.04, { skip: 'yYz' })
      b.at(0, 0, d, () => { for (let c = 0; c < cols; c++) { const x = -w + 0.08 + c * cw; b.use('furn/oak'); panel(b, x + 0.05, x + cw - 0.05, 0.12, y0 - 0.08, OAK); b.stamp(oakCrest, x + cw / 2, 0.45, 0.012, 0, 0.9) } })
      b.stamp(gildCrest, 0, y1 + 0.32, d - 0.1, 0, 1.7)
      const hues = [0x7a2a24, 0x2f4a38, 0x8a6a34, 0x2c3856, 0x5a2c30, 0x9a8458, 0x3c2a20]
      for (let s = 0; s < 4; s++) {
        const y = y0 + 0.035 + s * 0.405
        b.use('furn/oak', 0xd8c0a4).box(-w + 0.08, w - 0.08, y - 0.02, y, 0.03, d - 0.08, { skip: 'z', cut: 2 })
        b.use('matte')
        for (let c = 0; c < cols; c++) {
          let x = -w + 0.14 + c * ((2 * w - 0.08) / cols), i = s * 40 + c * 171
          const e = x + cw - 0.13
          while (x < e) {
            const set = Math.floor(i / 6), k = t < 2 ? 0.1 + hash(i) * 0.08 : 0.028 + hash(set) * 0.022, h = 0.23 + hash(set + 5) * 0.09, z = d - 0.13 - hash(i) * 0.015
            b.tint(mul(hues[Math.floor(hash(set) * 7)], 0.8 + 0.35 * hash(i)))
            const x1 = Math.min(e, x + k - 0.003)
            b.box(x, x1, y, y + h, 0.08, z, { skip: t < 2 ? 'yzxX' : 'yz', cut: 3 })
            if (t > 1) b.tint(0xc9a050).face([x, y + h * 0.78, z + 0.001], [x1 - x, 0, 0], [0, 0.012, 0])
            x += k; i++
          }
        }
      }
      b.use('glass')
      for (let c = 0; c < cols; c++) { const x = -w + 0.04 + c * ((2 * w - 0.08) / cols), x1 = x + (2 * w - 0.08) / cols; b.face([x + 0.05, y0 + 0.05, d - 0.05], [x1 - x - 0.1, 0, 0], [0, y1 - y0 - 0.08, 0], 3); b.use('furn/gilt'); b.at(0, 0, d - 0.05, () => mould(b, rect(x + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.02), RAIL, 0xd8b878)); b.use('glass') }
    }, -HP)

    // ---- furniture ---------------------------------------------------------------------------
    const green = b.proto(() => bergere(b, 0.52, GREEN)), rose = b.proto(() => bergere(b, 0.52, ROSE)), cream = b.proto(() => bergere(b, 0.52, CREAM))
    yield
    const sofaG = b.proto(() => bergere(b, 1.62, GREEN)), sofaR = b.proto(() => bergere(b, 1.62, ROSE)), side = b.proto(() => sideChair(b, ROSE))
    const table = b.proto(() => roundTable(b, 0.42, 0.68)), marble = b.proto(() => roundTable(b, 0.46, 0.7, true)), lampP = b.proto(() => tableLamp(b, 0, 0xffb8b0, 1.12))
    const tree = [1, 2].map(i => b.proto(() => palm(b, 1.55, i)))
    yield
    b.at(0, Y, 0, () => {
      const put = (p: typeof green, x: number, z: number, yaw: number, r = 0.36, w = 0) => {
        b.stamp(p, x, 0, z, -yaw)
        const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = w ? r * c + w * s : r, hz = w ? r * s + w * c : r
        b.solid(x - hx, x + hx, 0, 0.9, z - hz, z + hz)
      }
      const lit = (x: number, y: number, z: number, i = 0.75) => { b.stamp(lampP, x, y, z); b.lamp(x, y + 0.32, z, i, 0xffb070, 2.8) }
      // Fireside
      put(green, 6.0, -1.75, Math.PI - 0.55); put(green, 6.0, 1.75, Math.PI + 0.55); put(sofaR, 7.7, 0, Math.PI, 0.38, 0.94)
      put(table, 5.2, 2.55, 0, 0.4); lit(5.2, 0.68, 2.55)
      // Conversation groups
      for (const [x, z, k] of [[8.4, 4.3, 1], [8.4, -4.3, 1], [16.6, 4.1, -1], [16.6, -3.9, -1]] as const) {
        const s = Math.sign(z), out = s > 0 ? -HP : HP
        put(k > 0 ? sofaG : sofaR, x, z + s * 1.05, out, 0.38, 0.94)
        put(k > 0 ? rose : green, x - 1.15, z - s * 0.1, 0.25 * s); put(k > 0 ? cream : green, x + 1.15, z - s * 0.1, Math.PI - 0.25 * s)
        put(marble, x, z - s * 0.05, 0, 0.42)
        if (k * s > 0) lit(x, 0.7, z - s * 0.05); else b.at(x, 0, z - s * 0.05, () => { b.use('furn/marble', 0xc8d4cc).lathe([[0.05, 0.7], [0.075, 0.76], [0.07, 0.83], [0.04, 0.88], [0.055, 0.9]], b.seg(14, 7)); bouquet(b, 0.84, [0xf0dcd0, 0xd98a94, 0xf6f0e2], 1.05, x, t > 1) })
      }
      // Centre table under the electrolier
      b.at(CX, 0, 0, () => {
        const c = b.proto(() => roundTable(b, 0.72, 0.75))
        b.stamp(c, 0, 0, 0); b.solid(-0.6, 0.6, 0, 0.8, -0.6, 0.6)
        b.use('furn/marble', 0xb9c8bc).lathe([[0.1, 0.75], [0.11, 0.77], [0.05, 0.82], [0.13, 0.95], [0.15, 1.05], [0.09, 1.13], [0.12, 1.17]], b.seg(20, 9))
        bouquet(b, 1.1, [0xf4e8d8, 0xe49aa0, 0xc4485c, 0xf4d8c0, 0xf0c0b8], 2.0, 5, true)
        for (let i = 0; i < 4; i++) { const a = i * HP + 0.785; b.at(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02, () => { b.stamp(side, 0, 0, 0, -(a + Math.PI)); b.solid(-0.22, 0.22, 0, 0.9, -0.22, 0.22) }) }
      })
      // Tables for four in the forward half and pairs beside the centre
      b.stamp(marble, 17.3, 0, 0); b.solid(16.9, 17.7, 0, 0.8, -0.4, 0.4); lit(17.3, 0.7, 0)
      for (const [dx, dz, p] of [[0.95, 0.35, rose], [-0.95, -0.35, rose], [0.25, -0.98, cream], [-0.25, 0.98, cream]] as const) put(p, 17.3 + dx, dz, Math.atan2(-dz, -dx))
      for (const s of [1, -1]) { put(table, CX, s * 4.6, 0, 0.36); put(s > 0 ? green : rose, CX - 0.95, s * 4.55, 0.1); put(s > 0 ? green : rose, CX + 0.95, s * 4.65, Math.PI + 0.1); if (s > 0) lit(CX, 0.68, 4.6); else teaSet(b, CX, 0.68, -4.6) }
      // Bays: small tables for two, and two writing desks
      for (let i = 0; i < N; i++) for (const s of [1, -1]) {
        const x = bayX(i), z = s * 8.05
        if ((i === 3 && s > 0) || (i === 1 && s < 0)) { desk(b, x, s * 8.3, s); b.lamp(x - 0.5, 1.12, s * 8.4, 0.75, 0xffb070, 2.8); b.stamp(lampP, x - 0.5, 0.78, s * 8.4); put(side, x, s * 7.6, s * HP, 0.2); continue }
        const p = (i + (s > 0 ? 0 : 1)) % 2 ? cream : rose
        put(p, x - 0.92, z, 0.12 * s); put(p, x + 0.92, z, Math.PI - 0.12 * s)
        put(table, x, z, 0, 0.36)
        if (i % 2 === 0) lit(x, 0.68, z, 0.65); else teaSet(b, x, 0.68, z)
      }
      // Palms
      for (const [x, z, k] of [[4.45, 5.9, 0], [4.45, -5.9, 1], [20.35, 4.75, 1], [20.4, -4.4, 0], [14.16, 6.25, 0], [10.64, -6.25, 1]] as const) { b.stamp(tree[k], x, 0, z, x); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
    })
    yield
    passage(b)
    yield

    // ---- collision, places ---------------------------------------------------------------------
    const top = Y + 3
    b.floor(RX0, RX1, -W, W, Y, Y, 'x', 'carpet'); b.floor(RX1, ROOM.passage[1], -7.1, -5, Y, Y, 'x', 'carpet')
    for (const s of [1, -1]) b.wall(RX0, s * W, RX1, s * W, Y, top)
    b.wall(X0, -W, X0, W, Y, top); b.wall(X1, -W, X1, -6.7, Y, top); b.wall(X1, -5.4, X1, W, Y, top)
    b.wall(X1, -6.7, RX1 + 0.15, -6.7, Y, top); b.wall(X1, -5.4, RX1 + 0.15, -5.4, Y, top)
    b.spot('lounge', 19.6, Y, 2.9, Math.PI + 0.24)
    b.spot('loungeGirl', 7.66, Y, 0.5, Math.PI)

    // ---- shade and daylight ------------------------------------------------------------------------
    yield* finish(b, (x, y, z, _nx, ny, nz, o) => {
      const h = y - Y, a = Math.abs(z)
      if (x > RX1) {
        const e = Math.min(z + 7.08, -5.02 - z)
        o.ao = (1 - 0.3 * Math.exp(-h * 5)) * (Math.abs(ny) > 0.7 ? 1 - 0.35 * Math.exp(-Math.max(0, e) * 6) : 1 - 0.3 * Math.exp(-(2.6 - h) * 5)); o.sky = 0; return
      }
      let k = Math.abs(ny) > 0.8 && h > HF ? 0.9 : 1
      if (Math.abs(ny) < 0.8) k -= 0.36 * Math.exp(-h * 3)
      else if (h < 0.05) k -= 0.42 * Math.exp(-Math.max(0, Math.min(W - a, x - X0, X1 - x)) * 5)
      const top = a > L + 0.05 ? H : HC
      if (Math.abs(ny) < 0.8) k -= 0.3 * Math.exp(-Math.max(0, top - h) * 3)
      if (a > L + 0.05) k *= 0.95
      o.ao = Math.max(0.3, k)
      // Daylight falls in through the bays and fades towards the middle.
      const face = 0.55 + 0.45 * nz * Math.sign(z)
      o.sky = Math.min(0.62, (0.85 * Math.exp(-(W - a) / 3) + 0.12) * face * (h > H ? 0.6 : 1))
    })
  },
  update(_dt, ctx, b) {
    // Panes: bright haze by day, afterglow at dusk, black sea at night.
    const [r, g, u] = ctx.sky.time === 'day' ? [1.28, 1.3, 1.26] : ctx.sky.time === 'dusk' ? [0.62, 0.36, 0.3] : [0.028, 0.042, 0.07]
    ;(ctx.mats.get('lounge/pane') as unknown as { color: { setRGB(r: number, g: number, b: number): void } }).color.setRGB(r, g, u)
    mirrors.get(b)?.update(ctx, shared.uPower.value)
  },
}
const mirrors = new WeakMap<Builder, Mirror>()

/** Frosted bowl in a gilt ring, hanging r below the ceiling. */
export function bowl(b: Builder, x: number, y: number, z: number, r: number, ring = 'furn/gilt') {
  const n = [8, 14, 20, 30][b.q.tier]
  b.at(x, y, z, () => {
    b.use(ring).lathe([[r * 0.55, -0.09], [r * 1.08, -0.085], [r * 1.12, -0.06], [r * 0.9, -0.03], [r * 0.7, 0]], n)
    b.use('lamp', 0xffe6c0).lathe(b.q.tier ? [[0.001, -0.09 - r * 0.62], [r * 0.45, -0.09 - r * 0.55], [r * 0.8, -0.09 - r * 0.32], [r * 0.98, -0.085]] : [[0.001, -0.09 - r * 0.6], [r * 0.7, -0.09 - r * 0.42], [r * 0.98, -0.085]], n)
    if (b.q.tier) b.use(ring).ball(0, -0.1 - r * 0.64, 0, 0.018, 6)
  })
}

function electrolier(b: Builder, x: number, y: number, z: number) {
  const t = b.q.tier, n = [12, 20, 32, 48][t]
  b.at(x, y, z, () => {
    const G = 0xffe2ac
    b.use('furn/gilt', G)
    b.lathe([[0.02, -0.16], [0.12, -0.12], [0.26, -0.07], [0.3, -0.02], [0.32, 0]], n)
    b.cyl(0, -0.42, 0, 0.022, 0.022, 0.4, 8, false)
    const ring = (r: number, y: number, h: number) => b.lathe([[r - 0.02, y - h], [r + 0.014, y - h * 0.7], [r + 0.004, y - h * 0.4], [r + 0.022, y], [r - 0.02, y + 0.01], [r - 0.02, y - h]], n)
    ring(0.4, -0.38, 0.07); ring(0.82, -0.86, 0.1); ring(0.5, -1.14, 0.06)
    // Crystal: canopy, curtain and basket
    b.use('lounge/crystal', 0xffffff)
    b.lathe([[0.8, -0.86], [0.66, -0.72], [0.52, -0.54], [0.41, -0.42]], n)
    b.lathe([[0.84, -1.08], [0.84, -0.94]], n)
    b.lathe([[0.02, -1.42], [0.2, -1.38], [0.36, -1.28], [0.48, -1.17]], n)
    b.lathe([[0.5, -1.13], [0.66, -1.06], [0.8, -0.95]], n)
    b.lathe([[0.36, -0.4], [0.2, -0.28], [0.12, -0.14]], n)
    b.lathe([[0.52, -1.3], [0.52, -1.2]], n)
    const m = [8, 12, 16, 20][t]
    for (let i = 0; i < m; i++) b.at(0, -0.84, 0, () => {
      b.use('furn/gilt', G).tube([[0.8, -0.03, 0], [0.92, -0.08, 0], [1.02, -0.02, 0], [1.02, 0.05, 0]], 0.011, t ? b.seg(6, 4) : 3)
      if (t) b.at(1.02, 0.05, 0, () => b.lathe([[0.01, -0.012], [0.04, 0.004], [0.016, 0.01], [0.015, 0.06]], 8))
      b.use('lamp', 0xffe8c4).at(1.02, 0.14, 0, () => b.lathe([[0.012, -0.05], [0.027, -0.015], [0.02, 0.03], [0.001, 0.07]], t ? 8 : 4))
      if (i % 2 === 0) b.stamp(small(b), 0.845, -0.05, 0, HP, 0.42)
    }, (i / m) * Math.PI * 2)
    // Inner glow behind the crystal
    b.use('lamp', 0xb08a58).lathe([[0.001, -1.3], [0.3, -1.2], [0.42, -1.08], [0.3, -0.8], [0.05, -0.6]], t ? 16 : 8)
  })
}
let crestOf: Builder | null = null, crestP: ReturnType<Builder['proto']>
const small = (b: Builder) => { if (crestOf !== b) { crestOf = b; crestP = b.proto(() => { b.use('furn/gilt', 0xffe2ac); crest(b) }) } return crestP }

/** Diana of Versailles: striding huntress reaching for an arrow, a young stag at her side. 0.55 m. */
function diana(b: Builder) {
  const n = b.seg(9, 5), G = 0xf0dcb4
  b.use('furn/marble', 0x55684e).box(-0.17, 0.17, 0, 0.05, -0.085, 0.085, { skip: 'y' }).box(-0.145, 0.145, 0.05, 0.075, -0.07, 0.07, { skip: 'y' })
  b.use('furn/gilt', G)
  b.at(-0.02, 0.075, 0, () => {
    const limb = (p: P3[], a: number, c: number) => b.tube(p, u => a + (c - a) * u + a * 0.16 * Math.sin(u * 6), n)
    // Legs in stride, short chiton, torso, mantle rolled at the waist
    limb([[0.005, 0.24, 0.01], [0.035, 0.13, 0.02], [0.03, 0.02, 0.015], [0.055, 0.008, 0.02]], 0.026, 0.012)
    limb([[-0.012, 0.24, -0.012], [-0.03, 0.14, -0.015], [-0.075, 0.04, -0.015], [-0.055, 0.008, -0.012]], 0.026, 0.012)
    b.lathe([[0.06, 0.17], [0.053, 0.2], [0.042, 0.25], [0.034, 0.285], [0.037, 0.31], [0.043, 0.345], [0.036, 0.375], [0.014, 0.39], [0.012, 0.41]], b.seg(14, 7), 1.05, 0.78)
    b.at(0, 0.278, 0, () => b.tube(Array.from({ length: 10 }, (_, i): P3 => [Math.cos(i * 0.628) * 0.038, Math.sin(i * 0.628) * 0.006, Math.sin(i * 0.628) * 0.03]), 0.0085, 5, true))
    b.ball(0.004, 0.437, 0.004, 0.024, b.seg(12, 7), 1.18); b.ball(-0.02, 0.447, -0.006, 0.013, 6); b.tube([[-0.018, 0.458, 0], [0, 0.466, 0.004], [0.018, 0.458, 0.008]], 0.005, 4)
    limb([[0.04, 0.362, -0.004], [0.075, 0.375, -0.02], [0.052, 0.435, -0.03], [0.022, 0.41, -0.034]], 0.013, 0.007)
    limb([[-0.042, 0.362, 0], [-0.075, 0.3, 0.01], [-0.085, 0.235, 0.025]], 0.013, 0.007)
    b.rod([0.0, 0.33, -0.036], [0.032, 0.425, -0.04], 0.011, 6)
  })
  b.at(-0.105, 0.075, 0.012, () => {
    b.at(0, 0.13, 0, () => b.ball(0, 0, 0, 0.03, b.seg(10, 6)), 0, 0, 0.12, [1.75, 1, 0.8])
    for (const x of [-0.035, 0.035]) for (const z of [-0.013, 0.013]) b.rod([x, 0.115, z], [x + (z > 0 ? 0.012 : -0.008), 0, z], 0.0065, 4)
    b.tube([[-0.04, 0.145, 0], [-0.062, 0.18, 0], [-0.068, 0.21, 0], [-0.095, 0.205, 0]], u => 0.017 - 0.009 * u, 6)
    for (const z of [1, -1]) b.tube([[-0.068, 0.215, z * 0.005], [-0.06, 0.245, z * 0.018], [-0.07, 0.27, z * 0.02]], 0.003, 3)
  })
}

function desk(b: Builder, x: number, z: number, s: number) {
  b.at(x, 0, z, () => {
    b.use('furn/oak', 0xe6c8a8)
    b.box(-0.75, 0.75, 0.74, 0.78, -0.36, 0.36).box(-0.7, 0.7, 0.6, 0.74, -0.32, 0.32, { skip: 'Y' })
    for (const i of [1, -1]) for (const k of [1, -1]) b.tube([[i * 0.66, 0.6, k * 0.28], [i * 0.7, 0.45, k * 0.31], [i * 0.64, 0.15, k * 0.27], [i * 0.68, 0.01, k * 0.31]], u => 0.036 - 0.02 * Math.sin(u * 2.4), b.q.tier ? b.seg(7, 5) : 4)
    b.at(0, 0, -0.32, () => { for (const i of [-1, 0, 1]) { panel(b, i * 0.45 - 0.2, i * 0.45 + 0.2, 0.62, 0.72, OAK, 0.02, 0.01); b.use('furn/gilt').ball(-i * 0.45, 0.67, 0.015, 0.012, 5).use('furn/oak', 0xe6c8a8) } }, Math.PI)
    b.use('furn/damask', 0x3f5a44).face([-0.42, 0.783, 0.12], [0.84, 0, 0], [0, 0, -0.42])
    // Letter rack, blotter, inkstand
    b.use('furn/oak').box(-0.2, 0.72, 0.78, 0.98, 0.2, 0.33)
    b.use('matte', 0xf4eedc).at(0.06, 0.786, -0.1, () => b.face([-0.1, 0, 0.14], [0.2, 0, 0], [0, 0, -0.28]), 0.2)
    b.tint(0xe8e0cc).at(0.32, 0.79, -0.08, () => b.face([-0.06, 0, 0.08], [0.12, 0, 0], [0, 0, -0.16]), -0.3)
    b.use('furn/silver').block(0.02, 0.78, 0.12, 0.2, 0.02, 0.1).cyl(-0.04, 0.8, 0.12, 0.022, 0.02, 0.035, 8).cyl(0.07, 0.8, 0.12, 0.022, 0.02, 0.035, 8)
    b.use('matte', 0xf8f4ea).rod([0.07, 0.83, 0.12], [0.13, 0.98, 0.14], 0.004, 3)
    contact(b, 0, 0, 0.72, 0.33, 0.8)
    b.solid(-0.75, 0.75, 0, 0.9, -0.36, 0.36)
  }, s > 0 ? 0 : Math.PI)
}

function teaSet(b: Builder, x: number, y: number, z: number) {
  const n = b.seg(12, 7)
  b.at(x, y, z, () => {
    b.use('furn/silver').disc(0, 0.006, 0, 0.17, n).lathe([[0.17, 0.004], [0.185, 0.014], [0.17, 0.01]], n)
    b.at(-0.04, 0.008, -0.03, () => { b.lathe([[0.035, 0], [0.055, 0.03], [0.05, 0.075], [0.03, 0.095], [0.008, 0.105], [0.012, 0.12], [0.001, 0.128]], n); b.tube([[0.05, 0.035, 0], [0.085, 0.06, 0], [0.095, 0.09, 0]], 0.008, 5); b.tube([[-0.045, 0.08, 0], [-0.085, 0.075, 0], [-0.075, 0.03, 0], [-0.05, 0.028, 0]], 0.005, 4) })
    b.use('gloss', 0xf6f2ea)
    for (const [cx, cz] of [[0.08, 0.05], [0.26, -0.08], [-0.25, 0.1]]) b.at(cx, 0, cz, () => b.lathe([[0.03, 0.002], [0.068, 0.012], [0.03, 0.008], [0.022, 0.014], [0.04, 0.05], [0.036, 0.05], [0.004, 0.022]], n))
  })
}

// ---- passage ------------------------------------------------------------------------------------
const GLYPH: Record<string, P2[]> = {
  A: [[0, 0], [1, 2], [2, 0], [1.5, 1], [0.5, 1]], 1: [[0.4, 1.5], [1, 2], [1, 0]], 2: [[0.1, 1.5], [0.5, 2], [1.3, 2], [1.6, 1.5], [0, 0], [1.8, 0]], 3: [[0.1, 1.8], [0.9, 2], [1.5, 1.6], [0.8, 1.05], [1.6, 0.6], [1, 0], [0, 0.2]],
  4: [[1.4, 0], [1.4, 2], [0, 0.6], [1.9, 0.6]], 5: [[1.6, 2], [0.4, 2], [0.2, 1.1], [1.1, 1.2], [1.6, 0.6], [0.9, 0], [0, 0.2]], 6: [[1.4, 1.9], [0.4, 1.2], [0.1, 0.5], [0.8, 0], [1.5, 0.5], [0.9, 1.05], [0.2, 0.7]],
}
function passage(b: Builder) {
  const x0 = RX1 + 0.15, x1 = ROOM.passage[1] - 0.15, z0 = -7.08, z1 = -5.02, h = 2.6, xs = [23.35, 25.6, 27.85], t = b.q.tier, w = x1 - x0
  b.at(0, Y, 0, () => {
    b.use('furn/oak', 0xa08068).face([x0 - 0.1, 0.001, z1], [w + 0.36, 0, 0], [0, 0, z0 - z1], undefined, true)
    b.use('furn/damask', 0xb04a48).face([x0 - 0.3, 0.013, -5.55], [w + 0.45, 0, 0], [0, 0, -1.0], 0.8)
    for (const [z, d, c] of [[-5.5, 0.03, 0x2a1a18], [-5.53, 0.02, 0xc0a060], [-6.55, 0.02, 0xc0a060], [-6.57, 0.03, 0x2a1a18]]) b.tint(c).face([x0 - 0.3, 0.014, z], [w + 0.45, 0, 0], [0, 0, -d])
    b.use('paint', WHITE).face([x0, h, z0], [w, 0, 0], [0, 0, z1 - z0])
    for (const s of [1, -1]) b.at((x0 + x1) / 2, 0, s > 0 ? z1 : z0, () => {
      // Local x runs aft on the starboard side.
      const c = (x0 + x1) / 2, lx = xs.map(x => (x - c) * -s).sort((a, k) => a - k), H2 = w / 2
      b.use('paint', WHITE).face([-H2, 0, 0], [w, 0, 0], [0, h, 0], 0.9)
      line(b, -H2, H2, h - 0.17, CORNICE, WHITE)
      const gaps: [number, number][] = [[-H2, lx[0] - 0.56], [lx[0] + 0.56, lx[1] - 0.56], [lx[1] + 0.56, lx[2] - 0.56], [lx[2] + 0.56, H2]]
      gaps.forEach(([a, e], i) => {
        b.use('paint'); line(b, a, e, 0, SKIRT, 0xe2d8c6); line(b, a, e, 0.86, RAIL, WHITE)
        panel(b, a + 0.08, e - 0.08, 0.24, 0.78, WHITE); panel(b, a + 0.08, e - 0.08, 1.02, 2.3, WHITE)
        if (i === 1 || i === 2) { b.at((a + e) / 2, 1.72, 0.01, () => sconce(b, SILK)); b.lamp((a + e) / 2, 1.9, 0.3, 0.36, 0xffd0a0, 3.2) }
      })
      lx.forEach((x, i) => b.at(x, 0, 0, () => {
        b.use('paint'); mould(b, [[0.46, 0], [0.46, 2.12], [-0.46, 2.12], [-0.46, 0]], [[-0.1, 0, 0.6], [-0.085, 0.045, 1.05], [-0.03, 0.035, 0.94], [0, 0.045, 1], [0, 0, 0.6]], WHITE, false)
        b.use('furn/oak', 0x9c8674).face([-0.46, 0.01, 0.006], [0.92, 0, 0], [0, 2.11, 0])
        b.at(0, 0, 0.006, () => { for (const [a, e] of [[-0.4, -0.03], [0.03, 0.4]]) { panel(b, a, e, 0.14, 0.86, 0x9c8674, 0.05); panel(b, a, e, 1.0, 2.0, 0x9c8674, 0.05) } })
        b.use('furn/gilt').ball(0.41, 0.98, 0.05, 0.026, b.seg(10, 6)).block(0.41, 0.86, 0.01, 0.045, 0.2, 0.012)
        // Enamel number plate
        b.at(0, 1.52, 0.03, () => {
          b.use('furn/gilt').disc(0, 0, 0, 0.074, b.seg(20, 10), true, 1.35, 0.8); b.use('gloss', 0xf6f0e0).disc(0, 0.002, 0, 0.065, b.seg(20, 10), true, 1.35, 0.8)
        }, 0, HP)
        const no = 'A' + (s > 0 ? [31, 33, 35] : [36, 34, 32])[i]
        b.use('matte', 0x1c1a18)
        ;[...no].forEach((ch, k) => { const g = GLYPH[ch]; for (let j = 1; j < g.length; j++) { const f = (q: P2): P3 => [-0.062 + k * 0.045 + q[0] * 0.016, 1.498 + q[1] * 0.022, 0.034]; b.rod(f(g[j - 1]), f(g[j]), 0.0036, t > 1 ? 5 : 3) } })
      }))
    }, s > 0 ? Math.PI : 0)
    // End walls around the open doorways
    for (const s of [1, -1]) b.at(s > 0 ? x1 : x0, 0, 0, () => {
      const f = (z: number) => z * s, r = (a: number, e: number, y0: number, y1: number) => b.face([Math.min(f(a), f(e)), y0, 0], [Math.abs(e - a), 0, 0], [0, y1 - y0, 0])
      b.use('paint', WHITE); r(z0, -6.7, 0, h); r(-5.4, z1, 0, h); r(-6.7, -5.4, 2.2, h)
      const m = f(-6.05)
      mould(b, [[m + 0.65, 0], [m + 0.65, 2.2], [m - 0.65, 2.2], [m - 0.65, 0]], [[-0.1, 0, 0.6], [-0.085, 0.045, 1.05], [-0.02, 0.045, 1], [0, 0.03, 0.9], [0, s > 0 ? -0.26 : -0.16, 0.8]], WHITE, false)
    }, s > 0 ? -HP : HP)
    for (const x of [22.4, 25.6, 28.8]) { bowl(b, x, h, -6.05, 0.13); b.lamp(x, h - 0.4, -6.05, 0.56, 0xffdfb8, 4.2) }
    for (const x of [24.47, 26.73]) b.at(x, h, -6.05, () => { b.use('paint'); panel(b, -0.7, 0.7, -0.8, 0.8, WHITE, 0.05, 0.02) }, 0, HP)
  })
  const top = Y + 2.6
  for (const z of [z0, z1]) b.wall(RX1, z, ROOM.passage[1], z, Y, top)
  for (const x of [x0, x1]) { b.wall(x, z0, x, -6.7, Y, top); b.wall(x, -5.4, x, z1, Y, top) }
}

/** Suggested guests: seated in the chairs, one couple standing by the fire. */
export const PEOPLE: PersonOpts[] = [
  { kind: 'lady', x: 8.4, y: DECK.a, z: 5.35, yaw: -HP, pose: 'sit', seed: 3 },
  { kind: 'gentleman', x: 7.25, y: DECK.a, z: 4.2, yaw: 0.25, pose: 'sit', seed: 8 },
  { kind: 'lady', x: 17.75, y: DECK.a, z: -3.8, yaw: Math.PI + 0.25, pose: 'sit', seed: 12 },
  { kind: 'gentleman', x: 18.05, y: DECK.a, z: 7.62, yaw: HP, pose: 'sit', seed: 21 },
  { kind: 'lady', x: bayX(0) + 0.92, y: DECK.a, z: -8.05, yaw: Math.PI, pose: 'sit', seed: 5 },
  { kind: 'gentleman', x: 5.0, y: DECK.a, z: -1.3, yaw: 2.4, pose: 'stand', seed: 17 },
  { kind: 'steward', x: 19.9, y: DECK.a, z: 5.6, yaw: Math.PI, pose: 'stand', seed: 2 },
]
