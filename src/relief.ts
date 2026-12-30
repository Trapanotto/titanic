// The drawing of plaster ceilings, free of the 3D library so that a worker can
// do the largest of them.
// Math.hypot guards against overflow and takes several times as long.
const hypot = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)
// For plain panels the height stops changing beyond each moulded edge.
// The two extents are fractions of the full tile, measured from its border.
type Field = ((x: number, y: number) => number) & { edge?: [number, number] }
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// A flat strap with a bead along both edges, as run in place by a plasterer.
const strap = (d: number, w: number, edge: number) =>
  smooth(w, w - edge, d) * (0.8 + 0.2 * smooth(w - edge * 2.6, w - edge * 1.7, d))
const dome = (r: number, d: number) => Math.sqrt(Math.max(0, 1 - (d / r) ** 2))
function line(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const u = bx - ax,
    v = by - ay,
    t = Math.min(1, Math.max(0, ((x - ax) * u + (y - ay) * v) / (u * u + v * v)))
  return hypot(x - ax - u * t, y - ay - v * t)
}
// One quarter of the Jacobean strapwork, from the boss in the middle of the
// field (0, 0) to the roundel shared by four fields (1, 1).
const jacobean: Field = (x, y) => {
  const foil = Math.abs(Math.min(hypot(x - 0.29, y), hypot(x, y - 0.29)) - 0.27)
  const roundel = hypot(x - 1, y - 1)
  const outside = roundel > 0.3
  const ribs = Math.min(
    foil,
    Math.abs(roundel - 0.3),
    outside ? Math.min(1 - x, 1 - y) : 9,
    line(x, y, 0.41, 0.41, 0.79, 0.79),
    line(x, y, 0.56, 0, 0.73, 0),
    line(x, y, 0, 0.56, 0, 0.73),
    // Ogee cartouches halfway along the ribs dividing the fields.
    Math.abs(hypot((x - 1) * 1.15, y * 0.82) - 0.29),
    Math.abs(hypot(x * 0.82, (y - 1) * 1.15) - 0.29),
  )
  const petal = Math.cos(8 * Math.atan2(y, x)) * 0.016
  const boss = Math.max(
    dome(0.105 + petal, hypot(x, y)),
    dome(0.045, hypot(x, y)) * 1.25,
    dome(0.1 + Math.cos(8 * Math.atan2(y - 1, x - 1)) * 0.02, roundel),
    dome(0.036, hypot(x - 0.62, y - 0.62)),
    strap(Math.abs(roundel - 0.17), 0.014, 0.008) * 0.55,
  )
  return Math.max(strap(ribs, 0.034, 0.012), boss * 0.95)
}
// A field framed by battens with a cyma moulding inside. Sizes in metres.
const moulding = 0.106
export const panelled = (w: number, d: number): Field => {
  const field: Field = (x, y) => {
    const e = Math.min(((1 - x) * w) / 2, ((1 - y) * d) / 2)
    return Math.max(smooth(0.05, 0.035, e), 0.62 * smooth(0.088, 0.066, e), 0.24 * smooth(moulding, 0.094, e))
  }
  field.edge = [moulding / w, moulding / d]
  return field
}
const groove = 0.04
export const boarded: Field = (x) => 1 - 0.8 * smooth(groove, 0.012, 1 - x)
boarded.edge = [groove / 2, 0]

export function plaster(field: Field, n: number, width: number, depth: number, rise: number) {
  // The absolute coordinates mirror both axes. Sample just one quadrant,
  // reflecting neighbours at the centre and at the repeating tile boundary.
  const side = Math.ceil(n / 2)
  const reach = [2, 5, 10].map((r) => Math.max(1, Math.round((r * n) / 512)))
  // Keep one uniform sample beyond the furthest shadow tap.
  const extent = (edge: number) => Math.min(side, Math.ceil(edge * n) + reach[2] + 1)
  const cols = field.edge ? extent(field.edge[0]) : side
  const rows = field.edge ? extent(field.edge[1]) : side
  const height = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      height[j * cols + i] = field(Math.abs(((i + 0.5) / n) * 2 - 1), Math.abs(((j + 0.5) / n) * 2 - 1))
  // A shortened axis ends in a flat strip wider than the shadow reach,
  // so reflecting there gives the same neighbours as the full tile.
  const nx = cols < side ? cols * 2 : n,
    ny = rows < side ? rows * 2 : n
  const fold = (i: number, limit: number, size: number) =>
    i < 0 ? -1 - i : i < limit ? i : Math.abs(size - i - 0.5) - 0.5
  const at = (i: number, j: number) => height[fold(j, rows, ny) * cols + fold(i, cols, nx)]
  const normals = new Uint8Array(n * n * 4),
    paint = new Uint8Array(n * n * 4)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const h = at(i, j)
      const dx = ((at(i + 1, j) - at(i - 1, j)) * rise * n) / (2 * width),
        dy = ((at(i, j + 1) - at(i, j - 1)) * rise * n) / (2 * depth),
        s = 1 / hypot(dx, dy, 1)
      let shade = 0
      for (const r of reach) {
        shade += Math.max(0, at(i + r, j) - h)
        shade += Math.max(0, at(i - r, j) - h)
        shade += Math.max(0, at(i, j + r) - h)
        shade += Math.max(0, at(i, j - r) - h)
      }
      const tone = 1 - 0.36 * Math.min(1, shade / 4.4) - 0.045 * (1 - h)
      const a = (j * n + i) * 4,
        b = (j * n + n - 1 - i) * 4,
        c = ((n - 1 - j) * n + i) * 4,
        d = ((n - 1 - j) * n + n - 1 - i) * 4
      // Mirroring reverses the corresponding tangent-space slope.
      normals[a] = normals[c] = 127.5 - dx * s * 127
      normals[b] = normals[d] = 127.5 + dx * s * 127
      normals[a + 1] = normals[b + 1] = 127.5 - dy * s * 127
      normals[c + 1] = normals[d + 1] = 127.5 + dy * s * 127
      normals[a + 2] = normals[b + 2] = normals[c + 2] = normals[d + 2] = 127.5 + s * 127
      normals[a + 3] = normals[b + 3] = normals[c + 3] = normals[d + 3] = 255
      paint[a] = paint[b] = paint[c] = paint[d] = 249 * tone
      paint[a + 1] = paint[b + 1] = paint[c + 1] = paint[d + 1] = 243 * tone ** 1.05
      paint[a + 2] = paint[b + 2] = paint[c + 2] = paint[d + 2] = 230 * tone ** 1.16
      paint[a + 3] = paint[b + 3] = paint[c + 3] = paint[d + 3] = 255
    }
  // Repeat complete RGBA pixels through the flat area. The last sampled
  // column has zero horizontal slope and the last row zero vertical slope.
  if (cols < side || rows < side) {
    for (const data of [paint, normals]) {
      const pixels = new Uint32Array(data.buffer)
      if (cols < side) {
        for (let j = 0; j < rows; j++) {
          const top = j * n,
            bottom = (n - 1 - j) * n
          pixels.fill(pixels[top + cols - 1], top + cols, top + n - cols)
          pixels.fill(pixels[bottom + cols - 1], bottom + cols, bottom + n - cols)
        }
      }
      for (let j = rows; j < n - rows; j++) pixels.copyWithin(j * n, (rows - 1) * n, rows * n)
    }
  }
  return { paint, normals }
}
export const strapwork = () => plaster(jacobean, 1024, 2.6, 2.6, 0.026)
