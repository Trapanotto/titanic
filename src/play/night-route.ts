/** Finds the walkable way through doors and stairs from the collision data itself, so it always fits the ship. */
import type { Physics, Vec } from '../core/physics.ts'

const S = 0.5
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const
interface Node { i: number; j: number; y: number; g: number; f: number; from: Node | null; shut: boolean }

export class Route {
  /** Way points half a metre apart; `left[i]` is the walking distance from point i to the end. */
  points: Vec[] = []
  left: number[] = []
  private physics: Physics
  constructor(physics: Physics) { this.physics = physics }

  /** Height of the floor when a body fits at cell (i,j) coming from height y, else NaN. */
  private stand(i: number, j: number, y: number) {
    const x = i * S, z = j * S, g = this.physics.ground(x, z, y)
    if (!g || g.y < y - 0.7) return NaN
    const p = { x, y: g.y, z }
    this.physics.move(p, 0, 0)
    return Math.abs(p.x - x) + Math.abs(p.z - z) > 0.03 ? NaN : g.y
  }

  /** A* in slices: call next() until done. Ends at the reachable point closest to `to`. */
  *find(from: Vec, to: Vec): Generator<void> {
    const key = (i: number, j: number, y: number) => `${i},${j},${Math.round(y / 0.8)}`
    const guess = (i: number, j: number, y: number) => Math.max(Math.hypot(i * S - to.x, j * S - to.z), Math.abs(y - to.y) * 1.8)
    const all = new Map<string, Node>(), heap: Node[] = []
    const push = (n: Node) => {
      let k = heap.push(n) - 1
      while (k) { const u = (k - 1) >> 1; if (heap[u].f <= n.f) break; heap[k] = heap[u]; k = u }
      heap[k] = n
    }
    const pop = () => {
      const top = heap[0], last = heap.pop()!
      if (!heap.length) return top
      let k = 0
      for (;;) {
        let c = 2 * k + 1
        if (c >= heap.length) break
        if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++
        if (heap[c].f >= last.f) break
        heap[k] = heap[c]; k = c
      }
      heap[k] = last
      return top
    }
    // The body may stand closer to a wall than any free cell: try the cells around it.
    const ci = Math.round(from.x / S), cj = Math.round(from.z / S)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const y = this.stand(ci + a, cj + b, from.y)
      if (Number.isNaN(y)) continue
      const g = Math.hypot((ci + a) * S - from.x, (cj + b) * S - from.z)
      const n: Node = { i: ci + a, j: cj + b, y, g, f: g + guess(ci + a, cj + b, y), from: null, shut: false }
      all.set(key(n.i, n.j, y), n); push(n)
    }
    let best: Node | null = null, near = Infinity, count = 0
    const ys = new Array<number>(8)
    while (heap.length && count < 40000) {
      const n = pop()
      if (n.shut) continue
      n.shut = true
      const h = guess(n.i, n.j, n.y)
      if (h < near) { near = h; best = n }
      if (h < 0.45) break
      let tight = 0
      for (let d = 0; d < 8; d++) {
        ys[d] = this.stand(n.i + DIRS[d][0], n.j + DIRS[d][1], n.y)
        if (Number.isNaN(ys[d])) tight++
      }
      for (let d = 0; d < 8; d++) {
        if (Number.isNaN(ys[d])) continue
        const [a, b] = DIRS[d]
        if (d > 3 && (Number.isNaN(ys[a > 0 ? 0 : 1]) || Number.isNaN(ys[b > 0 ? 2 : 3]))) continue
        const i = n.i + a, j = n.j + b, k = key(i, j, ys[d])
        // Walls are kept at arm's length where there is room.
        const g = n.g + (d > 3 ? 0.707 : 0.5) * (tight ? 1.5 : 1), old = all.get(k)
        if (old && old.g <= g) continue
        const m: Node = { i, j, y: ys[d], g, f: g + guess(i, j, ys[d]), from: n, shut: false }
        if (old) old.shut = true
        all.set(k, m); push(m)
      }
      if (++count % 60 === 0) yield
    }
    const pts: Vec[] = []
    for (let n = best; n; n = n.from) pts.push({ x: n.i * S, y: n.y, z: n.j * S })
    pts.reverse()
    const left = new Array<number>(pts.length).fill(0)
    for (let k = pts.length - 2; k >= 0; k--) left[k] = left[k + 1] + Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].z - pts[k].z)
    this.points = pts; this.left = left
  }

  /** Index of the way point nearest to p. */
  at(p: Vec) {
    let k = 0, d = Infinity
    this.points.forEach((q, i) => { const e = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 2; if (e < d) { d = e; k = i } })
    return { k, d }
  }
  /** Can a body walk straight from p to q? */
  private clear(p: Vec, q: Vec) {
    const b = { x: p.x, y: p.y, z: p.z }, l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(l / 0.3)
    for (let i = 1; i <= n; i++) {
      const x = p.x + ((q.x - p.x) * i) / n, z = p.z + ((q.z - p.z) * i) / n
      this.physics.move(b, x - b.x, z - b.z)
      if (Math.abs(b.x - x) + Math.abs(b.z - z) > 0.05) return false
    }
    return Math.abs(b.y - q.y) < 0.8
  }
  /** Farthest way point after k that can be walked to in a straight line from p. */
  ahead(p: Vec, k: number, max = 9) {
    const P = this.points
    let e = k
    while (e < P.length - 1 && Math.hypot(P[e + 1].x - p.x, P[e + 1].z - p.z) < max && e - k < 40) e++
    while (e > k && !this.clear(p, P[e])) e = k + ((e - k) >> 1)
    // Halving may jump over a usable point: extend again in small steps.
    while (e < P.length - 1 && e - k < 24 && Math.hypot(P[e + 1].x - p.x, P[e + 1].z - p.z) < max && this.clear(p, P[e + 1])) e++
    return P[e]
  }
}
