// Smooth castings from implicit shapes. A field gives the distance to the
// surface, negative inside. It is meshed once with surface nets.
export type Field = (x: number, y: number, z: number) => number
export type P = readonly [number, number, number]
const { sqrt, min, max, abs } = Math
// Math.hypot guards against overflow and takes several times as long.
export const hypot = (x: number, y: number, z = 0) => sqrt(x * x + y * y + z * z)

export const ball =
  ([cx, cy, cz]: P, [a, b, c]: P): Field =>
  (x, y, z) => {
    const u = (x - cx) / a,
      v = (y - cy) / b,
      w = (z - cz) / c
    const k = hypot(u, v, w),
      g = hypot(u / a, v / b, w / c)
    return g < 1e-6 ? -min(a, b, c) : (k * (k - 1)) / g
  }
// A limb whose thickness changes evenly from one joint to the next.
export const limb =
  (a: P, b: P, r: number, q = r): Field =>
  (x, y, z) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const t = max(
      0,
      min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)),
    )
    return hypot(x - a[0] - t * dx, y - a[1] - t * dy, z - a[2] - t * dz) - r - (q - r) * t
  }
export const blend = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k
  return min(a, b) - h * h * k * 0.25
}
export const carve = (a: number, b: number, k: number) => -blend(-a, b, k)

export type Casting = ReturnType<typeof casting>
export function casting(field: Field, lo: P, hi: P, cell: number, deep: P, high: P) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell / 4) * 4 + 1),
    [nx, ny, nz] = n
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const d = new Float32Array(nx * ny * nz)
  // Whole blocks far from the surface are settled by a single sample.
  for (let k = 0; k < nz; k += 4)
    for (let j = 0; j < ny; j += 4)
      for (let i = 0; i < nx; i += 4) {
        const mid = field(lo[0] + (i + 1.5) * cell, lo[1] + (j + 1.5) * cell, lo[2] + (k + 1.5) * cell)
        const far = abs(mid) > cell * 4.2
        for (let c = k; c < min(nz, k + 4); c++)
          for (let b = j; b < min(ny, j + 4); b++)
            for (let a = i; a < min(nx, i + 4); a++)
              d[at(a, b, c)] = far ? mid : field(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell)
      }
  // Each cell reads only forward neighbours. After its last distance read,
  // reuse that slot for the vertex ID needed by subsequent cells.
  const id = new Int32Array(d.buffer),
    pos: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    index: number[] = []
  const e = cell * 0.5
  const step = [1, nx, nx * ny]
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let count = 0,
          x = 0,
          y = 0,
          z = 0
        const o = at(i, j, k)
        const inside = d[o] < 0
        let mixed = false
        for (let c = 1; c < 8 && !mixed; c++)
          mixed = d[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0 !== inside
        if (!mixed) continue
        for (let c = 0; c < 8; c++)
          for (const bit of [1, 2, 4]) {
            if (c & bit) continue
            const o = c | bit
            const p = d[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))],
              q = d[at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2))]
            if (p < 0 === q < 0) continue
            const t = p / (p - q)
            x += (c & 1) + (bit === 1 ? t : 0)
            y += ((c >> 1) & 1) + (bit === 2 ? t : 0)
            z += (c >> 2) + (bit === 4 ? t : 0)
            count++
          }
        x = lo[0] + (i + x / count) * cell
        y = lo[1] + (j + y / count) * cell
        z = lo[2] + (k + z / count) * cell
        let u = field(x + e, y, z) - field(x - e, y, z),
          v = field(x, y + e, z) - field(x, y - e, z),
          w = field(x, y, z + e) - field(x, y, z - e)
        const l = sqrt(u * u + v * v + w * w) || 1
        u /= l
        v /= l
        w /= l
        id[o] = pos.length / 3
        pos.push(x, y, z)
        normal.push(u, v, w)
        // Verdigris and wax gather in the hollows, hands polish what stands out.
        const open = field(x + u * 0.012, y + v * 0.012, z + w * 0.012) / 0.012
        const tone = max(0.16, min(1, open * 1.25 - 0.25))
        for (let c = 0; c < 3; c++) color.push(deep[c] + (high[c] - deep[c]) * tone)
        // A crossing edge belongs to four mixed cells. The other three
        // already have IDs, and its far endpoint is still a distance.
        if (!i || !j || !k) continue
        for (let a = 0; a < 3; a++) {
          if (d[o + step[a]] < 0 === inside) continue
          const b = step[(a + 1) % 3],
            c = step[(a + 2) % 3]
          const [p, q, r, s] = [id[o - b - c], id[o - c], id[o], id[o - b]]
          if (inside) index.push(p, q, r, p, r, s)
          else index.push(p, r, q, p, s, r)
        }
      }
  return {
    position: new Float32Array(pos),
    normal: new Float32Array(normal),
    color: new Float32Array(color),
    index: pos.length / 3 <= 65535 ? new Uint16Array(index) : new Uint32Array(index),
  }
}
