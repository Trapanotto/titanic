/** Hull: plating, colours, portholes, names, anchors, screws and rudder. */
import type { Builder } from '../core/kit.ts'
import { BOW, DECK, KEEL, halfBeam, sheer } from '../core/plan.ts'
import { brass, C, LIT, bar, clamp, lit, mix, rand, shade, smooth, span } from './deckkit.ts'

/** Plane at which the ship breaks. All geometry aft of it is in the part 'stern'. */
export const BREAK = -20
/** Fore-and-aft sections of the exterior: [part, from, to]. */
export const SECTIONS = [['stern', -140, BREAK], ['mid', BREAK, 29.8], ['fore', 29.8, 71], ['bow', 71, 140]] as const
export type Section = (typeof SECTIONS)[number]
export const WELL = 9.9
/** Ends of the raised forecastle and poop. */
export const FC = 84, POOP = -100, AFT = -86

type P3 = [number, number, number]
const planEnd = (y: number) => -135 + 11 * clamp((2.5 - y) / 5)
/** After end of the plating: the counter sweeps up in a curve; below it the aperture for the centre screw. */
const endAft = (y: number) => mix(-135 + 11 * clamp((9.4 - y) / 11) ** 1.7, -118.6, smooth(-2.4, -3.8, y))
const endFore = (y: number) => BOW - 0.4 * (1 - clamp((y - KEEL) / (12.4 - KEEL)))
/** Half beam including the aperture in the stern. */
export function hull(x: number, y: number) {
  const h = halfBeam(x > -90 || y < -2.4 ? x : Math.max(x + (planEnd(y) - endAft(y)) * smooth(-90, -124, x), planEnd(y)), y)
  return y < -2.4 ? h * mix(1, Math.sqrt(clamp((x - endAft(y)) / 11 + 0.012)), smooth(-2.4, -3.8, y)) : h
}
/** Outward normal of the starboard side. */
function normal(x: number, y: number): P3 {
  const e = 0.06, dx = (hull(x + e, y) - hull(x - e, y)) / (2 * e), dy = (hull(x, y + e) - hull(x, y - e)) / (2 * e)
  const l = Math.hypot(dx, dy, 1)
  return [-dx / l, -dy / l, 1 / l]
}
/** Upper edge of the plating: forecastle, poop and bridge deck are high, the wells are cut down. */
export const topEdge = (x: number) => {
  const hi = DECK.b + sheer(x), lo = WELL + 1.12 + sheer(x)
  if (x > 70 && x < FC) return mix(lo, hi, Math.max(smooth(72.5, 71, x), smooth(FC - 2.2, FC, x)))
  if (x > POOP && x < AFT + 1) return mix(lo, hi, Math.max(smooth(AFT - 1.5, AFT, x), smooth(POOP + 2.2, POOP, x)))
  return hi
}
export const deckEdge = (x: number) => Math.max(0.05, hull(x, DECK.b) - 0.16)

const lift = (yb: number, x: number) => yb + sheer(x) * smooth(0.7, 9.6, yb)
function stations(b: Builder, s: Section, yb: number) {
  const [name, x0, x1] = s, y = name === 'stern' ? lift(yb, endAft(lift(yb, -132))) : yb
  const n = b.seg(name === 'stern' ? 54 : name === 'bow' ? 46 : name === 'mid' ? 14 : 12, 6), out: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    // Dense towards the ends where the plan rounds in.
    if (name === 'stern') out.push(mix(x1, endAft(y), 1 - (1 - t) ** 1.9))
    else if (name === 'bow') out.push(mix(x0, endFore(y), 1 - (1 - t) ** 1.25))
    else out.push(mix(x0, x1, t))
  }
  return name === 'stern' ? out.reverse() : out
}
/** Strip of plating between rows of base heights; rows follow the sheer towards the top. */
function strip(b: Builder, s: Section, ys: number[], tint: number, off = 0, top = false) {
  const rows = ys.map(y => stations(b, s, y)), nu = rows[0].length
  b.use('deck/plate', tint).begin(rows[0][nu >> 1], 0, 0)
  let first = -1
  ys.forEach((yb, j) => {
    for (let i = 0; i < nu; i++) {
      const x = rows[j][i], y = top && j === ys.length - 1 ? topEdge(x) : top ? mix(WELL + sheer(x), topEdge(x), j / (ys.length - 1)) : lift(yb, x), n = normal(clamp(x, endAft(y) + 0.02, endFore(y) - 0.02), y)
      const v = b.v(x, y, (s[0] === 'stern' && i === 0) || (s[0] === 'bow' && i === nu - 1) ? 0 : hull(x, y) + off, n[0], n[1], n[2], x, y)
      if (first < 0) first = v
    }
  })
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const p = first + j * nu + i; b.tri(p, p + 1, p + nu + 1); b.tri(p, p + nu + 1, p + nu) }
}

/** Round decal on the plating: port light or eye. */
function round(b: Builder, x: number, y: number, r: number, off: number, segs: number) {
  const n = normal(x, y), z = hull(x, y), l = Math.hypot(n[0], n[2]), tx = n[2] / l, tz = -n[0] / l
  const ux = n[1] * tz - 0 * n[2], uy = n[2] * tx - n[0] * tz, uz = -n[1] * tx, u = Math.sign(uy) || 1
  b.begin(x, y, z)
  const p = (a: number, q: number) => b.v(x + n[0] * off + (tx * a + ux * u * q) * r, y + n[1] * off + uy * u * q * r, z + n[2] * off + (tz * a + uz * u * q) * r, n[0], n[1], n[2], a * r, q * r)
  const c = p(0, 0), f: number[] = []
  for (let i = 0; i < segs; i++) f.push(p(Math.cos((i / segs) * 6.2832), Math.sin((i / segs) * 6.2832)))
  for (let i = 0; i < segs; i++) b.tri(c, f[i], f[(i + 1) % segs])
}

/** One side of the hull in section s. */
export function hullSide(b: Builder, s: Section, side: 1 | -1) {
  const t = b.q.tier, [name, x0, x1] = s
  strip(b, s, t ? [KEEL, -10, -9, -7.2, -4.6, -3.4, -2.4, -1, 0.75] : [KEEL, -9.4, -7, -3.8, -2.4, 0.75], C.red)
  strip(b, s, t ? [0.75, 2.5, 4.3, 6, 7.8, 9.55] : [0.75, 2.6, 5, 7.4, 9.55], C.black)
  strip(b, s, [9.55, 9.9], C.black)
  strip(b, s, [9.68, 9.8], C.gold, 0.012)
  strip(b, s, t ? [9.9, 10.7, 11.5, 12.4] : [9.9, 11, 12.4], C.white, 0, true)
  // Flat of bottom.
  const xs = stations(b, s, KEEL)
  b.use('deck/plate', C.red).begin(xs[xs.length >> 1], KEEL, 0)
  const q = xs.map(x => [b.v(x, KEEL, 0, 0, -1, 0, x, 0), b.v(x, KEEL, hull(x, KEEL), 0, -1, 0, x, 8)])
  for (let i = 0; i < q.length - 1; i++) { b.tri(q[i][0], q[i + 1][0], q[i + 1][1]); b.tri(q[i][0], q[i + 1][1], q[i][1]) }
  // Rubbing strake above the gold line.
  const xe = stations(b, s, 9.9)
  if (t) { b.use('paint', C.white); b.tube(xe.map(x => [x, 9.9 + sheer(x), hull(x, 9.9) + 0.01] as const), 0.045, 4) }

  // Port lights in four rows, grouped the way cabins lie.
  const segs = [6, 8, 12, 16][t], rows = [[11.05, 0.17, -128, 126], [8.35, 0.16, -124, 122], [5.75, 0.15, -118, 116], [3.15, 0.15, -100, 92]]
  rows.forEach(([yb, r, a, c], k) => {
    for (let i = Math.ceil(Math.max(a, x0) / 1.45); i * 1.45 < Math.min(c, x1); i++) {
      const g = rand(i * 3 + k * 977), x = i * 1.45 + (i & 1 ? 0.22 : -0.22)
      if (x < x0 + 0.3 || x > x1 - 0.3 || g < 0.13 + 0.08 * k || (i + k * 2) % 7 === 0) continue
      if (k === 0 && ((x > 71.5 && x < FC) || (x < AFT + 0.5 && x > POOP))) continue
      if (k < 2 && (Math.abs(x - 117.5) < 3.7 || x < -129)) continue
      const y = yb + sheer(x)
      if (t) { b.use('paint', k ? 0x34332f : 0xd9d3c4); round(b, x, y, r * 1.38, 0.012, segs) }
      if (t > 1) { brass(b, 0x9a8a6a); round(b, x, y, r * 1.12, 0.02, segs) }
      b.use('deck/pane', LIT[lit(i * 5 + k * 131 + (side > 0 ? 0 : 7))]); round(b, x, y, r, t ? 0.028 : 0.02, segs)
    }
  })
  if (name === 'bow') bowGear(b)
  if (name === 'stern') sternGear(b)
}

function bowGear(b: Builder) {
  const t = b.q.tier, x = 123, y = 10.2, n = normal(x, y), z = hull(x, y), yaw = Math.atan2(n[0], n[2])
  // Side anchor hauled home into the hawse pipe.
  b.at(x, y, z, () => {
    b.use('paint', 0x414141)
    b.at(0, 0, 0.05, () => b.lathe([[0.36, -0.1], [0.5, 0.0], [0.5, 0.1], [0.4, 0.16], [0.3, 0.02]], b.seg(16, 8)), 0, Math.PI / 2)
    b.use('paint', 0x08080a); b.at(0, 0, 0.075, () => b.disc(0, 0, 0, 0.34, 10), 0, Math.PI / 2)
    b.use('paint', 0x2f2f30)
    b.at(0, 0, 0.24, () => {
      b.box(-0.13, 0.13, -1.5, 0.3, -0.1, 0.12, { cut: 9 })
      b.box(-0.95, 0.95, -1.78, -1.36, -0.16, 0.2, { cut: 9 })
      for (const s of [1, -1]) b.at(s * 0.8, -1.5, 0.05, () => {
        b.prism([[-0.2, 0], [0.2, 0], [0.24, 0.75], [0, 1.35], [-0.24, 0.75]], 0.16, -0.05)
      }, 0, 0.1, -s * 0.08)
    }, 0, -0.08)
  }, yaw, -Math.asin(n[1]))
  if (t) { b.use('paint', 0x343434); b.at(x, y, z, () => b.tube([[0, 0.2, 0.1], [0, 0.5, 0.05]], 0.09, 6), yaw) }
}

function sternGear(b: Builder) {
  const sg = b.seg(16, 8)
  // Wing shaft with bossing and three-bladed screw.
  const px = -118.4, py = -6.6, pz = 5.4
  b.use('deck/plate', C.red)
  b.tube([[-93, py + 0.7, 5.2], [-100, py + 0.5, 5.1], [-107, py + 0.25, 5.2], [-113, py + 0.1, 5.35], [px + 1.2, py, pz]], t => 1.25 - 0.55 * t, sg)
  b.face([-115.5, py - 0.2, 5.2], [10, 0.5, -0.2], [-0.4, 1.9, -3.9], 4); b.face([-105.5, py + 0.3, 5], [-10, -0.5, 0.2], [-0.4, 1.9, -3.9], 4)
  screw(b, px, py, pz, 3.5, 3)
}
/** Bronze screw turning about the x axis. */
export function screw(b: Builder, x: number, y: number, z: number, r: number, blades: number) {
  b.at(x, y, z, () => {
    brass(b, 0xd8a878)
    b.at(0, 0, 0, () => b.lathe([[0.001, -1.15], [0.3, -0.95], [0.55, -0.4], [0.62, 0.3], [0.6, 1.1]], b.seg(14, 8)), 0, 0, -Math.PI / 2)
    for (let k = 0; k < blades; k++) b.at(0, 0, 0, () => {
      const nv = b.seg(9, 5), nu = 5
      for (const f of [false, true]) {
        const rows: P3[][] = []
        for (let j = 0; j <= nv; j++) {
          const v = j / nv, R = mix(0.45, r, v), w = r * 0.36 * Math.sin(Math.PI * (0.13 + 0.85 * v)) ** 0.7 * (v > 0.99 ? 0.25 : 1), a = 1.12 - 0.62 * v, row: P3[] = []
          for (let i = 0; i < nu; i++) { const u = (i / (nu - 1) - 0.5) * 2 * w + v * v * 0.25, c = 0.05 * (1 - v) * (f ? -1 : 1); row.push([Math.sin(a) * u + c, R * Math.cos((u * Math.cos(a)) / R), R * Math.sin((u * Math.cos(a)) / R)]) }
          rows.push(row)
        }
        b.sheet(rows, f)
      }
    }, 0, (k / blades) * Math.PI * 2)
  })
}
/** Parts on the centre line that must not be mirrored. */
export function hullCentre(b: Builder, s: Section) {
  if (s[0] === 'bow') {
    b.use('deck/plate', C.black).box(133.5, 134.03, -7, 9.68 + sheer(134), -0.07, 0.07, { cut: 3 })
    b.use('deck/plate', C.white).box(133.5, 134.04, 9.9 + sheer(134), topEdge(134), -0.1, 0.1, { cut: 3 })
    // Centre anchor in the stem.
    b.use('paint', 0x2f2f30).box(134.05, 134.3, 10.4, 12.3, -0.13, 0.13, { cut: 9 }).box(133.9, 134.36, 9.9, 10.3, -0.7, 0.7, { cut: 9 })
    names(b, false)
    return
  }
  if (s[0] !== 'stern') return
  screw(b, -120.6, -7.1, 0, 2.55, 4)
  const t = b.q.tier
  b.use('deck/plate', C.red)
  // Rudder post, sole piece and rudder.
  b.box(-124.2, -123.6, KEEL, -1, -0.28, 0.28, { cut: 4 }).box(-124.2, -117.5, KEEL - 0.05, KEEL + 0.55, -0.28, 0.28, { cut: 4 })
  b.prism([[-124.4, -10.2], [-124.4, -0.3], [-126.4, -0.3], [-128.6, -2.6], [-129.7, -5.4], [-129.4, -8.2], [-127.9, -9.9]], 0.34, -0.17)
  b.use('paint', 0x373737)
  for (let y = -9.4; y < -1; y += 1.7) b.box(-125.2, -123.8, y, y + 0.36, -0.36, 0.36, { cut: 9 })
  if (t) for (let y = -8.6; y < -1.5; y += 1.7) b.box(-129, -124.5, y, y + 0.12, -0.2, 0.2, { cut: 9 })
  names(b, true)
}

// ---- lettering ---------------------------------------------------------------
const GLYPH: Record<string, number[][]> = {
  T: [[0, 1, 0.7, 1], [0.35, 0, 0.35, 1]], I: [[0.12, 0, 0.12, 1]], A: [[0, 0, 0.36, 1], [0.36, 1, 0.72, 0], [0.15, 0.32, 0.57, 0.32]],
  N: [[0.05, 0, 0.05, 1], [0.05, 1, 0.65, 0], [0.65, 0, 0.65, 1]], L: [[0.05, 0, 0.05, 1], [0.05, 0, 0.55, 0]],
  V: [[0, 1, 0.34, 0], [0.34, 0, 0.68, 1]], E: [[0.05, 0, 0.05, 1], [0.05, 0, 0.56, 0], [0.05, 0.52, 0.48, 0.52], [0.05, 1, 0.56, 1]],
  C: [[0.68, 0.84, 0.42, 1], [0.42, 1, 0.12, 0.8], [0.12, 0.8, 0.05, 0.5], [0.05, 0.5, 0.12, 0.2], [0.12, 0.2, 0.42, 0], [0.42, 0, 0.68, 0.16]],
  O: [[0.38, 1, 0.1, 0.8], [0.1, 0.8, 0.04, 0.5], [0.04, 0.5, 0.1, 0.2], [0.1, 0.2, 0.38, 0], [0.38, 0, 0.66, 0.2], [0.66, 0.2, 0.72, 0.5], [0.72, 0.5, 0.66, 0.8], [0.66, 0.8, 0.38, 1]],
  R: [[0.05, 0, 0.05, 1], [0.05, 1, 0.46, 0.97], [0.46, 0.97, 0.58, 0.76], [0.58, 0.76, 0.46, 0.52], [0.46, 0.52, 0.05, 0.5], [0.3, 0.5, 0.62, 0]],
  P: [[0.05, 0, 0.05, 1], [0.05, 1, 0.46, 0.98], [0.46, 0.98, 0.6, 0.74], [0.6, 0.74, 0.46, 0.48], [0.46, 0.48, 0.05, 0.46]],
}
const WIDE: Record<string, number> = { I: 0.24, L: 0.58, E: 0.6 }
/** Text along `place`, which maps (distance along, height) to a point and its outward normal. */
export function text(b: Builder, str: string, size: number, place: (s: number, y: number) => { p: P3; n: P3 }) {
  const gap = 0.3, wide = (c: string) => WIDE[c] ?? 0.72
  let s = -([...str].reduce((a, c) => a + wide(c) + gap, -gap) * size) / 2
  const w = 0.085 * size
  for (const ch of str) {
    for (const [x0, y0, x1, y1] of GLYPH[ch] ?? []) {
      const ax = s + x0 * size, ay = y0 * size, cx = s + x1 * size, cy = y1 * size, l = Math.hypot(cx - ax, cy - ay), dx = (cx - ax) / l * w * 0.5, dy = (cy - ay) / l * w * 0.5
      const q = [[ax - dx + dy, ay - dy - dx], [cx + dx + dy, cy + dy - dx], [cx + dx - dy, cy + dy + dx], [ax - dx - dy, ay - dy + dx]].map(c => place(c[0], c[1]))
      b.begin(...q[0].p)
      const v = q.map(o => b.v(o.p[0] + o.n[0] * 0.03, o.p[1] + o.n[1] * 0.03, o.p[2] + o.n[2] * 0.03, o.n[0], o.n[1], o.n[2], 0, 0))
      b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3])
    }
    s += (wide(ch) + gap) * size
  }
}
function names(b: Builder, stern: boolean) {
  b.use('paint', 0xf0d48a)
  if (!stern) {
    for (const side of [1, -1]) text(b, 'TITANIC', 0.92, (s, y) => {
      const x = 117.5 + s * side, Y = 8.3 + sheer(117.5) + y, n = normal(x, Y)
      return { p: [x, Y, side * hull(x, Y)], n: [n[0], n[1], side * n[2]] }
    })
    return
  }
  // Around the counter: walk its outline from the centre line.
  const Y0 = 7.9 + sheer(-134), pts: { s: number; x: number; z: number }[] = []
  let len = 0, px = -135, pz = 0
  for (let i = 0; i <= 120; i++) { const x = -135 + 9 * (i / 120) ** 2.4, z = hull(x, Y0); len += Math.hypot(x - px, z - pz); pts.push({ s: len, x, z }); px = x; pz = z }
  const at = (y0: number) => (s: number, y: number) => {
    const a = Math.abs(s), side = s < 0 ? -1 : 1, i = Math.max(1, pts.findIndex(p => p.s >= a)), p = pts[i - 1], q = pts[i]
    const f = (a - p.s) / (q.s - p.s || 1), x = mix(p.x, q.x, f) + endAft(y0 + y) - endAft(Y0) - 0.03, n = normal(Math.max(x, -134.9), y0 + y)
    return { p: [x, y0 + y, side * mix(p.z, q.z, f)] as P3, n: (a < 0.35 ? [-1, 0, 0] : [n[0], n[1], side * n[2]]) as P3 }
  }
  text(b, 'TITANIC', 0.92, at(Y0 + 0.2)); text(b, 'LIVERPOOL', 0.62, at(Y0 - 0.95))
}

/**
 * Torn cross-section at the break, hidden until the story shows it ('breakF' forward part, 'breakS' stern).
 * dir: +1 faces the bow (closes the stern), -1 faces the stern.
 */
export function wreckage(b: Builder, dir: 1 | -1) {
  const decks = [KEEL, -9, -4.5, 0.4, 2, 4.6, 7.2, 9.8, 12.4, 15.1], rnd = (i: number) => rand(i + (dir > 0 ? 0 : 500))
  const out = (d: number) => dir * d
  let k = 0
  for (let j = 0; j < decks.length - 1; j++) {
    const y0 = decks[j], y1 = decks[j + 1], h = Math.min(hull(BREAK, y0 + 0.2), hull(BREAK, y1 - 0.2)) - 0.15, below = y1 < 1
    // Compartments with varying depth behind a ragged deck edge.
    for (let z = -h; z < h - 0.1;) {
      const w = Math.min(h - z, below ? 5 + rnd(k) * 3 : 2.2 + rnd(k) * 2.6), depth = -0.9 - rnd(k + 9) * 1.6
      const tone = below ? [0x3a2a22, 0x2c2a2b, 0x46321f][k % 3] : [0xb3a48a, 0x8d7f69, 0x7a4a2c, 0xa8a294][k % 4]
      wallZ2(b, BREAK + out(depth), z, z + w, y0, y1, dir, shade(tone, 0.55))
      b.use('paint', shade(tone, 0.4))
      b.box(Math.min(BREAK + out(depth), BREAK + out(-0.1 + rnd(k + 3) * 0.5)), Math.max(BREAK + out(depth), BREAK + out(-0.1 + rnd(k + 3) * 0.5)), y0, y1 - 0.2, z - 0.05, z + 0.05, { cut: 9 })
      z += w; k++
    }
    const n = b.q.tier ? 18 : 9
    for (let i = 0; i < n; i++) {
      const a = mix(-h, h, i / n), c = mix(-h, h, (i + 1) / n), e = rnd(k++) * 1.3
      b.use('paint', i % 3 ? 0x2b2320 : 0x4a3626)
      b.box(Math.min(BREAK + out(-2.6), BREAK + out(e)), Math.max(BREAK + out(-2.6), BREAK + out(e)), y1 - 0.16 - rnd(k) * 0.12, y1, a, c, { cut: 9 })
    }
  }
  // Torn shell plates.
  for (const s of [1, -1]) for (let y = KEEL + 0.6; y < 12; y += 1.1) {
    const e = 0.2 + rnd(k++) * 1.5, z = s * hull(BREAK, y + 0.5)
    b.use('paint', y < 0.6 ? 0x4a1c17 : y < 9.6 ? 0x121316 : 0x9d998f)
    bar(b, [BREAK, y + 1.1, z], [BREAK + out(e), y + 1.1 - rnd(k) * 0.5, z + s * (rnd(k + 4) - 0.35) * 0.9], 0.05, 1.1)
  }
}
function wallZ2(b: Builder, x: number, z0: number, z1: number, y0: number, y1: number, dir: 1 | -1, tint: number) {
  b.use('paint', tint)
  if (dir > 0) b.face([x, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], 9); else b.face([x, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], 9)
}
export { span }
