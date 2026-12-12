type Keys = number[][]
export const duration = 74
export const fadeAt = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
function sample(keys: Keys, t: number) {
  const i = keys.findIndex((k) => k[0] > t)
  if (i <= 0) return keys[i === 0 ? 0 : keys.length - 1].slice(1)
  const a = keys[i - 1],
    b = keys[i]
  return a.slice(1).map((v, j) => v + ((b[j + 1] - v) * (t - a[0])) / (b[0] - a[0]))
}
// Coordinates at the fracture plane, then trim, list and longitudinal separation.
const bow = [
  [0, 0, 0, 0, 0],
  [12, 0, 0, 0, 0],
  [26, -0.45, -1, 0.25, 0],
  [39, -1.8, -4, -1, 0],
  [49, -4.6, -8, -2.5, 0],
  [54, -8, -13, -2, 0],
  [56, -11, -16, -2, 0],
  [60, -24, -34, -1, 4],
  [67, -71, -63, 0, 25],
  [74, -154, -71, 0, 36],
]
const stern = [
  ...bow.slice(0, 7),
  [58, -12, -5, -3, -1],
  [60, -14, -9, -3, -2],
  [63, -30, -32, -4, -7],
  [66, -65, -68, -5, -12],
  [69, -126, -77, -7, -16],
  [72, -164, -78, -8, -18],
]
// A hard cut starts each shot. Interpolation within a shot is independent of frame rate.
export const shots = [
  [0, [237, 24, 135, 50, 17, 0, 34], [212, 18, 119, 62, 16, 0, 36]],
  [7, [105, 16, 4, 182, 11, 16, 67], [120, 15, 4, 149, 10, 22, 68]],
  [11, [163, 3, 17, 115, 6, 12, 64], [130, 2, 21, 74, 5, 16, 63]],
  [16, [59, 54, 76, 58, 12, 13, 55], [23, 55, 64, 13, 10, 15, 55]],
  [21, [-196, 24, -130, -21, 12, 0, 43], [-173, 15, -110, -24, 12, 0, 46]],
  [29, [44, 11, -31, 22, 19, -10, 57], [28, 6, -30, 12, 15, -12, 60]],
  [36, [183, 9, 99, 54, 10, 0, 48], [161, 6, 86, 49, 9, 0, 49]],
  [43, [94, 29, -49, 48, 6, 0, 47], [85, 18, -39, 32, 5, 0, 48]],
  [49, [2, 23, 69, 21, 14, 0, 55], [-19, 15, 86, 13, 11, 0, 54]],
  [54, [-40, 20, -178, -19, 12, 0, 42], [-68, 9, -158, -28, 8, 0, 44]],
  [61, [-166, 10, 91, -70, 16, 0, 51], [-133, 7, 94, -47, 27, 0, 52]],
  [67, [38, 3, -130, -52, 22, 0, 42], [24, 3, -108, -50, 8, 0, 42]],
] as const
export function filmFrame(t: number) {
  const i = Math.max(
      0,
      shots.findLastIndex((s) => s[0] <= t),
    ),
    [start, a, b] = shots[i]
  const end = shots[i + 1]?.[0] ?? duration
  const lens = sample(
    [
      [start, ...a],
      [end, ...b],
    ],
    t,
  )
  return {
    lens,
    bow: sample(bow, t),
    stern: sample(stern, t),
    ice: 132 - (t - 12) * 11.4,
    fall: fadeAt(49.6, 52.3, t),
    power: 1 - fadeAt(53.5, 54.5, t),
    fade: 1 - fadeAt(0, 1.6, t) + fadeAt(70.5, duration, t),
  }
}
