/** Reading and writing room on A deck: white Georgian panelling, a wide bay to the promenade, desks with green lamps. */
import type { Builder } from '../../core/kit.ts'
import { material } from '../../core/kit.ts'
import { arch, archWall, bergere, bouquet, contact, crest, frameProf, hash, mould, mul, palm, panel, rect, roundTable, sconce, sideChair, tableLamp, type P3 } from '../../world/furniture.ts'
import { bowl } from '../../world/lounge.ts'
import { exit, station } from '../room.ts'
import { BEAD, CORNICE, HP, RAIL, SKIRT, by, daylight, dial, fill, framed, hearth, line, onWall, oval, shade, sprig } from '../gala.ts'

material('writing/carpet', { meters: 1.1, bump: 0.35, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*2., i=floor(q), f=fract(q+.5*vec2(mod(floor(q.y),2.),0.))-.5; float n=fbm(p*5.,vec2(5.)), a=atan(f.y,f.x), l=length(f);
  c=mix(vec3(.34,.105,.115),vec3(.39,.135,.14),n); float pe=l-.15*(1.+.28*cos(a*6.)); c=mix(c,vec3(.56,.33,.28),1.-smoothstep(0.,.012,pe)); c=mix(c,vec3(.40,.13,.13),1.-smoothstep(0.,.012,l-.045));
  vec2 g=abs(fract(p*2.+.25)-.5); float vine=abs(g.x+g.y-.5-.03*sin((p.x-p.y)*50.27)); c=mix(c,vec3(.47,.25,.21),1.-smoothstep(.006,.016,vine));
  float t=vn(p*180.,vec2(180.)); c*=.72+.44*t; h=t*.0026; r=.97; m=0.;
}` })
material('writing/pane', { kind: 'lit', meters: 0.5, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=p*vec2(3.,2.), i=floor(g), f=fract(g); float n=hash(mod(i,vec2(3.,2.))+3.), w=fbm(p*5.+n*3.,vec2(5.)); c=mix(vec3(.80,.84,.84),vec3(1.,.98,.93),n)*(.84+.26*w);
  vec2 e=min(f,1.-f)/vec2(3.,2.); float d=min(e.x,e.y); c*=mix(.12,1.,smoothstep(.006,.013,d)); h=0.; r=.2; m=0.;
}` })
/** Small sea piece for the wall: one picture per tile. */
material('writing/print', { meters: 1, size: 0.5, bump: 0.1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*vec2(3.,8.),vec2(3.,8.)), s=p.y; c=mix(vec3(.70,.66,.52),vec3(.40,.54,.62),smoothstep(.42,1.,s+.2*n)); c=mix(c,vec3(.86,.78,.62),smoothstep(.5,.8,n)*.5);
  if(s<.40){ float w=fbm(p*vec2(8.,40.),vec2(8.,40.)); c=mix(vec3(.10,.20,.22),vec3(.42,.52,.48),w*w*1.5)*(1.-.4*(.4-s)); }
  vec2 b=p-vec2(.56,.40); float hull=max(abs(b.x)-.15+b.y*.3,abs(b.y+.005)-.022); c=mix(c,vec3(.10,.07,.05),step(hull,0.));
  for(int k=0;k<3;k++){ vec2 q=b-vec2(-.08+float(k)*.08,.17); float a=max(abs(q.x+.15*q.y)-.045+q.y*.10,abs(q.y)-.13); c=mix(c,vec3(.84,.76,.60)*(.8+.3*n),step(a,0.)); }
  h=n*.001; r=.45; m=0.;
}` })

const R = 6.25, H = 3.73, BW = 3.0, BF = 1.95, BZ = -7.8, HB = 3.16
const WHITE = 0xf6f0e3, IVORY = 0xe9e0cd, ROSE = 0xd29a94, MAHOG = 0x9a5f48, GILT = 0xf0dcae
type Proto = ReturnType<Builder['proto']>

export default station('writing', {
  size: [-R, R, H, BZ, R], mood: 'salon',
  people: [
    { kind: 'lady', x: 0, y: 0, z: -4.52, yaw: HP, pose: 'sit', seed: 51, dress: 'day' },
    { kind: 'lady', x: -4.55, y: 0, z: 1.72, yaw: -2.0, pose: 'sit', seed: 52, dress: 'day' },
    { kind: 'gentleman', x: 4.1, y: 0, z: -1.25, yaw: 0.7, pose: 'sit', seed: 53, dress: 'day' },
    { kind: 'steward', x: 4.9, y: 0, z: 3.6, yaw: -2.4, pose: 'stand', seed: 54 },
    { kind: 'lady', x: 1.0, y: 0, z: -6.35, yaw: -HP, pose: 'sit', seed: 55, dress: 'day' },
    { kind: 'girl', x: -2.0, y: 0, z: -2.0, yaw: 1.9, pose: 'stand', seed: 56, dress: 'day' },
  ],
  *build(b, ctx) {
    const t = b.q.tier, an = by(b, 8, 10, 16, 24)
    b.cutDefault = [1.9, 1.4, 1.0, 0.75][t]
    const wreath = b.proto(() => { b.use('furn/gilt', 0xf6e2b8); if (t > 2) crest(b); else sprig(b) }), relief = b.proto(() => { b.use('paint', WHITE); sprig(b) })
    // ---- floor and ceiling ----------------------------------------------------------------------------
    b.use('furn/oak', 0xb89878).face([-R, 0, R], [2 * R, 0, 0], [0, 0, -2 * R], undefined, true); b.face([-BW, 0, -R], [2 * BW, 0, 0], [0, 0, BZ + R], undefined, true)
    b.use('writing/carpet').face([-R + 0.5, 0.01, R - 0.5], [2 * R - 1, 0, 0], [0, 0, -2 * R + 1])
    b.at(0, 0.011, 0, () => { b.use('furn/damask'); const r = rect(-R + 0.5, R - 0.5, -R + 0.5, R - 0.5); mould(b, r, [[0, 0, 1], [0.05, 0, 1]], 0x6a4038); mould(b, r, [[0.05, 0, 1], [0.08, 0, 1]], 0xd8b888); mould(b, r, [[0.08, 0, 1], [0.24, 0, 1]], 0xb87c70); mould(b, r, [[0.24, 0, 1], [0.27, 0, 1]], 0xd8b888) }, 0, -HP)
    b.floor(-R, R, -R, R, 0, 0, 'x', 'carpet'); b.floor(-BW, BW, BZ, -R, 0, 0, 'x', 'wood')
    b.use('paint', WHITE).face([-R, H, -R], [2 * R, 0, 0], [0, 0, 2 * R]); b.face([-BW, HB, BZ], [2 * BW, 0, 0], [0, 0, -R - BZ])
    b.at(0, H, 0, () => {
      const q = rect(-R + 0.5, R - 0.5, -R + 0.5, R - 0.5)
      b.use('paint'); mould(b, q, [[0, 0, 0.7], [0.03, 0.07, 1.05], [0.12, 0.06, 0.95], [0.16, 0, 0.75]], WHITE)
      for (const s of [1, -1]) { b.box(s * 3.05 - 0.17, s * 3.05 + 0.17, -R, R, 0, 0.14, { skip: 'zyY' }); b.box(-R, R, s * 2.75 - 0.17, s * 2.75 + 0.17, 0, 0.139, { skip: 'zxX' }) }
      for (const x of [-4.55, 0, 4.55]) for (const y of [-4.35, 0, 4.35]) {
        const hx = x ? 1.05 : 2.6, hy = y ? 1.1 : 2.3
        b.use('paint'); panel(b, x - hx, x + hx, y - hy, y + hy, WHITE, 0.09, 0.04); b.use('furn/gilt'); mould(b, rect(x - hx + 0.15, x + hx - 0.15, y - hy + 0.15, y + hy - 0.15), BEAD, GILT)
        if (x || y) { b.use('paint'); mould(b, oval(0.62, 0.62, by(b, 14, 24, 36, 52), x, y), [[0, 0, 0.7], [0.03, 0.04, 1.05], [0.1, 0.04, 1], [0.13, 0, 0.7]], WHITE); if (t) for (let i = 0; i < 4; i++) b.stamp(relief, x + Math.cos(i * HP + 0.785) * (hx - 0.45), y + Math.sin(i * HP + 0.785) * (hy - 0.45), 0.002, 0, 0.9, 0, i * HP + 0.785 - HP) }
      }
      const e = by(b, 20, 32, 48, 72); b.use('paint'); mould(b, oval(2.15, 1.85, e), [[0, 0, 0.7], [0.04, 0.05, 1.05], [0.14, 0.05, 1], [0.18, 0, 0.7]], WHITE); b.use('furn/gilt'); mould(b, oval(1.9, 1.6, e), BEAD, GILT)
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; b.stamp(wreath, Math.cos(a) * 1.35, Math.sin(a) * 1.08, 0, 0, 1, 0, a - HP) }
    }, 0, HP)
    yield

    // ---- panelling --------------------------------------------------------------------------------------
    const frieze = (x0: number, x1: number) => { b.use('paint'); line(b, x0, x1, H - 0.165, CORNICE, WHITE); line(b, x0, x1, 3.12, RAIL, WHITE); line(b, x0, x1, 0, SKIRT, IVORY); line(b, x0, x1, 0.8, RAIL, WHITE); b.use('furn/gilt'); line(b, x0, x1, H - 0.19, BEAD, GILT) }
    /** One panelled field: face, dado, tall frame with gilt fillet and ornament. */
    const field = (x0: number, x1: number, o: { lamp?: boolean; print?: boolean } = {}) => {
      const w = x1 - x0, c = (x0 + x1) / 2
      b.use('paint', WHITE).face([x0, 0, 0], [w, 0, 0], [0, H, 0], undefined, false, x0, 0)
      panel(b, x0 + 0.09, x1 - 0.09, 0.24, 0.73, WHITE); panel(b, x0 + 0.09, x1 - 0.09, 0.94, 3.04, WHITE, 0.07, 0.03)
      b.use('furn/gilt'); mould(b, rect(x0 + 0.2, x1 - 0.2, 1.05, 2.93), BEAD, GILT)
      if (w > 0.8) { b.stamp(wreath, c, 2.76, 0.006, 0, 0.9); if (t) b.stamp(wreath, c, 1.2, 0.006, 0, 0.8, 0, Math.PI); b.use('paint'); panel(b, x0 + 0.12, x1 - 0.12, 3.22, H - 0.22, WHITE, 0.035, 0.015); b.stamp(relief, c, 3.36, 0.004, 0, 0.7) }
      if (o.lamp) { b.at(c, 1.95, 0.01, () => sconce(b, 0xffd8c0)); const p = b.here(c, 2.1, 0.3); b.lamps.push({ x: p.x, y: p.y, z: p.z, r: 0.42, g: 0.3, b: 0.18, radius: 3 }) }
      if (o.print) b.at(c, 2.0, 0.008, () => framed(b, 'writing/print', 0.66, 0.46, 'furn/gilt', 0xffe2b0, 0.07))
    }
    const plain = b.proto(() => field(-0.78, 0.78)), pictured = b.proto(() => field(-0.78, 0.78, { print: true }))
    // Starboard wall with the doors to the passage and its blind twin
    const DX = 3.1
    b.at(0, 0, R, () => {
      // Local x = -x
      const seg: [number, number][] = [[-R, -DX - 0.72], [-DX + 0.72, -0.8], [-0.8, 0.8], [0.8, DX - 0.72], [DX + 0.72, R]]
      seg.forEach(([a, e], i) => { if (e - a > 2) { const m = (a + e) / 2; field(a, m, { lamp: i === 4 }); field(m, e) } else field(a, e, { print: i === 2, lamp: i === 1 || i === 3 }) })
      for (const [a, e] of [[-R, -DX - 0.8], [-DX + 0.8, DX - 0.8], [DX + 0.8, R]]) { b.use('paint'); line(b, a, e, 0, SKIRT, IVORY); line(b, a, e, 0.8, RAIL, WHITE) }
      b.use('paint'); line(b, -R, R, H - 0.165, CORNICE, WHITE); line(b, -R, R, 3.12, RAIL, WHITE); b.use('furn/gilt'); line(b, -R, R, H - 0.19, BEAD, GILT)
      for (const k of [-1, 1]) b.at(k * DX, 0, 0, () => {
        b.use('paint', WHITE).face([-0.72, 0, 0], [1.44, 0, 0], [0, H, 0]); mould(b, [[0.64, 0], [0.64, 2.3], [-0.64, 2.3], [-0.64, 0]], [[-0.15, 0, 0.6], [-0.13, 0.06, 1.08], [-0.05, 0.05, 0.95], [-0.02, 0.07, 1.1], [0, 0.07, 1], [0, 0.0, 0.7]], WHITE, false)
        b.box(-0.84, 0.84, 2.44, 2.52, 0, 0.14, { skip: 'z' }); b.stamp(wreath, 0, 2.68, 0.03, 0, 1.2)
        for (const s of [-1, 1]) {
          b.use('furn/oak', MAHOG).box(s > 0 ? 0.004 : -0.64, s > 0 ? 0.64 : -0.004, 0, 2.3, 0, 0.04, { skip: 'z' })
          b.at(s * 0.322, 0, 0.04, () => { panel(b, -0.26, 0.26, 0.14, 0.82, MAHOG, 0.055, 0.022); panel(b, -0.26, 0.26, 0.94, 2.16, MAHOG, 0.055, 0.022) }); b.use('furn/gilt').box(s * 0.06 - 0.02, s * 0.06 + 0.02, 0.98, 1.2, 0.04, 0.052, { skip: 'z' }).ball(s * 0.06, 1.08, 0.095, 0.028, b.seg(9, 6))
        }
      })
    }, Math.PI)
    yield
    // Forward and after wall
    const P = (2 * R) / 8
    onWall(b, 'X', R, 0, () => { for (let i = 0; i < 8; i++) b.stamp(i === 2 || i === 5 ? pictured : plain, -R + (i + 0.5) * P, 0, 0); frieze(-R, R) })
    onWall(b, 'x', -R, 0, () => { for (let i = 0; i < 8; i++) { if (i === 3 || i === 4) continue; b.stamp(i === 1 || i === 6 ? pictured : plain, -R + (i + 0.5) * P, 0, 0) } frieze(-R, R) })
    yield

    // ---- windows and bay ------------------------------------------------------------------------------------
    const casement = (w: number, full: number, top: number, drapes = true) => {
      const sill = 0.56, spring = 2.3, rise = Math.min(0.34, w * 0.25), a = arch(w, sill, spring, rise, an)
      b.use('paint', WHITE); archWall(b, full, top, w, sill, spring, rise, an); mould(b, a, [[0, 0, 1], [0, -0.12, 0.8]], IVORY); mould(b, arch(w + 0.14, sill - 0.05, spring, rise + 0.07, an), frameProf(b, 0.07, 0.03), WHITE)
      panel(b, -w / 2, w / 2, 0.18, 0.47, WHITE, 0.045); b.use('paint', WHITE).box(-w / 2 - 0.02, w / 2 + 0.02, sill - 0.035, sill + 0.005, -0.1, 0.045, { skip: 'z' })
      b.use('writing/pane'); b.tint(0xffffff); fill(b, a, -0.11, [0, w * 2, 0, (spring + rise - sill) * 2])
      b.use('paint', WHITE); mould(b, a, [[0, -0.12, 0.7], [0, -0.06, 0.9], [0.04, -0.06, 1], [0.04, -0.12, 0.6]], WHITE); b.box(-0.02, 0.02, sill, spring + rise, -0.105, -0.06, { skip: 'yYz' }); b.box(-w / 2, w / 2, 1.9, 1.935, -0.105, -0.06, { skip: 'xXz' })
      if (!drapes) return
      const n = by(b, 8, 16, 32, 52)
      for (const s of [1, -1]) {
        b.use('matte', 0xfaf2e4).sheet([0.58, 1.4, 2.5].map((y, j) => Array.from({ length: (n >> 1) + 1 }, (_, i): P3 => { const u = i / (n >> 1); return [s * (w / 2 - u * w * [0.2, 0.24, 0.42][j]), y, -0.03 + 0.012 * Math.sin(u * 40)] })), s > 0)
        b.use('furn/damask', ROSE).sheet([[0.1, 0.24], [1.05, 0.15], [1.3, 0.13], [1.8, 0.24], [2.78, 0.34]].map(([y, q]) => Array.from({ length: n + 1 }, (_, i): P3 => { const u = i / n; return [s * (w / 2 + 0.15 - u * q), y, 0.08 + 0.024 * Math.sin(u * 34) + 0.012 * Math.sin(u * 15 + y) + 0.012] })), s > 0)
        b.use('furn/gilt').block(s * (w / 2 + 0.07), 1.15, 0.085, 0.17, 0.03, 0.09, { skip: 'z' })
      }
      b.use('furn/damask', mul(ROSE, 1.06)).sheet([0, 1].map(j => Array.from({ length: n * 2 + 1 }, (_, i): P3 => { const u = i / (n * 2); return [(u - 0.5) * (w + 0.34), j ? 2.86 : 2.62 - 0.1 * Math.abs(Math.cos(u * Math.PI * 3)), 0.11 + 0.014 * Math.sin(u * 70)] })))
      b.use('furn/gilt').box(-w / 2 - 0.19, w / 2 + 0.19, 2.84, 2.9, 0.04, 0.14, { skip: 'z' })
    }
    // Small windows either side
    for (const s of [1, -1]) b.at(s * 4.625, 0, -R, () => { casement(1.5, 2 * (R - 4.625), H); frieze(-(R - 4.625), R - 4.625) })
    // Front and cheeks of the bay
    const front = b.proto(() => casement(1.02, (2 * BF) / 3, HB))
    for (const i of [-1, 0, 1]) b.stamp(front, (i * 2 * BF) / 3, 0, BZ)
    const cheek = Math.hypot(BW - BF, -R - BZ), ca = Math.atan2(-R - BZ, BW - BF)
    for (const s of [1, -1]) b.at((s * (BW + BF)) / 2, 0, (BZ - R) / 2, () => { casement(1.16, cheek, HB); line(b, -cheek / 2, cheek / 2, 0, SKIRT, IVORY); b.use('paint'); line(b, -cheek / 2, cheek / 2, HB - 0.12, RAIL, WHITE) }, s > 0 ? -ca : ca)
    b.at(0, 0, BZ, () => { b.use('paint'); line(b, -BF, BF, 0, SKIRT, IVORY); line(b, -BF, BF, HB - 0.12, RAIL, WHITE) })
    b.at(0, 0, -R, () => { b.use('paint', WHITE).box(-BW, BW, HB - 0.14, H, -0.2, 0, { skip: 'xXY' }); panel(b, -BW + 0.3, -0.1, HB + 0.02, H - 0.22, WHITE, 0.04); panel(b, 0.1, BW - 0.3, HB + 0.02, H - 0.22, WHITE, 0.04); line(b, -BW, BW, H - 0.165, CORNICE, WHITE); b.use('furn/gilt'); line(b, -BW, BW, H - 0.19, BEAD, GILT); line(b, -BW, BW, HB - 0.1, BEAD, GILT); for (const x of [-1.5, 1.5]) b.stamp(wreath, x, (HB + H) / 2 - 0.1, 0.01, 0, 1) })
    const column = b.proto(() => pillar(b, H))
    for (const x of [-3.05, 3.05]) for (const z of [-2.75, 2.75]) { b.stamp(column, x, 0, z); b.solid(x - 0.2, x + 0.2, 0, 3, z - 0.2, z + 0.2) }
    for (const s of [1, -1]) { b.stamp(column, s * (BW - 0.02), 0, -R + 0.04, 0, [0.85, (HB - 0.14) / H, 0.85]); b.solid(s * BW - 0.2, s * BW + 0.2, 0, 3, -R - 0.2, -R + 0.25) }
    yield

    // ---- fireplace --------------------------------------------------------------------------------------------
    onWall(b, 'x', -R, 0, () => {
      const d = 0.28
      b.use('paint', WHITE).box(-P, P, 0, H, 0, d, { skip: 'zyY' }); b.solid(-P, P, 0, 3, 0, d)
      b.at(0, 0, d, () => {
        hearth(b, { marble: 0xfff6ee, seed: 3 })
        b.use('paint'); line(b, -P, P, H - 0.165, CORNICE, WHITE); line(b, -P, P, 3.12, RAIL, WHITE); b.use('furn/gilt'); line(b, -P, P, H - 0.19, BEAD, GILT)
        for (const s of [1, -1]) { b.use('paint'); panel(b, s > 0 ? 1.05 : -1.46, s > 0 ? 1.46 : -1.05, 1.34, 3.02, WHITE, 0.05); b.at(s * 1.255, 1.95, 0.012, () => sconce(b, 0xffd8c0)) }
        // Looking glass in an oval gilt wreath
        const e = by(b, 20, 32, 48, 72); b.use('hall/mirror', 0xf0ece4); fill(b, oval(0.68, 0.74, e, 0, 2.18), 0.012)
        b.use('furn/gilt'); mould(b, oval(0.8, 0.86, e, 0, 2.18), [[0, 0, 0.6], [0.02, 0.05, 1.1], [0.06, 0.06, 1.15], [0.085, 0.03, 0.8], [0.11, 0.04, 1.1], [0.13, 0.01, 0.6]], 0xffe6b4)
        for (let i = 0; i < by(b, 0, 10, 16, 20); i++) { const a = (i / by(b, 1, 10, 16, 20)) * 6.2832; b.stamp(wreath, Math.cos(a) * 0.79, 2.18 + Math.sin(a) * 0.85, 0.03, 0, 0.5, 0, a - HP) }
        b.stamp(wreath, 0, 3.08, 0.05, 0, 1.3)
        mantelClock(b); for (const s of [1, -1]) b.at(s * 0.78, 1.205, 0.17, () => { b.use('gloss', 0xdfe8e4).lathe([[0.045, 0], [0.05, 0.02], [0.03, 0.04], [0.075, 0.13], [0.07, 0.2], [0.035, 0.24], [0.05, 0.27]], b.seg(16, 8)); bouquet(b, 0.22, [0xf2c8c0, 0xfaf0e0, 0xd87a84], 0.85, s + 4) })
        // Brass fender
        b.use('brass').tube([[-1.05, 0.2, 0.05], [-1.05, 0.2, 0.72], [1.05, 0.2, 0.72], [1.05, 0.2, 0.05]], 0.014, 5); for (let i = 0; i <= by(b, 6, 10, 18, 24); i++) { const x = -1.05 + (2.1 * i) / by(b, 6, 10, 18, 24); b.rod([x, 0.03, 0.72], [x, 0.2, 0.72], 0.006, 3) }
      })
    })
    b.lamp(-R + 0.95, 0.4, 0, 0.55, 0xff8a48, 2.6); for (const s of [1, -1]) b.lamp(-R + 0.7, 2.05, s * 1.25, 0.45, 0xffd8b0, 2.6)
    yield

    // ---- light ---------------------------------------------------------------------------------------------------
    for (const x of [-4.55, 0, 4.55]) for (const z of [-4.35, 0, 4.35]) { if (!x && !z) continue; bowl(b, x, H, z, 0.19); b.lamp(x, H - 0.6, z, x && z ? 0.72 : 0.85, 0xffe6c6, 6.5) }
    for (const [r, n, y] of [[0.62, by(b, 6, 8, 10, 12), -0.62], [0.28, 4, -0.42]] as const) b.at(0, H + y, 0, () => { b.use('furn/gilt').tube(Array.from({ length: b.seg(28, 12) }, (_, i, q = (i / b.seg(28, 12)) * 6.2832): P3 => [Math.cos(q) * r, 0, Math.sin(q) * r]), 0.016, 5, true); for (let i = 0; i < n; i++) b.at(0, 0, 0, () => { b.use('furn/gilt').tube([[0, 0.1, 0], [r * 0.5, -0.07, 0], [r, 0, 0], [r, 0.05, 0]], 0.009, 4); b.use('window', 0xfff0dc).at(r, 0.06, 0, () => b.lathe([[0.03, 0.12], [0.06, 0], [0.056, 0]].reverse() as [number, number][], b.seg(12, 6))); b.use('lamp', 0xffecd4).ball(r, 0.1, 0, 0.026, 6) }, (i / n) * 6.2832) })
    b.use('furn/gilt').at(0, H, 0, () => b.lathe([[0.001, -0.78], [0.05, -0.74], [0.03, -0.66], [0.06, -0.55], [0.02, -0.45], [0.02, -0.1], [0.1, -0.05], [0.14, 0]], b.seg(14, 7)))
    b.lamp(0, H - 0.75, 0, 1.5, 0xffe6c6, 9)
    for (const x of [-1.4, 1.4]) b.lamp(x, HB - 0.5, -7, 0.45, 0xffe6c6, 4)

    // ---- furniture --------------------------------------------------------------------------------------------------
    const chair = b.proto(() => sideChair(b, ROSE)), easy = b.proto(() => bergere(b, 0.52, ROSE, 0xffffff)), cream = b.proto(() => bergere(b, 0.52, 0xe0d2ac)), sofa = b.proto(() => bergere(b, 1.5, 0xe0d2ac)); yield
    const bureau = b.proto(() => desk(b)), green = b.proto(() => tableLamp(b, 0, 0x8cf0a0, 1.02, 'brass')), small = b.proto(() => roundTable(b, 0.36, 0.66)), tree = b.proto(() => palm(b, 1.35, 3, 'gloss', 0xe8e4d6)); yield
    const put = (p: Proto, x: number, z: number, yaw: number, r = 0.34, w = 0) => { b.stamp(p, x, 0, z, -yaw); const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = w ? r * c + w * s : r, hz = w ? r * s + w * c : r; b.solid(x - hx, x + hx, 0, 0.9, z - hz, z + hz) }
    /** Desk at x, z; the writer looks along yaw. */
    const place = (x: number, z: number, yaw: number, seat = true) => b.at(x, 0, z, () => {
      b.stamp(bureau, 0, 0, 0); b.stamp(green, 0.16, 0.78, -0.42); b.lamp(0.12, 1.1, -0.38, 0.62, 0xe8e0a0, 2.4); b.solid(-0.33, 0.33, 0, 0.95, -0.62, 0.62)
      b.stamp(chair, seat ? -0.62 : -0.74, 0, 0, seat ? 0 : 0.3); b.solid(-0.86, -0.4, 0, 0.9, -0.22, 0.22)
    }, -yaw)
    place(-1.0, -7.02, -HP); place(1.0, -7.02, -HP); place(4.62, -5.55, -HP, false); place(-4.62, -5.55, -HP)
    place(0, -3.9, HP); place(0, -3.22, -HP); place(0, 3.16, HP); place(0, 3.84, -HP)
    put(easy, -4.5, -1.7, 2.0); put(easy, -4.55, 1.72, -2.0); put(small, -4.95, 2.75, 0, 0.3); b.stamp(green, -4.95, 0.66, 2.75); b.lamp(-4.95, 1.0, 2.75, 0.6, 0xe8e0a0, 2.4)
    put(sofa, 5.55, 0, Math.PI, 0.38, 0.88); put(cream, 4.1, -1.25, 0.7); put(cream, 4.1, 1.25, -0.7); put(small, 4.35, 0, 0, 0.3); papers(b, 4.35, 0.662, 0)
    b.stamp(b.proto(() => roundTable(b, 0.62, 0.74)), 0, 0, 0); b.solid(-0.5, 0.5, 0, 0.8, -0.5, 0.5); b.use('gloss', 0xe4ece8).at(0, 0.74, 0, () => b.lathe([[0.07, 0], [0.075, 0.02], [0.04, 0.05], [0.11, 0.16], [0.12, 0.25], [0.06, 0.33], [0.09, 0.37]], b.seg(18, 9))); bouquet(b, 1.02, [0xfaf0e0, 0xf0b4b0, 0xd8606e, 0xf6dcc8], 1.6, 2, true); papers(b, 0.36, 0.742, 0.22); papers(b, -0.34, 0.742, -0.2)
    for (const [x, z] of [[-5.6, -4.3], [5.6, 4.6], [-5.6, 5.5], [5.7, -3.9]] as const) { b.stamp(tree, x, 0, z, x * z); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
    yield

    // ---- collision, places ---------------------------------------------------------------------------------------------
    for (const x of [-R, R]) b.wall(x, -R, x, R, 0, H)
    b.wall(-R, R, R, R, 0, H); for (const s of [1, -1]) { b.wall(s * R, -R, s * BW, -R, 0, H); b.wall(s * BW, -R, s * BF, BZ, 0, H) } b.wall(-BF, BZ, BF, BZ, 0, H)
    exit(b, ctx, 'writing', DX, R)
    b.interact({ id: 'clock', x: -R + 0.5, y: 1.4, z: 0, r: 1.9, label: 'Kaminuhr anhören', on: () => { ctx.sound.play('chime', { x: b.origin[0] - R + 0.5, y: b.origin[1] + 1.4, z: b.origin[2], volume: 0.7 }); void ctx.ui.say('', 'Ein heller Schlag aus dem vergoldeten Gehäuse.') } })
    b.interact({ id: 'letter', x: -4.62, y: 1, z: -5.55, r: 1.5, label: 'Briefbogen ansehen', on: () => { ctx.sound.play('paper', { volume: 0.5 }); void ctx.ui.say('', 'Briefpapier mit dem Aufdruck „On board R.M.S. Titanic“. Post von Bord wird in Queenstown an Land gegeben.') } })
    b.spot('writing', 1.75, 0, 5.2, -2.05, -0.05)
    b.spot('writing/Sekretär', 3.72, 0, -4.35, -0.95, -0.34)
    b.spot('writing/Kaminuhr', -4.4, 0, 0, Math.PI, -0.02)
    yield* shade(b, [-R, R, H, -R, R], (_x, y, z, _nx, ny, nz) => Math.min(0.62, 0.7 * Math.exp(-(z - BZ) / 3.2) + 0.03) * (0.55 + 0.45 * Math.max(0, -nz)) * (ny < -0.5 ? 0.5 : 1) * (y > HB && z < -R ? 0.6 : 1))
  },
  enter(ctx, b) { daylight(b, 'writing/pane', ctx.sky.time) },
  update(_dt, ctx, b) { daylight(b, 'writing/pane', ctx.sky.time) },
})

/** White fluted column with a gilt Ionic capital, h high. */
function pillar(b: Builder, h: number) {
  const t = b.q.tier, n = by(b, 10, 20, 40, 48)
  b.use('paint', WHITE).block(0, 0, 0, 0.48, 0.14, 0.48, { skip: 'y', cut: 1 })
  b.lathe([[0.22, 0.14], [0.235, 0.17], [0.22, 0.21], [0.19, 0.23], [0.2, 0.26], [0.172, 0.3]], b.seg(24, 10))
  const y0 = 0.3, y1 = h - 0.44, r = (y: number) => 0.168 - 0.024 * ((y - y0) / (y1 - y0)) ** 1.5
  const ys = [0, 0.33, 0.66, 1].map(v => y0 + v * (y1 - y0))
  b.sheet(ys.map(y => Array.from({ length: n + 1 }, (_, i): P3 => { const a = (i / n) * 6.28319, k = r(y) * (t ? 1 - 0.055 * (i % 2) : 1); return [Math.cos(a) * k, y, Math.sin(a) * k] })), true)
  b.use('furn/gilt', GILT).lathe([[0.15, h - 0.45], [0.17, h - 0.43], [0.15, h - 0.41]], b.seg(24, 10))
  b.use('paint', WHITE).lathe([[0.145, h - 0.44], [0.15, h - 0.36], [0.2, h - 0.3]], b.seg(24, 10)).block(0, h - 0.22, 0, 0.42, 0.08, 0.42, { cut: 1 }).block(0, h - 0.14, 0, 0.5, 0.14, 0.5, { skip: 'Y', cut: 1 })
  b.use('furn/gilt', GILT); for (const s of [1, -1]) { for (const k of [1, -1]) b.at(s * 0.17, h - 0.28, k * 0.13, () => b.cyl(0, -0.05, 0, 0.065, 0.065, 0.1, b.seg(14, 7)), 0, HP); if (t) b.at(0, h - 0.27, s * 0.2, () => b.ball(0, 0, 0, 0.035, 7), 0, 0, 0, [1.4, 1, 0.5]) }
  contact(b, 0, 0, 0.28, 0.28, 0.9, 0.012)
}
/** Writing desk: the writer sits at -x and looks along +x; width along z. */
function desk(b: Builder) {
  const t = b.q.tier, O = { cut: 0.8 }
  b.use('furn/oak', MAHOG).box(-0.34, 0.34, 0.74, 0.78, -0.62, 0.62, O).box(-0.3, 0.3, 0.61, 0.74, -0.57, 0.57, { skip: 'Y', cut: 0.8 })
  for (const x of [-0.26, 0.26]) for (const z of [-0.53, 0.53]) b.at(x, 0, z, () => { if (t) b.lathe([[0.016, 0], [0.024, 0.03], [0.018, 0.06], [0.034, 0.5], [0.036, 0.62]], b.seg(8, 4)); else b.block(0, 0, 0, 0.05, 0.62, 0.05, { skip: 'yY', cut: 2 }) })
  b.at(-0.3, 0, 0, () => { for (const z of [-0.37, 0, 0.37]) { panel(b, z - 0.165, z + 0.165, 0.63, 0.72, MAHOG, 0.018, 0.008); b.use('furn/gilt').ball(z, 0.675, 0.014, 0.011, 5).use('furn/oak', MAHOG) } }, -HP)
  b.use('dining/leather', 0x5f7a5c).face([-0.29, 0.783, 0.44], [0.4, 0, 0], [0, 0, -0.88], 0.6)
  // Stationery rack at the far edge
  b.use('furn/oak', MAHOG).box(0.14, 0.33, 0.78, 0.8, -0.3, 0.6, O).box(0.3, 0.33, 0.8, 1.06, -0.3, 0.6, O)
  for (const z of [-0.3, 0, 0.3, 0.585]) b.box(0.16, 0.3, 0.8, 1.0, z, z + 0.015, O)
  b.use('matte', 0xf6f0e0); for (let i = 0; i < by(b, 3, 6, 9, 12); i++) { const z = -0.24 + (i * 0.78) / by(b, 3, 6, 9, 12), h = 0.13 + 0.06 * hash(i); b.at(0.22 + 0.04 * hash(i + 3), 0.8, z, () => b.box(-0.07, 0.05, 0, h, 0, 0.006, { skip: 'y', cut: 2 })) }
  b.tint(0xfbf7ea).at(-0.12, 0.787, 0.04, () => b.face([-0.13, 0, 0.1], [0.26, 0, 0], [0, 0, -0.2], 1), 0.15)
  if (t) { b.tint(0x4a4a58).at(-0.12, 0.789, 0.04, () => { for (let i = 0; i < 6; i++) b.face([0.08 - i * 0.03, 0, 0.08], [0.004, 0, 0], [0, 0, -0.1 - 0.06 * hash(i)], 1) }, 0.15) }
  b.use('furn/silver').box(0.02, 0.11, 0.78, 0.797, 0.14, 0.36, { skip: 'y', cut: 2 }); for (const z of [0.19, 0.31]) b.cyl(0.065, 0.797, z, 0.022, 0.018, 0.032, b.seg(10, 6))
  b.use('matte', 0x2a2018).rod([-0.02, 0.795, 0.2], [0.16, 0.83, 0.25], 0.004, 3)
  contact(b, 0, 0, 0.34, 0.62, 0.8, 0.014, 6)
}
/** Gilt clock with a standing figure either side, on the shelf of the chimneypiece. */
function mantelClock(b: Builder) {
  const n = b.seg(14, 7)
  b.at(0, 1.205, 0.17, () => {
    b.use('furn/marble', 0xfff0ea).box(-0.24, 0.24, 0, 0.05, -0.08, 0.08, { skip: 'y', cut: 1 }); b.use('furn/gilt', 0xffe2a8).box(-0.2, 0.2, 0.05, 0.075, -0.07, 0.07, { skip: 'y', cut: 1 })
    b.at(0, 0.075, 0, () => b.lathe([[0.1, 0], [0.09, 0.03], [0.05, 0.06], [0.07, 0.1]], n, 1, 0.7)); b.at(0, 0.26, -0.04, () => b.cyl(0, 0, 0, 0.115, 0.115, 0.08, b.seg(28, 12)), 0, HP)
    b.at(0, 0.26, 0.042, () => dial(b, 0.088, 11.68)); b.use('furn/gilt', 0xffe2a8); b.at(0, 0.37, 0, () => b.lathe([[0.05, 0], [0.02, 0.03], [0.035, 0.06], [0.01, 0.1], [0.001, 0.13]], n))
    for (const s of [1, -1]) b.at(s * 0.165, 0.075, 0, () => { b.lathe([[0.035, 0], [0.03, 0.06], [0.018, 0.1], [0.026, 0.14], [0.01, 0.165]], n, 1, 0.8); b.ball(0, 0.18, 0, 0.018, b.seg(8, 5)); b.tube([[s * -0.02, 0.145, 0], [s * -0.05, 0.17, 0.01], [s * -0.065, 0.21, 0.01]], 0.008, 4) })
  })
}
const papers = (b: Builder, x: number, y: number, z: number) => { b.use('matte'); for (let i = 0; i < 3; i++) b.tint([0xf0e6cc, 0xd8c29a, 0xc8b0a0][i]).at(x + i * 0.02, y + i * 0.005, z + i * 0.015, () => b.box(-0.1, 0.1, 0, 0.005, -0.14, 0.14, { skip: 'y', cut: 2 }), i * 0.5 + x) }
