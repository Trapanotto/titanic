import { clamp } from './craft.ts'

// The deck builder keeps the two occupied chairs' collision rectangles.
export const readingChairs = [
  { boat: true, x: 4.55, side: 1, identity: 6 },
  { boat: false, x: -11, side: -1, identity: 0 },
]
export function readingChair(boat: boolean, x: number, side: number) {
  return readingChairs.some((seat) => seat.boat === boat && seat.x === x && seat.side === side)
}
export function pulse(t: number, start: number, end: number, ramp: number) {
  const k = clamp(Math.min(t - start, end - t) / ramp)
  return k * k * (3 - 2 * k)
}

// Share a clock between two guests and leave pauses for a reply.
export function exchangeAt(t: number, self: number, other: number, anchor: number) {
  const lead = self < other
  const clock = (t + 3.23 * Math.min(self, other) + 0.74 * Math.abs(anchor)) % 19.4
  const left = pulse(clock, 0.1, 4.3, 0.39) + pulse(clock, 10.4, 12.55, 0.27)
  const right = pulse(clock, 4.59, 9.72, 0.43) + pulse(clock, 13.06, 18.24, 0.38)
  return {
    voice: lead ? left : right,
    nod: lead
      ? pulse(clock, 8.61, 9.55, 0.45) + pulse(clock, 17.52, 18.28, 0.34)
      : pulse(clock, 3.5, 4.12, 0.31) + pulse(clock, 11.96, 12.53, 0.28),
    smile: pulse(clock, 8.31, 10.64, 0.55) + pulse(clock, 16.13, 19, 0.68),
    emphasis: lead ? pulse(clock, 1.27, 3.18, 0.72) : pulse(clock, 5.21, 7.64, 0.83),
  }
}
