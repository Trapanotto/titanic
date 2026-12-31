/** Heads, hair, beards and hats. Head space: origin between the eyes, +x forward, metres of an adult man. */
import { Mesher, blend, gauss, mix, rgb, shade, sm, spline, steps, type Colour, type Mat, type V3 } from './people-mesh.ts'

export const HEAD = 2, LIDS = 15
export interface Face {
  fem: number; child: number; age: number
  jaw: number; nose: number; noseW: number; brow: number; full: number
  skin: number; hair: number; iris: number; soot: number
}
export type Hair = 'short' | 'slick' | 'pompadour' | 'long' | 'bald'
export type Beard = 'none' | 'moustache' | 'handlebar' | 'full' | 'stubble'
export type Hat = 'none' | 'officer' | 'captain' | 'sailor' | 'bowler' | 'top' | 'flat' | 'picture' | 'plume' | 'toque' | 'ribbon' | 'phones' | 'comb'

const SKIN: Mat = [0.55, 0, 0, 1], HAIRM: Mat = [0.5, 0, 0.8, 0.33], FELT: Mat = [0.85, 0, 0.5, 0]
// y, front, back, half width
const SKULL = [
  [-0.120, 0.040, 0.050, 0.030], [-0.113, 0.068, 0.050, 0.038], [-0.100, 0.077, 0.053, 0.048], [-0.080, 0.080, 0.060, 0.0585], [-0.060, 0.0815, 0.070, 0.0655],
  [-0.040, 0.083, 0.082, 0.0695], [-0.020, 0.084, 0.092, 0.0725], [0, 0.0835, 0.099, 0.0748], [0.020, 0.087, 0.102, 0.0758], [0.040, 0.0875, 0.102, 0.0755],
  [0.065, 0.082, 0.096, 0.0715], [0.088, 0.067, 0.081, 0.060], [0.105, 0.045, 0.058, 0.042], [0.116, 0.021, 0.029, 0.021], [0.119, 0, 0, 0],
]
const signed = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p)
const interp = (k: readonly (readonly number[])[], x: number) => {
  let i = 0
  while (i < k.length - 2 && x > k[i + 1][0]) i++
  const t = Math.min(1, Math.max(0, (x - k[i][0]) / (k[i + 1][0] - k[i][0])))
  return mix(k[i][1], k[i + 1][1], t * t * (3 - 2 * t))
}

export class HeadMaker {
  g: Mesher; f: Face; d: number; mw: number
  constructor(g: Mesher, f: Face, d: number) { this.g = g; this.f = f; this.d = d; this.mw = 0.0152 - f.fem * 0.0028 - f.child * 0.0012 }
  private skull(y: number) {
    let v = 0
    while (v < SKULL.length - 2 && y > SKULL[v + 1][0]) v++
    return spline(SKULL, v + Math.min(1, Math.max(0, (y - SKULL[v][0]) / (SKULL[v + 1][0] - SKULL[v][0]))))
  }
  /** Skin surface at angle a (0 = front, + = right) and height y. */
  at(a: number, y: number, off = 0): V3 {
    const f = this.f, s = this.skull(y), c = Math.cos(a), n = Math.sin(a), low = sm(-0.02, -0.095, y)
    let w = s[3] * (1 + low * (f.jaw * 0.12 - f.fem * 0.2 - f.child * 0.05 + f.full * 0.08))
    if (f.child) w *= 1 + 0.05 * gauss(y + 0.045, 0.025)
    let x = signed(c, c > 0 ? 0.88 : 0.95) * (c > 0 ? s[1] : s[2]), z = signed(n, c > 0 ? mix(0.92, 1.0, low) : 0.95) * w
    if (c > 0) {
      const q = Math.abs(z), k = f.nose, u = 1 - f.child * 0.45
      // Nose: bridge, tip, wings.
      const ridge = y < -0.02 ? sm(-0.049, -0.036, y) : mix(1, 0.1, Math.pow(sm(-0.034, 0.014, y), 0.85))
      let h = 0.0255 * k * u * ridge * gauss(z, mix(0.0092, 0.0066, sm(-0.03, 0, y)) * f.noseW) * (y > 0.016 ? sm(0.03, 0.016, y) : 1)
      h += 0.0095 * u * (1 - f.fem * 0.45) * gauss(q - 0.0115 * f.noseW, 0.0042) * gauss(y + 0.0385, 0.0055)
      // Brow, sockets, cheeks.
      h += (0.0052 * f.brow - 0.0045 * f.fem - 0.004 * f.child) * gauss(q - 0.03, 0.017) * gauss(y - 0.0175, 0.0075)
      h -= (0.0135 - f.fem * 0.0025) * gauss(q - 0.0315, 0.0135) * gauss(y + 0.001, y < -0.001 ? 0.0072 : 0.0105)
      h += 0.0045 * gauss(q - 0.047, 0.016) * gauss(y + 0.029, 0.014)
      h += (f.full * 0.006 + f.child * 0.006 - f.age * 0.004) * gauss(q - 0.042, 0.016) * gauss(y + 0.06, 0.018)
      h -= 0.002 * f.age * gauss(q - 0.024 - (-0.04 - y) * 0.35, 0.004) * gauss(y + 0.052, 0.014)
      // Mouth and chin.
      const mw = gauss(z, this.mw * 0.8), lip = 1 + f.fem * 0.55 + f.child * 0.1
      h -= 0.0016 * gauss(z, 0.0028) * gauss(y + 0.057, 0.006)
      if (this.d > 1) h += mw * (0.0042 * lip * gauss(y + 0.0665, 0.0036) - 0.0042 * gauss(y + 0.0718, 0.0017) + 0.0046 * lip * gauss(y + 0.077, 0.004) - 0.0035 * gauss(y + 0.0875, 0.0048))
      h += (0.0055 + 0.002 * f.jaw) * gauss(z, 0.016) * gauss(y + 0.1035, 0.009)
      x += h * Math.min(1, c * 4)
    }
    if (y < 0) y *= 1 - 0.085 * f.fem * (1 - f.child)
    if (off) { const l = Math.hypot(c / s[1], n / (w || 1)) || 1, up = sm(0.05, 0.125, y); x += (c / s[1] / l) * off * (1 - up * 0.55); z += (n / (w || 1) / l) * off * (1 - up * 0.55); y += off * up }
    return [x, y, z]
  }
  /** Angle at which the face reaches sideways distance z. */
  side(z: number, y: number) { const w = this.skull(y)[3]; return Math.asin(Math.max(-1, Math.min(1, signed(Math.abs(z) / w, 1 / 0.93) * Math.sign(z)))) }
  face(z: number, y: number, off = 0): V3 { const p = this.at(this.side(z, y), y); return [p[0] + off, p[1], p[2] + off * z * 8] }

  build(hair: Hair, beard: Beard, hat: Hat, hatColour: number, trim: number) {
    const { g, d } = this
    g.w = HEAD; g.ao = null
    this.skin(beard, hat !== 'none' && hat !== 'ribbon' && hat !== 'phones' && hat !== 'comb')
    if (this.d < 2) this.lips()
    this.eyes()
    for (const s of [1, -1]) this.ear(s)
    if (d > 0 || beard === 'none') this.brows()
    this.hair(hair, hat)
    if (beard === 'moustache' || beard === 'handlebar' || beard === 'full') this.moustache(beard)
    if (beard === 'full') this.beard()
    this.hat(hat, hatColour, trim, hair)
    g.m = FELT
  }
  private skin(beard: Beard, brim: boolean) {
    const { g, f, d } = this
    const nu = [12, 16, 23, 26][d], bias = [0.66, 0.68, 0.68, 0.68][d]
    const rows = d < 2
      ? [-0.12, -0.112, -0.1, -0.087, -0.077, -0.0715, -0.066, -0.053, -0.045, -0.037, -0.02, -0.002, 0.018, 0.04, 0.08, 0.119]
      : [-0.12, -0.1165, -0.112, -0.106, -0.099, -0.092, -0.087, -0.082, -0.0785, -0.0755, -0.0732, -0.0716, -0.07, -0.0675, -0.0645, -0.061, -0.056, -0.0505, -0.0465, -0.0425, -0.0385, -0.034, -0.029, -0.023, -0.017, -0.011, -0.005, 0.001, 0.007, 0.0125, 0.018, 0.025, 0.036, 0.06, 0.09, 0.119]
    if (d === 1) rows.push(-0.03, -0.012)
    if (d === 2) for (const y of [-0.1165, -0.106, -0.0785, -0.07, -0.0645, -0.023, -0.011, 0.0125]) rows.splice(rows.indexOf(y), 1)
    rows.sort((a, b) => a - b)
    const lip = blend(f.skin, f.fem ? 0xb23a3c : 0x9c5348, f.child ? 0.35 : f.fem ? 0.62 : 0.46), red = blend(f.skin, 0xd0604e, 0.5)
    g.m = SKIN
    g.grid(nu, rows.length, true, (i, j) => { const t = (i / nu) * Math.PI * 2; return this.at(t - bias * Math.sin(t), rows[j]) }, p => {
      const [x, y, z] = p, q = Math.abs(z), front = x > 0.02 ? 1 : 0
      let c = rgb(f.skin)
      c = blend(c, red, front * (0.3 + f.fem * 0.12 + f.child * 0.25) * gauss(q - 0.043, 0.014) * gauss(y + 0.034, 0.014))
      c = blend(c, red, front * 0.34 * gauss(z, 0.011) * gauss(y + 0.036, 0.008))
      c = blend(c, lip, front * gauss(z, this.mw * 0.8) * Math.max(gauss(y + 0.0668, 0.0026), gauss(y + 0.0764, 0.0031)))
      if (d < 2) c = rgb(blend(f.skin, red, front * Math.max((0.24 + f.fem * 0.08 + f.child * 0.12) * gauss(q - 0.043, 0.02) * gauss(y + 0.034, 0.02), 0.24 * gauss(z, 0.012) * gauss(y + 0.036, 0.01))))
      if (d > 1) c = blend(c, shade(lip, 0.42), front * 0.85 * sm(0.026, 0.01, q) * gauss(y + 0.0716, 0.0012))
      // Soft shadow in sockets, under the nose and below the jaw.
      let k = 1 - front * (0.3 - f.fem * 0.12) * gauss(q - 0.029, 0.013) * gauss(y - 0.001, 0.011) - front * 0.26 * gauss(z, 0.012) * gauss(y + 0.0475, 0.0035)
      k *= mix(0.62, 1, sm(-0.121, -0.106, y - 0.25 * Math.max(0, 0.03 - x)))
      if (brim) k *= mix(1, 0.66, sm(0.0, 0.045, y))
      c = shade(c, k)
      if (beard === 'stubble' || beard === 'moustache') c = blend(c, blend(f.skin, 0x4c4a4c, 0.5), 0.3 * sm(0.01, -0.02, y + q * 0.12) * sm(-0.054, -0.072, y - q * 0.75))
      if (f.soot) c = blend(c, 0x17130f, f.soot * (0.5 + 0.35 * Math.sin(y * 90 + z * 60) * Math.sin(z * 130 + x * 40)))
      return c
    })
  }
  /** Compact heads have too few vertices for lips: a small overlay draws them. */
  private lips() {
    const { g, f } = this, lip = blend(f.skin, f.fem ? 0xb23a3c : 0x9c5348, f.child ? 0.35 : f.fem ? 0.62 : 0.45), w = this.mw * 1.35
    g.m = SKIN
    g.grid(5, 4, false, (i, j) => { const u = -1 + i / 2, y = -0.0718 + [0.0062, 0.0005, -0.0008, -0.0075][j] * (1 - 0.75 * u * u); return this.face(u * w, y, [0.0008, 0.0026, 0.0026, 0.001][j]) }, (_p, i, j) => j === 0 ? lip : j === 3 ? blend(lip, f.skin, 0.2) : i === 0 || i === 4 ? shade(lip, 0.7) : shade(lip, 0.45))
  }
  private eyes() {
    const { g, f, d } = this, ex = 0.0615, ey = -0.0005, r = 0.0128 * (1 + f.fem * 0.09 + f.child * 0.13)
    const seg = [6, 8, 10, 12][d], white = blend(f.skin, 0xe9e4dc, 0.78)
    const lid = shade(blend(f.skin, 0xb87060, 0.16), 0.9), edge = shade(f.skin, 0.86 + f.fem * 0.06)
    for (const s of [1, -1]) {
      const ez = 0.0318 * s * (1 - f.child * 0.03)
      // Eyeball as rings around the line of sight: pupil, iris, dark rim, white.
      const ring: [number, Colour][] = d ? [[0, 0x050505], [0.2, 0x050505], [0.24, shade(f.iris, 0.8)], [0.38, shade(f.iris, 0.68)], [0.47, shade(f.iris, 0.3)], [0.52, shade(white, 0.94)], [1.15, shade(white, 0.7)]]
        : [[0, 0x060606], [0.44, shade(f.iris, 0.8)], [0.5, white], [1.15, shade(white, 0.8)]]
      g.w = HEAD; g.m = [0.08, 0, 0, 0]
      g.grid(seg, ring.length, true, (i, j) => {
        const a = (i / seg) * 6.2832, t = ring[j][0], bulge = t < 0.5 ? 0.0006 : 0
        return [ex + Math.cos(t) * (r + bulge), ey + Math.sin(t) * Math.sin(a) * r, ez + Math.sin(t) * Math.cos(a) * r - s * 0.0004]
      }, (_p, _i, j) => ring[j][1], false)
      // Lids: shells around the eyeball that leave an almond opening. The upper one can close.
      g.m = SKIN
      const n = [4, 5, 7, 9][d], open = 0.25 + f.fem * 0.04 + f.child * 0.1 - f.age * 0.02
      const shell = (up: number) => (i: number, j: number): V3 => {
        const u = -1 + (2 * i) / (n - 1), b = u * 1.32, e = Math.cos(u * 1.5) ** 0.8
        const edge = up > 0 ? open * e : -0.27 * e, top = up > 0 ? 1.35 : -1.25
        const t = mix(edge, top, [0, 0.12, 0.5, 1][j]), R = r + [0.0004, 0.0013, 0.0013, 0.0002][j]
        return [ex + Math.cos(t) * Math.cos(b) * R, ey + Math.sin(t) * R - s * 0 + u * s * 0.0006, ez + Math.sin(b) * R * 1.02]
      }
      const lash = shade(blend(f.hair, 0x20140e, 0.7), f.fem ? 0.6 : 0.8)
      g.w = LIDS
      g.grid(n, 4, false, shell(1), (_p, _i, j) => j === 0 ? lash : j === 1 && !d ? blend(lash, lid, 0.5) : j === 3 ? shade(edge, 0.88) : lid)
      g.w = HEAD
      if (d) g.grid(n, 4, false, shell(-1), (_p, _i, j) => j === 0 ? shade(lid, 0.72) : j === 3 ? edge : blend(edge, 0x8c6a68, 0.04 + f.age * 0.16), true)
    }
  }
  private brows() {
    const { g, f, d } = this, n = [3, 4, 5, 6][d], c = blend(f.age > 0.7 ? f.hair : blend(f.hair, 0x2a1a10, f.child ? 0 : 0.35), f.skin, 0.14 + f.fem * 0.12)
    g.m = HAIRM
    if (!d) { for (const s of [1, -1]) g.grid(3, 2, false, (i, j) => { const t = i / 2; return this.face(mix(0.0125, 0.048, t) * s, 0.0145 + f.fem * 0.004 + Math.sin(t * 2.3) * 0.0055 - t * 0.0035 + j * (0.0055 - f.fem * 0.002) * (1 - 0.6 * t), 0.0022) }, c); return }
    for (const s of [1, -1]) {
      const pts: V3[] = [], r: [number, number][] = []
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), z = mix(0.0125, 0.049, t), y = 0.0155 + f.fem * 0.0045 + Math.sin(t * 2.3) * (0.0055 + f.fem * 0.0015) - t * 0.0035
        pts.push(this.face(z * s, y, 0.0006))
        const w = (1 - f.fem * 0.42 - f.child * 0.25) * (0.45 + 0.55 * Math.sin(Math.min(1, t * 1.3 + 0.25) * Math.PI * 0.8))
        r.push([0.0042 * w, 0.0024])
      }
      // Frame: first axis starts along z, so give both radii the vertical value near the nose.
      g.tube(pts, r.map(q => [q[1], q[0]] as [number, number]), 4, c)
    }
  }
  private ear(s: number) {
    const { g, f, d } = this, seg = [4, 6, 8, 9][d]
    g.m = SKIN; g.w = HEAD
    const R = d ? [0.55, 1, 1, 0.8, 0.45, 0] : [0.6, 1, 0.7, 0], H = d ? [-0.006, 0.003, 0.0075, 0.009, 0.003, 0.002] : [-0.004, 0.005, 0.009, 0.003], K = d ? [0.85, 0.95, 1, 0.92, 0.62, 0.55] : [0.9, 1, 0.9, 0.6]
    g.grid(seg, R.length, true, (i, j) => {
      const a = (i / seg) * 6.2832, x = Math.cos(a) * R[j] * 0.0165, y = Math.sin(a) * R[j] * (Math.sin(a) > 0 ? 0.03 : 0.031) , low = y < 0 ? 1 + y * 14 : 1
      return [-0.008 + x * low - y * 0.16 - H[j] * 0.35, -0.012 + y, s * (0.0715 + H[j] * 1.25 - x * 0.35)]
    }, (_p, _i, j) => shade(blend(f.skin, 0xc8604c, 0.24), K[j] * (1 - f.soot * 0.5)), s < 0)
  }
  private hair(kind: Hair, hat: Hat) {
    if (kind === 'bald') return
    const { g, f, d } = this, nu = [12, 16, 22, 28][d], nv = [4, 6, 8, 10][d], fem = kind === 'pompadour' || kind === 'long'
    const covered = hat !== 'none' && hat !== 'ribbon' && hat !== 'phones' && hat !== 'comb'
    const rec = fem ? 0 : f.age * 0.022
    const line = fem
      ? [[0, 0.062], [0.5, 0.056], [0.95, 0.032], [1.25, 0.004], [1.5, 0.002], [1.9, -0.012], [2.4, -0.05], [3.15, -0.062]]
      : [[0, 0.069 + rec * 0.7], [0.42, 0.071 + rec], [0.78, 0.05 + rec * 0.6], [1.02, 0.028], [1.17, -0.026], [1.42, -0.026], [1.56, 0.014], [1.85, 0.008], [2.15, -0.036], [2.6, -0.062], [3.15, -0.066]]
    const thick = (a: number, y: number, t: number) => {
      const q = Math.abs(a), edge = sm(1, 0.86, t)
      let h: number
      if (kind === 'pompadour') h = (0.03 + 0.012 * sm(0.4, 1.3, q) + 0.014 * sm(0.02, 0.09, y)) * Math.sin(Math.min(1, (1 - t) * 1.7 + 0.12) * Math.PI * 0.5) + 0.0018 * Math.sin(a * 17 + y * 60) * (d > 1 ? 1 : 0)
      else if (kind === 'long') h = 0.012 + 0.006 * Math.sin(a * 9 + 1) * edge
      else if (kind === 'slick') h = 0.0065 + 0.005 * sm(0.03, 0.09, y) + 0.0009 * Math.sin(a * 21)
      else h = 0.0075 + 0.0085 * sm(0.02, 0.1, y) * (1 - 0.35 * f.age) + 0.0016 * Math.sin(a * 11 + y * 40) - 0.005 * gauss(a + 0.5, 0.09) * sm(0.05, 0.08, y)
      if (covered) h = Math.min(h, mix(fem ? 0.034 : 0.011, 0.001, sm(fem ? 0.035 : 0.02, fem ? 0.085 : 0.045, y)))
      // Coarse shells need more room, or the skull cuts through between the vertices.
      return d < 2 ? Math.max(0.006, h * edge + 0.004) : h * edge - 0.0045 * (1 - edge)
    }
    g.m = HAIRM; g.w = HEAD
    g.grid(nu, nv, true, (i, j) => {
      const a0 = (i / nu) * Math.PI * 2, a = a0 > Math.PI ? a0 - Math.PI * 2 : a0, t = 1 - j / (nv - 1), low = interp(line, Math.abs(a))
      const y = low + (0.119 - low) * Math.sin((1 - t) * Math.PI * 0.5)
      return this.at(a, y, thick(a, y, t))
    }, p => {
      const s = 0.86 + 0.16 * Math.sin(Math.atan2(p[2], p[0]) * 31 + p[1] * 22) * (d > 0 ? 1 : 0.4), grey = f.age > 0.45 ? sm(0.05, -0.01, p[1]) * 0.55 : 0
      return shade(blend(f.hair, 0xb8b4ac, grey), s * mix(0.72, 1.05, sm(-0.05, 0.08, p[1])))
    })
    if (kind === 'pompadour') {
      // Coiled bun at the back of the head.
      const c: V3[] = [], n = [6, 7, 10, 13][d]
      for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832; c.push([-0.118 - 0.012 * Math.cos(a), 0.022 + Math.sin(a) * 0.024, Math.cos(a) * 0.026]) }
      g.tube(c, c.map(() => 0.0175), [4, 5, 6, 8][d], shade(f.hair, 0.92)); g.ball(-0.122, 0.022, 0, 0.02, 0.022, 0.022, [5, 6, 7, 8][d], shade(f.hair, 0.7))
    }
    if (kind === 'long') {
      const n = [7, 9, 13, 17][d], v = [4, 5, 7, 9][d]
      g.w = p => { const t = sm(-0.05, -0.22, p[1]) * 0.6; return [HEAD, 1 - t, 1, t] }
      g.grid(n, v, false, (i, j) => {
        const u = -1 + (2 * i) / (n - 1), t = j / (v - 1), a = Math.PI + u * 1.62, y = mix(0.03, -0.215 + 0.018 * Math.cos(u * 14), t)
        const p = this.at(a, Math.max(-0.07, y), 0.013 + 0.005 * Math.sin(u * 13) * t)
        return [p[0] - 0.03 * t * Math.cos(u * 1.2) - (t > 0.45 ? (t - 0.45) * 0.03 : 0), y, p[2] * (1 + 0.12 * t)]
      }, p => shade(f.hair, (0.85 + 0.16 * Math.sin(p[2] * 330)) * mix(0.75, 1, sm(-0.2, 0, p[1]))), false)
      g.w = HEAD
    }
  }
  private moustache(b: Beard) {
    const { g, f, d } = this, n = [5, 7, 9, 11][d], big = b === 'handlebar' ? 1.16 : b === 'full' ? 1.12 : 1
    const pts: V3[] = [], r: [number, number][] = []
    for (let i = 0; i < n; i++) {
      const u = -1 + (2 * i) / (n - 1), q = Math.abs(u), z = u * 0.031 * big
      const y = -0.0565 - 0.0125 * q ** 1.5 + (b === 'handlebar' ? 0.019 * sm(0.62, 1, q) : -0.002 * q)
      const p = this.face(z, Math.max(-0.07, y), 0.0035)
      pts.push([p[0], y, p[2]])
      const w = Math.pow(1 - q * 0.93, 0.6)
      r.push([0.0062 * w + 0.0006, (0.0088 * w + 0.0007) * (1 - 0.22 * gauss(u, 0.1))])
    }
    g.m = HAIRM; g.w = HEAD
    const c = f.age > 0.7 ? f.hair : blend(f.hair, 0x6b4426, 0.25)
    g.tube(pts, r.map(q => [q[0], q[1]] as [number, number]), [4, 5, 6, 8][d], p => shade(c, 0.84 + 0.2 * Math.sin(p[2] * 900) * (d > 1 ? 1 : 0)))
  }
  private beard() {
    const { g, f, d } = this, nu = [9, 11, 17, 23][d], nv = [4, 5, 7, 9][d]
    g.m = [0.75, 0, 1, 0.33]; g.w = HEAD
    g.grid(nu, nv, false, (i, j) => {
      const u = -1 + (2 * i) / (nu - 1), a = u * 1.5, q = Math.abs(a), t = j / (nv - 1)
      const top = interp([[0, -0.0835], [0.2, -0.0825], [0.36, -0.066], [0.6, -0.053], [0.95, -0.036], [1.2, 0.006], [1.5, 0.012]], q), end = interp([[0, -0.143], [0.45, -0.136], [0.9, -0.108], [1.2, -0.076], [1.5, -0.05]], q)
      const y = mix(top, end, t), p = this.at(a, Math.max(-0.106, y)), h = 0.0155 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)) ** 0.7 * mix(1, 0.45, sm(0.7, 1.4, q)) - 0.003 * (t < 0.01 ? 1 : 0)
      const c = Math.cos(a), s = Math.sin(a), tuck = sm(0.72, 1, t) * 0.03
      return [p[0] + c * (h - tuck), y + 0.0012 * Math.sin(a * 23) * t, p[2] + s * (h - tuck * 0.6)]
    }, p => shade(f.hair, (0.9 + 0.1 * Math.sin(p[2] * 420 + p[1] * 90)) * mix(0.72, 1, sm(-0.145, -0.105, p[1]))), true)
  }

  // ---- hats ----------------------------------------------------------------
  /** Surface of revolution fitted to the head: rows of [y, grow, lift at the sides]. */
  private crown(rows: number[][], sub: number, colour: Colour | ((p: V3, i: number, j: number) => Colour), seg = [8, 12, 17, 20][this.d], cx = -0.006, f = 0.094, z = 0.0815) {
    const S = steps(rows.length, this.d > 2 ? sub : 1).map(v => spline(rows.map(r => [r[0], r[1], r[2] ?? 0, r[3] ?? 1, r[4] ?? 0]), v))
    this.g.grid(seg, S.length, true, (i, j) => {
      const a = (i / seg) * 6.2832, s = S[j], c = Math.cos(a), n = Math.sin(a), k = s[1]
      return [cx + c * (f + k) * (s[3] ?? 1), s[0] + (s[2] ?? 0) * n * n + (s[4] ?? 0) * c, n * (z + k) * (s[3] ?? 1)]
    }, colour)
  }
  private hat(kind: Hat, c: number, trim: number, hair: Hair) {
    const { g, d } = this
    g.w = HEAD; g.m = FELT
    if (kind === 'officer' || kind === 'captain' || kind === 'sailor') {
      const gold = 0xd8a94a, sail = kind === 'sailor'
      g.m = [0.5, 0, 0.6, 0]
      this.crown([[0.036, -0.004], [0.036, 0.002], [0.038, 0.003], [0.069, 0.004], [0.071, 0.003]], 1, 0x0b0c10)
      g.m = [0.86, 0, 0.8, 0]
      // Wide soft top, a little higher in front.
      if (sail) this.crown([[0.07, 0.002], [0.074, 0.012], [0.083, 0.022], [0.098, 0.02], [0.112, 0.002], [0.122, -0.04], [0.124, 0, 0, 0]], 2, c)
      else this.crown([[0.07, 0.0035, 0, 1, 0], [0.078, 0.011, 0, 1, 0.002], [0.095, 0.024, 0, 1, 0.008], [0.107, 0.027, 0, 1, 0.013], [0.117, 0.019, 0, 1, 0.012], [0.123, -0.015, 0, 1, 0.006], [0.126, 0, 0, 0, 0]], 2, p => shade(c, mix(0.8, 1.15, sm(0.07, 0.11, p[1]))))
      if (!sail) {
        // Peak
        const n = [6, 7, 11, 13][d]
        g.m = [0.16, 0, 0, 0]
        for (const under of [false, true]) g.grid(n, 3, false, (i, j) => {
          const u = -1 + (2 * i) / (n - 1), a = u * 1.02, t = j / 2, r = 1 + t * 0.44 * Math.cos(u * 1.45) ** 0.7
          return [-0.006 + Math.cos(a) * 0.0955 * r, 0.0385 - t * 0.021 * Math.cos(u * 1.3) - (under ? 0.0022 : 0), Math.sin(a) * 0.083 * (1 + t * 0.1)]
        }, (_p, _i, j) => under ? 0x120e0c : kind === 'captain' && j > 0 ? blend(0x0a0a0c, gold, j === 2 ? 0.85 : 0.45) : 0x0a0a0c, !under)
        // Chin strap cord, buttons and the company badge: gold wreath, red pennant, white star.
        g.m = [0.35, 0.8, 0, 0]
        const cord: V3[] = Array.from({ length: n }, (_, i) => { const a = (-1 + (2 * i) / (n - 1)) * 1.05; return [-0.006 + Math.cos(a) * 0.0995, 0.0415, Math.sin(a) * 0.0865] })
        g.tube(cord, cord.map(() => 0.0021), 4, gold)
        const bx = 0.0995
        g.dome([bx - 0.002, 0.066, 0], [1, 0.12, 0], 0.0185, 0.004, [6, 8, 12, 16][d], gold)
        g.m = [0.6, 0, 0, 0]
        g.dome([bx + 0.0015, 0.066, 0], [1, 0.12, 0], 0.0112, 0.0022, [6, 8, 10, 12][d], 0xa81f22)
        const pts = 10
        g.m = [0.45, 0, 0, 0]
        g.grid(pts, 2, true, (i, j) => { const a = (i / pts) * 6.2832 + Math.PI / 2, r = j ? 0 : i % 2 ? 0.0042 : 0.0098; return [bx + 0.0045 + (j ? 0.0009 : 0), 0.0662 + Math.sin(a) * r, Math.cos(a) * r] }, 0xffffff)
      } else { g.m = [0.7, 0, 0, 0]; g.grid(5, 2, false, (i, j) => { const a = (-1 + i / 2) * 0.42; return [-0.006 + Math.cos(a) * 0.0995, 0.048 + j * 0.01, Math.sin(a) * 0.087] }, 0xb9a067) }
    } else if (kind === 'bowler') {
      const y = 0.047
      this.crown([[y + 0.004, 0.0], [y + 0.004, 0.026, 0.012], [y + 0.0055, 0.047, 0.026], [y + 0.0095, 0.05, 0.029], [y + 0.0085, 0.045, 0.024], [y + 0.006, 0.02, 0.008], [y + 0.0045, 0.0035], [y + 0.025, 0.0025], [y + 0.055, -0.0005], [y + 0.082, -0.018], [y + 0.098, -0.048], [y + 0.102, 0, 0, 0]], 2, (p, _i, j) => j < 3 ? shade(c, 0.7) : p[1] < y + 0.026 && p[1] > y + 0.004 && Math.hypot(p[0], p[2] * 1.12) < 0.1 ? shade(c, 0.6) : c)
    } else if (kind === 'top') {
      const y = 0.047
      g.m = [0.22, 0, 0.35, 0.33]
      this.crown([[y + 0.004, 0], [y + 0.003, 0.03, 0.01], [y + 0.0055, 0.046, 0.024], [y + 0.009, 0.047, 0.027], [y + 0.0065, 0.022, 0.009], [y + 0.0045, 0.003], [y + 0.034, 0.001], [y + 0.036, 0.0005], [y + 0.09, -0.0015], [y + 0.142, 0.0045], [y + 0.147, 0.001], [y + 0.148, -0.03], [y + 0.148, 0, 0, 0]], 1, (_p, _i, j) => (this.d > 1 ? j >= 5 && j < 7 : j >= 5 && j < 7) ? shade(c, 0.45) : c)
    } else if (kind === 'flat') {
      g.m = [0.95, 0, 1, 0]
      this.crown([[0.036, 0.001], [0.036, 0.007], [0.046, 0.015, 0, 1, 0.002], [0.074, 0.021, 0, 1, -0.004], [0.102, 0.013, 0, 1, -0.01], [0.121, -0.018, 0, 1, -0.012], [0.127, 0, 0, 0, 0]], 2, p => shade(c, 0.92 + 0.1 * Math.sin(p[2] * 260) * Math.sin(p[0] * 260)))
      const n = [6, 7, 10, 13][d]
      for (const under of [false, true]) g.grid(n, 3, false, (i, j) => {
        const u = -1 + (2 * i) / (n - 1), a = u * 0.95, t = j / 2, r = 1 + t * 0.4 * Math.cos(u * 1.45) ** 0.6
        return [-0.004 + Math.cos(a) * 0.106 * r, 0.05 - t * 0.012 * Math.cos(u * 1.3) - (under ? 0.004 : 0), Math.sin(a) * 0.084 * (1 + t * 0.1)]
      }, under ? shade(c, 0.5) : shade(c, 0.9), !under)
    } else if (kind === 'picture' || kind === 'plume' || kind === 'toque') {
      // Hats sat on the piled-up hair, tipped slightly.
      const y = 0.071, big = kind === 'picture' ? 1 : kind === 'plume' ? 0.72 : 0.22, wave = (a: number) => (0.014 * Math.sin(a * 2 + 0.7) + 0.01 * Math.sin(a)) * big
      const seg = [10, 14, 21, 25][d], R = [0.0, 0.075 * big, 0.14 * big + 0.012, 0.146 * big + 0.012, 0.139 * big + 0.01, 0.07 * big, 0.012], Y = [0, 0.001, 0.0, 0.004, 0.0075, 0.007, 0.006]
      g.m = [0.9, 0, 0.7, 0.05]
      const cr: number[][] = kind === 'toque' ? [[0.012, 0.012], [0.055, 0.024], [0.09, 0.012], [0.1, -0.03]] : [[0.006, 0.012], [0.045, 0.02], [0.072, 0.012], [0.088, -0.012]]
      g.grid(seg, R.length + cr.length + 1, true, (i, j) => {
        const a = (i / seg) * 6.2832, c0 = Math.cos(a), s0 = Math.sin(a)
        if (j < R.length) { const r = R[j]; return [-0.012 + c0 * (0.1 + r), y + Y[j] + wave(a) * (r / 0.12) - c0 * 0.01, s0 * (0.09 + r)] }
        const q = cr[j - R.length]
        return q ? [-0.012 + c0 * (0.1 + q[1]), y + q[0] - c0 * 0.01, s0 * (0.09 + q[1])] : [-0.012, y + (kind === 'toque' ? 0.103 : 0.095), 0]
      }, (_p, _i, j) => j < 3 ? shade(c, 0.62) : c)
      // Ribbon band with bow.
      g.m = [0.35, 0, 0.3, 0]
      g.grid(seg, 4, true, (i, j) => { const a = (i / seg) * 6.2832, r = [0.011, 0.0175, 0.0185, 0.012][j]; return [-0.012 + Math.cos(a) * (0.1 + r), y + [0.004, 0.007, 0.036, 0.04][j] - Math.cos(a) * 0.01, Math.sin(a) * (0.09 + r)] }, trim)
      if (kind === 'picture') {
        // Silk roses on one side.
        const n = [3, 4, 7, 8][d], q = [4, 5, 7, 8][d]
        for (let i = 0; i < n; i++) {
          const a = 0.35 + (i / n) * 1.9, r = 0.132 + (i % 2) * 0.016, rose = i % 3 === 2 ? 0x6d7c4a : blend(trim, 0xf4e6dc, 0.3 + (i % 3) * 0.3), s = i % 3 === 2 ? 0.015 : 0.0225
          g.m = [0.8, 0, 0.6, 0.66]
          g.ball(-0.012 + Math.cos(a) * r, y + 0.025 + (i % 2) * 0.012, Math.sin(a) * (r - 0.01), s, s * 0.85, s, q, p => shade(rose, 0.72 + 0.35 * Math.abs(Math.sin((p[0] + p[1] * 2 + p[2]) * 190))))
        }
      } else if (kind === 'plume' || d > 0) {
        // Ostrich feather sweeping backwards.
        g.m = [0.9, 0, 1, 0.66]
        const c1: V3[] = [[0.05, y + 0.02, 0.1], [0.02, y + 0.07, 0.112], [-0.05, y + 0.1, 0.108], [-0.12, y + 0.085, 0.09], [-0.175, y + 0.035, 0.07]]
        g.tube(c1, [[0.012, 0.008], [0.02, 0.026], [0.018, 0.033], [0.016, 0.03], [0.005, 0.008]], [5, 6, 8, 10][d], p => shade(blend(trim, 0xffffff, 0.35), 0.85 + 0.2 * Math.sin((p[0] - p[1]) * 420)), d > 1 ? 3 : 1)
      }
    } else if (kind === 'ribbon') {
      g.m = [0.4, 0, 0.3, 0]
      const n = [5, 6, 9, 11][d]
      for (const s of [1, -1]) g.grid(n, 4, false, (i, j) => {
        const t = i / (n - 1), w = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.6 * 0.028 + 0.004, k = j / 3 - 0.5
        return [-0.062 - 0.012 * Math.cos(k * 3), 0.106 + t * 0.03 + k * w * 2 * 0.9, s * t * 0.075]
      }, p => shade(trim, 0.75 + 0.3 * sm(0, 0.07, Math.abs(p[2]))), s > 0)
      for (const s of [1, -1]) g.grid(n, 4, false, (i, j) => {
        const t = i / (n - 1), w = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.6 * 0.028 + 0.004, k = j / 3 - 0.5
        return [-0.066 - 0.012 * Math.cos(k * 3), 0.106 + t * 0.03 + k * w * 2 * 0.9, s * t * 0.075]
      }, shade(trim, 0.8), s < 0)
      g.ball(-0.06, 0.107, 0, 0.012, 0.014, 0.013, 6 + d * 2, trim)
      const band: V3[] = Array.from({ length: 9 }, (_, i) => { const a = -1.5 + (i / 8) * 3; return [-0.02 - 0.03 * Math.cos(a), 0.012 + Math.cos(a) * 0.121, Math.sin(a) * 0.0885] })
      g.tube(band, band.map(() => [0.003, 0.007] as [number, number]), 4 + d, trim)
    } else if (kind === 'phones') {
      g.m = [0.35, 0.7, 0, 0]
      const band: V3[] = Array.from({ length: 9 + d * 3 }, (_, i, ) => { const a = -1.5 + (i / (8 + d * 3)) * 3; return [-0.008, -0.004 + Math.cos(a) * 0.14, Math.sin(a) * 0.09] })
      g.tube(band, band.map(() => [0.0022, 0.006] as [number, number]), 4 + d, 0x8c8a84)
      g.m = [0.3, 0, 0, 0]
      for (const s of [1, -1]) g.grid(8 + d * 4, 5, true, (i, j) => { const a = (i / (8 + d * 4)) * 6.2832, r = [0.02, 0.028, 0.028, 0.022, 0][j]; return [-0.008 + Math.cos(a) * r, -0.01 + Math.sin(a) * r, s * (0.08 + [0, 0.003, 0.013, 0.018, 0.018][j])] }, 0x16130f, s < 0)
    } else if (kind === 'comb') {
      g.m = [0.25, 0.6, 0, 0]
      const band: V3[] = Array.from({ length: 9 }, (_, i) => { const a = -1.35 + (i / 8) * 2.7; return [0.052 * Math.cos(a) + 0.045, 0.082, Math.sin(a) * 0.108] })
      if (hair === 'pompadour') g.tube(band, band.map((_, i) => 0.0025 + 0.003 * gauss(i - 4, 1)), 4 + d, trim)
    }
  }
}
