/** Collision and walking on boxes, wall segments, floors and ramps in ship-local space. */
export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; off?: boolean }
export interface Wall { ax: number; az: number; bx: number; bz: number; y0: number; y1: number; off?: boolean }
/** Rectangle whose height runs from y0 (at x0 or z0) to y1 along `axis`. */
export interface Floor { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; axis: 'x' | 'z'; sound?: string }
export interface Vec { x: number; y: number; z: number }

const CELL = 6
const key = (i: number, j: number) => i * 4096 + j

export class Physics {
  boxes: Box[] = []
  walls: Wall[] = []
  floors: Floor[] = []
  radius = 0.28
  step = 0.5
  height = 1.75
  private grid = new Map<number, { b: Box[]; w: Wall[]; f: Floor[] }>()

  private cell(i: number, j: number) {
    const k = key(i, j)
    let c = this.grid.get(k)
    if (!c) this.grid.set(k, (c = { b: [], w: [], f: [] }))
    return c
  }
  private span(x0: number, x1: number, z0: number, z1: number, fn: (c: { b: Box[]; w: Wall[]; f: Floor[] }) => void) {
    const r = 0.5
    for (let i = Math.floor((x0 - r) / CELL); i <= Math.floor((x1 + r) / CELL); i++)
      for (let j = Math.floor((z0 - r) / CELL); j <= Math.floor((z1 + r) / CELL); j++) fn(this.cell(i, j))
  }
  box(b: Box) { this.log?.push(b); this.boxes.push(b); this.span(b.x0, b.x1, b.z0, b.z1, c => c.b.push(b)); return b }
  wall(w: Wall) {
    this.log?.push(w)
    this.walls.push(w)
    this.span(Math.min(w.ax, w.bx), Math.max(w.ax, w.bx), Math.min(w.az, w.bz), Math.max(w.az, w.bz), c => c.w.push(w))
    return w
  }
  floor(f: Floor) { this.log?.push(f); this.floors.push(f); this.span(f.x0, f.x1, f.z0, f.z1, c => c.f.push(f)); return f }

  private log: (Box | Wall | Floor)[] | null = null
  /** Everything registered while fn runs, to be removed together later. */
  capture(fn: () => void) { const keep = this.log; this.log = []; fn(); const out = this.log; this.log = keep; return out }
  drop(list: (Box | Wall | Floor)[]) {
    const s = new Set<unknown>(list), keep = <A>(a: A[]) => a.filter(o => !s.has(o))
    this.boxes = keep(this.boxes); this.walls = keep(this.walls); this.floors = keep(this.floors)
    for (const c of this.grid.values()) { c.b = keep(c.b); c.w = keep(c.w); c.f = keep(c.f) }
  }

  static heightOn(f: Floor, x: number, z: number) {
    if (f.y0 === f.y1) return f.y0
    const t = f.axis === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0)
    return f.y0 + (f.y1 - f.y0) * Math.min(1, Math.max(0, t))
  }
  /** Highest floor under (x,z) that is reachable from height y. */
  ground(x: number, z: number, y: number): { y: number; floor: Floor } | null {
    const c = this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
    if (!c) return null
    let best = -Infinity, hit: Floor | null = null
    for (const f of c.f) {
      if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue
      const h = Physics.heightOn(f, x, z)
      if (h <= y + this.step && h > best) { best = h; hit = f }
    }
    return hit ? { y: best, floor: hit } : null
  }
  /** Push a body out of everything solid. */
  private resolve(p: Vec) {
    const r = this.radius
    for (let pass = 0; pass < 3; pass++) {
      const c = this.grid.get(key(Math.floor(p.x / CELL), Math.floor(p.z / CELL)))
      if (!c) return
      let moved = false
      for (const b of c.b) {
        if (b.off || p.y + this.height < b.y0 || p.y + this.step >= b.y1) continue
        const qx = Math.max(b.x0, Math.min(b.x1, p.x)), qz = Math.max(b.z0, Math.min(b.z1, p.z))
        const dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz
        if (d2 >= r * r) continue
        moved = true
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2)
          p.x = qx + (dx / d) * r; p.z = qz + (dz / d) * r
        } else {
          const l = p.x - b.x0, rr = b.x1 - p.x, n = p.z - b.z0, s = b.z1 - p.z, m = Math.min(l, rr, n, s)
          if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r
          else if (m === n) p.z = b.z0 - r; else p.z = b.z1 + r
        }
      }
      for (const w of c.w) {
        if (w.off || p.y + this.height < w.y0 || p.y + this.step >= w.y1) continue
        const ex = w.bx - w.ax, ez = w.bz - w.az, l2 = ex * ex + ez * ez || 1e-9
        const t = Math.max(0, Math.min(1, ((p.x - w.ax) * ex + (p.z - w.az) * ez) / l2))
        const dx = p.x - w.ax - ex * t, dz = p.z - w.az - ez * t, d2 = dx * dx + dz * dz
        if (d2 >= r * r) continue
        moved = true
        const d = Math.sqrt(d2)
        if (d > 1e-5) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d) }
        else { const l = Math.sqrt(l2); p.x += (-ez / l) * r; p.z += (ex / l) * r }
      }
      if (!moved) return
    }
  }
  /** Walk by (dx,dz). Never leaves the floors. Mutates and returns p. */
  move(p: Vec, dx: number, dz: number) {
    const len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / 0.15))
    for (let i = 0; i < n; i++) {
      const ox = p.x, oz = p.z, oy = p.y
      p.x += dx / n; p.z += dz / n
      this.resolve(p)
      let g = this.ground(p.x, p.z, p.y)
      if (!g || g.y < oy - 1.2) {
        // Edge: slide along one axis before giving up.
        const tx = p.x, tz = p.z
        p.x = tx; p.z = oz; this.resolve(p); g = this.ground(p.x, p.z, oy)
        if (!g || g.y < oy - 1.2) { p.x = ox; p.z = tz; this.resolve(p); g = this.ground(p.x, p.z, oy) }
        if (!g || g.y < oy - 1.2) { p.x = ox; p.z = oz; p.y = oy; return p }
      }
      p.y = g.y
    }
    return p
  }
}
