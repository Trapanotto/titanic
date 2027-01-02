/**
 * Geometry kit. Everything static is written into a few large buffers (one per material and
 * chunk) with lamp light baked per vertex, so whole rooms cost a handful of draw calls.
 */
import * as T from 'three'
import { material, type Materials } from './materials.ts'
import type { Quality } from './quality.ts'
import { Physics, type Box, type Floor, type Wall } from './physics.ts'

export { material }
export interface Lamp { x: number; y: number; z: number; r: number; g: number; b: number; radius: number }
export interface Interact {
  id: string; x: number; y: number; z: number; r: number
  label: string | (() => string)
  on: () => void
  /** Hide without removing. */
  off?: boolean
  /** Wins over others in reach. */
  first?: boolean
}
export interface Spot { x: number; y: number; z: number; yaw: number; pitch?: number }

class Bucket {
  pos = new Float32Array(3072); nor = new Int8Array(4096); uv = new Float32Array(2048)
  col = new Uint8Array(4096); sky = new Uint8Array(1024); idx = new Uint32Array(3072)
  n = 0; i = 0
  mat: string
  mesh: T.Mesh | null = null
  constructor(mat: string) { this.mat = mat }
  needV(k: number) {
    if ((this.n + k) * 3 <= this.pos.length) return
    const c = Math.max(this.n + k, (this.pos.length / 3) * 2)
    const g = <A extends Float32Array | Int8Array | Uint8Array>(a: A, s: number) => { const b = new (a.constructor as new (n: number) => A)(c * s); b.set(a); return b }
    this.pos = g(this.pos, 3); this.nor = g(this.nor, 4); this.uv = g(this.uv, 2); this.col = g(this.col, 4); this.sky = g(this.sky, 1)
  }
  needI(k: number) {
    if (this.i + k <= this.idx.length) return
    const b = new Uint32Array(Math.max(this.i + k, this.idx.length * 2)); b.set(this.idx); this.idx = b
  }
}
export type Proto = Map<string, Bucket>
type P3 = readonly [number, number, number]
type P2 = readonly [number, number]

export interface BoxOpts {
  /** Faces to leave out: any of 'x','X','y','Y','z','Z' (lower case = negative side). */
  skip?: string
  /** Swap texture direction (e.g. to turn wood grain). */
  turn?: boolean
  /** Longest edge between vertices in metres (finer = smoother baked light). */
  cut?: number
  /** Also register a collision box. */
  solid?: boolean
}

export class Builder {
  readonly zone: string
  readonly q: Quality
  readonly mats: Materials
  readonly physics: Physics
  lamps: Lamp[] = []
  interacts: Interact[] = []
  /** Doors drawn on the outside that lead into the passages, ship space. */
  doors: { x: number; y: number; z: number }[] = []
  spots: Record<string, Spot> = {}
  parts: Record<string, T.Group> = {}
  /** Chunk length along x for frustum culling; Infinity for rooms. */
  chunk = Infinity
  /** Default longest edge for boxes and planes. */
  cutDefault: number
  private buckets: Proto = new Map()
  private pending: [Proto, T.Group][] = []
  private m = new T.Matrix4()
  private stack: T.Matrix4[] = []
  private name = 'paint'
  private inv = 1
  private r = 255; private g = 255; private b = 255; private s = 255
  private bk: Bucket | null = null

  /** Ship-local position of the local origin: everything below is written relative to it. */
  readonly origin: P3

  constructor(zone: string, q: Quality, mats: Materials, physics: Physics, outdoors: boolean, origin: P3 = [0, 0, 0]) {
    this.zone = zone; this.q = q; this.mats = mats; this.physics = physics; this.origin = origin
    this.m.setPosition(...origin)
    this.s = outdoors ? 255 : 0
    this.cutDefault = [2.6, 1.8, 1.2, 0.9][q.tier]
  }
  /** Segment count scaled by quality, never below min. */
  seg(n: number, min = 4) { return Math.max(min, Math.round(n * this.q.detail)) }

  // ---- state -------------------------------------------------------------
  /** Select material and tint (sRGB hex, multiplied with the material). */
  use(name: string, tint = 0xffffff) {
    this.name = name; this.inv = 1 / this.mats.meters(name); this.bk = null
    return this.tint(tint)
  }
  tint(hex: number) {
    const f = (v: number) => { const c = v / 255; return Math.round(255 * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) }
    this.r = f((hex >> 16) & 255); this.g = f((hex >> 8) & 255); this.b = f(hex & 255)
    return this
  }
  /** Share of sun, sky and flashes that reaches the following geometry (0 inside, 1 outside). */
  sky(v: number) { this.s = Math.round(v * 255); return this }
  /** Run fn in a moved (and rotated about y, then x, z) frame. */
  at(x: number, y: number, z: number, fn: () => void, ry = 0, rx = 0, rz = 0, scale: number | P3 = 1) {
    this.stack.push(this.m.clone())
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s[0], s[1], s[2])))
    fn()
    this.m = this.stack.pop()!
    this.bk = null
  }

  // ---- raw vertices ------------------------------------------------------
  private bucket(wx: number) {
    if (this.chunk === Infinity && this.bk) return this.bk
    const k = this.chunk === Infinity ? this.name : `${this.name}|${Math.floor(wx / this.chunk)}`
    let b = this.buckets.get(k)
    if (!b) this.buckets.set(k, (b = new Bucket(this.name)))
    return (this.bk = b)
  }
  /** Vertices of one primitive must land in one chunk: call before v(). Local centre x decides. */
  begin(cx = 0, cy = 0, cz = 0) {
    const e = this.m.elements
    return this.bucket(e[0] * cx + e[4] * cy + e[8] * cz + e[12])
  }
  /** Add a vertex in local space with metric UV; returns its index. */
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number) {
    const b = this.bk ?? this.begin(x, y, z)
    b.needV(1)
    const e = this.m.elements, n = b.n++
    b.pos[n * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]
    b.pos[n * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
    b.pos[n * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
    // Scale is applied inversely so stretched parts keep correct normals.
    const sx = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], sy = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], sz = e[8] * e[8] + e[9] * e[9] + e[10] * e[10]
    nx /= sx; ny /= sy; nz /= sz
    const X = e[0] * nx + e[4] * ny + e[8] * nz, Y = e[1] * nx + e[5] * ny + e[9] * nz, Z = e[2] * nx + e[6] * ny + e[10] * nz
    const l = 127 / (Math.hypot(X, Y, Z) || 1)
    b.nor[n * 4] = X * l; b.nor[n * 4 + 1] = Y * l; b.nor[n * 4 + 2] = Z * l
    b.uv[n * 2] = u * this.inv; b.uv[n * 2 + 1] = w * this.inv
    b.col[n * 4] = this.r; b.col[n * 4 + 1] = this.g; b.col[n * 4 + 2] = this.b; b.col[n * 4 + 3] = 255
    b.sky[n] = this.s
    return n
  }
  tri(a: number, c: number, d: number) {
    const b = this.bk!
    b.needI(3)
    // Mirrored frames flip the winding.
    if (this.m.determinant() < 0) { const t = c; c = d; d = t }
    b.idx[b.i++] = a; b.idx[b.i++] = c; b.idx[b.i++] = d
  }

  // ---- primitives --------------------------------------------------------
  /** Parallelogram from origin o spanned by u and v; normal = u × v. uv offsets in metres. */
  face(o: P3, u: P3, v: P3, cut = this.cutDefault, turn = false, uo = 0, vo = 0) {
    const lu = Math.hypot(...u), lv = Math.hypot(...v)
    if (lu < 1e-6 || lv < 1e-6) return
    let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l
    // Long decks are split so that chunks stay cullable.
    const nu = Math.max(1, Math.ceil(lu / cut)), nv = Math.max(1, Math.ceil(lv / cut))
    this.begin(o[0] + (u[0] + v[0]) / 2, o[1] + (u[1] + v[1]) / 2, o[2] + (u[2] + v[2]) / 2)
    const first = this.bk!.n
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, c = j / nv, s = uo + a * lu, t = vo + c * lv
      this.v(o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c, o[2] + u[2] * a + v[2] * c, nx, ny, nz, turn ? t : s, turn ? s : t)
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const p = first + j * (nu + 1) + i
      this.tri(p, p + 1, p + nu + 2); this.tri(p, p + nu + 2, p + nu + 1)
    }
  }
  /** Axis-aligned box from min to max corner. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: BoxOpts = {}) {
    const s = o.skip ?? '', c = o.cut ?? this.cutDefault, t = !!o.turn, w = x1 - x0, h = y1 - y0, d = z1 - z0
    if (!s.includes('Z')) this.face([x0, y0, z1], [w, 0, 0], [0, h, 0], c, t, x0, y0)
    if (!s.includes('z')) this.face([x1, y0, z0], [-w, 0, 0], [0, h, 0], c, t, -x1, y0)
    if (!s.includes('X')) this.face([x1, y0, z1], [0, 0, -d], [0, h, 0], c, t, -z1, y0)
    if (!s.includes('x')) this.face([x0, y0, z0], [0, 0, d], [0, h, 0], c, t, z0, y0)
    if (!s.includes('Y')) this.face([x0, y1, z1], [w, 0, 0], [0, 0, -d], c, t, x0, -z1)
    if (!s.includes('y')) this.face([x0, y0, z0], [w, 0, 0], [0, 0, d], c, t, x0, z0)
    if (o.solid) this.solid(x0, x1, y0, y1, z0, z1)
    return this
  }
  /** Box given by centre-bottom and size. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, o?: BoxOpts) {
    return this.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, o)
  }
  /** Surface of revolution about the local y axis; profile points are [radius, y], bottom to top on the outside. */
  lathe(profile: readonly P2[], segs = 16, sx = 1, sz = 1, arc = Math.PI * 2, start = 0) {
    this.begin(0, profile[0][1], 0)
    const first = this.bk!.n, n = profile.length
    let len = 0
    const rMax = Math.max(...profile.map(p => p[0]))
    for (let j = 0; j < n; j++) {
      const p = profile[j], a = profile[Math.max(0, j - 1)], c = profile[Math.min(n - 1, j + 1)]
      if (j) len += Math.hypot(p[0] - a[0], p[1] - a[1])
      const dr = c[0] - a[0], dy = c[1] - a[1]
      for (let i = 0; i <= segs; i++) {
        const t = start + (i / segs) * arc, co = Math.cos(t), si = Math.sin(t)
        this.v(p[0] * co * sx, p[1], p[0] * si * sz, (dy * co) / sx, -dr, (dy * si) / sz, (i / segs) * arc * rMax, len)
      }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < segs; i++) {
      const p = first + j * (segs + 1) + i, q = p + segs + 1
      this.tri(p, q, q + 1); this.tri(p, q + 1, p + 1)
    }
    return this
  }
  /** Cylinder or cone standing on (x,y,z), closed by default with sharp rims. */
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, segs = 12, caps = true) {
    this.at(x, y, z, () => {
      this.lathe([[r0, 0], [r1, h]], segs)
      if (!caps) return
      if (r1 > 0) this.disc(0, h, 0, r1, segs, true)
      if (r0 > 0) this.disc(0, 0, 0, r0, segs, false)
    })
    return this
  }
  disc(x: number, y: number, z: number, r: number, segs = 12, up = true, sx = 1, sz = 1) {
    this.begin(x, y, z)
    const n = up ? 1 : -1, c = this.v(x, y, z, 0, n, 0, x, z), f = this.bk!.n
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI * 2, px = x + Math.cos(t) * r * sx, pz = z + Math.sin(t) * r * sz
      this.v(px, y, pz, 0, n, 0, px, pz)
    }
    for (let i = 0; i < segs; i++) if (up) this.tri(c, f + i + 1, f + i); else this.tri(c, f + i, f + i + 1)
    return this
  }
  ball(x: number, y: number, z: number, r: number, segs = 12, sy = 1) {
    const rows = Math.max(3, segs >> 1), p: P2[] = []
    for (let j = 0; j <= rows; j++) { const t = -Math.PI / 2 + (j / rows) * Math.PI; p.push([Math.max(1e-4, Math.cos(t) * r), Math.sin(t) * r * sy]) }
    this.at(x, y, z, () => this.lathe(p, segs))
    return this
  }
  /** Round tube along a polyline. */
  tube(pts: readonly P3[], r: number | ((t: number) => number), segs = 6, closed = false) {
    const V = pts.map(p => new T.Vector3(...p)), n = V.length
    this.begin(V[0].x, V[0].y, V[0].z)
    const first = this.bk!.n, N = new T.Vector3(), B = new T.Vector3(), d = new T.Vector3(), prev = new T.Vector3()
    let len = 0
    for (let j = 0; j < n; j++) {
      const a = V[closed ? (j - 1 + n) % n : Math.max(0, j - 1)], c = V[closed ? (j + 1) % n : Math.min(n - 1, j + 1)]
      d.subVectors(c, a).normalize()
      if (!j) prev.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0)
      B.crossVectors(d, prev).normalize(); N.crossVectors(B, d).normalize(); prev.copy(N)
      if (j) len += V[j].distanceTo(V[j - 1])
      const rr = typeof r === 'number' ? r : r(j / (n - 1))
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * Math.PI * 2, co = Math.cos(t), si = Math.sin(t)
        const x = N.x * co + B.x * si, y = N.y * co + B.y * si, z = N.z * co + B.z * si
        this.v(V[j].x + x * rr, V[j].y + y * rr, V[j].z + z * rr, x, y, z, (i / segs) * 6.283 * rr, len)
      }
    }
    const rows = closed ? n : n - 1
    for (let j = 0; j < rows; j++) for (let i = 0; i < segs; i++) {
      const p = first + j * (segs + 1) + i, q = first + ((j + 1) % n) * (segs + 1) + i
      this.tri(p, p + 1, q + 1); this.tri(p, q + 1, q)
    }
    return this
  }
  /** Thin straight rod between two points. */
  rod(a: P3, c: P3, r: number, segs = 5) { return this.tube([a, c], r, segs) }
  /** Convex or simple polygon in local XY extruded along +z by depth, flat shaded. Counter-clockwise. */
  prism(poly: readonly P2[], depth: number, z0 = 0) {
    const n = poly.length
    let len = 0
    for (let i = 0; i < n; i++) {
      const a = poly[i], c = poly[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1])
      this.face([a[0], a[1], z0 + depth], [0, 0, -depth], [c[0] - a[0], c[1] - a[1], 0], this.cutDefault, true, 0, len)
      len += l
    }
    const tris = T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), [])
    for (const side of [1, -1]) {
      this.begin(poly[0][0], poly[0][1], z0)
      const f = this.bk!.n
      for (const p of poly) this.v(p[0], p[1], side > 0 ? z0 + depth : z0, 0, 0, side, p[0], p[1])
      for (const t of tris) if (side > 0) this.tri(f + t[0], f + t[1], f + t[2]); else this.tri(f + t[0], f + t[2], f + t[1])
    }
    return this
  }
  /** Smooth surface from a grid of points: rows[j][i]. Normals from neighbours; normal = du × dv. */
  sheet(rows: readonly (readonly P3[])[], flip = false) {
    const nv = rows.length, nu = rows[0].length, mid = rows[nv >> 1][nu >> 1]
    this.begin(mid[0], mid[1], mid[2])
    const first = this.bk!.n, a = new T.Vector3(), c = new T.Vector3()
    const su = new Float32Array(nu)
    for (let j = 0; j < nv; j++) {
      let u = 0
      for (let i = 0; i < nu; i++) {
        const p = rows[j][i], l = rows[j][Math.max(0, i - 1)], r = rows[j][Math.min(nu - 1, i + 1)], d = rows[Math.max(0, j - 1)][i], t = rows[Math.min(nv - 1, j + 1)][i]
        a.set(r[0] - l[0], r[1] - l[1], r[2] - l[2]); c.set(t[0] - d[0], t[1] - d[1], t[2] - d[2]); a.cross(c)
        if (flip) a.negate()
        if (a.lengthSq() < 1e-12) a.set(0, 1, 0)
        if (i) u += Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2])
        if (j) su[i] += Math.hypot(p[0] - d[0], p[1] - d[1], p[2] - d[2]); else su[i] = 0
        this.v(p[0], p[1], p[2], a.x, a.y, a.z, u, su[i])
      }
    }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const p = first + j * nu + i
      if (flip) { this.tri(p, p + nu + 1, p + 1); this.tri(p, p + nu, p + nu + 1) }
      else { this.tri(p, p + 1, p + nu + 1); this.tri(p, p + nu + 1, p + nu) }
    }
    return this
  }

  // ---- repetition --------------------------------------------------------
  /** Record geometry once … */
  proto(fn: () => void): Proto {
    const keep = this.buckets, m = this.m, c = this.chunk
    this.buckets = new Map(); this.m = new T.Matrix4(); this.chunk = Infinity; this.bk = null
    fn()
    const out = this.buckets
    this.buckets = keep; this.m = m; this.chunk = c; this.bk = null
    return out
  }
  /** … and place copies cheaply. */
  stamp(p: Proto, x: number, y: number, z: number, ry = 0, scale: number | P3 = 1, rx = 0, rz = 0) {
    this.at(x, y, z, () => {
      const e = this.m.elements, flip = this.m.determinant() < 0
      const sx = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, sy = e[4] ** 2 + e[5] ** 2 + e[6] ** 2, sz = e[8] ** 2 + e[9] ** 2 + e[10] ** 2
      const name = this.name
      for (const s of p.values()) {
        this.name = s.mat; this.bk = null
        const d = this.begin()
        d.needV(s.n); d.needI(s.i)
        const o = d.n
        for (let i = 0; i < s.n; i++) {
          const a = s.pos[i * 3], b = s.pos[i * 3 + 1], c = s.pos[i * 3 + 2], q = (o + i) * 3
          d.pos[q] = e[0] * a + e[4] * b + e[8] * c + e[12]; d.pos[q + 1] = e[1] * a + e[5] * b + e[9] * c + e[13]; d.pos[q + 2] = e[2] * a + e[6] * b + e[10] * c + e[14]
          const nx = s.nor[i * 4] / sx, ny = s.nor[i * 4 + 1] / sy, nz = s.nor[i * 4 + 2] / sz
          const X = e[0] * nx + e[4] * ny + e[8] * nz, Y = e[1] * nx + e[5] * ny + e[9] * nz, Z = e[2] * nx + e[6] * ny + e[10] * nz, l = 127 / (Math.hypot(X, Y, Z) || 1), w = (o + i) * 4
          d.nor[w] = X * l; d.nor[w + 1] = Y * l; d.nor[w + 2] = Z * l
        }
        d.uv.set(s.uv.subarray(0, s.n * 2), o * 2); d.col.set(s.col.subarray(0, s.n * 4), o * 4); d.sky.set(s.sky.subarray(0, s.n), o)
        for (let i = 0; i < s.i; i += 3) {
          d.idx[d.i + i] = s.idx[i] + o; d.idx[d.i + i + 1] = s.idx[i + (flip ? 2 : 1)] + o; d.idx[d.i + i + 2] = s.idx[i + (flip ? 1 : 2)] + o
        }
        d.n += s.n; d.i += s.i
      }
      this.name = name; this.bk = null
    }, ry, rx, rz, scale)
  }
  /** Movable part with its own group; build around the local origin. Placed at (x,y,z) in ZONE space (ignores at()), rotated by ry. */
  part(name: string, x: number, y: number, z: number, fn: () => void, ry = 0): T.Group {
    const p = this.proto(fn), g = new T.Group()
    g.name = name; g.position.set(x + this.origin[0], y + this.origin[1], z + this.origin[2]); g.rotation.y = ry
    g.updateMatrix()
    this.pending.push([p, g])
    this.parts[name] = g
    return g
  }

  /** A moving part at the present transform (turned about y only). */
  hinge(name: string, x: number, y: number, z: number, fn: () => void): T.Group {
    const p = new T.Vector3(x, y, z).applyMatrix4(this.m), e = this.m.elements
    const g = this.part(name, p.x - this.origin[0], p.y - this.origin[1], p.z - this.origin[2], fn, Math.atan2(e[8], e[10]))
    g.rotation.order = 'YXZ'
    return g
  }

  // ---- light, collision, meaning ------------------------------------------
  /** Lamp whose light is baked into this zone. intensity ~ albedo multiplier at 1 m. */
  lamp(x: number, y: number, z: number, intensity = 1, color = 0xffcf8f, radius = 9) {
    const c = new T.Color(color)
    const p = new T.Vector3(x, y, z).applyMatrix4(this.m)
    this.lamps.push({ x: p.x, y: p.y, z: p.z, r: c.r * intensity, g: c.g * intensity, b: c.b * intensity, radius })
  }
  /** Collision box in local coordinates; rotation by multiples of 90° is respected. */
  solid(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box {
    const a = new T.Vector3(x0, y0, z0).applyMatrix4(this.m), c = new T.Vector3(x1, y1, z1).applyMatrix4(this.m)
    return this.physics.box({ x0: Math.min(a.x, c.x), x1: Math.max(a.x, c.x), y0: Math.min(a.y, c.y), y1: Math.max(a.y, c.y), z0: Math.min(a.z, c.z), z1: Math.max(a.z, c.z) })
  }
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number): Wall {
    const [x, y, z] = this.origin
    return this.physics.wall({ ax: ax + x, az: az + z, bx: bx + x, bz: bz + z, y0: y0 + y, y1: y1 + y })
  }
  floor(x0: number, x1: number, z0: number, z1: number, y0: number, y1 = y0, axis: 'x' | 'z' = 'x', sound = 'wood'): Floor {
    const [x, y, z] = this.origin
    return this.physics.floor({ x0: x0 + x, x1: x1 + x, z0: z0 + z, z1: z1 + z, y0: y0 + y, y1: y1 + y, axis, sound })
  }
  /** Level floor in the current at() frame (turned by multiples of 90°). */
  pad(x0: number, x1: number, z0: number, z1: number, y = 0, sound = 'wood'): Floor {
    const a = new T.Vector3(x0, y, z0).applyMatrix4(this.m), c = new T.Vector3(x1, y, z1).applyMatrix4(this.m)
    return this.physics.floor({ x0: Math.min(a.x, c.x), x1: Math.max(a.x, c.x), z0: Math.min(a.z, c.z), z1: Math.max(a.z, c.z), y0: a.y, y1: a.y, axis: 'x', sound })
  }
  /** Point of the current at() frame in ship space. */
  here(x = 0, y = 0, z = 0) { return new T.Vector3(x, y, z).applyMatrix4(this.m) }
  /** Contextual action offered when the player is near and looks towards it. */
  interact(i: Interact) { i.x += this.origin[0]; i.y += this.origin[1]; i.z += this.origin[2]; this.interacts.push(i); return i }
  /** Named place for the story, the place list and tests. yaw: 0 = towards the bow, +90° (rad) = starboard. */
  spot(name: string, x: number, y: number, z: number, yaw = 0, pitch = 0) { this.spots[name] = { x: x + this.origin[0], y: y + this.origin[1], z: z + this.origin[2], yaw, pitch } }
  /** Geometry that can be taken out again later, e.g. a closed door before it swings open. Call the result with false to hide. */
  loose(fn: () => void): (on: boolean) => void {
    const from = new Map([...this.buckets].map(([k, b]) => [k, b.i])), cuts: [Bucket, number, number][] = []
    fn()
    for (const [k, b] of this.buckets) { const a = from.get(k) ?? 0; if (b.i > a) cuts.push([b, a, b.i]) }
    return on => {
      for (const [b, a, e] of cuts) {
        const ix = b.mesh?.geometry.index
        if (!ix) continue
        for (let i = a; i < e; i++) ix.array[i] = on ? b.idx[i] : 0
        ix.addUpdateRange(a, e - a); ix.needsUpdate = true
      }
    }
  }

  // ---- output ------------------------------------------------------------
  private light(b: Bucket, at?: T.Matrix4) {
    const out = new Uint8Array(b.n * 4), v = new T.Vector3(), n = new T.Vector3(), BL = 128
    let L = this.lamps
    for (let i = 0; i < b.n; i++) {
      // Neighbouring vertices share a short list of lamps that can reach them.
      if (!at && i % BL === 0) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
        for (let k = i, e = Math.min(b.n, i + BL); k < e; k++) {
          const x = b.pos[k * 3], y = b.pos[k * 3 + 1], z = b.pos[k * 3 + 2]
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z
        }
        L = this.lamps.filter(l => Math.max(x0 - l.x, 0, l.x - x1) ** 2 + Math.max(y0 - l.y, 0, l.y - y1) ** 2 + Math.max(z0 - l.z, 0, l.z - z1) ** 2 < l.radius * l.radius)
      }
      v.fromArray(b.pos, i * 3); n.set(b.nor[i * 4] / 127, b.nor[i * 4 + 1] / 127, b.nor[i * 4 + 2] / 127)
      if (at) { v.applyMatrix4(at); n.transformDirection(at) }
      let r = 0, g = 0, bl = 0
      for (const l of L) {
        const dx = l.x - v.x, dy = l.y - v.y, dz = l.z - v.z, d2 = dx * dx + dy * dy + dz * dz, R2 = l.radius * l.radius
        if (d2 > R2) continue
        const d = Math.sqrt(d2) || 1e-3, c = (dx * n.x + dy * n.y + dz * n.z) / d
        // Wrapped diffuse stands in for light bounced around the room.
        const w = 0.22 + 0.78 * Math.max(0, c * 0.8 + 0.2), f = 1 - d2 / R2, k = (w * f * f) / (0.6 + 0.25 * d2 * 0.35)
        r += l.r * k; g += l.g * k; bl += l.b * k
      }
      const e = (x: number) => Math.min(255, Math.round(Math.sqrt(x / 4) * 255))
      out[i * 4] = e(r); out[i * 4 + 1] = e(g); out[i * 4 + 2] = e(bl); out[i * 4 + 3] = b.sky[i]
    }
    return out
  }
  private mesh(b: Bucket, at?: T.Matrix4) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(b.pos.slice(0, b.n * 3), 3))
    g.setAttribute('normal', new T.BufferAttribute(b.nor.slice(0, b.n * 4), 4, true))
    g.setAttribute('uv', new T.BufferAttribute(b.uv.slice(0, b.n * 2), 2))
    g.setAttribute('color', new T.BufferAttribute(b.col.slice(0, b.n * 4), 4, true))
    g.setAttribute('glow', new T.BufferAttribute(this.light(b, at), 4, true))
    g.setIndex(new T.BufferAttribute(b.n > 65535 ? b.idx.slice(0, b.i) : new Uint16Array(b.idx.subarray(0, b.i)), 1))
    g.computeBoundingSphere()
    const m = new T.Mesh(g, this.mats.get(b.mat)), kind = this.mats.recipe(b.mat).kind ?? 'solid'
    m.name = `${this.zone}:${b.mat}`
    m.castShadow = kind === 'solid'; m.receiveShadow = kind === 'solid'
    if (kind === 'glass') m.renderOrder = 5
    return m
  }
  /** Turn the collected buffers into meshes, yielding between them. */
  *flush(into: T.Object3D): Generator<void> {
    for (const b of this.buckets.values()) { if (b.i) into.add((b.mesh = this.mesh(b))); yield }
    for (const [p, g] of this.pending) { for (const b of p.values()) g.add(this.mesh(b, g.matrix)); into.add(g); yield }
    this.pending = []
    this.buckets.clear()
  }
}
