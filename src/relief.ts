// The drawing of plaster ceilings, free of the 3D library so that a worker can
// do the largest of them.
// Math.hypot guards against overflow and takes several times as long.
const hypot = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)
type Field = (x: number, y: number) => number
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
export const panelled = (w: number, d: number): Field => {
  return (x, y) => {
    const e = Math.min(((1 - x) * w) / 2, ((1 - y) * d) / 2)
    return Math.max(smooth(0.05, 0.035, e), 0.62 * smooth(0.088, 0.066, e), 0.24 * smooth(0.106, 0.094, e))
  }
}
export const boarded: Field = (x) => 1 - 0.8 * smooth(0.04, 0.012, 1 - x)

export function plaster(field: Field, n: number, width: number, depth: number, rise: number) {
  const height = new Float32Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      height[j * n + i] = field(Math.abs(((i + 0.5) / n) * 2 - 1), Math.abs(((j + 0.5) / n) * 2 - 1))
  const at = (i: number, j: number) => height[((j + n) % n) * n + ((i + n) % n)]
  const normals = new Uint8Array(n * n * 4),
    paint = new Uint8Array(n * n * 4)
  const reach = [2, 5, 10].map((r) => Math.max(1, Math.round((r * n) / 512)))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 4,
        h = at(i, j)
      const dx = ((at(i + 1, j) - at(i - 1, j)) * rise * n) / (2 * width),
        dy = ((at(i, j + 1) - at(i, j - 1)) * rise * n) / (2 * depth),
        s = 1 / hypot(dx, dy, 1)
      normals[o] = 127.5 - dx * s * 127
      normals[o + 1] = 127.5 - dy * s * 127
      normals[o + 2] = 127.5 + s * 127
      normals[o + 3] = 255
      // Light from every side leaves only the inner corners dim. No shadow
      // points in a direction that the lamps in the room would contradict.
      let shade = 0
      for (const r of reach)
        for (const [u, v] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r],
        ])
          shade += Math.max(0, at(i + u, j + v) - h)
      const tone = 1 - 0.36 * Math.min(1, shade / 4.4) - 0.045 * (1 - h)
      paint[o] = 249 * tone
      paint[o + 1] = 243 * tone ** 1.05
      paint[o + 2] = 230 * tone ** 1.16
      paint[o + 3] = 255
    }
  return { paint, normals }
}
export const strapwork = () => plaster(jacobean, 1024, 2.6, 2.6, 0.026)
