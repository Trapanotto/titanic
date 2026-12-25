import { beam } from './beam.ts'
type Keys = number[][]
export const duration = 80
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
  // The flooding starts on the starboard side, then the ship leans over to port.
  [16, -0.1, -0.25, 3, 0],
  [25.4, -0.45, -1, 2, 0],
  [33, -1.25, -2.8, 0, 0],
  [38, -1.8, -4, -2.6, 0],
  [43.2, -3.25, -6.1, -6, 0],
  [48, -4.6, -8, -4.8, 0],
  [53, -8, -13, -2.6, 0],
  [55, -10.8, -16.8, -2, 0],
  [56.25, -13, -19.4, -1.8, 1.1],
  // The torn end stays in sight for three seconds more before the sea closes over it.
  [57.4, -14.1, -20.9, -1.7, 1.7],
  [58.6, -15.9, -23.1, -1.6, 2.3],
  [59.5, -18.9, -26.4, -1.4, 3.1],
  [60.2, -23.5, -31, -1.2, 4.4],
  [61, -35, -39, -1, 7],
  [67, -71, -63, 0, 25],
  [74, -154, -71, 0, 36],
]
const stern = [
  ...bow.slice(0, 10),
  [56.64, -11.93, -6.8, -3.45, -1.63],
  [57.5, -11.31, -5.31, -3.5, -2.44],
  [59.9, -13.9, -9, -3, -2.98],
  [63, -30, -32, -4, -7],
  [65.2, -52, -61, -5, -11],
  // It stood almost upright for a while before it slid under.
  [67, -71, -74, -6, -14],
  // The last of it goes at a steady pace, some eight metres a second.
  [68.4, -76, -76, -6.5, -15],
  [69.8, -84, -78, -7, -16],
  [71.2, -94, -79, -8, -17],
  [72.6, -105.5, -79, -8, -18],
  [74, -118.5, -79, -8, -18],
  [78, -160, -79, -8, -18],
]
// A hard cut starts each shot. Interpolation within a shot is independent of frame rate.
export const shots = [
  [0, [268, 8, 70, 66, 25, 0, 27], [226, 6, 54, 70, 24, 0, 31]],
  [7, [101, 17.6, -2.4, 180, 11, 14, 52], [106, 17.2, -2, 160, 13, 19, 55]],
  [11, [196, 5, -13, 120, 12, 9, 40], [170, 3.4, -7, 96, 12, 10, 46]],
  [16, [2, 23.5, 10.4, 70, 18, 22, 52], [-4, 22.6, 11, 48, 16, 22, 56]],
  [21, [166, 13, -104, 28, 24, 0, 42], [139, 9, -84, 30, 25, 0, 46]],
  [28, [48, 20, -31, 34, 18, -14, 50], [32, 4, -28, 38, 11, -13, 53]],
  [35, [164, 9, 66, 46, 16, 0, 42], [142, 5.5, 55, 46, 16, 0, 46]],
  [42, [94, 29, -49, 48, 6, 0, 47], [85, 18, -39, 32, 5, 0, 48]],
  [48, [8, 21, -66, 26, 17, 0, 54], [-34, 9, -106, 2, 16, 0, 50]],
  [54.94, [21, 17, -57, -20, 9.4, 0, 45], [9, 6.9, -42, -25, 7.4, 0, 47]],
  // From the same side as the boats in the last shot, so she does not turn round.
  [61, [-146, 6, 76, -76, 21, 0, 50], [-122, 4, 79, -58, 29, 0, 50]],
  [67, [-57.5, 3.7, 58, -42, 15, 0, 47], [-55.5, 3.3, 55, -42, 15, 0, 47]],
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
  if (start === 28) {
    // Watch port-side boat No. 6 from the davits to the sea. The camera sinks
    // at half its pace: following it exactly makes the lit decks strobe past.
    const u = fadeAt(28.4, 34.6, t)
    lens[0] = 51 - 0.5 * (t - 28)
    lens[1] = 14.5 - 8.2 * u
    lens[2] = -43 + 3 * u
    lens[3] = 38.6
    lens[4] = 15.4 - 8.6 * u
    lens[5] = -14
    lens[6] = 40
  }
  if (start === 67) {
    // From behind one of the boats. The view sinks with the stern, rests on the
    // empty sea and only then finds the stars.
    lens[4] = 15 - 9.5 * fadeAt(69, 73.6, t) + 7.5 * fadeAt(74.6, 79, t)
    // Opens a little, so that the nearest boat stays whole in the last picture.
    lens[6] = 47 + 9 * fadeAt(72, 78, t)
  }
  const ice = 132 - (t - 12) * 11.4
  const halves = [sample(bow, t), sample(stern, t)]
  // The blow: the ship heels away from the ice, rolls back and trembles while it
  // grinds along the plates. The camera feels a little of it.
  const since = t - 13.25
  if (since > 0 && since < 8) {
    const grind = fadeAt(0, 0.12, since) * (1 - fadeAt(4, 7, since))
    const heel =
      -1.9 * Math.exp(-since * 0.55) * Math.sin(since * 1.9) * (1 - fadeAt(5, 8, since)) +
      0.035 * grind * Math.sin(since * 43) * Math.sin(since * 17)
    for (const half of halves) half[2] += heel
    const jolt =
      (start === 11 ? 0.5 : 0.05) * (Math.exp(-since * 1.7) + 0.16 * grind) * fadeAt(0, 0.06, since)
    lens[4] += jolt * (Math.sin(since * 39) + 0.6 * Math.sin(since * 61 + 1))
    lens[5] += jolt * 0.7 * Math.sin(since * 47 + 2)
  }
  return {
    lens,
    bow: halves[0],
    stern: halves[1],
    ice,
    // The buttress slides along the widening hull from the first contact.
    iceZ: beam(Math.min(ice, 118)) + 0.12 + Math.max(0, ice - 118) * 0.03 + Math.max(0, 40 - ice) * 0.05,
    fall: fadeAt(48.6, 51.3, t),
    power:
      (1 - fadeAt(53.89, 54.57, t)) * (1 - 0.63 * fadeAt(53.31, 53.43, t) * (1 - fadeAt(53.48, 53.64, t))),
    fade: 1 - fadeAt(0, 1.6, t) + fadeAt(duration - 1.7, duration - 0.1, t),
  }
}
