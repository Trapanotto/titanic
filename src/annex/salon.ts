/** Shared joinery of the public rooms in rooms/: wall frames, panelling, doors, windows, lettering and the last shading pass. */
import * as T from 'three'
import { material, type Builder } from '../core/kit.ts'
import { shared } from '../core/materials.ts'
import type { Ctx } from '../core/world.ts'
import { finish, frameProf, mould, mul, rect, type P2, type Prof } from '../world/furniture.ts'
import { bowl } from '../world/lounge.ts'
import type { Plan } from './room.ts'
import './mats.ts'

export const PI = Math.PI, HP = PI / 2
/** Value for the current tier. */
export const by = (b: Builder, ...v: [number, number, number, number]) => v[b.q.tier]
/** Glass towards the sea by time of day, and the light that falls in. */
export const SKY = { day: 0xe6eef2, dusk: 0xd98a5c, night: 0x10182a }
export const SUN = { day: 0xcfe2f4, dusk: 0xf0a070, night: 0x000000 }
export const MAHOGANY = 0x7c4a38, WALNUT = 0x6f5040, OAK = 0xb29c82

/** Milky leaded panes, brighter towards the top. */
material('salon/pane', { kind: 'lit', meters: 0.5, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=vec2(p.x*3.+p.y*3.,p.x*3.-p.y*3.), i=mod(floor(g),6.), f=fract(g); float n=hash(i+2.), w=fbm(p*6.,vec2(6.));
  c=mix(vec3(.70,.74,.72),vec3(.96,.95,.88),n)*(.80+.34*w); if(n>.9) c*=vec3(1.,.82,.52); else if(n<.08) c*=vec3(.66,.86,.84);
  vec2 e=min(f,1.-f); float d=min(e.x,e.y); c*=mix(.12,1.,smoothstep(.02,.05,d)); h=0.; r=.3; m=0.; }` })
/** Smooth painted plaster or enamel with the faintest unevenness. */
material('salon/white', { meters: 1.6, size: 0.5, bump: 0.25, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ float n=fbm(p*5.,vec2(5.)), f=fbm(p*40.,vec2(40.)); c=vec3(.84,.81,.74)*(.95+.08*n); h=f*.0015; r=.34+.16*n; m=0.; }` })

export const RAIL: Prof = [[0, 0, 0.62], [0.012, 0.035, 1.06], [0.045, 0.04, 1], [0.06, 0, 0.62]]
export const SKIRT: Prof = [[0, 0.028, 0.6], [0.13, 0.028, 0.96], [0.16, 0, 0.7]]
export const CORNICE: Prof = [[0, 0, 0.66], [0.02, 0.045, 1.02], [0.05, 0.05, 0.82], [0.1, 0.12, 0.98], [0.13, 0.125, 0.86], [0.15, 0, 0.7]]
export const BEAD: Prof = [[0, 0, 0.6], [0.01, 0.014, 1.15], [0.022, 0, 0.6]]
/** Straight moulding along x in a wall frame, growing upwards from y. */
export const line = (b: Builder, x0: number, x1: number, y: number, p: Prof, tint: number, z = 0) => b.at(0, y, z, () => mould(b, [[x0, 0], [x1, 0]], p, tint, false))

export type Side = 'x' | 'X' | 'z' | 'Z'
/** Frame of a wall: +z into the room, y up, origin at `t` along the wall (room coordinate). Local x runs to starboard on 'X', to port on 'x', to the bow on 'z', aft on 'Z'. */
export function on(b: Builder, [x0, x1, , z0, z1]: Plan['size'], k: Side, t: number, fn: () => void, off = 0) {
  if (k === 'z') b.at(t, 0, z0 + off, fn); else if (k === 'Z') b.at(t, 0, z1 - off, fn, PI)
  else if (k === 'x') b.at(x0 + off, 0, t, fn, HP); else b.at(x1 - off, 0, t, fn, -HP)
}
/** Floor, ceiling and the collision of the four outer walls; `gate` leaves the aft wall open between ±gate. */
export function base(b: Builder, [x0, x1, H, z0, z1]: Plan['size'], floor: string, ftint = 0xffffff, sound = 'wood', ceil: string | null = 'salon/white', ctint = 0xffffff, gate = 0) {
  b.use(floor, ftint).face([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1])
  if (ceil) b.use(ceil, ctint).face([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0])
  b.floor(x0, x1, z0, z1, 0, 0, 'x', sound)
  b.wall(x0, z0, x1, z0, 0, H); b.wall(x0, z1, x1, z1, 0, H); b.wall(x1, z0, x1, z1, 0, H)
  if (gate) { b.wall(x0, z0, x0, -gate, 0, H); b.wall(x0, gate, x0, z1, 0, H) } else b.wall(x0, z0, x0, z1, 0, H)
}
/** Opening in a panelled wall: from, to, bottom, top. */
export type Gap = readonly [number, number, number, number]
export interface Wood {
  mat: string; tint: number
  /** Below the rail, if different. */
  lowMat?: string; low?: number
  pitch?: number; rail?: number; gaps?: readonly Gap[]; cornice?: boolean; top?: number; field?: number
}
/** Panelled wall from x0 to x1 in a wall frame. */
export function wainscot(b: Builder, x0: number, x1: number, H: number, o: Wood) {
  const rail = o.rail ?? 0.84, lm = o.lowMat ?? o.mat, lt = o.low ?? o.tint, top = o.top ?? H - 0.24
  const gaps = [...(o.gaps ?? [])].sort((a, c) => a[0] - c[0])
  const back = (a: number, c: number, lo: number, hi: number) => {
    if (c - a < 0.01) return
    if (lo < rail) b.use(lm, lt).face([a, lo, 0], [c - a, 0, 0], [0, Math.min(hi, rail) - lo, 0], undefined, lm === 'furn/oak', a, lo)
    if (hi > rail) { const y = Math.max(lo, rail); b.use(o.mat, o.tint).face([a, y, 0], [c - a, 0, 0], [0, hi - y, 0], undefined, o.mat === 'furn/oak', a, y) }
  }
  const run = (a: number, c: number) => {
    const w = c - a; if (w < 0.01) return
    back(a, c, 0, H)
    if (w > 0.22) {
      const n = Math.max(1, Math.round(w / (o.pitch ?? 1.1))), p = w / n
      for (let i = 0; i < n; i++) {
        const u = a + (i + 0.5) * p, q = p / 2 - 0.07
        if (q < 0.05) continue
        if (b.q.tier || i % 2 === 0) { b.use(lm); mould(b, rect(u - q, u + q, 0.23, rail - 0.08), frameProf(b, 0.05, 0.02), lt) }
        b.use(o.mat)
        if (o.field && b.q.tier) { b.tint(o.field).face([u - q + 0.05, rail + 0.18, 0.004], [2 * q - 0.1, 0, 0], [0, top - rail - 0.27, 0], undefined, o.mat === 'furn/oak') }
        mould(b, rect(u - q, u + q, rail + 0.13, top - 0.04), frameProf(b, 0.06, 0.024), o.tint)
      }
    }
    b.use(lm); line(b, a, c, 0, SKIRT, lt); line(b, a, c, rail, RAIL, lt)
  }
  let a = x0
  for (const [f, t, lo, hi] of gaps) { run(a, f); if (lo > 0.01) { back(f, t, 0, lo); b.use(lm); line(b, f, t, 0, SKIRT, lt) } back(f, t, hi, H); a = t }
  run(a, x1)
  if (o.cornice !== false) { b.use(o.mat); line(b, x0, x1, H - 0.15, CORNICE, o.tint) }
}
/** Closed door with casing in a wall frame, centred on x = 0. Two leaves from 1.2 m on. */
export function door(b: Builder, w = 1.3, h = 2.1, o: { wood?: number; mat?: string; frame?: number; fmat?: string; glass?: number } = {}) {
  const wood = o.wood ?? MAHOGANY, mat = o.mat ?? 'furn/oak', n = w > 1.15 ? 2 : 1, lw = w / n
  b.use(mat, wood).face([-w / 2 - 0.03, 0, 0.012], [w + 0.06, 0, 0], [0, h, 0], undefined, true)
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * lw, q = lw / 2 - 0.1
    b.use(mat); mould(b, rect(x - q, x + q, 0.2, 0.86), frameProf(b, 0.045, 0.018), wood)
    if (o.glass !== undefined) { b.use('salon/pane', o.glass).face([x - q, 1.02, 0.016], [2 * q, 0, 0], [0, h - 1.14, 0], 3); b.use(mat) }
    mould(b, rect(x - q, x + q, 1.02, h - 0.12), frameProf(b, 0.045, 0.024), wood)
    const s = n === 2 ? (i ? 1 : -1) * -1 : 1
    b.use('brass').box(x + s * (lw / 2 - 0.075), x + s * (lw / 2 - 0.075) + 0.045, 0.86, 1.14, 0.012, 0.022, { skip: 'z', cut: 2 })
    b.ball(x + s * (lw / 2 - 0.055), 1.0, 0.06, 0.026, by(b, 5, 8, 10, 14))
  }
  if (n === 2) b.use(mat, mul(wood, 0.5)).box(-0.006, 0.006, 0, h, 0.01, 0.018, { skip: 'zyY', cut: 2 })
  b.use(o.fmat ?? mat); mould(b, [[w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]], [[0, 0.01, 0.6], [0, 0.05, 0.9], [-0.03, 0.06, 1.05], [-0.1, 0.045, 0.95], [-0.12, 0, 0.7]], o.frame ?? wood, false)
}
/** Window with sky or sea behind leaded or plain glass; sill at y0, in a wall frame centred on x = 0. */
export function sash(b: Builder, w: number, y0: number, h: number, glass: number, tint: number, o: { mat?: string; bars?: number; sheet?: string } = {}) {
  const mat = o.mat ?? 'salon/white', k = o.bars ?? 2
  b.use(o.sheet ?? 'salon/pane', glass).face([-w / 2, y0, -0.05], [w, 0, 0], [0, h, 0], 3)
  b.use(mat); mould(b, rect(-w / 2, w / 2, y0, y0 + h), [[0, 0.02, 1], [0, -0.05, 0.7]], tint)
  mould(b, rect(-w / 2 - 0.08, w / 2 + 0.08, y0 - 0.08, y0 + h + 0.08), frameProf(b, 0.085, 0.04), tint)
  for (let i = 1; i < k; i++) { const x = -w / 2 + (i * w) / k; b.tint(tint).box(x - 0.022, x + 0.022, y0, y0 + h, -0.05, 0.005, { skip: 'zyY', cut: 2 }) }
  b.tint(tint).box(-w / 2, w / 2, y0 + h * 0.7 - 0.018, y0 + h * 0.7 + 0.018, -0.05, 0, { skip: 'zxX', cut: 2 })
}
/** Side curtain of silk gathered by a cord: hangs from y1 at x0..x1, tied back towards x0. */
export function curtain(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, tint: number, tie = 0.42) {
  const n = by(b, 7, 15, 25, 37), m = by(b, 3, 6, 9, 13), f = Math.max(3, Math.round(Math.abs(x1 - x0) / 0.09)), s = Math.sign(x1 - x0), w = Math.abs(x1 - x0), yt = y0 + (y1 - y0) * tie
  const g = Array.from({ length: m + 1 }, (_, j) => { const y = y0 + ((y1 - y0) * j) / m, d = y > yt ? (y - yt) / (y1 - yt) : ((yt - y) / (yt - y0)) * 0.5, q = w * (0.34 + 0.66 * d ** 1.3); return Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const u = i / n; return [x0 + s * u * q, y, z + Math.sin(u * f * 2 * PI + y) * (0.018 + 0.02 * d)] }) })
  b.use('furn/damask', tint).sheet(g, s < 0)
  b.use('furn/gilt').tube(Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI; return [x0 + s * (w * 0.17 - Math.cos(a) * w * 0.19), yt + 0.03 * Math.cos(a), z + 0.02 + 0.045 * Math.sin(a)] as const }), 0.011, by(b, 3, 4, 5, 6))
}
/** Ceiling bowl with its light. */
export function fitting(b: Builder, x: number, y: number, z: number, r = 0.16, k = 1.5, color = 0xffe2c4, radius = 6) { bowl(b, x, y, z, r); b.lamp(x, y - 0.5, z, k, color, radius) }
/** Plain cushion of any cloth: half sizes, height, rounded towards the edge. */
export const daylight = (b: Builder, ctx: Ctx, x: number, y: number, z: number, k: number, r = 5) => { if (ctx.sky.time !== 'night') b.lamp(x, y, z, ctx.sky.time === 'dusk' ? k * 0.6 : k, SUN[ctx.sky.time], r) }

/** Last pass: darker corners. `more` may darken or keep points of its own (room coordinates, y from the floor). */
export function* settle(b: Builder, [x0, x1, H, z0, z1]: Plan['size'], more?: (x: number, y: number, z: number, ny: number) => number) {
  const [ox, oy, oz] = b.origin
  yield* finish(b, (X, Y, Z, _nx, ny, _nz, o) => {
    const x = X - ox, y = Y - oy, z = Z - oz, d = Math.max(0, Math.min(x - x0, x1 - x, z - z0, z1 - z))
    let k = 1
    if (Math.abs(ny) < 0.8) k -= (d < 0.3 ? 0.3 : 0.18) * Math.exp(-Math.max(0, y) * 2.8) + (d < 0.3 ? 0.2 : 0) * Math.exp(-Math.max(0, H - y) * 5)
    else if (y < 0.05) k -= 0.38 * Math.exp(-d * 4)
    else if (y > H - 0.2) k -= 0.3 * Math.exp(-d * 4)
    o.ao = Math.max(0.28, k * (more ? more(x, y, z, ny) : 1)); o.sky = 0
  })
}

type Draw = (a: CanvasRenderingContext2D, w: number, h: number) => void
/** Lettering and prints: everything of one room shares a picture and a mesh. Draw on a field 400 units wide. */
export class Papers {
  private b: Builder; private cols: number; private rows: number; private a: CanvasRenderingContext2D; private i = 0
  private pos: number[] = []; private uv: number[] = []; private ix: number[] = []
  private name: string
  constructor(b: Builder, cols = 4, rows = 4, px = 256, name = 'papers') {
    this.name = name
    this.b = b; this.cols = cols; this.rows = rows
    const c = document.createElement('canvas'), s = b.q.tier ? px : px / 2
    c.width = cols * s; c.height = rows * s
    this.a = c.getContext('2d')!
  }
  /** Sheet of w × h metres standing at x, y (middle), z in the current frame, facing +z. Returns an index that `again` can repeat. */
  put(x: number, y: number, z: number, w: number, h: number, draw: Draw) {
    const { a, cols, rows } = this, i = this.i++, W = a.canvas.width / cols, H = a.canvas.height / rows, u = (i % cols) * W, v = Math.floor(i / cols) * H, hh = (400 * h) / w
    a.save(); a.beginPath(); a.rect(u, v, W, H); a.clip(); a.setTransform(W / 400, 0, 0, H / hh, u, v); a.textAlign = 'center'; a.textBaseline = 'middle'; draw(a, 400, hh); a.restore()
    this.again(i, x, y, z, w, h)
    return i
  }
  again(i: number, x: number, y: number, z: number, w: number, h: number) {
    const u = (i % this.cols) / this.cols, v = 1 - Math.floor(i / this.cols) / this.rows, du = 1 / this.cols, dv = 1 / this.rows, e = 0.004, j = this.pos.length / 3
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = this.b.here(x + (s - 0.5) * w, y + (t - 0.5) * h, z); this.pos.push(p.x, p.y, p.z); this.uv.push(u + du * (s ? 1 - e : e), v - dv * (t ? e : 1 - e)) }
    this.ix.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  done(shade = 0xb0aca4) {
    const { b } = this, g = new T.BufferGeometry(), map = new T.CanvasTexture(this.a.canvas), o = b.origin
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.ix)
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = b.q.aniso
    const k = new T.MeshBasicMaterial({ map, color: shade }), m = new T.Mesh(g, k)
    k.onBeforeCompile = s => { s.uniforms.uPower = shared.uPower; s.fragmentShader = 'uniform float uPower;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=.03+.97*uPower;\n#include <opaque_fragment>') }
    k.customProgramCacheKey = () => 'papers'
    m.userData.own = true; m.name = b.zone + ':' + this.name
    b.part(this.name, -o[0], -o[1], -o[2], () => {}).add(m)
  }
}
/** Enamel or brass plate with one line of capitals. */
export const plate = (text: string, ground = '#1d2a3a', ink = '#e9dcb8'): Draw => (a, w, h) => { a.fillStyle = ground; a.fillRect(0, 0, w, h); a.strokeStyle = ink; a.lineWidth = 3; a.strokeRect(7, 7, w - 14, h - 14); a.fillStyle = ink; a.font = `600 ${h * 0.55}px Georgia,serif`; a.fillText(text, w / 2, h * 0.54, w * 0.88) }
/** Printed notice: [size, text, colour?]; '-' draws a rule. */
export const notice = (rows: readonly (readonly [number, string, string?])[], paper = '#e9dcbc'): Draw => (a, w, h) => {
  a.fillStyle = paper; a.fillRect(0, 0, w, h); a.strokeStyle = '#4c3b28'; a.lineWidth = 2; a.strokeRect(12, 12, w - 24, h - 24)
  const sum = rows.reduce((s, r) => s + Math.abs(r[0]) * 1.35, 0), k = Math.min(1.25, (h - 50) / sum)
  let y = (h - sum * k) / 2
  for (const [s, t, c] of rows) {
    const q = Math.abs(s) * k; a.fillStyle = c ?? '#2f2a25'
    if (t === '-') a.fillRect(w / 2 - 60, y + q * 0.6, 120, 2); else { a.font = `${s < 0 ? 'italic' : 'bold'} ${q}px Georgia,serif`; a.fillText(t, w / 2, y + q * 0.68, w - 50) }
    y += q * 1.35
  }
}
export const ring = (r: number, n: number): P2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * r, Math.sin((i / n) * 2 * PI) * r])
/** Wall clock showing the ship's time, in a wall frame. */
export function clock(b: Builder, x: number, y: number, r = 0.17, wood = MAHOGANY, hour = 10.16) {
  const n = b.seg(26, 12)
  b.at(x, y, 0, () => {
    b.use('furn/oak'); mould(b, ring(r + 0.05, n), [[0, 0, 0.6], [0.005, 0.06, 1], [0.035, 0.065, 1.05], [0.05, 0.03, 0.7]], wood)
    b.use('gloss', 0xf4eee0).at(0, 0, 0.032, () => b.disc(0, 0, 0, r, n), 0, HP)
    b.use('matte', 0x1c1816)
    for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; b.rod([Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, 0.034], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0.034], i % 3 ? 0.003 : 0.006, 3) }
    for (const [a, l, q] of [[(hour / 12) * 2 * PI, 0.5, 0.006], [(hour % 1) * 2 * PI, 0.78, 0.004]]) b.rod([0, 0, 0.038], [Math.sin(a) * r * l, Math.cos(a) * r * l, 0.038], q, 3)
    b.use('brass').ball(0, 0, 0.038, 0.012, 6)
  })
}

/** Upright turned or grooved column on a square base, with a plain square capital up to H. */
export function post(b: Builder, H: number, r: number, mat: string, tint: number, gold = true) {
  const n = by(b, 8, 12, 18, 26)
  b.use(mat, tint).box(-r - 0.05, r + 0.05, 0, 0.14, -r - 0.05, r + 0.05, { skip: 'y' })
  b.lathe([[r + 0.03, 0.14], [r + 0.035, 0.17], [r, 0.2], [r, 0.84], [r + 0.02, 0.86], [r + 0.02, 0.9], [r * 0.92, 0.93], [r * 0.84, H - 0.36], [r, H - 0.33], [r, H - 0.3], [r * 0.9, H - 0.28], [r + 0.03, H - 0.18]], n)
  b.box(-r - 0.06, r + 0.06, H - 0.18, H, -r - 0.06, r + 0.06, { skip: 'Y' })
  if (gold) b.use('furn/gilt').at(0, H - 0.33, 0, () => b.lathe([[r, -0.004], [r + 0.012, 0.012], [r, 0.03]], n))
  b.solid(-r - 0.04, r + 0.04, 0, H, -r - 0.04, r + 0.04)
}
