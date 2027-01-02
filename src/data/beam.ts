type Table = readonly (readonly [at: number, value: number])[]
// A fair curve through a table of offsets, in the way a batten runs through its
// pins. Its slopes are limited so that it never overshoots between two of them.
export function batten(table: Table) {
  const n = table.length
  const chord = table.slice(1).map(([x, y], i) => (y - table[i][1]) / (x - table[i][0]))
  const slope = table.map((_, i) => {
    const a = chord[Math.max(0, i - 1)],
      b = chord[Math.min(n - 2, i)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (x: number) => {
    if (x <= table[0][0]) return table[0][1]
    for (let i = 1; i < n; i++) {
      const [a, u] = table[i - 1],
        [b, v] = table[i]
      if (x > b) continue
      const w = b - a,
        t = (x - a) / w,
        t2 = t * t,
        t3 = t2 * t
      return (
        u * (2 * t3 - 3 * t2 + 1) +
        slope[i - 1] * w * (t3 - 2 * t2 + t) +
        v * (3 * t2 - 2 * t3) +
        slope[i] * w * (t3 - t2)
      )
    }
    return table[n - 1][1]
  }
}
const unit = (v: number) => Math.max(0, Math.min(1, v))
const tip = -134.53
const outline = batten([
  [-134.53, 6.05],
  [-125, 7.75],
  [-112, 10.35],
  [-96, 12.4],
  [-80, 13.5],
  [-58, 14.05],
  [-41, 14.097],
  [48, 14.097],
  [69, 13.74],
  [83, 12.6],
  [99, 10.35],
  [113, 7.1],
  [124, 3.88],
  [134.53, 0.035],
])
// Half the breadth of the weather deck. The poop closes in a round fantail.
export function beam(x: number) {
  const round = unit((-122 - x) / 12.53)
  return Math.max(0.03, outline(x) * (1 - round * round) ** 0.6)
}
// Where the shell ends on the centreline, from the keel up: the post in front of
// the screw aperture with the boss of the centre shaft, the arch over it, the
// sternpost and then the long overhang of the counter.
export const shaft = -5.6
const heel = batten([
  [-10.3, -113],
  [-9.2, -113.1],
  [-7.3, -113.7],
  [-6.5, -114.9],
  [shaft, -115.6],
  [-4.7, -114.9],
  [-3.9, -113.7],
  [-3, -113.6],
  [-2.3, -114.6],
  [-1.7, -117.2],
  [-1.3, -120.3],
  [0.7, -120.9],
  [1.7, -122.4],
  [3.2, -125.6],
  [5.2, -129.3],
  [7.1, -132],
  [8.72, -133.45],
  [10.2, -133.95],
  [12.18, tip],
])
// Length of the run, over which a waterline swells to its full breadth, and how
// hollow it is: above one it starts as a fine wedge, below one as a round end.
const run = batten([
  [-10.3, 62],
  [-6, 56],
  [0, 46],
  [3, 36],
  [6, 24],
  [8.72, 14],
])
const hollow = batten([
  [-10.3, 2.1],
  [-6, 1.7],
  [-2, 1.4],
  [0.5, 1.12],
  [2, 0.82],
  [4, 0.52],
  [6.5, 0.2],
  [8.72, 0],
])
const quarter = -52
function stern(x: number, y: number) {
  const end = heel(y),
    d = x - end
  if (d <= 0) return 0
  const lag = (end - tip) * unit(1 - d / 48) ** 1.5
  const swell = (1 - (1 - unit(d / run(y))) ** 2) ** hollow(y)
  // The deadwood is a plate's breadth thick, and round the shaft it swells.
  const web =
    y < 1.5 && x < -60 ? 0.36 * unit((-60 - x) / 30) * Math.sqrt(unit(d / 0.7)) * unit((1.5 - y) / 0.8) : 0
  const boss = 0.62 * Math.exp(-(((y - shaft) / 0.85) ** 2)) * Math.sqrt(unit(d / 0.5)) * unit((-96 - x) / 14)
  return Math.hypot(beam(x - lag) * swell, web + boss)
}
// Frames of the shell. Below the waterline the bilge narrows. Aft of the quarter each frame moves forward so
// that the last one follows the curve of the stern.
export function section(x: number, y: number) {
  const lower = unit(-y / 10.3)
  const taper = 0.12 + 0.88 * Math.pow(1 - lower ** 4, 0.33)
  if (x < quarter) {
    const at = quarter - ((quarter - x) * (quarter - heel(y))) / (quarter - tip)
    return { x: at, width: stern(at, y) * taper }
  }
  return {
    x: x - 3 * lower ** 2 * unit((x - 90) / 45),
    width: stern(x, y) * taper,
  }
}

function inverse(of: typeof section, x: number, y: number) {
  let frame = of(x, y)
  if (frame.x === x) return frame.width
  let low = tip,
    high = -tip
  for (let i = 0; i < 19; i++) {
    const mid = (low + high) / 2
    frame = of(mid, y)
    if (frame.x < x) low = mid
    else high = mid
  }
  return frame.width
}
// Half the breadth of the shell at a point of its side.
export const shellAt = (x: number, y: number) => inverse(section, x, y)

// The cabins were laid out inside plainer lines with a fuller run aft. Their
// plan, the doors and every route through the ship rest on that envelope, so
// the room allocator keeps it. Nothing is drawn from it.
const envelope = [
  [-134.53, 0.03],
  [-133, 2.2],
  [-130, 4.3],
  [-125, 6.1],
  [-112, 9.35],
  [-96, 11.7],
  [-80, 13.25],
  [-58, 14.05],
  [-41, 14.097],
  [48, 14.097],
  [69, 13.74],
  [83, 12.6],
  [99, 10.35],
  [113, 7.1],
  [124, 3.88],
  [134.53, 0.035],
]
function plan(x: number, y: number) {
  const i = Math.max(
    1,
    envelope.findIndex(([at]) => x <= at),
  )
  const [a, b] = envelope[i - 1],
    [c, d] = envelope[i]
  const lower = unit(-y / 10.3),
    tuck = unit((-x - 82) / 52) ** 3 * unit((7 - y) / 12)
  return {
    x: x + 14 * tuck - 3 * lower ** 2 * unit((x - 90) / 45),
    width:
      (b + (d - b) * unit((x - a) / (c - a))) *
      (0.12 + 0.88 * Math.pow(1 - lower ** 4, 0.33)) *
      (1 - 0.86 * tuck),
  }
}
export const breadthAt = (x: number, y: number) => inverse(plan, x, y)
