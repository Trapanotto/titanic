// Pure arithmetic, without the 3D library: a worker shapes the ice while the
// ship is being fitted out.
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))

// A weathered North Atlantic berg: planar fracture faces meeting in worn
// ridges, one tall peak, a saddle, a lesser pinnacle and a wave-cut notch.
// Survivors compared the outline with the Rock of Gibraltar.
//
// Local frame: x along the ship, y up from the waterline, z away from the
// hull. The buttress that touches the plating has its tip at the origin and
// recedes on either side faster than the curve of the bow, so the rest of the
// ice never cuts through the ship.
const smoothMax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.max(a, b) + h * h * k * 0.25
}
const smoothMin = (a: number, b: number, k: number) => -smoothMax(-a, -b, k)

export function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function noise(x: number, y: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z)
  let u = x - i,
    v = y - j,
    w = z - k
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  w = w * w * (3 - 2 * w)
  const row = (b: number, c: number) => {
    const a = hash(i, j + b, k + c)
    return a + (hash(i + 1, j + b, k + c) - a) * u
  }
  const near = row(0, 0) + (row(1, 0) - row(0, 0)) * v
  const far = row(0, 1) + (row(1, 1) - row(0, 1)) * v
  return (near + (far - near) * w) * 2 - 1
}

// Melting water leaves shallow bowls that meet in sharp crests. The squared
// distance to the nearest of a set of scattered points has that same profile.
function scallops(x: number, y: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z)
  let best = 9
  for (let c = k - 1; c <= k + 1; c++)
    for (let b = j - 1; b <= j + 1; b++)
      for (let a = i - 1; a <= i + 1; a++) {
        const h = hash(a, b, c)
        const u = a + h - x,
          v = b + ((h * 57.31) % 1) - y,
          w = c + ((h * 191.7) % 1) - z
        const d = u * u + v * v + w * w
        if (d < best) best = d
      }
  return Math.min(best, 1)
}
type Plane = [x: number, y: number, z: number, d: number]
// Each block is an intersection of half spaces around its own centre.
const blocks: { at: [number, number, number]; planes: Plane[] }[] = [
  {
    // The peak. Sheer towards the bow, a long shoulder falling aft.
    at: [7, 0, 17],
    planes: [
      [0.94, 0.26, -0.2, 10.9],
      [0.66, 0.3, 0.68, 15.5],
      [0.62, 0.34, -0.71, 14.6],
      [-0.52, 0.85, 0.07, 19.6],
      [-0.83, 0.38, -0.4, 19],
      [-0.6, 0.4, 0.69, 18.2],
      [0.05, 0.36, 0.93, 15.4],
      [-0.12, 0.34, -0.93, 15],
      [0.62, 0.72, 0.3, 20.4],
      [0.12, 0.76, -0.64, 21],
      [-0.22, 0.9, 0.38, 24.6],
      [0, -1, 0, 5],
    ],
  },
  {
    // Low shoulder beneath the saddle.
    at: [-15, 0, 18],
    planes: [
      [-0.93, 0.3, -0.2, 14.2],
      [-0.6, 0.42, 0.68, 14],
      [-0.5, 0.4, -0.77, 13.2],
      [0.1, 0.99, -0.1, 10.6],
      [-0.24, 0.93, 0.26, 10.2],
      [0.08, 0.32, 0.94, 15],
      [0.06, 0.38, -0.92, 14],
      [1, 0, 0, 14],
      [0, -1, 0, 5],
    ],
  },
  {
    at: [-20.5, 0, 22],
    planes: [
      [-0.94, 0.33, 0.08, 7.8],
      [0.86, 0.5, 0.1, 9.9],
      [-0.1, 0.36, -0.93, 9],
      [0.1, 0.42, 0.9, 9.2],
      [-0.5, 0.8, -0.33, 15.6],
      [0.3, 0.82, 0.48, 17.4],
      [0, -1, 0, 5],
    ],
  },
  {
    // The buttress that meets the plating.
    at: [0, 0, 9],
    planes: [
      [0.4, 0.02, -0.91, 8.4],
      [-0.4, 0.02, -0.91, 8.4],
      [0.86, 0.46, 0.2, 11.5],
      [-0.84, 0.5, 0.2, 12],
      [0.06, 0.97, -0.14, 16.6],
      [0, 0, 1, 10],
      [0, -1, 0, 5],
    ],
  },
]
const units = blocks.map(({ at, planes }) => ({
  at,
  planes: planes.map(([x, y, z, d]) => {
    const n = Math.hypot(x, y, z)
    return [x / n, y / n, z / n, d] as Plane
  }),
}))

function solid(x: number, y: number, z: number) {
  let field = 1e3
  for (const { at, planes } of units) {
    let d = -1e3
    for (const [a, b, c, e] of planes)
      d = smoothMax(d, a * (x - at[0]) + b * (y - at[1]) + c * (z - at[2]) - e, 0.16)
    field = field > 900 ? d : smoothMin(field, d, 0.9)
  }
  return field
}
// How far the flank stands back from the plates it grinds along. Only a shelf a
// few metres above the sea touches them. Over it the ice climbs away in broken
// ledges, below it the swell has cut in, and the foot slopes out again.
function setBack(x: number, y: number) {
  const q = y + 1.7 * noise(x * 0.17, y * 0.21, 3) + 0.7 * noise(x * 0.5, y * 0.55, 8),
    step = Math.max(0, q - 6.2) / 2.6,
    up = Math.floor(step) + clamp((step - Math.floor(step)) * 3.2)
  return (
    up * (1.05 + 0.5 * noise(x * 0.13, Math.floor(step) * 1.7, 5)) +
    1.3 * clamp((3 - q) / 1.6) * clamp((q + 1.4) / 1.6) +
    0.16 * (1 + noise(x * 0.6, y * 0.7, 1))
  )
}
function iceField(x: number, y: number, z: number) {
  // Bend the planes gently, then wear hollows into them. The slow component
  // varies the wear, leaving some fracture faces almost flat.
  const warp = 1.5 * noise(x * 0.075 + 4, y * 0.09, z * 0.075)
  const jag = 0.75 * clamp((x + 4) / 8) * noise(x * 0.07 + 40, y * 0.27, z * 0.07)
  // The long arete towards the ship wanders and steps instead of running straight.
  const peak = clamp((x - 5) / 8) * clamp((y + 2) / 4)
  const stagger = peak * (3.6 * noise(x * 0.03, y * 0.13 + 7, 2) + 2.8 * noise(3, y * 0.31, z * 0.06))
  let d = solid(x + warp + jag, y + 0.6 * warp, z - warp * 0.6 + stagger - jag)
  // Its edge has broken away in uneven facets.
  if (peak > 0) {
    const facet = 0.89 * (x - 7) + 0.31 * y + 0.33 * (z + stagger - 17)
    d = smoothMax(d, facet - 13.2 - 2.4 * noise(5, y * 0.19, z * 0.12), 0.9)
  }
  if (d > 8) return d
  const wear = clamp(0.62 + 0.9 * noise(x * 0.06, y * 0.07 + 9, z * 0.06))
  // Chips and steps broken off along a few common cleavage directions.
  const chip = (a: number, size: number) => {
    const f = a / size - Math.floor(a / size)
    return Math.min(f / 0.86, (1 - f) / 0.14)
  }
  const cleave = clamp(1.5 * noise(x * 0.09 + 31, y * 0.08, z * 0.09) + 0.35)
  d += cleave * 0.62 * chip(x * 0.5 + y * 0.84 - z * 0.2 + 2.2 * noise(x * 0.11, y * 0.11, z * 0.11 + 8), 4.6)
  d += cleave * 0.3 * chip(-x * 0.62 + y * 0.5 + z * 0.6 + 1.1 * noise(x * 0.2 + 3, y * 0.2, z * 0.2), 2.3)
  // Whole slabs have come away along the same planes and left ledges.
  const slab = clamp(1.7 * noise(x * 0.045 + 12, y * 0.06 + 3, z * 0.045) + 0.45)
  d += slab * 1.7 * chip(x * 0.42 + y * 0.9 - z * 0.12 + 3.4 * noise(x * 0.06, y * 0.06, z * 0.06 + 2), 8.4)
  d += slab * 0.8 * chip(x * 0.9 - y * 0.34 + z * 0.28 + 2 * noise(x * 0.09, y * 0.09 + 6, z * 0.09), 5.7)
  d += (0.25 + wear) * 0.62 * (0.62 - scallops(x * 0.24, y * 0.3 + 5, z * 0.24))
  d -= 0.22 * noise(x * 0.34, y * 0.34, z * 0.34 + 20)
  d -= 0.13 * noise(x * 0.86 + 7, y * 0.86, z * 0.86)
  // Old waterlines, tilted when the berg last rolled.
  const strata = y + x * 0.13 - z * 0.06
  d += 0.07 * wear * Math.sin(strata * 2.1 + 1.6 * noise(x * 0.1, strata * 0.3, z * 0.1))
  // Swell undercuts the ice just above the sea and leaves a submerged ledge.
  d +=
    (1 + 0.9 * noise(x * 0.13, 4, z * 0.13)) *
      Math.exp(-(((y + 0.15) / (0.95 + 0.35 * noise(x * 0.09, 9, z * 0.09))) ** 2)) -
    1.5 * clamp((-0.75 - y) * 0.6)
  // The flank that grinds along the plates is sheared flat, up to the rail.
  d -= 3 * Math.exp(-Math.max(0, z) / 3) * clamp((17 - y) / 4) * clamp((9 - Math.abs(x)) / 5)
  // Stay outside the curve of the hull (0.29 at the first contact).
  return Math.max(d, 0.94 * (-z + 0.33 * Math.abs(x) + setBack(x, y)))
}

// Surface nets: one vertex per crossed cell, moved on to the actual surface
// afterwards. This gives an even mesh over overhangs and the notch alike.
export function shapeIce(cell = 0.62) {
  const low = [-37, -4, -1.5],
    size = [66, 35, 41]
  const [nx, ny, nz] = size.map((s) => Math.ceil(s / cell) + 1)
  const field = new Float32Array(nx * ny * nz)
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  // Most of the volume is open air or solid ice. Test it in blocks first and
  // only evaluate the weathering near the surface.
  const span = 5,
    reach = span * cell * 0.87 + 5.6
  for (let c = 0; c < nz; c += span)
    for (let b = 0; b < ny; b += span)
      for (let a = 0; a < nx; a += span) {
        const middle = (span - 1) / 2
        const x = low[0] + (a + middle) * cell,
          y = low[1] + (b + middle) * cell,
          z = low[2] + (c + middle) * cell
        const rough = Math.max(solid(x, y, z), 0.94 * (-z + 0.33 * Math.abs(x)))
        const near = Math.abs(rough) < reach + (z < 14 ? 3.5 : 0)
        for (let k = c; k < Math.min(nz, c + span); k++)
          for (let j = b; j < Math.min(ny, b + span); j++)
            for (let i = a; i < Math.min(nx, a + span); i++)
              field[id(i, j, k)] = near
                ? iceField(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell)
                : rough
      }
  // After the last edge test at a cell origin, later cells only sample
  // higher addresses. Reuse the spent distance for its vertex index.
  const lookup = new Int32Array(field.buffer)
  const pos: number[] = [],
    index: number[] = []
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let n = 0,
          x = 0,
          y = 0,
          z = 0
        const edge = (a: number, b: number, c: number, axis: number) => {
          const f = field[id(i + a, j + b, k + c)]
          const g = field[id(i + a + +(axis === 0), j + b + +(axis === 1), k + c + +(axis === 2))]
          if (f < 0 === g < 0) return
          const t = f / (f - g)
          x += a + (axis === 0 ? t : 0)
          y += b + (axis === 1 ? t : 0)
          z += c + (axis === 2 ? t : 0)
          n++
        }
        for (let a = 0; a < 2; a++)
          for (let b = 0; b < 2; b++) {
            edge(0, a, b, 0)
            edge(a, 0, b, 1)
            edge(a, b, 0, 2)
          }
        if (!n) continue
        const origin = id(i, j, k)
        const f = field[origin] < 0
        lookup[origin] = pos.length / 3
        pos.push(low[0] + (i + x / n) * cell, low[1] + (j + y / n) * cell, low[2] + (k + z / n) * cell)
        if (!i || !j || !k) continue
        // Every crossed edge belongs to four crossed cells. The other
        // three precede this one, so their vertex indices are already set.
        const quad = (g: number, a: number, b: number, c: number, d: number) => {
          if (f === field[g] < 0) return
          const p = lookup[a],
            q = lookup[b],
            r = lookup[c],
            s = lookup[d]
          if (f) index.push(p, q, r, p, r, s)
          else index.push(p, r, q, p, s, r)
        }
        quad(id(i + 1, j, k), id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k))
        quad(id(i, j + 1, k), id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1))
        quad(id(i, j, k + 1), id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k))
      }
  const normal = new Float32Array(pos.length),
    hollow = new Float32Array(pos.length / 3)
  for (let v = 0; v < pos.length; v += 3) {
    let [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]]
    // Four samples at the corners of a tetrahedron give value and gradient.
    const e = 0.2
    const p = iceField(x + e, y - e, z - e),
      q = iceField(x - e, y - e, z + e),
      r = iceField(x - e, y + e, z - e),
      w = iceField(x + e, y + e, z + e)
    let nx = p - q - r + w,
      ny = r + w - p - q,
      nz = q + w - p - r
    const slope = Math.hypot(nx, ny, nz) || 1
    nx /= slope
    ny /= slope
    nz /= slope
    const move = clamp(((p + q + r + w) * e) / slope, -0.3, 0.3)
    x -= nx * move
    y -= ny * move
    z -= nz * move
    pos[v] = x
    pos[v + 1] = y
    pos[v + 2] = z
    normal[v] = nx
    normal[v + 1] = ny
    normal[v + 2] = nz
    // How enclosed the point is: light has travelled further through the ice
    // that reaches the eye from a hollow, which absorbs the red.
    hollow[v / 3] = clamp(0.5 - (solid(x + nx * 2.4, y + ny * 2.4, z + nz * 2.4) - 2.0) * 0.42)
  }
  return {
    index: hollow.length <= 65535 ? new Uint16Array(index) : new Uint32Array(index),
    position: new Float32Array(pos),
    normal,
    hollow,
  }
}

// Distance from the ice at sea level, seen from above. The water needs it to
// break against the berg and to let the drowned shelf show through.
export const shoreSize = [164, 112] as const
export function shapeShore() {
  const [w, h] = shoreSize,
    data = new Uint8Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const d = iceField(-45 + (i + 0.5) / 2, 0, -8 + (j + 0.5) / 2)
      data.fill(Math.round(255 * clamp(d / 16 + 0.5)), 4 * (i + j * w), 4 * (i + j * w) + 4)
    }
  return data
}
