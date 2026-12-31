// The great blocks that break off the berg, by the moment they strike the sea.
// `along` counts from the middle of the berg towards the camera, `out` from the
// foot of its flank. src/spray.ts drops a block on every one of these places.
export const calved = Array.from({ length: 11 }, (_, k) => ({
  strikes: 13.82 + k * 0.43 + 0.1 * Math.sin(k * 4.1),
  along: 5 + 9 * ((k * 0.618) % 1),
  out: -1.2 + 2.4 * ((k * 0.381) % 1),
  size: 0.72 + 0.28 * Math.sin(k * 2.7 + 1) ** 2,
}))

export const [boil, column, collapse] = [14, 15, 16]
export const blows: [
  start: number,
  x: number,
  side: number,
  speed: number,
  aft: boolean,
  strength: number,
][] = [
  [50.4, 50, -1, 17, false, 1.5],
  [52.75, 23, 1, 27, false, 1.6],
  [56.88, -12.6, -1, 19, false, 1.7],
  [59.85, -48.1, 1, 13, true, 0.9],
]
export const bursts = [
  [boil, 72.75, -50, -16, 4.5, 7.5, 1],
  [column, 73.2, -41, -14, 6, 10.5, 1.4],
  [collapse, 73.7, -47.5, -17, 3.6, 8.5, 1.2],
  [8, 74.1, -35, -13, 3, 6.5, 1],
  [9, 74.5, -53, -13.5, 3.4, 5.5, 0.9],
  [10, 75, -43, -15.5, 4.2, 6, 0.9],
  [11, 75.6, -38, -16.5, 2.6, 4, 0.7],
]
