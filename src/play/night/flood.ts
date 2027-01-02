/** Illustrative timetable of the ship's attitude: what lies under water when. Pure. */
import { END } from './log.ts'
/** [minute, bow down °, to starboard °, metres deeper] */
export const ATTITUDE = [
  [40, 0, 0, 0], [66, 0.5, 1.6, 0.4], [85, 1.2, 1.2, 0.8], [110, 2.3, 0, 1.2], [135, 3.4, -1.2, 1.6], [160, 4.4, -2.3, 2],
  [185, 5.6, -3, 2.6], [192, 7.6, -3.4, 4.4], [196, 10.2, -3.6, 6.4], [199, 12.6, -3.6, 8.4],
] as const
/** Straight interpolation between the rows. */
export function attitude(m: number): [number, number, number] {
  let k = 0
  while (k < ATTITUDE.length - 2 && m > ATTITUDE[k + 1][0]) k++
  const a = ATTITUDE[k], b = ATTITUDE[k + 1], t = Math.min(1, Math.max(0, (m - a[0]) / (b[0] - a[0])))
  return [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * t) as [number, number, number]
}
/** Height above the sea of a point of the ship (x to the bow, y up, z to starboard). */
export function height(p: { x: number; y: number; z: number }, m: number) {
  const [trim, heel, sink] = attitude(m), t = (trim * Math.PI) / 180, h = (heel * Math.PI) / 180
  return (p.y * Math.cos(h) - p.z * Math.sin(h)) * Math.cos(t) - p.x * Math.sin(t) - sink
}
/** Forward edge of the still dry part below the waterline: the sea works aft from bulkhead to bulkhead. */
export function dry(m: number) { return m < 42 ? 200 : m < 60 ? 72 : m < 85 ? 48 : m < 110 ? 30 : m < 140 ? 14 : m < 170 ? 0 : -25 }
/** Water stands here. Inside the hull only behind the bulkheads already reached. */
export const wet = (p: { x: number; y: number; z: number }, m: number) => height(p, m) < -0.1 && p.x > dry(m)
/** First minute at which water reaches a place, or null until the end. */
export function reached(p: { x: number; y: number; z: number }) { for (let m = 40; m <= END; m++) if (wet(p, m)) return m; return null }
export const PLACES: readonly { id: string; name: string; x: number; y: number; z: number }[] = [
  { id: 'welldeck', name: 'Vorderes Welldeck', x: 90, y: 9.8, z: 0 }, { id: 'bridge', name: 'Brücke', x: 64.6, y: 18.4, z: -1.6 }, { id: 'radio', name: 'Funkraum', x: 45.8, y: 18.4, z: -5.9 },
  { id: 'boatD', name: 'Boot D', x: 50.9, y: 18.4, z: -9.4 }, { id: 'seven', name: 'Boot 7', x: 26, y: 18.4, z: 10.6 }, { id: 'stair', name: 'Große Treppe', x: 36, y: 15.2, z: -5.6 }, { id: 'lounge', name: 'Salon', x: 18, y: 15.2, z: 2.9 },
]
