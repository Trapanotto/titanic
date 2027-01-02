/** First-class smoking room: mahogany inlaid with mother-of-pearl, lit stained glass, gaming tables and the coal fire. */
import type { Builder } from '../../core/kit.ts'
import { material } from '../../core/kit.ts'
import { contact, crest, hash, mould, mul, palm, panel, rect, roundTable, sconce, tableLamp } from '../../world/furniture.ts'
import { bowl } from '../../world/lounge.ts'
import { travel } from '../../play/travel.ts'
import { exit, station } from '../room.ts'
import { BEAD, CORNICE, HP, RAIL, art, dial, fill, flames, hang, hearth, line, onWall, oval, pic, shade, sprig, tub } from '../gala.ts'

material('smoking/mahogany', { meters: 1.3, bump: 0.35, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=fbm(p*vec2(3.,1.),vec2(3.,1.)), g=vn(vec2(p.x*36.+w*6.,p.y*2.),vec2(36.,2.)), f=vn(p*vec2(170.,7.),vec2(170.,7.)), k=.5+.5*sin((p.x*3.+w*1.6)*6.2832);
  c=mix(vec3(.155,.056,.030),vec3(.335,.138,.070),.45*k+.4*g+.15*f); c*=.86+.2*f; h=f*.0005; r=.26+.12*g; m=0.;
}` })
material('smoking/pearl', { meters: 0.22, size: 0.5, bump: 0.2, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*4.,vec2(4.)), a=fbm(p*3.+n,vec2(3.)); c=vec3(.72,.72,.67)+.15*cos(6.2832*(a*1.6+vec3(0.,.33,.66))); c*=.85+.3*n; h=n*.0006; r=.16; m=.12;
}` })
/** Four leaded pictures per tile: a sailing ship, flowers, a harbour tower, a muse. */
material('smoking/glass', { kind: 'glow', meters: 1, gain: 1.15, glsl: /* glsl */ `
float seg2(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 t=floor(p*2.), f=fract(p*2.), q=(f-.5)*vec2(.56,1.); float id=t.x+2.*t.y, w=fbm(p*12.,vec2(12.)), L=1.; const float lw=.0042;
  #define LEAD(D) L*=smoothstep(lw*.5,lw*1.3,abs(D))
  // ground of pale quarries
  vec2 g=vec2(q.x+q.y*.5,q.x-q.y*.5)*9., i=floor(g), e=min(fract(g),1.-fract(g)); float n=hash(i+id*17.);
  c=mix(vec3(.72,.62,.36),vec3(.86,.80,.56),n); if(n>.86) c=vec3(.55,.66,.40); L*=smoothstep(.02,.055,min(e.x,e.y));
  // picture in an upright oval
  vec2 o=q/vec2(.205,.33); float ov=(length(o)-1.)*.205;
  if(ov<0.){ L=1.; vec2 v=q; float sky=smoothstep(-.1,.3,v.y);
    c=mix(vec3(.88,.70,.38),vec3(.34,.58,.74),sky); float cl=v.y-.14-.03*sin(v.x*19.+id); if(abs(cl)<.03) c=vec3(.90,.85,.70); LEAD(cl-.03); LEAD(cl+.03);
    if(id<.5||abs(id-2.)<.5){ float s1=v.y+.13-.012*sin(v.x*48.), s2=v.y+.21-.014*sin(v.x*40.+2.); if(s1<0.) c=vec3(.10,.36,.44); if(s2<0.) c=vec3(.05,.20,.34); LEAD(s1); LEAD(s2); }
    if(id<.5){ float hl=max(abs(v.x)-.105-v.y*.25-.03,abs(v.y+.125)-.03); if(hl<0.) c=vec3(.42,.14,.05); LEAD(hl);
      for(int k=0;k<3;k++){ vec2 s=v-vec2(-.085+.082*float(k),.02+.015*mod(float(k),2.)); float a=max(abs(s.x-.018*cos(s.y*15.))-.034,abs(s.y)-.10); if(a<0.) c=mix(vec3(.90,.84,.62),vec3(.80,.42,.16),step(.045,s.y)); LEAD(a); if(a<0.) LEAD(s.y-.045); } }
    else if(id<1.5){ c=mix(vec3(.16,.30,.34),vec3(.34,.52,.50),w); for(int k=0;k<7;k++){ float a=float(k)*.8976; vec2 s=v-vec2(0.,.08)-vec2(cos(a),sin(a))*(k==6?0.:.105); float d=length(s)-.05-.006*cos(atan(s.y,s.x)*5.); if(d<0.) c=mix(vec3(.82,.16,.17),vec3(.96,.62,.45),step(.5,hash(vec2(float(k),2.)))); LEAD(d); float d2=length(s)-.018; if(d2<0.) c=vec3(.96,.78,.30); LEAD(d2); }
      float st=abs(v.x+.02*sin(v.y*14.))-.008; if(v.y<-.03&&st<0.) c=vec3(.20,.42,.14); vec2 s=vec2(abs(v.x)-.062,v.y+.15); float lf=length(s*vec2(1.,1.)+vec2(0.,s.x*.6))-.045; if(lf<0.) c=vec3(.26,.52,.18); LEAD(lf); }
    else if(id<2.5){ float tw=max(abs(v.x-.04)-.035-max(0.,-v.y)*.06,abs(v.y+.01)-.16); if(tw<0.) c=mix(vec3(.66,.42,.24),vec3(.84,.68,.44),step(.04,v.x)); LEAD(tw); float rf=max(abs(v.x-.04)+(v.y-.15)*.55-.05,.15-v.y); if(rf<0.) c=vec3(.58,.16,.10); LEAD(rf); float hl=v.y+.07+.05*cos(v.x*9.+1.4); if(hl<0.&&v.y>-.13&&tw>0.) c=vec3(.24,.44,.20); if(v.y>-.13&&tw>0.) LEAD(hl); if(tw<0.) LEAD(v.y-.07); }
    else { c=mix(vec3(.60,.34,.12),vec3(.92,.72,.34),smoothstep(.25,0.,length(v-vec2(0.,.13)))); float hd=length((v-vec2(0.,.13))*vec2(1.15,1.))-.038; float hr=length((v-vec2(0.,.145))*vec2(1.,1.))-.056; float bd=max(abs(v.x-.012*sin(v.y*20.))-.036-max(0.,.06-v.y)*.24,v.y-.085); if(hr<0.) c=vec3(.34,.15,.06); LEAD(hr); if(bd<0.) c=mix(vec3(.22,.38,.58),vec3(.72,.24,.20),step(.0,sin(v.y*26.+v.x*12.))); LEAD(bd); if(bd<0.) LEAD(sin(v.y*26.+v.x*12.)*.03); if(hd<0.) c=vec3(.94,.76,.58); LEAD(hd); float ha=abs(length(v-vec2(0.,.13))-.085)-.006; if(ha<0.) c=vec3(.98,.82,.36); LEAD(ha); }
  } else if(ov<.022) { L=1.; float k=fract(atan(o.y,o.x)*3.8197); c=vec3(.62,.16,.10); if(k>.5) c=vec3(.16,.36,.24); L*=smoothstep(.02,.06,min(fract(k*2.),1.-fract(k*2.))); LEAD(ov); }
  LEAD(ov-.022);
  // jewelled border
  vec2 b=vec2(.28,.5)-abs(q); float d=min(b.x,b.y); if(d<.036){ L=1.; float s=b.x<b.y?q.y:q.x, k=fract(s*12.+.5); c=mix(vec3(.16,.34,.42),vec3(.72,.42,.12),step(.5,k)); L*=smoothstep(.02,.06,min(fract(k*2.),1.-fract(k*2.))); } LEAD(d-.036); L*=smoothstep(.003,.007,d);
  c*=(.66+.5*w)*mix(.03,1.,L); c=c*c*.8+c*.15; h=0.; r=.3; m=0.;
}` })
/** Painted glass of the lay-light: fans and garlands in amber, green and rose. */
material('smoking/laylight', { kind: 'glow', meters: 1.2, size: 0.5, gain: 1.2, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p-.5, a=abs(q); float w=fbm(p*9.,vec2(9.)), l=length(q), an=atan(q.y,q.x), L=1.; c=mix(vec3(.80,.72,.50),vec3(.92,.86,.66),w);
  float s=fract(an*2.5465+.5)-.5, pe=l-.20-.07*cos(an*8.); if(pe<0.) c=mix(vec3(.86,.55,.22),vec3(.78,.26,.18),step(l,.12)); L*=smoothstep(.003,.008,abs(pe)); if(l<.27&&l>.05) L*=smoothstep(.003,.008,abs(s)*l*2.46);
  float r2=abs(l-.40); if(r2<.035) c=mix(vec3(.26,.46,.26),vec3(.46,.62,.34),step(.5,fract(an*3.8197))); L*=smoothstep(.003,.008,abs(r2-.035)); if(l<.05) c=vec3(.95,.80,.40); L*=smoothstep(.003,.008,abs(l-.05)); if(l>.435||(l<.365&&l>.27)) L*=smoothstep(.003,.008,min(a.x,a.y));
  float e=.5-max(a.x,a.y); L*=smoothstep(.006,.012,e); c*=(.72+.4*w)*mix(.05,1.,L); c=c*c*.85; h=0.; r=.3; m=0.;
}` })

const X = 9.9, Z = 9.6, H = 3.73, CX = 4.4, CZ = 3.1, N = 5, P = (2 * X) / N, WOOD = 'smoking/mahogany'
const LAY = [-5.2, 2.6, -2.1, 2.1], LEATHER = 0x4e5140, DARK = 0xd8c8c0
const TABLES: [number, number, number][] = [[-5.94, 7.35, 4], [-1.98, 7.35, 4], [1.98, 7.35, 4], [6.6, 7.0, 4], [-5.94, -7.35, 4], [-1.98, -7.35, 4], [1.98, -7.35, 4], [-3.5, 3.55, 4], [0.9, 3.55, 4], [-3.5, -3.55, 4], [0.9, -3.55, 4], [0.6, 0, 2]]
type Proto = ReturnType<Builder['proto']>
const S = 0.86

export default station('smoking', {
  size: [-X, X, H + 0.4, -Z, Z], mood: 'salon',
  people: [
    { kind: 'gentleman', x: 0.9 - S, y: 0, z: -3.55, yaw: 0, pose: 'sit', seed: 61, dress: 'evening' },
    { kind: 'gentleman', x: 0.9 + S, y: 0, z: -3.55, yaw: Math.PI, pose: 'sit', seed: 62, dress: 'day' },
    { kind: 'gentleman', x: 0.9, y: 0, z: -3.55 + S, yaw: -HP, pose: 'sit', seed: 63, dress: 'evening' },
    { kind: 'steward', x: 3.6, y: 0, z: 1.6, yaw: 2.7, pose: 'stand', seed: 64 },
    { kind: 'gentleman', x: -8.0, y: 0, z: 1.75, yaw: -2.6, pose: 'sit', seed: 65, dress: 'evening' },
    { kind: 'gentleman', x: -3.5 - S, y: 0, z: 3.55, yaw: 0, pose: 'sit', seed: 66, dress: 'day' },
    { kind: 'gentleman', x: -3.5, y: 0, z: 3.55 + S, yaw: -HP, pose: 'sit', seed: 67, dress: 'evening' },
    { kind: 'gentleman', x: -1.98 + S, y: 0, z: -7.35, yaw: Math.PI, pose: 'sit', seed: 68, dress: 'day' },
    { kind: 'officer', x: 3.6, y: 0, z: -4.3, yaw: 2.6, pose: 'stand', seed: 69 },
    { kind: 'gentleman', x: 1.98 - S, y: 0, z: 7.35, yaw: 0, pose: 'sit', seed: 70, dress: 'evening' },
  ],
  *build(b, ctx) {
    const t = b.q.tier
    b.cutDefault = [2.2, 1.5, 1.05, 0.8][t]
    const wreath = b.proto(() => { b.use('furn/gilt', 0xd8b070); if (b.q.tier > 2) crest(b); else sprig(b) }), spray = b.proto(() => inlay(b)), lily = b.proto(() => inlay(b, 0.62))
    // ---- floor, ceiling, lay-light ------------------------------------------------------------------------
    b.use('dining/lino', 0xdccabc).face([-X, 0, Z], [2 * X, 0, 0], [0, 0, -2 * Z]); b.floor(-X, X, -Z, Z, 0, 0, 'x', 'tile')
    const [l0, l1, m0, m1] = LAY
    b.use('dining/plaster', 0xc8b08c)
    b.face([-X, H, -Z], [2 * X, 0, 0], [0, 0, m0 + Z]); b.face([-X, H, m1], [2 * X, 0, 0], [0, 0, Z - m1]); b.face([-X, H, m0], [l0 + X, 0, 0], [0, 0, m1 - m0]); b.face([l1, H, m0], [X - l1, 0, 0], [0, 0, m1 - m0])
    b.use('smoking/laylight').face([l0, H + 0.34, m0], [l1 - l0, 0, 0], [0, 0, m1 - m0], 2)
    b.at(0, H, 0, () => {
      // Local xy = room x, z; +z points down
      const r = rect(l0, l1, m0, m1)
      b.use(WOOD, DARK); mould(b, r, [[0, 0, 1], [0, -0.36, 0.9]]); mould(b, r, [[0, 0, 1], [-0.03, 0.06, 1.05], [-0.1, 0.07, 1], [-0.16, 0.03, 0.9], [-0.2, 0, 0.7]]); b.use('furn/gilt'); mould(b, rect(l0 - 0.06, l1 + 0.06, m0 - 0.06, m1 + 0.06), [[0, 0.06, 0.6], [0.015, 0.085, 1.1], [0.03, 0.06, 0.6]], 0xe8c27c)
      b.use(WOOD, DARK); const nx = 6, nz = 3; for (let i = 1; i < nx; i++) { const x = l0 + ((l1 - l0) * i) / nx; b.box(x - 0.035, x + 0.035, m0, m1, -0.33, -0.26, { skip: 'yY' }) } for (let i = 1; i < nz; i++) { const z = m0 + ((m1 - m0) * i) / nz; b.box(l0, l1, z - 0.035, z + 0.035, -0.33, -0.262, { skip: 'xX' }) }
      // Beams over the pilasters
      b.use('paint', 0xcdb794); for (let i = 1; i < N; i++) { const x = -X + i * P; for (const s of [1, -1]) b.box(x - 0.16, x + 0.16, s > 0 ? m1 + 0.2 : -Z, s > 0 ? Z : m0 - 0.2, 0, 0.15, { skip: 'zyY' }) }
      for (const s of [1, -1]) b.box(-X, X, s * 5.4 - 0.16, s * 5.4 + 0.16, 0, 0.149, { skip: 'zxX' })
    }, 0, HP)
    yield

    // ---- walls ------------------------------------------------------------------------------------------------
    const trim = (x0: number, x1: number) => { b.use(WOOD); line(b, x0, x1, 0, [[0, 0.04, 0.6], [0.16, 0.04, 1], [0.2, 0.01, 0.8], [0.21, 0, 0.7]], 0xb09088); line(b, x0, x1, 0.84, RAIL, 0xffffff); line(b, x0, x1, 3.2, RAIL, 0xffffff); line(b, x0, x1, H - 0.165, CORNICE, 0xffffff); b.use('furn/gilt'); line(b, x0, x1, H - 0.2, BEAD, 0xe8c27c) }
    const pearl = (x0: number, x1: number, y0: number, y1: number, w = 0.014) => { b.use('smoking/pearl'); mould(b, rect(x0, x1, y0, y1), [[0, 0.003, 1], [w, 0.003, 1]], 0xffffff) }
    /** Solid panelled field. */
    const field = (x0: number, x1: number, o: { lamp?: boolean } = {}) => {
      const w = x1 - x0, c = (x0 + x1) / 2
      b.use(WOOD, DARK).face([x0, 0, 0], [w, 0, 0], [0, H, 0], undefined, true, 0, x0)
      b.use(WOOD); panel(b, x0 + 0.08, x1 - 0.08, 0.27, 0.78, 0xffffff); panel(b, x0 + 0.08, x1 - 0.08, 0.99, 3.1, 0xffffff, 0.07, 0.03); panel(b, x0 + 0.08, x1 - 0.08, 3.29, H - 0.23, 0xffffff, 0.04)
      pearl(x0 + 0.21, x1 - 0.21, 1.12, 2.97); if (w > 0.7) { b.stamp(spray, c, 2.5, 0.004); b.stamp(spray, c, 1.56, 0.004, 0, 1, 0, Math.PI); if (t > 1) b.stamp(lily, c, 0.52, 0.004, 0, 0.7, 0, HP) }
      if (o.lamp) { b.at(c, 2.02, 0.01, () => sconce(b, 0xffc890)); lampAt(b, c, 2.1, 0.35, 0.6, 3.2) }
    }
    /** Pilaster with inlaid shaft and gilt capital. */
    const pilaster = b.proto(() => {
      b.use(WOOD).box(-0.2, 0.2, 0, 3.2, 0, 0.1, { skip: 'zyY', turn: true }); b.box(-0.24, 0.24, 0, 0.26, 0, 0.14, { skip: 'zy' }); b.box(-0.23, 0.23, 0.84, 0.92, 0, 0.13, { skip: 'z' })
      b.at(0, 0, 0.1, () => { pearl(-0.13, 0.13, 1.02, 2.86, 0.012); b.stamp(spray, 0, 2.45, 0.003, 0, 0.8); b.stamp(spray, 0, 1.45, 0.003, 0, 0.8, 0, Math.PI); b.at(0, 1.95, 0.003, () => { b.use('smoking/pearl'); fill(b, [[0.05, 0], [0, 0.09], [-0.05, 0], [0, -0.09]]) }) })
      b.use('furn/gilt', 0xd8b070).box(-0.22, 0.22, 2.94, 2.975, 0, 0.13, { skip: 'z' }); b.stamp(wreath, 0, 3.06, 0.1, 0, 1.15); b.use(WOOD).box(-0.25, 0.25, 3.18, 3.3, 0, 0.16, { skip: 'z' })
    })
    /** Bay with a triple light of stained glass, lit from behind. */
    const windowBay = (k: number) => {
      const w = 2.1, y0 = 1.0, y1 = 3.0, hw = P / 2
      b.use(WOOD, DARK); b.face([-hw, 0, 0], [P, 0, 0], [0, y0, 0], undefined, true); b.face([-hw, y1, 0], [P, 0, 0], [0, H - y1, 0], undefined, true); for (const s of [1, -1]) b.face([s > 0 ? w / 2 : -hw, y0, 0], [hw - w / 2, 0, 0], [0, y1 - y0, 0], undefined, true)
      b.use(WOOD); for (const s of [1, -1]) { const a = s > 0 ? w / 2 + 0.14 : -hw + 0.26, e = s > 0 ? hw - 0.26 : -w / 2 - 0.14; b.use(WOOD); panel(b, a, e, 1.0, 3.06, 0xffffff, 0.05, 0.025); pearl(a + 0.09, e - 0.09, 1.1, 2.96, 0.012); b.stamp(spray, (a + e) / 2, 2.3, 0.004, 0, 0.85); b.stamp(spray, (a + e) / 2, 1.5, 0.004, 0, 0.85, 0, Math.PI) }
      for (const q of [-1, 0, 1]) { b.use(WOOD); panel(b, q * 1.1 - 0.5, q * 1.1 + 0.5, 0.27, 0.78, 0xffffff); pearl(q * 1.1 - 0.4, q * 1.1 + 0.4, 0.37, 0.68, 0.01) }
      b.use(WOOD)
      panel(b, -hw + 0.3, hw - 0.3, 3.29, H - 0.23, 0xffffff, 0.04)
      for (let i = 0; i < 3; i++) { const x0 = -w / 2 + (i * w) / 3, q = (i + k) % 4, u = (q % 2) / 2, v = Math.floor(q / 2) / 2; b.use('smoking/glass'); pic(b, x0 + 0.03, x0 + w / 3 - 0.03, y0, y1, -0.1, [u, u + 0.5, v, v + 0.5], 2) }
      b.use(WOOD); mould(b, rect(-w / 2, w / 2, y0, y1), [[0, 0, 1], [0, -0.11, 0.7]]); mould(b, rect(-w / 2, w / 2, y0, y1), [[0, 0, 1], [-0.02, 0.05, 1.06], [-0.07, 0.05, 1], [-0.1, 0.02, 0.85], [-0.12, 0, 0.7]]); b.use('furn/gilt'); mould(b, rect(-w / 2 - 0.045, w / 2 + 0.045, y0 - 0.045, y1 + 0.045), [[0, 0.05, 0.6], [0.01, 0.066, 1.1], [0.02, 0.05, 0.6]], 0xe8c27c)
      b.use(WOOD); for (const x of [-w / 6, w / 6]) b.box(x - 0.035, x + 0.035, y0, y1, -0.1, 0.0, { skip: 'yYz', turn: true }); b.box(-w / 2 - 0.12, w / 2 + 0.12, y0 - 0.06, y0, 0, 0.16, { skip: 'z' })
      lampAt(b, 0, 2, 0.55, 0.62, 3.6, 0.85, 0.66, 0.36)
    }
    const bays = [0, 1, 2, 3].map(k => b.proto(() => windowBay(k)))
    for (const s of ['z', 'Z'] as const) onWall(b, s, s === 'z' ? -Z : Z, 0, () => { for (let i = 0; i < N; i++) b.stamp(bays[(i + (s === 'z' ? 0 : 2)) % 4], -X + (i + 0.5) * P, 0, 0); for (let i = 0; i <= N; i++) b.stamp(pilaster, Math.max(-X + 0.2, Math.min(X - 0.2, -X + i * P)), 0, 0); trim(-X, X) })
    yield
    /** Double door in a pearl-edged case. */
    const door = (x: number, glass: boolean) => b.at(x, 0, 0.012, () => {
      b.use(WOOD); mould(b, [[0.66, 0], [0.66, 2.32], [-0.66, 2.32], [-0.66, 0]], [[-0.17, 0, 0.6], [-0.15, 0.07, 1.05], [-0.05, 0.06, 0.95], [-0.02, 0.08, 1.1], [0, 0.08, 1], [0, 0, 0.7]], 0xffffff, false); b.box(-0.88, 0.88, 2.48, 2.58, 0, 0.17, { skip: 'z' }); b.stamp(wreath, 0, 2.74, 0.02, 0, 1.3)
      for (const s of [1, -1]) {
        b.use(WOOD, 0xf0d8d0).box(s > 0 ? 0.004 : -0.66, s > 0 ? 0.66 : -0.004, 0, 2.32, 0, 0.045, { skip: 'z', turn: true })
        b.at(s * 0.33, 0, 0.045, () => { b.use(WOOD); panel(b, -0.26, 0.26, 0.16, 0.86, 0xffffff, 0.055, 0.022); panel(b, -0.26, 0.26, 0.98, 2.2, 0xffffff, 0.055, 0.022); if (glass) { b.use('smoking/glass'); pic(b, -0.2, 0.2, 1.04, 2.14, 0.004, [s > 0 ? 0.5 : 0, s > 0 ? 1 : 0.5, 0.5, 1], 2) } else { pearl(-0.18, 0.18, 1.06, 2.12, 0.011); b.stamp(spray, 0, 1.6, 0.004, 0, 0.7) } pearl(-0.18, 0.18, 0.24, 0.78, 0.011) })
        b.use('brass').box(s * 0.06 - 0.02, s * 0.06 + 0.02, 0.98, 1.24, 0.045, 0.056, { skip: 'z' }).ball(s * 0.06, 1.1, 0.1, 0.029, b.seg(9, 6))
      }
    })
    // After wall: the hearth between lamps, a door to the verandah
    onWall(b, 'x', -X, 0, () => {
      // Local x = -z
      const e = [-Z, -7.9, -6.9, -5.1, -3.5, -1.9, 1.9, 3.5, 5.1, 6.9, 7.9, Z]
      for (let i = 0; i < e.length - 1; i++) { const a = e[i], c = e[i + 1]; if (a === -1.9) continue; if (a === 5.1 || a === -6.9) { b.use(WOOD, DARK).face([a, 0, 0], [c - a, 0, 0], [0, H, 0], undefined, true); continue } field(a, c, { lamp: a === 1.9 || a === -3.5 }) }
      for (const x of [-Z + 0.2, -5.1, -6.9, 5.1, 6.9, Z - 0.2, -3.5, 3.5]) b.stamp(pilaster, x, 0, 0)
      door(6, true); door(-6, true); for (const [a, c] of [[-Z, -6.85], [-5.15, 5.15], [6.85, Z]]) trim(a, c)
      b.use(WOOD); line(b, -7, -5, H - 0.165, CORNICE); line(b, 5, 7, H - 0.165, CORNICE)
      breast(b, spray, wreath, pilaster, trim, pearl)
    })
    b.solid(-X, -X + 0.4, 0, H, -1.9, 1.9)
    // Forward walls and the casing of the third funnel uptake
    for (const s of [1, -1]) onWall(b, 'X', X, s * (CZ + Z) / 2, () => {
      const h = (Z - CZ) / 2
      b.use(WOOD, DARK).face([-0.9, 0, 0], [1.8, 0, 0], [0, H, 0], undefined, true); field(-h, -0.9); field(0.9, h); door(0, false); b.stamp(pilaster, -0.98, 0, 0); b.stamp(pilaster, 0.98, 0, 0); b.stamp(pilaster, h - 0.2, 0, 0); b.stamp(pilaster, -h + 0.2, 0, 0); trim(-h, -0.85); trim(0.85, h); b.use(WOOD); line(b, -0.9, 0.9, H - 0.165, CORNICE)
    })
    for (const s of [1, -1]) onWall(b, s > 0 ? 'z' : 'Z', s * CZ, (CX + X) / 2, () => { const h = (X - CX) / 2; field(-h, -h / 3); field(-h / 3, h / 3, { lamp: true }); field(h / 3, h); for (const x of [-h + 0.2, -h / 3, h / 3, h - 0.2]) b.stamp(pilaster, x, 0, 0); trim(-h, h) })
    onWall(b, 'X', CX, 0, () => {
      b.at(0, 0, 0, () => windowBay(3)); field(-CZ, -P / 2); field(P / 2, CZ); for (const x of [-CZ + 0.2, -1.5, 1.5, CZ - 0.2]) b.stamp(pilaster, x, 0, 0); trim(-CZ, CZ)
      // Bar front below the glass: a console with decanters
      b.use(WOOD).box(-1.1, 1.1, 0, 0.86, 0, 0.42, { skip: 'zy' }); b.at(0, 0, 0.42, () => { for (const q of [-0.72, 0, 0.72]) { b.use(WOOD); panel(b, q - 0.32, q + 0.32, 0.12, 0.76, 0xffffff); pearl(q - 0.23, q + 0.23, 0.21, 0.67, 0.011) } }); b.use('furn/marble', 0xc8b8a8).box(-1.15, 1.15, 0.86, 0.9, 0, 0.47, { skip: 'z' }); b.solid(-1.15, 1.15, 0, 1, 0, 0.47)
      for (let i = 0; i < 5; i++) b.at(-0.7 + i * 0.3, 0.9, 0.22 + 0.05 * (i % 2), () => decanter(b, i)); b.at(0.85, 0.9, 0.24, () => tableLamp(b, 0, 0xffb070, 1)); lampAt(b, 0.85, 1.25, 0.3, 0.55, 2.4)
    })
    for (const s of [1, -1]) b.wall(CX, s * CZ, X, s * CZ, 0, H); b.wall(CX, -CZ, CX, CZ, 0, H)
    for (const x of [-X, X]) b.wall(x, -Z, x, Z, 0, H); for (const z of [-Z, Z]) b.wall(-X, z, X, z, 0, H)
    yield

    // ---- fire, lamps ------------------------------------------------------------------------------------------
    flames(b, 'fire', -X + 0.53, 0.22, 0, HP, 0.78, 0.62)
    b.lamp(-X + 1.15, 0.55, 0, 0.75, 0xff9a5c, 3.4)
    for (const s of [1, -1]) for (const x of [-7.92, -3.96, 0, 3.96, 7.92]) { bowl(b, x, H - 0.02, s * 7.4, 0.2, 'furn/gilt'); b.lamp(x, H - 1.1, s * 7.0, 1.55, 0xffd6a4, 7.5) }
    for (const s of [1, -1]) for (const x of [-7.3, 3.5]) { bowl(b, x, H - 0.02, s * 3.6, 0.2, 'furn/gilt'); b.lamp(x, H - 1.1, s * 3.6, 1.4, 0xffd6a4, 7) }
    for (const x of [-3.6, 0.8]) for (const z of [-1, 1]) b.lamp(x, H - 0.9, z * 1.5, 1.3, 0xffe4b8, 7.5)
    b.lamp(7.0, H - 1.1, -5.6, 1.2, 0xffcf94, 5)

    // ---- tables ---------------------------------------------------------------------------------------------------
    const chair = b.proto(() => tub(b, { mat: 'dining/leather', tint: LEATHER, seat: 'dining/leather', stint: mul(LEATHER, 1.12), th: 0.085, back: 0.86, arm: 0.66, foot: 0.13, wood: 0x6a3020 }))
    yield
    const card = b.proto(() => gaming(b)), fans = [0, 1, 2].map(k => b.proto(() => play(b, k))), round = b.proto(() => roundTable(b, 0.33, 0.6)), tree = b.proto(() => palm(b, 1.4, 2, 'brass'))
    const seat = (p: Proto, x: number, z: number, yaw: number) => { b.stamp(p, x, 0, z, -yaw); b.solid(x - 0.3, x + 0.3, 0, 0.9, z - 0.3, z + 0.3) }
    TABLES.forEach(([x, z, n], i) => {
      b.stamp(card, x, 0, z); b.stamp(fans[i % 3], x, 0.744, z); b.solid(x - 0.4, x + 0.4, 0, 0.8, z - 0.4, z + 0.4)
      for (let j = 0; j < n; j++) { const a = (j * 2 * Math.PI) / n; seat(chair, x + Math.cos(a) * S, z + Math.sin(a) * S, a + Math.PI + 0.16 * Math.sin(i * 5 + j * 3)) }
    })
    for (const s of [1, -1]) seat(chair, -8.0, s * 1.75, s * -2.6)
    b.stamp(round, -7.1, 0, 1.75); b.solid(-7.4, -6.8, 0, 0.7, 1.45, 2.05); b.at(-7.1, 0.6, 1.75, () => { decanter(b, 1); b.at(0.12, 0, 0.1, () => tumbler(b)); b.at(-0.13, 0, 0.1, () => ashtray(b)) })
    for (const [x, z] of [[-9.3, 9], [-9.3, -9], [9.3, 9.05], [3.85, 3.6]] as const) { b.stamp(tree, x, 0, z, x + z); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
    yield

    // ---- places ------------------------------------------------------------------------------------------------------
    exit(b, ctx, 'smoking', X, -(CZ + Z) / 2)
    b.interact({ id: 'veranda', x: -X, y: 1.1, z: -6, r: 1.9, label: 'Zum Verandacafé', on: () => { ctx.sound.play('door', { volume: 0.5 }); void travel(ctx, 'veranda/Café an Backbord') } })
    b.interact({ id: 'cards', x: 0.9, y: 0.9, z: -3.55, r: 1.7, label: 'Der Partie zusehen', on: () => { ctx.sound.play('paper', { volume: 0.6 }); void ctx.ui.say('', 'Karten und hohe Einsätze. Die Reederei warnt ihre Gäste vor Berufsspielern an Bord.') } })
    b.interact({ id: 'painting', x: -X + 0.4, y: 1.7, z: 0, r: 2, label: 'Gemälde betrachten', on: () => void ctx.ui.say('', 'Norman Wilkinson malte „Plymouth Harbour“ für diesen Kamin. Das Bild ging mit dem Schiff unter.') })
    b.spot('smoking', 7.9, 0, -5.9, 2.98, -0.04)
    b.spot('smoking/Kohlenfeuer', -6.9, 0, 0, Math.PI, -0.05)
    b.spot('smoking/Spieltisch', 2.35, 0, -5.0, 2.37, -0.36)
    yield* shade(b, [-X, X, H, -Z, Z], () => 0, (x, _y, z) => 1 - 0.35 * Math.exp(-4 * Math.max(0, Math.hypot(Math.max(0, CX - x), Math.max(0, Math.abs(z) - CZ)))))
  },
  enter(_ctx, b) { hang(b) },
})

/** Lamp in the local frame, warm white k. */
function lampAt(b: Builder, x: number, y: number, z: number, k: number, radius: number, r = 1, g = 0.66, l = 0.36) { const p = b.here(x, y, z); b.lamps.push({ x: p.x, y: p.y, z: p.z, r: r * k, g: g * k, b: l * k, radius }) }

/** Spray of leaves in mother-of-pearl, growing up from the origin; flat in the local XY plane. */
function inlay(b: Builder, s = 1) {
  const leaf = (x: number, y: number, a: number, l: number, w: number) => b.at(x, y, 0, () => fill(b, b.q.tier > 1 ? [[0, 0], [w, l * 0.35], [w * 0.7, l * 0.7], [0, l], [-w * 0.7, l * 0.7], [-w, l * 0.35]] : [[0, 0], [w, l * 0.45], [0, l], [-w, l * 0.45]]), 0, 0, a)
  b.use('smoking/pearl').face([-0.004, -0.26 * s, 0], [0.008, 0, 0], [0, 0.44 * s, 0], 2)
  leaf(0, 0.17 * s, 0, 0.13 * s, 0.026 * s)
  for (const k of [1, -1]) { leaf(0, 0.1 * s, -k * 0.75, 0.13 * s, 0.022 * s); leaf(0, 0, -k * 0.95, 0.12 * s, 0.018 * s); if (b.q.tier) leaf(0, -0.11 * s, -k * 1.05, 0.1 * s, 0.015 * s); leaf(0, -0.19 * s, -k * 2.3, 0.07 * s, 0.013 * s) }
  b.tint(0xf0c8b0); if (b.q.tier) fill(b, oval(0.017 * s, 0.017 * s, 8, 0, 0.16 * s), 0.001)
}

/** Chimney breast with the coal fire and the harbour painting; local frame of the after wall. */
function breast(b: Builder, spray: Proto, wreath: Proto, pilaster: Proto, trim: (a: number, e: number) => void, pearl: (x0: number, x1: number, y0: number, y1: number, w?: number) => void) {
  const d = 0.26, w = 1.9
  b.use(WOOD, DARK).box(-w, w, 0, H, 0, d, { skip: 'zyY', turn: true })
  b.at(0, 0, d, () => {
    hearth(b, { w: 1.3, marble: 0xe8e2dc, coal: true, seed: 5 }); trim(-w, -1.35); trim(1.35, w); b.use(WOOD); line(b, -1.4, 1.4, H - 0.165, CORNICE); b.use('furn/gilt'); line(b, -1.4, 1.4, H - 0.2, BEAD, 0xe8c27c)
    for (const s of [1, -1]) { b.stamp(pilaster, s * 1.66, 0, 0); b.use(WOOD); panel(b, s > 0 ? 1.02 : -1.4, s > 0 ? 1.4 : -1.02, 1.36, 3.06, 0xffffff, 0.045); pearl(s * 1.21 - 0.11, s * 1.21 + 0.11, 1.46, 2.96, 0.011); b.stamp(spray, s * 1.21, 2.5, 0.004, 0, 0.8); b.stamp(spray, s * 1.21, 1.75, 0.004, 0, 0.8, 0, Math.PI) }
    b.use('furn/gilt'); mould(b, rect(-0.94, 0.94, 1.42, 2.96), [[0, 0, 0.55], [0.012, 0.05, 1.05], [0.045, 0.06, 1.12], [0.06, 0.035, 0.8], [0.095, 0.04, 1], [0.12, 0.012, 0.6]], 0xe8c27c); b.stamp(wreath, 0, 3.07, 0.02, 0, 1.3)
    b.at(0, 1.205, 0.16, () => { b.use('furn/marble', 0x5a4a42).box(-0.15, 0.15, 0, 0.05, -0.07, 0.07, { skip: 'y', cut: 1 }).box(-0.11, 0.11, 0.05, 0.27, -0.055, 0.055, { skip: 'y', cut: 1 }); b.at(0, 0.165, 0.056, () => dial(b, 0.07, 11.68)); b.use('furn/gilt', 0xe8c27c).lathe([[0.1, 0.27], [0.06, 0.3], [0.03, 0.33], [0.04, 0.36], [0.001, 0.4]], b.seg(14, 7)) })
    for (const s of [1, -1]) b.at(s * 0.85, 1.205, 0.16, () => { b.use('furn/gilt', 0xe8c27c).lathe([[0.06, 0], [0.065, 0.015], [0.02, 0.04], [0.03, 0.1], [0.015, 0.2], [0.045, 0.25], [0.02, 0.26]], b.seg(12, 6)); b.use('gloss', 0xf6ecd6).cyl(0, 0.26, 0, 0.013, 0.012, 0.13, 7) })
    // Coal scuttle and irons
    b.at(-1.05, 0.03, 0.5, () => { b.use('brass').lathe([[0.1, 0], [0.15, 0.12], [0.17, 0.26], [0.16, 0.26], [0.13, 0.12]], b.seg(16, 8)); b.use('matte', 0x17130f); for (let i = 0; i < 7; i++) b.ball(0.08 * Math.cos(i), 0.2 + 0.03 * hash(i), 0.08 * Math.sin(i * 1.7), 0.05, 5) })
    b.at(1.08, 0.03, 0.48, () => { b.use('brass').lathe([[0.09, 0], [0.09, 0.02], [0.012, 0.04], [0.012, 0.62], [0.03, 0.65], [0.001, 0.7]], b.seg(12, 6)); for (const a of [0, 2.1, 4.2]) { b.use('iron').rod([0.05 * Math.cos(a), 0.06, 0.05 * Math.sin(a)], [0.05 * Math.cos(a), 0.55, 0.05 * Math.sin(a)], 0.007, 4); b.use('brass').ball(0.05 * Math.cos(a), 0.57, 0.05 * Math.sin(a), 0.018, 6) } })
  })
  art(b, 'plymouth', -X + d + 0.014, 2.19, 0, HP, 1.68, 1.34, 1024, plymouth, 1680)
}

/** Harbour in evening light: shipping under a tall sky, in broad strokes. */
function plymouth(c: CanvasRenderingContext2D) {
  const W = 1680, H = 1340, hz = 800
  let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#5d7f93'); g.addColorStop(0.45, '#a9b3a4'); g.addColorStop(0.8, '#e2c48c'); g.addColorStop(1, '#efcf94'); c.fillStyle = g; c.fillRect(0, 0, W, hz)
  for (let i = 0; i < 260; i++) { const x = hash(i) * W, y = 60 + hash(i + 7) * 560, s = 60 + hash(i + 3) * 190; c.globalAlpha = 0.1 + 0.1 * hash(i + 11); c.fillStyle = ['#f6e2b8', '#e9d3ae', '#8fa0a4', '#c8b79a'][i % 4]; c.beginPath(); c.ellipse(x, y, s, s * (0.16 + 0.14 * hash(i + 5)), -0.12, 0, 7); c.fill() }
  c.globalAlpha = 1
  const ridge = (y: number, a: number, col: string, k: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, hz + 6); for (let x = 0; x <= W; x += 20) c.lineTo(x, y - a * (Math.sin(x * 0.0031 + k) + 0.45 * Math.sin(x * 0.0097 + k * 2))); c.lineTo(W, hz + 6); c.fill() }
  ridge(740, 42, '#8b9a92', 1); ridge(772, 24, '#66786a', 3.4)
  // Citadel and houses on the Hoe
  for (let i = 0; i < 70; i++) { const x = 1000 + hash(i) * 660, h = 16 + hash(i + 4) * 42, y = 760 - 40 * hash(i + 9); c.fillStyle = ['#cdb58a', '#a88f6c', '#8a7a64', '#dcc69c'][i % 4]; c.fillRect(x, y - h, 18 + hash(i + 2) * 34, h + 30) }
  c.fillStyle = '#b9a078'; c.fillRect(1240, 640, 34, 110); c.fillStyle = '#8a4a34'; c.fillRect(1240, 664, 34, 22); c.fillRect(1240, 708, 34, 22)
  g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#d9bd86'); g.addColorStop(0.3, '#7f9a92'); g.addColorStop(1, '#274a54'); c.fillStyle = g; c.fillRect(0, hz, W, H - hz)
  for (let i = 0; i < 1500; i++) { const v = hash(i + 1) ** 0.8, y = hz + v * (H - hz), x = hash(i * 3 + 2) * W; c.globalAlpha = 0.22 + 0.25 * hash(i + 8); c.fillStyle = Math.abs(x - 620) < 190 * (1 - v * 0.4) && i % 2 ? '#f6dca2' : ['#1f4450', '#5d817e', '#a9b79c', '#2f5a62'][i % 4]; c.fillRect(x, y, 16 + v * 90, 2 + v * 7) }
  c.globalAlpha = 1
  const ship = (x: number, y: number, s: number, hull: string, sail: string) => {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = 'rgba(25,45,50,.45)'; c.fillRect(-150, 0, 300, 26)
    c.fillStyle = hull; c.beginPath(); c.moveTo(-170, -44); c.quadraticCurveTo(0, -18, 190, -58); c.lineTo(150, 6); c.lineTo(-140, 6); c.fill(); c.strokeStyle = '#3a281a'; c.lineWidth = 6
    for (const m of [-95, 0, 95]) { c.beginPath(); c.moveTo(m, -30); c.lineTo(m, -360 + Math.abs(m) * 0.5); c.stroke(); for (let k = 0; k < 3; k++) { const y0 = -90 - k * 86, w = 50 - k * 9; c.fillStyle = k % 2 ? sail : '#e6d2a4'; c.beginPath(); c.moveTo(m - w, y0); c.quadraticCurveTo(m + 12, y0 - 16, m + w, y0); c.lineTo(m + w - 8, y0 - 76); c.lineTo(m - w + 8, y0 - 76); c.fill() } }
    c.beginPath(); c.moveTo(180, -56); c.lineTo(270, -110); c.stroke(); c.fillStyle = sail; c.beginPath(); c.moveTo(262, -106); c.lineTo(104, -300); c.lineTo(130, -80); c.fill(); c.restore()
  }
  ship(1180, 850, 0.55, '#4a3a2c', '#c9a676'); ship(210, 862, 0.5, '#3a3430', '#cdb083'); ship(700, 1010, 1.5, '#2d1e16', '#c98a54')
  // Fishing lugger in the foreground
  c.fillStyle = '#1f2a2c'; c.beginPath(); c.moveTo(1180, 1130); c.quadraticCurveTo(1330, 1170, 1520, 1110); c.lineTo(1480, 1200); c.lineTo(1215, 1200); c.fill(); c.fillStyle = '#8e3f22'; c.beginPath(); c.moveTo(1310, 1120); c.lineTo(1290, 800); c.quadraticCurveTo(1450, 900, 1470, 1090); c.fill(); c.strokeStyle = '#2a1a12'; c.lineWidth = 9; c.beginPath(); c.moveTo(1306, 1140); c.lineTo(1286, 770); c.stroke()
  for (let i = 0; i < 26; i++) { c.globalAlpha = 0.8; c.strokeStyle = '#f4ead2'; c.lineWidth = 4; const x = 150 + hash(i) * 1350, y = 240 + hash(i + 6) * 460, s = 7 + 9 * hash(i + 2); c.beginPath(); c.moveTo(x - s, y - s * 0.4); c.quadraticCurveTo(x - s * 0.3, y - s * 0.6, x, y); c.quadraticCurveTo(x + s * 0.3, y - s * 0.6, x + s, y - s * 0.4); c.stroke() }
  c.globalAlpha = 0.16; c.fillStyle = '#5a3208'; c.fillRect(0, 0, W, H); c.globalAlpha = 1
}

/** Square gaming table with a raised rim and green baize. */
function gaming(b: Builder) {
  const t = b.q.tier, h = 0.74
  b.use(WOOD, 0xffffff).box(-0.4, 0.4, h - 0.045, h, -0.4, 0.4, { cut: 1 }); b.box(-0.36, 0.36, h - 0.13, h - 0.045, -0.36, 0.36, { skip: 'yY', cut: 1 })
  b.use('matte', 0x3c6a44).face([-0.33, h + 0.003, 0.33], [0.66, 0, 0], [0, 0, -0.66], 1)
  b.at(0, h + 0.002, 0, () => { b.use('smoking/pearl'); mould(b, rect(-0.35, 0.35, -0.35, 0.35), [[0, 0, 1], [0.01, 0, 1]], 0xffffff); b.use(WOOD); mould(b, rect(-0.4, 0.4, -0.4, 0.4), [[0, 0, 0.8], [0, 0.02, 1.1], [0.02, 0.022, 1.1], [0.03, 0, 0.8]]) }, 0, -HP)
  for (const x of [1, -1]) for (const z of [1, -1]) { b.at(x * 0.34, 0, z * 0.34, () => { if (t) b.lathe([[0.02, 0], [0.032, 0.03], [0.02, 0.07], [0.028, 0.3], [0.036, 0.58], [0.03, h - 0.1]], b.seg(9, 5)); else b.block(0, 0, 0, 0.055, h - 0.05, 0.055, { skip: 'yY', cut: 2 }) }) }
  if (t) { b.box(-0.34, 0.34, 0.2, 0.225, -0.34, 0.34, { cut: 1 }) }
  contact(b, 0, 0, 0.42, 0.42, 0.8, 0.005, 6)
}
/** Things on a table top: hands of cards, glasses, ash trays. */
function play(b: Builder, k: number) {
  const t = b.q.tier
  b.use('gloss', 0xf8f2e2)
  const card = (x: number, z: number, a: number, y: number, back = false) => { b.tint(back ? 0x9a2c2c : 0xf8f2e2).at(x, y, z, () => b.face([-0.03, 0, 0.044], [0.06, 0, 0], [0, 0, -0.088], 1), a); if (!back && t) b.tint(hash(x * 91 + z * 37) > 0.5 ? 0xb02222 : 0x1a1a1e).at(x, y + 0.0006, z, () => b.face([-0.012, 0, 0.014], [0.024, 0, 0], [0, 0, -0.028], 1), a + 0.785) }
  if (k < 2) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = j * HP; card(Math.cos(a) * 0.22 + Math.sin(a) * (i - 1.5) * 0.034, Math.sin(a) * 0.22 - Math.cos(a) * (i - 1.5) * 0.034, -a + HP + (i - 1.5) * 0.15, 0.004 + i * 0.0012, k === 1) } for (let i = 0; i < 4; i++) card((hash(i + k) - 0.5) * 0.12, (hash(i + 5) - 0.5) * 0.12, i * 1.3, 0.005 + i * 0.0012); b.use('gloss', 0xe8dcc0).at(0.13, 0.003, 0.12, () => b.box(-0.03, 0.03, 0, 0.018, -0.044, 0.044, { skip: 'y', cut: 2 }), 0.4) }
  else { b.use('matte', 0xe8dcc0).at(0.05, 0.003, 0, () => b.box(-0.17, 0.17, 0, 0.004, -0.12, 0.12, { skip: 'y', cut: 2 }), 0.3); for (let i = 0; i < (t ? 14 : 5); i++) b.use('matte', i % 2 ? 0x2a1a10 : 0xf0e6cc).at((hash(i) - 0.5) * 0.3 + 0.05, 0.007, (hash(i + 3) - 0.5) * 0.2, () => b.cyl(0, 0, 0, 0.012, 0.012, 0.008, 7)) }
  b.at(-0.27, 0.003, 0.27, () => tumbler(b)); b.at(0.27, 0.003, -0.27, () => tumbler(b)); b.at(0.27, 0.003, 0.26, () => ashtray(b)); b.at(-0.26, 0.003, -0.26, () => k ? decanter(b, k) : tumbler(b))
}
function tumbler(b: Builder) { const n = b.seg(10, 6); b.use('gloss', 0xa85a1c).cyl(0, 0.006, 0, 0.026, 0.028, 0.03, n); b.use('glass').lathe([[0.028, 0], [0.034, 0.085]], n) }
function ashtray(b: Builder) { const n = b.seg(12, 6); b.use('brass').lathe([[0.05, 0], [0.06, 0.018], [0.052, 0.018], [0.03, 0.006], [0.001, 0.006]], n); b.use('matte', 0x6a3a1c).rod([0.02, 0.018, 0], [0.085, 0.03, 0.02], 0.007, 5) }
function decanter(b: Builder, i: number) { const n = b.seg(12, 7), c = [0x8a3c10, 0x4a0c14, 0xb07024, 0x5a1a10, 0x2c4a28][i % 5]; b.use('gloss', c).lathe([[0.05, 0.002], [0.058, 0.03], [0.055, 0.11], [0.02, 0.15], [0.001, 0.15]], n); b.use('furn/silver').lathe([[0.014, 0.15], [0.013, 0.21], [0.022, 0.22], [0.016, 0.225]], n).ball(0, 0.245, 0, 0.02, b.seg(8, 5)) }
