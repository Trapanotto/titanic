/** Small mesher for figures: smooth grids without texture coordinates, coloured and weighted per vertex. */
import * as T from 'three'

export type V3 = [number, number, number]
/** Bone index, or [bone, weight, …] with up to four pairs. */
export type Weights = number | number[]
/** rough, metal, detail strength, surface: 0 cloth · 0.33 hair · 0.66 fur · 1 skin */
export type Mat = readonly [number, number, number, number]
export type Colour = number | V3

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
export const gauss = (v: number, s: number) => Math.exp(-(v * v) / (2 * s * s))
export const rgb = (h: Colour): V3 => typeof h === 'number' ? [(h >> 16) & 255, (h >> 8) & 255, h & 255] : h
export const shade = (c: Colour, k: number): V3 => { const v = rgb(c); return [v[0] * k, v[1] * k, v[2] * k] }
export const blend = (a: Colour, b: Colour, t: number): V3 => { const p = rgb(a), q = rgb(b); return [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)] }
/** Smooth interpolation through key rows at fractional index v. */
export function spline(k: readonly (readonly number[])[], v: number): number[] {
  const n = k.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(v))), t = v - i
  const a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(n, i + 2)]
  return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))
}
/** Row parameters 0..n-1 with `sub` steps between keys. */
export const steps = (n: number, sub: number) => Array.from({ length: (n - 1) * sub + 1 }, (_, i) => i / sub)
export function random(seed: number) {
  let s = (Math.imul(seed + 11, 2654435761) ^ 0x5bd1e995) >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export class Mesher {
  pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; bi: number[] = []; bw: number[] = []; idx: number[] = []
  m: Mat = [0.9, 0, 1, 0]
  /** Rest-space transform applied after `warp`. */
  xf: T.Matrix4 | null = null
  warp: ((p: V3) => V3) | null = null
  w: Weights | ((p: V3) => Weights) = 0
  /** Occlusion painted into the colours, from the unwarped position. */
  ao: ((p: V3) => number) | null = null
  get n() { return this.pos.length / 3 }

  private v(p: V3, c: V3) {
    const w = typeof this.w === 'function' ? this.w(p) : this.w, k = this.ao ? this.ao(p) : 1
    let q = this.warp ? this.warp(p) : p
    if (this.xf) { const e = this.xf.elements, [x, y, z] = q; q = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]] }
    this.pos.push(q[0], q[1], q[2]); this.nor.push(0, 0, 0)
    this.col.push(c[0] * k, c[1] * k, c[2] * k, 255)
    this.mat.push(this.m[0] * 255, this.m[1] * 255, this.m[2] * 255, this.m[3] * 255)
    if (typeof w === 'number') { this.bi.push(w, 0, 0, 0); this.bw.push(255, 0, 0, 0); return }
    let s = 0
    for (let i = 1; i < 8; i += 2) s += w[i] ?? 0
    let left = 255
    for (let i = 0; i < 4; i++) {
      const b = w[i * 2 + 1] === undefined ? 0 : Math.round((w[i * 2 + 1] / s) * 255), last = w[i * 2 + 3] === undefined
      const g = last ? left : Math.min(left, b)
      this.bi.push(w[i * 2] ?? 0); this.bw.push(g); left -= g
    }
  }
  /** Grid of nu × nv points. Outside = (row direction) × (column direction) unless flipped. */
  grid(nu: number, nv: number, wrap: boolean, f: (i: number, j: number) => V3, colour: Colour | ((p: V3, i: number, j: number) => Colour), flip = false) {
    const o = this.n, poles: number[] = []
    for (let j = 0; j < nv; j++) {
      let same = true, first: V3 | null = null
      for (let i = 0; i < nu; i++) {
        const p = f(i, j)
        this.v(p, rgb(typeof colour === 'function' ? colour(p, i, j) : colour))
        if (!first) first = p
        else if (Math.abs(p[0] - first[0]) + Math.abs(p[1] - first[1]) + Math.abs(p[2] - first[2]) > 1e-5) same = false
      }
      if (same) poles.push(j)
    }
    const P = this.pos, N = this.nor
    const tri = (a: number, b: number, c: number) => {
      if (flip) { const t = b; b = c; c = t }
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2]
      const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
      if (x * x + y * y + z * z < 1e-18) return
      this.idx.push(a, b, c)
      for (const q of [a, b, c]) { N[q * 3] += x; N[q * 3 + 1] += y; N[q * 3 + 2] += z }
    }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < (wrap ? nu : nu - 1); i++) {
      const a = o + j * nu + i, b = o + j * nu + ((i + 1) % nu), c = a + nu, d = b + nu
      // Alternate diagonals keep both halves of a face symmetric.
      if (i < nu / 2) { tri(a, c, d); tri(a, d, b) } else { tri(a, c, b); tri(b, c, d) }
    }
    for (const j of poles) {
      let x = 0, y = 0, z = 0
      for (let i = 0; i < nu; i++) { const q = (o + j * nu + i) * 3; x += N[q]; y += N[q + 1]; z += N[q + 2] }
      for (let i = 0; i < nu; i++) { const q = (o + j * nu + i) * 3; N[q] = x; N[q + 1] = y; N[q + 2] = z }
    }
  }
  /** Round tube through points with a radius (or [normal, binormal] radii) per point; ends closed. */
  tube(pts: V3[], r: (number | [number, number])[], segs: number, colour: Colour | ((p: V3, i: number, j: number) => Colour), sub = 1) {
    const keys = pts.map((p, i) => { const q = r[i]; return [...p, ...(typeof q === 'number' ? [q, q] : q)] })
    const S = steps(keys.length, sub).map(v => spline(keys, v)), n = S.length
    const d = new T.Vector3(), N = new T.Vector3(0, 0, 1), B = new T.Vector3(), F: [V3, V3][] = []
    for (let j = 0; j < n; j++) {
      const a = S[Math.max(0, j - 1)], c = S[Math.min(n - 1, j + 1)]
      d.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize()
      if (!j && Math.abs(d.z) > 0.9) N.set(1, 0, 0)
      B.crossVectors(d, N).normalize(); N.crossVectors(B, d).normalize()
      F.push([[N.x, N.y, N.z], [B.x, B.y, B.z]])
    }
    this.grid(segs, n + 2, true, (i, j) => {
      const q = Math.min(n - 1, Math.max(0, j - 1)), s = S[q], k = j === 0 || j === n + 1 ? 0 : 1
      const a = (i / segs) * Math.PI * 2, x = Math.cos(a) * s[3] * k, y = Math.sin(a) * s[4] * k, [u, w] = F[q]
      return [s[0] + u[0] * x + w[0] * y, s[1] + u[1] * x + w[1] * y, s[2] + u[2] * x + w[2] * y]
    }, colour, true)
  }
  /** Ellipsoid. */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, segs: number, colour: Colour | ((p: V3) => Colour)) {
    const rows = Math.max(3, segs >> 1) + 1
    this.grid(segs, rows, true, (i, j) => {
      const t = -Math.PI / 2 + (j / (rows - 1)) * Math.PI, a = (i / segs) * Math.PI * 2, c = j % (rows - 1) ? Math.cos(t) : 0
      return [x + Math.cos(a) * c * rx, y + Math.sin(t) * ry, z + Math.sin(a) * c * rz]
    }, colour)
  }
  /** Low dome facing direction (dx, dz) or, with up, along +y: buttons, badges. */
  dome(p: V3, dir: V3, r: number, h: number, segs: number, colour: Colour) {
    const d = new T.Vector3(...dir).normalize(), u = new T.Vector3(0, 1, 0)
    if (Math.abs(d.y) > 0.9) u.set(1, 0, 0)
    const s = new T.Vector3().crossVectors(u, d).normalize(); u.crossVectors(d, s)
    const q = segs < 5 ? 1 : 0
    this.grid(segs, 3 - q, true, (i, j) => {
      if (q && j) j = 2
      const a = (i / segs) * 6.2832, k = [1, 0.72, 0][j] * r, e = [0, 0.75, 1][j] * h, x = Math.cos(a) * k, y = Math.sin(a) * k
      return [p[0] + s.x * x + u.x * y + d.x * e, p[1] + s.y * x + u.y * y + d.y * e, p[2] + s.z * x + u.z * y + d.z * e]
    }, colour, true)
  }
  geometry() {
    const g = new T.BufferGeometry(), n = this.n, N = new Int8Array(n * 4)
    for (let i = 0; i < n; i++) {
      const x = this.nor[i * 3], y = this.nor[i * 3 + 1], z = this.nor[i * 3 + 2], l = 127 / (Math.hypot(x, y, z) || 1)
      N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l
    }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute('normal', new T.BufferAttribute(N, 4, true))
    g.setAttribute('color', new T.BufferAttribute(new Uint8ClampedArray(this.col), 4, true))
    g.setAttribute('surf', new T.BufferAttribute(new Uint8ClampedArray(this.mat), 4, true))
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(this.bi), 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(this.bw), 4, true))
    g.setIndex(new T.BufferAttribute(new Uint16Array(this.idx), 1))
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.35)
    return g
  }
}
