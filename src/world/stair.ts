/** The Grand Staircase: A deck hall, half landing with the clock, boat-deck gallery, glass dome. */
import { levels } from '../data/catalog.ts'
import * as T from 'three'
import type { Builder } from '../core/kit.ts'
import type { Ctx, Zone } from '../core/world.ts'
import { DECK } from '../core/plan.ts'
import { shared } from '../core/materials.ts'
import { travel } from '../play/travel.ts'
import './stair-mat.ts'
import { balustrade, carved, facet, frame, ironwork, OAK, OAK_D, OAK_L, panel, pilaster, sweep, turn, wainscot, type Bay, type P3 } from './stair-kit.ts'
import { bowl, cherub, CLOCK_Y, honourAndGlory, lustre, noticeBoard, palm, piano, rug, sconce, seat, table } from './stair-art.ts'

const { cos, sin, PI, abs, max, min, sqrt, hypot } = Math
const A = DECK.a, G = DECK.boat, C = G + 3.1, U = G - 0.28, L = A + 1.44
const X0 = 30.1, X1 = 42.9, Z = 7.1
/** Clock wall, landing edge, head of the side flights, forward end of the well. */
const XC = 31.9, XL = 33.5, XG = 36.8, XW = 40.3
/** Half widths: central flight, side flights, forward well; corner radius of the well. */
const CW = 2.06, S0 = 2.34, S1 = 3.79, WZ = 3.87, FZ = 2.25, R = 1.2
const XB = XL + 9 * 0.31
const DOME = { x: 35, rx: 4.5, rz: 3.8, y: C + 0.24, h: 1.76 }

let told: number | null = null
/** Time shown by the staircase clock. Without arguments it follows the real time of day. */
export function setClock(h: number | null = null, m = 0) { told = h === null ? null : (h % 12) + m / 60 }

/** Slab areas around the well: x0, x1, z0, z1. */
const SLAB: [number, number, number, number][] = [[X0, XC - 0.05, -Z, Z], [XC - 0.05, XG, WZ, Z], [XC - 0.05, XG, -Z, -WZ], [XG, XW, FZ, Z], [XG, XW, -Z, -FZ], [XW, X1, -Z, Z]]
const wellCorner = (n: number, s = 1): P3[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI / 2; return [XW - R + sin(a) * R, G, s * (FZ - R + cos(a) * R)] })

function newel(b: Builder, x: number, y: number, z: number, h = 1.12, w = 0.21, finial = true) {
  const k = w / 2
  b.use('stair/oak', OAK)
  b.box(x - k - 0.025, x + k + 0.025, y, y + 0.16, z - k - 0.025, z + k + 0.025, { skip: 'y' })
  b.box(x - k, x + k, y + 0.16, y + h, z - k, z + k, { skip: 'yY' })
  if (b.q.tier) for (let i = 0; i < 4; i++) b.at(x, y, z, () => b.at(0, 0, k, () => panel(b, -k + 0.035, 0.22, w - 0.07, h - 0.42, OAK_L, false)), i * PI / 2)
  b.use('stair/carve', OAK_L); for (let i = 0; i < 4; i++) b.at(x, y + h - 0.17, z, () => carved(b, [-k - 0.006, 0, k + 0.006], [w + 0.012, 0, 0], [0, 0.14, 0]), i * PI / 2)
  b.use('stair/oak', OAK).box(x - k - 0.035, x + k + 0.035, y + h - 0.03, y + h + 0.02, z - k - 0.035, z + k + 0.035)
  if (finial) b.at(x, y + h + 0.02, z, () => turn(b, [[0.075, 0], [0.08, 0.02], [0.04, 0.045], [0.038, 0.065], [0.085, 0.11], [0.098, 0.16], [0.082, 0.21], [0.04, 0.245], [0.022, 0.27], [0.03, 0.29], [0.001, 0.32]], b.seg(18, 8)))
}
function column(b: Builder, x: number, y: number, z: number, h: number) {
  const t = b.q.tier, r = 0.125
  b.at(x, y, z, () => {
    b.use('stair/oak', OAK).box(-0.19, 0.19, 0, 0.62, -0.19, 0.19, { skip: 'yY' }).box(-0.215, 0.215, 0, 0.14, -0.215, 0.215, { skip: 'y' }).box(-0.21, 0.21, 0.62, 0.67, -0.21, 0.21)
    if (t) for (let i = 0; i < 4; i++) b.at(0, 0, 0, () => b.at(0, 0, 0.19, () => panel(b, -0.13, 0.2, 0.26, 0.36, OAK_L)), i * PI / 2)
    b.use('stair/oak', OAK_L)
    turn(b, [[0.175, 0.67], [0.178, 0.7], [0.15, 0.725], [0.142, 0.735], [0.155, 0.755], [0.135, 0.78]], b.seg(24, 10))
    const top = h - 0.3, fl = t > 1 ? 16 : 0, per = t > 2 ? 6 : 4, n = fl ? fl * per : t ? 14 : 10, K = t > 1 ? 5 : 3
    b.sheet(Array.from({ length: K + 1 }, (_, j) => { const k = j / K, q = r * (1 - 0.16 * k * k); return Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI * 2, d = fl ? q - 0.013 * abs(sin(a * fl / 2)) ** 0.7 : q; return [cos(a) * d, 0.78 + (top - 0.78) * k, sin(a) * d] as P3 }) }), true)
    b.use('stair/gilt', 0xfff0d8); turn(b, [[0.108, top - 0.02], [0.124, top - 0.01], [0.124, top + 0.01], [0.108, top + 0.02]], b.seg(20, 10))
    // Ionic capital: echinus, four corner volutes, abacus.
    b.use('stair/oak', OAK_L); turn(b, [[0.108, top], [0.11, top + 0.06], [0.15, top + 0.12], [0.155, top + 0.16]], b.seg(20, 10))
    for (let i = 0; i < 4; i++) b.at(0, top + 0.12, 0, () => { b.at(0.165, 0, 0, () => b.at(0, 0, -0.04, () => { b.at(0, 0, 0, () => b.cyl(0, 0, 0, 0.058, 0.058, 0.08, b.seg(14, 6)), 0, PI / 2); if (t) b.use('stair/gilt', 0xfff0d8).ball(0, 0, 0, 0.02, 6).ball(0, 0, 0.08, 0.02, 6); b.use('stair/oak', OAK_L) })) }, PI / 4 + i * PI / 2)
    b.use('stair/oak', OAK).box(-0.19, 0.19, h - 0.12, h - 0.07, -0.19, 0.19).box(-0.22, 0.22, h - 0.07, h, -0.22, 0.22, { skip: 'Y' })
  })
  b.solid(x - 0.17, x + 0.17, y, y + h, z - 0.17, z + 0.17)
}

/** Architrave, reveal and header of a doorway of width w; frame origin at its lower left corner. */
function doorway(b: Builder, w: number, H: number, leaves: boolean) {
  const h = 2.2, D = 0.12
  b.use('stair/oak', OAK)
  b.face([0, h, 0], [w, 0, 0], [0, H - h, 0], 0.8)
  b.tint(OAK_D).face([0, 0, -D], [0, 0, D], [0, h, 0]); b.face([w, 0, 0], [0, 0, -D], [0, h, 0]); b.face([0, h, 0], [0, 0, -D], [w, 0, 0])
  b.tint(OAK_L); sweep(b, [[0, 0, 0], [0, h, 0], [w, h, 0], [w, 0, 0]], [[0, 0], [0, 0.07], [-0.03, 0.085], [-0.07, 0.075], [-0.11, 0.06], [-0.15, 0.05], [-0.15, 0]], { up: [0, 0, 1], cut: 1.2 })
  b.tint(OAK); sweep(b, [[w + 0.24, h + 0.15, 0], [-0.24, h + 0.15, 0]], [[0.12, 0], [0.12, 0.16], [0.09, 0.17], [0.06, 0.12], [0.02, 0.08], [0, 0.07], [0, 0]], { up: [0, 0, 1], caps: true })
  if (H - h > 0.75) { panel(b, 0.05, h + 0.36, w - 0.1, H - h - 0.62) }
  b.tint(OAK); sweep(b, [[w, H - 0.2, 0], [0, H - 0.2, 0]], [[0.2, 0.17], [0.17, 0.17], [0.13, 0.13], [0.1, 0.085], [0.06, 0.05], [0.02, 0.02], [0, 0]], { up: [0, 0, 1] })
  if (leaves) for (const m of [0, 1]) b.at(m ? w - 0.02 : 0.02, 0, 0.02, () => {
    // Glazed leaf folded into the room.
    const W = 0.74, t = 0.022
    b.use('stair/oak', OAK_L)
    for (const [x0, x1, y0, y1] of [[0, 0.09, 0.02, 2.12], [W - 0.09, W, 0.02, 2.12], [0.09, W - 0.09, 0.02, 0.22], [0.09, W - 0.09, 0.8, 0.92], [0.09, W - 0.09, 2.0, 2.12]]) b.box(x0, x1, y0, y1, -t, t, { cut: 1.2 })
    b.box(0.09, W - 0.09, 0.22, 0.8, -0.01, 0.01, { skip: 'xXyY' })
    if (b.q.tier) for (const r of [0, 1]) b.at(r ? W : 0, 0, r ? -0.01 : 0.01, () => panel(b, 0.13, 0.27, W - 0.26, 0.48), r * PI)
    b.use('glass', 0xffffff).box(0.09, W - 0.09, 0.92, 2.0, -0.004, 0.004, { skip: 'xXyYz' })
    b.use('stair/gilt'); for (const s of [-1, 1]) { b.box(W - 0.065, W - 0.025, 0.95, 1.2, s * t - 0.003, s * t + 0.003); b.ball(W - 0.045, 1.04, s * (t + 0.03), 0.022, 8) }
    for (const x of [0.29, 0.45]) b.rod([x, 0.92, 0], [x, 2, 0], 0.006, 4)
  }, -PI / 2)
}

/** Three lifts behind bronze gates. Frame origin at floor centre, z towards the hall. */
function lifts(b: Builder, H: number) {
  const W = 2.6, gw = 1.06, gh = 2.12, t = b.q.tier
  b.use('stair/oak', 0xd8c8b4)
  const cs = [-1.6, 0, 1.6]
  b.face([-W, gh, 0], [W * 2, 0, 0], [0, H - gh, 0], 0.8)
  let x = -W
  for (const c of [...cs, W + gw / 2]) { const e = c - gw / 2; b.face([x, 0, 0], [e - x, 0, 0], [0, gh, 0], 1); pilaster(b, x === -W ? x + 0.16 : (x + e) / 2 + (c > W ? 0.1 : 0), H - 0.17, x === -W || c > W ? 0.24 : 0.3); b.use('stair/oak', 0xd8c8b4); x = c + gw / 2 }
  for (const m of [-1, 1]) b.at(m * W, 0, 0, () => { b.use('stair/oak', OAK_D); if (m > 0) b.face([0, 0, 0], [0, 0, -0.6], [0, H, 0]); else b.face([0, 0, -0.6], [0, 0, 0.6], [0, H, 0]) })
  b.use('stair/oak', OAK); sweep(b, [[W, H - 0.2, 0], [-W, H - 0.2, 0]], [[0.2, 0.17], [0.17, 0.17], [0.13, 0.13], [0.1, 0.085], [0.06, 0.05], [0.02, 0.02], [0, 0]], { up: [0, 0, 1], caps: true })
  for (const c of cs) b.at(c, 0, 0, () => {
    const g = gw / 2, D = 1.25
    // The car: panelled, mirrored, lamp in the ceiling.
    b.use('stair/oak', OAK)
    b.face([-g, 0, -D], [gw, 0, 0], [0, gh, 0], 0.6); b.face([-g, 0, 0], [0, 0, -D], [0, gh, 0], 0.6); b.face([g, 0, -D], [0, 0, D], [0, gh, 0], 0.6)
    b.at(0, 0, -D, () => { panel(b, -g + 0.1, 0.15, gw - 0.2, 0.65, 0xb08c6c); b.use('steel', 0xc8d0d4).face([-g + 0.16, 0.98, 0.006], [gw - 0.32, 0, 0], [0, 0.9, 0]); b.use('stair/gilt'); frame(b, -g + 0.14, 0.96, gw - 0.28, 0.94) })
    b.use('matte', 0x5a1c1e).face([-g, 0.006, 0], [gw, 0, 0], [0, 0, -D], 0.6); b.use('matte', 0xe8dcc0).face([-g, gh, -D], [gw, 0, 0], [0, 0, D], 0.6)
    b.use('window', 0xffe4b8).ball(0, gh - 0.02, -0.6, 0.1, b.seg(12, 8), 0.6)
    b.lamp(0, gh - 0.35, -0.5, 0.8, 0xffcf96, 2.8)
    b.use('stair/oak', OAK_L); sweep(b, [[-g, 0, 0], [-g, gh, 0], [g, gh, 0], [g, 0, 0]], [[0, 0], [0, 0.06], [-0.04, 0.07], [-0.1, 0.045], [-0.1, 0]], { up: [0, 0, 1] })
    // Folding lattice gate.
    b.use('stair/gilt', 0xe8dcc0)
    const n = 6, s = t > 1 ? 5 : 3, w = gw / n
    for (let i = 0; i <= n; i++) b.rod([-g + i * w, 0.04, -0.05], [-g + i * w, gh - 0.03, -0.05], 0.009, s)
    const rows = t ? 5 : 3, rh = (gh - 0.1) / rows
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const y = 0.06 + j * rh, a = -g + i * w; b.rod([a, y, -0.045], [a + w, y + rh, -0.045], 0.006, s > 3 ? 4 : 3); b.rod([a + w, y, -0.055], [a, y + rh, -0.055], 0.006, s > 3 ? 4 : 3) }
    b.box(-0.05, 0.05, 0.95, 1.12, -0.04, -0.015); b.ball(0.02, 1.04, 0.005, 0.02, 7)
    // Floor indicator: half dial with a pointer.
    b.use('stair/gilt').at(0, gh + 0.17, 0.012, () => {
      const a = Array.from({ length: 13 }, (_, i) => [cos((i / 12) * PI) * 0.19, sin((i / 12) * PI) * 0.19, 0] as P3)
      sweep(b, a, [[0.02, 0], [0.02, 0.02], [-0.01, 0.03], [-0.02, 0]], { up: [0, 0, 1], closed: true })
      b.use('paint', 0xf0e6ca); for (let i = 0; i < 12; i++) facet(b, [0, 0, 0.004], [a[i][0], a[i][1], 0.004], [a[i + 1][0], a[i + 1][1], 0.004])
      b.tint(0x2a2018); for (let i = 1; i < 6; i++) b.at(0, 0, 0.006, () => b.box(-0.006, 0.006, 0.13, 0.165, 0, 0.002, { skip: 'z' }), 0, 0, (i / 6 - 0.5) * PI)
      b.at(0, 0, 0.012, () => b.box(-0.006, 0.006, 0, 0.13, 0, 0.004), 0, 0, -0.52)
    })
  })
}

/** Daylight that falls through the dome and the vestibule doors, per vertex, shaded by the gallery slab. */
function* daylight(b: Builder): Generator<void> {
  const S: [number, number][] = []
  for (const [r, n] of [[0.3, 3], [0.8, 6]]) for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + r; S.push([DOME.x + cos(a) * r * DOME.rx, sin(a) * r * DOME.rz]) }
  const gain = b.q.tier ? 4 : 2, base = b.q.tier ? 0.3 : 0.16, area = PI * DOME.rx * DOME.rz / S.length, y = C + 0.6
  for (const k of b['buckets'].values()) for (let i = 0; i < k.n; i++) {
    if (i % 2048 === 2047) yield
    const px = k.pos[i * 3], py = k.pos[i * 3 + 1], pz = k.pos[i * 3 + 2], nx = k.nor[i * 4] / 127, ny = k.nor[i * 4 + 1] / 127, nz = k.nor[i * 4 + 2] / 127
    let e = 0
    for (const [sx, sz] of S) {
      const dx = sx - px, dy = y - py, dz = sz - pz
      if (dy < 0.05) { e += 0.012; continue }
      if (py < U + 0.02) {
        const f = (G - py) / dy, hx = px + dx * f, hz = abs(pz + dz * f)
        if (hx < XC || hx > XW || hz > (hx < XG ? WZ : FZ)) continue
      }
      const d2 = dx * dx + dy * dy + dz * dz + 0.6, d = sqrt(d2)
      e += max(0, (dx * nx + dy * ny + dz * nz) / d * 0.85 + 0.15) * (dy / d) * area / (PI * d2)
    }
    // Open vestibule doors.
    for (const s of [-1, 1]) for (const f of [A, G]) {
      const dx = 41 - px, dy = f + 1.2 - py, dz = s * 7.3 - pz, d2 = dx * dx + dy * dy + dz * dz + 0.5
      if (abs(dy) < 2 && d2 < 30) e += max(0.05, (dx * nx + dy * ny + dz * nz) / sqrt(d2)) * 0.55 / d2
    }
    k.sky[i] = min(255, (base + e * gain) * 255)
  }
}

const mix = new T.Color(), warm = new T.Color(1.45, 1.0, 0.54)
const TINT: Record<string, [T.Color, T.Color, number]> = {
  // Glass by daylight for dome and side windows, share of lamp light behind it.
  day: [new T.Color(1.02, 1.08, 1.12), new T.Color(1.05, 1.08, 1.05), 0.12], dusk: [new T.Color(0.42, 0.36, 0.42), new T.Color(0.5, 0.34, 0.26), 0.62], night: [new T.Color(0.012, 0.018, 0.035), new T.Color(0.008, 0.013, 0.03), 0.72],
}

export const stair: Zone = {
  id: 'stair', label: 'Große Freitreppe', bounds: [[30, 43, A, C, -7.2, 7.2]], margin: 27, seen: (p, from) => (from === 'lounge' && p.z < -4.6 + Math.max(0, 21.2 - p.x) * 0.27) || (from === 'radio' && p.z < -6) || (from === 'deck' && p.x > 18 && p.x < 55 && (p.y > 17.5 || (p.x > 36 && p.x < 46))),
  *build(b: Builder, ctx: Ctx) {
    const t = b.q.tier, cf = [1.2, 0.85, 0.6, 0.45][t]
    const mir = (fn: (m: number) => void) => { for (const m of [1, -1]) b.at(0, 0, 0, () => fn(m), 0, 0, 0, [1, 1, m]) }
    if (t < 2) { const m = b.mats.get('stair/iron'); m.alphaTest = 0.32 }
    b.cutDefault = [2, 1.4, 0.9, 0.7][t]

    // ---- floors and ceilings --------------------------------------------------------
    b.use('stair/tile').face([X0, A, Z], [X1 - X0, 0, 0], [0, 0, -2 * Z], cf, false, X0, -Z)
    b.tint(0x8a7868); for (const s of [-1, 1]) for (const y of [A, G]) b.face([40.2, y, s > 0 ? 7.22 : -Z], [1.6, 0, 0], [0, 0, -0.12])
    for (const [x0, x1, z0, z1] of SLAB) {
      b.use('stair/tile').face([x0, G, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], cf, false, x0, -z1)
      b.use('matte', 0xeee4cc).face([x0, U, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], cf)
    }
    mir(() => {
      const arc = wellCorner(b.seg(8, 5))
      for (const y of [G, U]) {
        if (y === G) b.use('stair/tile'); else b.use('matte', 0xeee4cc)
        b.begin(XW, y, FZ)
        const n = y === G ? 1 : -1, c = b.v(XW, y, FZ, 0, n, 0, XW, -FZ), f = arc.map(p => b.v(p[0], y, p[2], 0, n, 0, p[0], -p[2]))
        for (let i = 0; i < f.length - 1; i++) if (n > 0) b.tri(c, f[i + 1], f[i]); else b.tri(c, f[i], f[i + 1])
      }
    })
    yield
    // Upper ceiling with the oval opening.
    {
      const n = b.seg(56, 32), ang = Array.from({ length: n }, (_, i) => (i / n) * PI * 2)
      for (const [x, z] of [[X1, Z], [X0, Z], [X0, -Z], [X1, -Z]]) { const a = Math.atan2(z / DOME.rz, (x - DOME.x) / DOME.rx); ang.push(a < 0 ? a + PI * 2 : a) }
      ang.sort((p, q) => p - q); ang.push(PI * 2)
      const K = t ? 4 : 3
      b.use('matte', 0xf2e9d4).sheet(Array.from({ length: K + 1 }, (_, j) => ang.map(a => {
        const c = cos(a) * DOME.rx, s = sin(a) * DOME.rz, k = min(c > 0 ? (X1 - DOME.x) / c : c < 0 ? (X0 - DOME.x) / c : 99, abs(s) > 1e-6 ? Z / abs(s) : 99), q = 1 + (k - 1) * (j / K)
        return [DOME.x + c * q, C, s * q] as P3
      })), true)
      const oval = (k: number, y: number, m = b.seg(64, 32)): P3[] => Array.from({ length: m }, (_, i) => { const a = (i / m) * PI * 2; return [DOME.x + cos(a) * DOME.rx * k, y, sin(a) * DOME.rz * k] })
      b.use('stair/oak', OAK_L); sweep(b, oval(1, C), [[-0.24, 0], [-0.24, -0.04], [-0.17, -0.07], [-0.1, -0.05], [-0.04, -0.1], [0.05, -0.08], [0.06, -0.03], [0.02, 0]], { closed: true })
      b.use('stair/carve', OAK_L); sweep(b, oval(1, C), [[0.02, -0.02], [0.02, 0.23]], { closed: true, fit: true })
      b.use('stair/gilt'); sweep(b, oval(1, C + 0.22), [[0, 0], [0.07, 0.01], [0.075, 0.035], [0.05, 0.055], [-0.02, 0.06]], { closed: true })
      const dn = t ? b.seg(60, 36) : 24; b.use('stair/gilt'); for (let i = 0; i < dn; i++) { const a = (i / dn) * PI * 2; b.ball(DOME.x + cos(a) * (DOME.rx + 0.1), C - 0.066, sin(a) * (DOME.rz + 0.1), 0.026, t > 1 ? 6 : 4) }
      // Glass shell, seen from below; brighter towards the crown where the lamps hang.
      const bays = 16, per = t > 1 ? 4 : t ? 3 : 2, rows = t > 1 ? 14 : 8, P = (a: number, e: number, k = 1): P3 => { const c = cos(e) ** 0.86; return [DOME.x + cos(a) * DOME.rx * c * k, DOME.y + sin(e) * DOME.h * k, sin(a) * DOME.rz * c * k] }
      b.use('stair/dome').begin(DOME.x, DOME.y, 0)
      const id: number[][] = []
      for (let j = 0; j <= rows; j++) {
        const e = (j / rows) * 1.5, g = Math.round(255 * (0.55 + 0.45 * sin(e))); id.push([]); b.tint((g << 16) | (Math.round(g * 0.985) << 8) | Math.round(g * 0.95))
        for (let i = 0; i <= bays * per; i++) { const p = P((i / (bays * per)) * PI * 2, e); id[j].push(b.v(p[0], p[1], p[2], 0, -1, 0, i / per, j / rows)) }
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < bays * per; i++) { b.tri(id[j][i], id[j][i + 1], id[j + 1][i + 1]); b.tri(id[j][i], id[j + 1][i + 1], id[j + 1][i]) }
      b.use('stair/gilt', 0x9a7c4c)
      for (let i = 0; i < bays; i++) b.tube(Array.from({ length: t > 1 ? 11 : 6 }, (_, j) => P((i / bays) * PI * 2, (j / (t > 1 ? 10 : 5)) * 1.5, 0.99)), q => 0.03 - 0.012 * q, t > 1 ? 6 : 4)
      for (const e of [0.5, 0.98]) b.tube(Array.from({ length: b.seg(48, 32) }, (_, i, ) => P((i / b.seg(48, 32)) * PI * 2, e, 0.988)), 0.018, t > 1 ? 6 : 4, true)
      b.at(DOME.x, DOME.y + DOME.h, 0, () => { b.use('stair/gilt'); turn(b, [[0.02, -0.16], [0.09, -0.13], [0.13, -0.07], [0.3, -0.06], [0.42, -0.02], [0.44, 0.02]], b.seg(24, 14)); b.at(0, -0.1, 0, () => lustre(b)) })
    }
    yield
    // Plaster mouldings: gallery ceiling and the soffit of the gallery.
    const coffer = (y: number, x: number, z: number, w: number, d: number) => b.at(x, y, z, () => { b.use('matte', 0xfff6e2); sweep(b, [[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]], [[0.05, 0], [0.045, 0.03], [0.015, 0.045], [-0.02, 0.03], [-0.05, 0]], { up: [0, 0, 1], closed: true, cut: t ? 1.2 : 2.4 }) }, 0, PI / 2)
    for (const z of [-6.75, 4.45]) for (const x of [30.5, 33.0, 35.5]) coffer(C, x, z, 2.2, 2.3)
    for (const z of [-6.75, -2.1, 2.45]) coffer(C, 40.1, z, 2.5, z === -2.1 ? 4.2 : 4.3)
    for (const z of [-6.8, 4.2]) for (const x of [32.2, 34.6]) coffer(U, x, z, 2.1, 2.55)
    for (const z of [-6.8, 2.75]) coffer(U, 37.2, z, 2.9, 4.05)
    for (const z of [-6.8, 1.0 - 3.1, 2.75]) coffer(U, 40.75, z, 1.5, z === -2.1 ? 4.2 : 4.05)
    // Well edge.
    {
      const c = b.seg(8, 5), well: P3[] = [[XC - 0.05, G, WZ], [XG, G, WZ], [XG, G, FZ], ...wellCorner(c), ...wellCorner(c, -1).reverse(), [XG, G, -FZ], [XG, G, -WZ], [XC - 0.05, G, -WZ]]
      b.use('stair/oak', OAK_L); sweep(b, well, [[0.07, 0.022], [-0.05, 0.022], [-0.065, 0.005], [-0.05, -0.02], [-0.02, -0.03]], { cut: 1 })
      b.use('stair/carve', OAK_L); sweep(b, well, [[-0.02, -0.03], [-0.02, -0.25]], { cut: 1, fit: true })
      b.use('stair/oak', OAK_L); sweep(b, well, [[-0.02, -0.24], [-0.05, -0.26], [-0.05, -0.3], [0.05, -0.31], [0.09, -0.28]], { cut: 1 })
    }
    yield

    // ---- walls ----------------------------------------------------------------------
    const HA = U - A, HG = C - G, pn = (n: number, w: number, win: number[] = []): Bay[] => Array.from({ length: n }, (_, i) => ({ w, kind: win.includes(i) ? 'window' : 'panel' }))
    for (const m of [1, -1]) {
      b.at(0, 0, 0, () => {
        for (const [y, H] of [[A, HA], [G, HG]]) {
          b.at(X0, y, -Z, () => wainscot(b, [...pn(6, 1.63, y === G ? [1, 4] : []), { w: 0.32, kind: 'plain' }], H, 1))
          b.at(40.2, y, -Z, () => doorway(b, 1.6, H, true))
          b.at(41.8, y, -Z, () => wainscot(b, [{ w: 0.3, kind: 'plain' }, { w: 0.8 }], H, 2))
        }
      }, 0, 0, 0, [1, 1, m])
      yield
    }
    b.at(X0, A, Z, () => { wainscot(b, [...pn(7, 1.74), { w: 0.32, kind: 'plain' }], HA, 1); b.at(12.5, 0, 0, () => doorway(b, 1.3, HA, false)); b.at(13.8, 0, 0, () => wainscot(b, [{ w: 0.4, kind: 'plain' }], HA, 0)) }, PI / 2)
    b.at(X0, G, Z, () => wainscot(b, pn(8, 1.775), HG), PI / 2)
    yield
    b.at(X1, A, 0, () => { b.at(-Z, 0, 0, () => wainscot(b, pn(3, 1.5), HA, 1)); b.at(Z - 4.5, 0, 0, () => wainscot(b, pn(3, 1.5), HA, 2)) }, -PI / 2)
    b.at(X1, G, -Z, () => wainscot(b, pn(8, 1.775), HG), -PI / 2)
    b.at(42.35, A, 0, () => lifts(b, HA), -PI / 2)
    // Rear of the clock wall: passage below, parapet above.
    b.at(XC - 0.15, A, -WZ, () => wainscot(b, pn(5, WZ * 2 / 5), HA), -PI / 2)
    b.at(XC - 0.15, G, -WZ, () => { b.use('stair/oak', OAK_D).face([0, 0, 0], [WZ * 2, 0, 0], [0, 1, 0]); for (let i = 0; i < 5; i++) panel(b, 0.1 + i * 1.535, 0.14, 1.4, 0.74) }, -PI / 2)
    yield

    // ---- landing and clock ------------------------------------------------------------
    b.at(XC, L, 0, () => honourAndGlory(b, 3.72, G + 1 - L), PI / 2)
    b.use('stair/oak', OAK_L); for (const m of [-1, 1]) sweep(b, [[XC - 0.07, G + 0.98, m * 1.26], [XC - 0.07, G + 0.98, m * WZ]], [[0.13, 0], [0.14, 0.03], [0.12, 0.06], [0.05, 0.075], [-0.05, 0.075], [-0.12, 0.06], [-0.14, 0.03], [-0.13, 0]], { caps: true, cut: 0.8 })
    const cy = L + CLOCK_Y
    for (const [name, l, w, z] of [['stair-hour', 0.155, 0.02, 0.092], ['stair-minute', 0.225, 0.013, 0.099]] as const) b.part(name, XC + z, cy, 0, () => {
      b.use('paint', 0x17130f).prism([[-w * 0.35, -0.05], [w * 0.35, -0.05], [w * 0.5, l * 0.55], [w * 1.15, l * 0.68], [0, l], [-w * 1.15, l * 0.68], [-w * 0.5, l * 0.55]], 0.004)
      b.use('stair/gilt').at(0, 0, 0.004, () => b.ball(0, 0, 0, 0.016, 8))
    }, PI / 2)
    b.use('stair/oak', 0xd2b494).face([XC, L, WZ], [XL - XC + 0.025, 0, 0], [0, 0, -2 * WZ], cf, true)
    b.at((XC + XL) / 2 + 0.05, L, 0, () => rug(b, 3.6, 1.35), 0)
    yield

    // ---- flights ------------------------------------------------------------------------
    const nose = (x: number, y: number, z0: number, z1: number, s: number) => { b.use('stair/gilt', 0xf4e2bc); sweep(b, s > 0 ? [[x, y, z1], [x, y, z0]] : [[x, y, z0], [x, y, z1]], [[0.028, -0.034], [0.034, -0.012], [0.026, 0.002], [-0.012, 0.003]], {}) }
    for (let i = 0; i < 9; i++) {
      const y = A + 0.16 * (i + 1), x = XB - 0.31 * i, e = i < 2 ? 0.44 - i * 0.2 : 0, r = 0.165, w = CW + max(0, e - r)
      b.use('stair/oak', 0xcdb498).face([x, y - 0.16, w], [0, 0, -2 * w], [0, 0.16, 0], cf, true)
      if (i < 8) b.tint(0xf0dcc2).face([x - 0.31, y, w], [0.33, 0, 0], [0, 0, -2 * w], cf, true)
      nose(x, y, -w, w, 1)
      if (e) for (const m of [-1, 1]) { b.use('stair/oak', 0xe8d2b6).cyl(x - r + 0.02, y - 0.16, m * w, r, r, 0.16, b.seg(18, 10)); b.box(x - 0.5, x - r, y - 0.16, y, m > 0 ? CW : -w - r, m > 0 ? w + r : -CW, { skip: 'xy' }) }
    }
    const art = ironwork(t > 2 ? 8 : 6)
    const flower = b.proto(() => {
      // Unit flower facing both ways along z: six ridged petals around a boss.
      b.use('stair/gilt').at(0, 0, 0, () => b.ball(0, 0, 0, 1, t > 2 ? 8 : 5), 0, 0, 0, [0.3, 0.3, 0.42])
      for (let i = 0; i < 6; i++) for (const f of [0, PI]) b.at(0, 0, 0, () => b.at(0, 0, 0, () => {
        const q: P3[] = [[0, 0.15, 0.05], [0.3, 0.68, 0], [0, 1.05, -0.05], [-0.3, 0.68, 0]], e: P3 = [0, 0.62, 0.24]
        for (let j = 0; j < 4; j++) facet(b, e, q[j], q[(j + 1) % 4])
      }, 0, 0, i * PI / 3), f)
    })
    const slope = 0.16 / 0.3, base = (x: number) => L + slope * (x - XL), XA = 34.95
    /** Upright strip following the side flight between two heights above its base line, facing +z or -z. */
    const band = (x0: number, x1: number, z: number, lo: (x: number) => number, hi: (x: number) => number, out: boolean) => {
      const nx = max(1, Math.ceil((x1 - x0) / 0.7)), ny = t ? 3 : 2
      b.sheet(Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / nx; return [x, lo(x) + (hi(x) - lo(x)) * j / ny, z] as P3 })), !out)
    }
    mir(() => {
      for (let i = 0; i < 11; i++) {
        const y = L + 0.16 * (i + 1), x = XL + 0.3 * i
        b.use('stair/oak', 0xcdb498).face([x, y - 0.16, S0 - 0.03], [0, 0, S1 - S0 + 0.06], [0, 0.16, 0], cf, true)
        b.tint(0xf0dcc2).face([x - 0.02, y, S1 + 0.03], [0.32, 0, 0], [0, 0, S0 - S1 - 0.06], cf, true)
        nose(x, y, S0 - 0.03, S1 + 0.03, -1)
      }
      // Closed strings, moulded on both faces.
      const lo = (x: number) => base(x) - 0.24, hi = (x: number) => base(x) + 0.24
      b.use('stair/oak', OAK)
      for (const [z, w] of [[S0 - 0.08, 0.08], [S1, 0.08]]) {
        band(XL, XG, z + w, lo, hi, true); band(XL, XG, z, lo, hi, false)
        b.face([XL, base(XL) + 0.24, z + w], [XG - XL, slope * (XG - XL), 0], [0, 0, -w])
        for (const [zz, up] of [[z + w, 1], [z, -1]] as const) for (const d of [-0.2, 0.18]) {
          const q: P3[] = [[XL, base(XL) + d, zz], [XG, base(XG) + d, zz]]
          sweep(b, up > 0 ? q : [q[1], q[0]], [[0.028, 0], [0.024, 0.018], [0, 0.024], [-0.024, 0.012], [-0.028, 0]], { up: [0, 0, up], cut: 1.2 })
        }
      }
      // Soffit with a sunk panel, over an alcove.
      b.tint(OAK_D).face([XL, base(XL) - 0.24, S0 - 0.08], [XG - XL, slope * (XG - XL), 0], [0, 0, S1 - S0 + 0.16], cf)
      b.at(XG, base(XG) - 0.24, S1, () => { const l = hypot(XG - XA, slope * (XG - XA)); b.at(0, 0, 0, () => { b.use('stair/oak'); panel(b, 0.2, 0.08, l - 0.35, S1 - S0 - 0.16, OAK_L) }, PI, PI / 2) }, 0, 0, Math.atan(slope))
      // Panelled block below landing and lower part of the flight.
      const top = (x: number) => (x < XL ? L : base(x) - 0.2)
      b.use('stair/oak', 0xd8c8b4)
      band(XC - 0.15, XL, WZ - 0.02, () => A, top, true); band(XL, XA, WZ - 0.02, () => A, top, true); band(XL, XA, S0 - 0.09, () => A, x => base(x) - 0.2, false)
      b.at(XC - 0.15, A, WZ - 0.02, () => {
        for (const [x, w] of [[0.1, 0.92], [1.1, 0.92], [2.1, 0.96]]) { b.use('stair/oak'); panel(b, x, 0.26, w, 0.88) }
        b.use('stair/oak', 0xb59d84); sweep(b, [[3.2, 0, 0], [0, 0, 0]], [[0.2, 0], [0.2, 0.012], [0.17, 0.03], [0.15, 0.04], [0, 0.04]], { up: [0, 0, 1], caps: true })
      })
      b.use('stair/oak', OAK_L); sweep(b, [[XC - 0.15, L - 0.12, WZ - 0.02], [XL + 0.03, L - 0.12, WZ - 0.02]], [[0.02, 0], [0.02, 0.03], [-0.03, 0.05], [-0.09, 0.045], [-0.12, 0]], { up: [0, 0, 1], cut: 1 })
      // Landing balustrade above the block, back wall of the alcove.
      b.at(XA, A, S1 + 0.08, () => { const w = S1 - S0 + 0.16; b.use('stair/oak', 0xd8c8b4).face([0, 0, 0], [w, 0, 0], [0, base(XA) - A - 0.2, 0], cf); panel(b, 0.12, 0.26, w - 0.24, 0.6); panel(b, 0.12, 1.0, w - 0.24, 0.72, OAK_L) }, PI / 2)
      b.use('stair/oak', OAK)
      band(33.4, XB - 0.1, CW + 0.08, () => A - 0.3, x => A + 0.24 + (XB - x) * 0.516, true)
      b.face([XB - 0.05, A + 0.26, CW + 0.08], [0, 0, -0.1], [XL - XB, (XB - XL) * 0.516, 0]); b.face([XL, L + 0.29, CW - 0.02], [XB - XL, -(XB - XL) * 0.516, 0], [0, -0.3, 0])
      const cl = (x: number) => A + 0.2 + (XB - x) * 0.516
      balustrade(b, [[XB - 0.1, cl(XB - 0.1), CW + 0.03], [XL + 0.05, cl(XL + 0.05), CW + 0.03]], flower, art)
      const sl = (x: number) => base(x) + 0.2
      balustrade(b, [[XL + 0.12, sl(XL + 0.12), S0 - 0.04], [XG - 0.08, sl(XG - 0.08), S0 - 0.04]], flower, art)
      balustrade(b, [[XL + 0.12, sl(XL + 0.12), S1 + 0.04], [XG - 0.08, sl(XG - 0.08), S1 + 0.04]], flower, art)
      balustrade(b, [[XC + 0.1, L, S1 + 0.04], [XL - 0.1, L, S1 + 0.04]], flower, art)
      balustrade(b, [[XC + 0.2, G, WZ + 0.12], [XG + 0.06, G, WZ + 0.12]], flower, art)
      newel(b, XB - 0.12, A + 0.16, CW + 0.18, 1.08); newel(b, XL, L, S0 - 0.12, 1.3, 0.24); newel(b, XL, L, S1 + 0.04, 1.3, 0.2)
      newel(b, XG, G, S0 - 0.06, 1.16, 0.23)
    })
    yield
    {
      const cl = (x: number) => A + 0.17 + (XB - x) * 0.516, c = b.seg(8, 5)
      balustrade(b, [[XB + 0.02, cl(XB + 0.02), 0], [XL + 0.05, cl(XL + 0.05), 0]], flower, art)
      newel(b, XL, L, 0, 1.06, 0.2, false)
      balustrade(b, [[XG, G, FZ], ...wellCorner(c), ...wellCorner(c, -1).reverse(), [XG, G, -FZ]], flower, art)
      newel(b, XB + 0.17, A, 0, 1.16, 0.32, false)
      b.at(XB + 0.17, A + 1.18, 0, () => cherub(b), -0.25)
    }
    yield
    mir(() => { column(b, XC - 0.02, A, WZ + 0.2, HA); column(b, XC - 0.02, G, WZ + 0.2, HG); column(b, XG + 0.12, A, WZ + 0.18, HA); column(b, XG + 0.12, G, WZ + 0.18, HG); column(b, XW + 0.12, A, FZ + 0.12, HA); column(b, XW + 0.12, G, FZ + 0.12, HG); column(b, XG + 0.02, A, S0 - 0.02, HA) })
    yield

    // ---- lights ---------------------------------------------------------------------------
    const lampBowl = b.proto(() => bowl(b)), hang = (x: number, y: number, z: number, i: number, r = 5.5) => { b.stamp(lampBowl, x, y, z); b.lamp(x, y - 0.42, z, i * 0.8, 0xffd8ac, r) }
    mir(() => {
      hang(33.25, U, 5.5, 0.62); hang(35.65, U, 5.5, 0.62); hang(38.65, U, 4.75, 0.66); hang(41.5, U, 4.75, 0.6)
      hang(31.6, C, 5.6, 0.62); hang(34.1, C, 5.6, 0.62); hang(36.6, C, 5.6, 0.62); hang(41.35, C, 4.6, 0.7)
      b.lamp(DOME.x + 2.6, C - 0.25, 2.1, 0.52, 0xffdcb0, 8); b.lamp(DOME.x - 2.6, C - 0.25, 2.1, 0.52, 0xffdcb0, 8)
    })
    hang(41.5, U, 0, 0.5); hang(41.35, C, 0, 0.6); hang(30.95, U, 0, 0.45); hang(30.95, U, -5.4, 0.4); hang(30.95, U, 5.4, 0.4)
    b.lamp(DOME.x, C - 0.5, 0, 0.72, 0xffdfb8, 9.5); b.lamp(XB + 0.25, A + 2.2, 0, 0.42, 0xffbe74, 4.5)
    const arm = b.proto(() => sconce(b)), wallLamp = (x: number, y: number, z: number, ry: number, i = 0.17) => { b.stamp(arm, x + sin(ry) * 0.06, y, z + cos(ry) * 0.06, ry); b.lamp(x + sin(ry) * 0.3, y + 0.15, z + cos(ry) * 0.3, i, 0xffcf98, 2.6) }
    for (const y of [A + 1.85, G + 1.95]) { for (const i of [1, 3, 5]) { wallLamp(X0 + 1.63 * i, y, -Z, 0); wallLamp(X0 + 1.63 * i, y, Z, PI) } }
    for (const z of [-1.775, 1.775, -5.325, 5.325]) { wallLamp(X1, G + 1.95, z, -PI / 2); if (abs(z) < 2) wallLamp(X0, G + 1.95, z, PI / 2) }
    for (const m of [-1, 1]) wallLamp(XC, L + 1.55, m * 1.36, PI / 2, 0.09)
    yield

    // ---- furniture ---------------------------------------------------------------------------
    const green = 0x7f9a78, rose = 0xb06a62, chair = b.proto(() => seat(b, 0.8, green)), sofa = b.proto(() => seat(b, 1.75, green)), chairR = b.proto(() => seat(b, 0.8, rose)), sofaR = b.proto(() => seat(b, 1.75, rose)), tb = b.proto(() => table(b))
    const put = (p: typeof chair, x: number, y: number, z: number, ry: number, w: number, d: number, h = 0.95) => { b.stamp(p, x, y, z, ry); const s = abs(sin(ry)) > 0.7; b.solid(x - (s ? d : w) / 2, x + (s ? d : w) / 2, y, y + h, z - (s ? w : d) / 2, z + (s ? w : d) / 2) }
    const palms = [1, 2].map(i => b.proto(() => palm(b, i))), pot = (i: number, x: number, y: number, z: number, s = 1) => { b.stamp(palms[i % 2], x, y, z, i * 1.7, s); b.solid(x - 0.22, x + 0.22, y, y + 1.2, z - 0.22, z + 0.22) }
    for (const m of [-1, 1]) {
      const ry = m > 0 ? PI : 0
      put(sofa, 36.0, A, m * 6.62, ry, 1.75, 0.72); put(chair, 34.35, A, m * 6.6, ry, 0.8, 0.72); put(tb, 37.3, A, m * 6.6, 0, 0.6, 0.6, 0.7); put(chair, 38.25, A, m * 6.6, ry, 0.8, 0.72)
      pot(m > 0 ? 0 : 1, 33.4, A, m * 6.35, 1); pot(m > 0 ? 3 : 2, 42.45, A, m * 6.35, 0.95)
      put(chair, 35.55, A, m * 3.08, PI / 2, 0.8, 0.72)
      b.at(36.1, A, m * 5.35, () => rug(b, 1.75, 4.4), PI / 2)
      put(m > 0 ? chairR : sofaR, m > 0 ? 38.6 : 37.4, G, m * 6.62, ry, m > 0 ? 0.8 : 1.75, 0.72); put(chairR, m > 0 ? 34.3 : 34.7, G, m * 6.6, ry, 0.8, 0.72); if (m < 0) put(tb, 35.75, G, m * 6.62, 0, 0.6, 0.6, 0.7)
      pot(m > 0 ? 1 : 2, 39.4, G, m * 5.95, 0.8); pot(m > 0 ? 2 : 1, 30.6, G, m * 5.95, 0.8); pot(m > 0 ? 1 : 0, 42.45, G, m * 5.95, 0.8)
      b.at(35.2, G, m * 5.55, () => rug(b, 1.8, 4.6), PI / 2)
      yield
    }
    b.stamp(b.proto(() => piano(b)), 36.4, G, 6.74, PI); b.solid(35.65, 37.15, G, G + 1.2, 6.35, 7.1)
    put(sofaR, 42.48, G, 0, -PI / 2, 1.75, 0.72); put(tb, 42.5, G, 1.35, 0, 0.6, 0.6, 0.7); put(tb, 42.5, G, -1.35, 0, 0.6, 0.6, 0.7)
    b.at(41.3, A, 0, () => rug(b, 1.5, 3.9))
    b.at(X1 - 0.03, A + 1.2, 4.17, () => noticeBoard(b, 1.3, 0.95), -PI / 2)
    yield

    // ---- walking -----------------------------------------------------------------------------------
    b.floor(X0 - 0.1, 43, -7.2, 7.2, A, A, 'x', 'stone')
    b.floor(XC, XL, -WZ, WZ, L); b.floor(XL, XB, -CW - 0.1, CW + 0.1, L, A); for (const m of [-1, 1]) b.floor(XL, XG, m > 0 ? S0 - 0.1 : -WZ, m > 0 ? WZ : 0.1 - S0, L, G)
    for (const [x0, x1, z0, z1] of SLAB) b.floor(x0 === X0 ? X0 - 0.1 : x0, x1 === X1 ? 43 : x1, z0 === -Z ? -7.2 : z0, z1 === Z ? 7.2 : z1, G, G, 'x', 'stone')
    for (const m of [-1, 1]) {
      b.floor(XW - R, XW, min(m * (FZ - R), m * FZ), max(m * (FZ - R), m * FZ), G)
      b.wall(X0, m * Z, 40.2, m * Z, A, C); b.wall(41.8, m * Z, 43, m * Z, A, C)
      b.wall(XC, m * (S1 + 0.06), XL, m * (S1 + 0.06), A, L + 1); b.wall(XL, m * (S1 + 0.06), XA, m * (S1 + 0.06), A, G + 1); b.wall(XA, m * (S1 + 0.06), XG, m * (S1 + 0.06), A + 1.8, G + 1); b.wall(XC, m * WZ, XG, m * WZ, G, G + 1)
      b.wall(XL, m * (S0 - 0.12), XB - 0.1, m * (S0 - 0.12), A, G + 1); b.wall(XB - 0.1, m * (S0 - 0.12), XG, m * (S0 - 0.12), A + 1.8, G + 1)
      b.wall(XA, m * S0, XA, m * WZ, A, L); b.wall(XG, m * FZ, XW - R, m * FZ, G, G + 1)
      const c = wellCorner(3, m); for (let i = 0; i < 3; i++) b.wall(c[i][0], c[i][2], c[i + 1][0], c[i + 1][2], G, G + 1)
      b.wall(42.3, m * 2.65, 43, m * 2.65, A, U)
      b.solid(XB - 0.25, XB + 0.02, A, A + 1.3, min(m * 2.13, m * 2.37), max(m * 2.13, m * 2.37))
      // Folded door leaves.
      for (const y of [A, G]) for (const x of [40.22, 41.78]) b.solid(x - 0.02, x + 0.02, y, y + 2.1, min(m * 6.36, m * Z), max(m * 6.36, m * Z))
    }
    b.wall(XW, -(FZ - R), XW, FZ - R, G, G + 1); b.wall(XC - 0.08, -WZ, XC - 0.08, WZ, A, G + 1)
    b.wall(XL, 0, XB + 0.3, 0, A, L + 1); b.solid(XB, XB + 0.34, A, A + 2, -0.17, 0.17)
    b.wall(X0, -5.4, X0, 7.2, A, U); b.wall(X0, -7.2, X0, -6.7, A, U); b.wall(X0, -7.2, X0, 7.2, G, C); b.wall(X1, -7.2, X1, 7.2, A, C); b.wall(42.35, -2.6, 42.35, 2.6, A, U)

    b.spot('stair', 41.5, A, 0, PI); b.spot('gallery', 40.0, G, -5.5, PI * 0.78); b.spot('lift', 41.65, A, 0, PI); b.spot('clock', 32.95, L, 1.1, PI)
    let busy = false
    b.interact({
      id: 'lift', x: 42.3, y: A + 1, z: 0, r: 2.1, label: 'Aufzug', on: () => {
        if (busy) return
        busy = true
        const { player, ui, sound } = ctx
        player.freeze(true)
        const stops: [string, string][] = [['B-Deck', 'hall2'], ['C-Deck', 'hall3'], ['D-Deck · Gänge', 'hall4'], ['D-Deck · Speisesaal', 'dining'], ['E-Deck', 'hall5'], ['Kesselraum', 'boiler']]
        void ui.choose('Aufzug', stops.map(s => s[0])).then(async i => {
          if (i < 0) { player.freeze(false); player.lock(); return }
          sound.play('lift')
          const to = stops[i][1]
          await travel(ctx, to, undefined, to.startsWith('hall') ? { x: 26.6, y: levels[+to[4]], z: 3.7, yaw: 0 } : undefined)
        }).finally(() => { busy = false })
      },
    })
    yield* daylight(b)
    last = -1
  },
  update(_dt, ctx, b) {
    let h = told
    if (h === null) { const d = new Date(); h = (d.getHours() % 12) + d.getMinutes() / 60 + d.getSeconds() / 3600 }
    if (abs(h - last) > 1e-3) { last = h; b.parts['stair-hour'].rotation.set(-h * PI / 6, PI / 2, 0, 'XYZ'); b.parts['stair-minute'].rotation.set(-(h % 1) * PI * 2, PI / 2, 0, 'XYZ') }
    const k = TINT[ctx.sky.time] ?? TINT.day, p = shared.uPower.value
    mix.copy(warm).multiplyScalar(k[2] * p)
    ;(ctx.mats.get('stair/dome') as T.MeshBasicMaterial).color.copy(k[0]).add(mix)
    ;(ctx.mats.get('stair/pane') as T.MeshBasicMaterial).color.copy(k[1]).add(mix.multiplyScalar(0.06))
  },
}
let last = -1
